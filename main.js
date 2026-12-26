// Galli Dash — main.js
// Game loop, runner, goat, controls, power-ups, missions, shop, sound and menus.
'use strict';
(function (G) {
  const T = THREE;
  const { rand, ri, pick, clamp, lerp, chance } = G;
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.floor(n).toLocaleString('en-US');

  // ================= saved profile =================
  const SAVE = 'galliDash.v1';
  const DEFAULT = {
    best: 0, coins: 0, missionsDone: 0, active: [0, 1, 2], prog: [0, 0, 0], next: 3,
    up: { magnet: 0, kite: 0, helmet: 0, double: 0, chappal: 0 }, char: 0, chars: [0, 1],
    sound: true, music: true, quality: null, multi: null, look: 'rain', runs: 0, world: 'pk',
  };
  let profile = load();
  function load() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch (e) { p = null; }
    if (!p && window.claude?.hot?.data?.profile) p = window.claude.hot.data.profile;
    return Object.assign(JSON.parse(JSON.stringify(DEFAULT)), p || {});
  }
  function save() {
    try { localStorage.setItem(SAVE, JSON.stringify(profile)); } catch (e) { /* storage may be blocked */ }
  }
  window.claude?.hot?.snapshot?.(() => ({ profile }));
  const mult = () => Math.min(30, 1 + profile.missionsDone);

  const MISSIONS = [
    ['Collect 50 coins in one run', 'coinsRun', 50], ['Jump 10 times', 'jump', 10], ['Turn into 2 side streets', 'turn', 2],
    ['Run 1,000 m in one run', 'distRun', 1000], ['Slide 10 times', 'slide', 10], ['Pick up 3 power-ups', 'power', 3],
    ['Score 15,000 in one run', 'scoreRun', 15000], ['Dodge 8 moving vehicles', 'dodge', 8], ['Fly with a patang 2 times', 'kite', 2],
    ['Visit 3 different areas in one run', 'zones', 3], ['Collect 150 coins in one run', 'coinsRun', 150], ['Jump 25 times in one run', 'jumpRun', 25],
    ['Turn into 6 streets in one run', 'turnRun', 6], ['Run 2,500 m in one run', 'distRun', 2500], ['Collect 1,000 coins in total', 'coins', 1000],
    ['Score 50,000 in one run', 'scoreRun', 50000], ['Visit all 4 areas in one run', 'zones', 4], ['Dodge 25 moving vehicles', 'dodge', 25],
    ['Run 5,000 m in one run', 'distRun', 5000], ['Collect 300 coins in one run', 'coinsRun', 300],
    ['Run through New York', 'w_ny', 1], ['Use Turbo 3 times', 'turbo', 3], ['Double jump 10 times', 'djump', 10],
    ['Dodge 3 moving trains', 'train', 3], ['Reach the 1944 old town', 'w_ww', 1], ['Score 100,000 in one run', 'scoreRun', 100000],
    ['Use Turbo 2 times in one run', 'turboRun', 2], ['Collect 500 coins in one run', 'coinsRun', 500], ['Visit 5 different areas in one run', 'zones', 5],
    ['Dodge 50 moving vehicles', 'dodge', 50], ['Run 10,000 m in one run', 'distRun', 10000], ['Double jump 15 times in one run', 'djumpRun', 15],
  ];
  const RUN_KEYS = ['coinsRun', 'distRun', 'scoreRun', 'zones', 'jumpRun', 'turnRun', 'turboRun', 'djumpRun'];
  const CFG = () => G.CFG || {};
  const BASE_DUR = { magnet: 10, kite: 7, helmet: 25, double: 12, chappal: 10 };
  const dur = (k) => BASE_DUR[k] + profile.up[k] * 2.5;

  // ================= sound (all made in code) =================
  const A = { ctx: null };
  function audioInit() {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    try {
      A.ctx = new (window.AudioContext || window.webkitAudioContext)();
      A.master = A.ctx.createGain(); A.master.gain.value = 0.8; A.master.connect(A.ctx.destination);
      A.sfx = A.ctx.createGain(); A.sfx.connect(A.master);
      A.mus = A.ctx.createGain(); A.mus.gain.value = 0.5; A.mus.connect(A.master);
      const len = A.ctx.sampleRate;
      A.noise = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
      const d = A.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      applyAudio();
    } catch (e) { A.ctx = null; }
  }
  function applyAudio() {
    if (!A.ctx) return;
    A.sfx.gain.value = profile.sound ? 1 : 0;
    A.mus.gain.value = profile.music ? 0.5 : 0;
  }
  function tone(f, d, type, vol, f2, delay, out) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime + (delay || 0);
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(out || A.sfx); o.start(t); o.stop(t + d + 0.05);
  }
  function noise(d, vol, freq, type, delay, out, f2) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime + (delay || 0);
    const s = A.ctx.createBufferSource(); s.buffer = A.noise;
    const f = A.ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq || 1000, t);
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d);
    const g = A.ctx.createGain(); g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(out || A.sfx); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
  }
  let coinCombo = 0, coinComboT = 0;
  const sfx = {
    coin() { const k = Math.min(coinCombo, 12); tone(1046 * Math.pow(1.03, k), 0.06, 'square', 0.05); tone(1568 * Math.pow(1.03, k), 0.1, 'square', 0.045, null, 0.045); },
    jump() { tone(260, 0.2, 'triangle', 0.16, 620); noise(0.12, 0.05, 2000, 'bandpass'); },
    land() { noise(0.08, 0.08, 500); },
    slide() { noise(0.3, 0.14, 1400, 'bandpass', 0, null, 300); },
    lane() { noise(0.08, 0.06, 2500, 'bandpass', 0, null, 900); },
    crash() { noise(0.6, 0.5, 600, 'lowpass', 0, null, 80); tone(140, 0.45, 'sawtooth', 0.2, 40); },
    bump() { noise(0.2, 0.3, 400); tone(200, 0.15, 'square', 0.08, 120); },
    bleat() { if (!A.ctx) return; const t = A.ctx.currentTime; const o = A.ctx.createOscillator(), l = A.ctx.createOscillator(), lg = A.ctx.createGain(), g = A.ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 520; l.frequency.value = 22; lg.gain.value = 40; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); const f = A.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200; o.connect(f); f.connect(g); g.connect(A.sfx); o.start(t); l.start(t); o.stop(t + 0.65); l.stop(t + 0.65); },
    power() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.14, 'triangle', 0.12, null, i * 0.06)); },
    horn() { for (let i = 0; i < 2; i++) { tone(430, 0.12, 'square', 0.06, null, i * 0.26); tone(540, 0.12, 'square', 0.06, null, i * 0.26 + 0.13); } },
    truckHorn() { tone(180, 0.5, 'sawtooth', 0.07); tone(227, 0.5, 'sawtooth', 0.06); },
    turn() { noise(0.35, 0.12, 600, 'bandpass', 0, null, 2400); },
    mission() { [659, 784, 988, 1318].forEach((f, i) => tone(f, 0.22, 'square', 0.07, null, i * 0.1)); },
    click() { tone(880, 0.05, 'square', 0.04); },
    step() { noise(0.06, 0.05, 900, 'lowpass'); tone(90, 0.06, 'sine', 0.05, 60); },
    clang(light) { if (light) { tone(620, 0.25, 'triangle', 0.08, 300); noise(0.2, 0.12, 3000, 'bandpass'); } else { tone(110, 0.3, 'sine', 0.2, 60); noise(0.25, 0.2, 500); } },
    splash() { noise(0.18, 0.1, 2500, 'bandpass', 0, null, 900); tone(700, 0.08, 'sine', 0.03, 1400); },
    crateBreak() { for (let i = 0; i < 4; i++) { noise(0.07, 0.14, 1400 - i * 200, 'bandpass', i * 0.06); tone(180 - i * 20, 0.08, 'triangle', 0.06, null, i * 0.06); } },
    splat() { for (let i = 0; i < 5; i++) noise(0.08, 0.08, 1200 + i * 300, 'bandpass', i * 0.05); },
    sparkle() { [2093, 2637, 3136].forEach((f, i) => tone(f, 0.08, 'sine', 0.03, null, i * 0.04)); },
  };
  // Background ambience: city hum and far-off horns, birds in the houses area, wind in the desert.
  const AMB = { src: null, filt: null, gain: null, t: 0 };
  function ambienceStart() {
    if (!A.ctx || AMB.src) return;
    AMB.src = A.ctx.createBufferSource(); AMB.src.buffer = A.noise; AMB.src.loop = true;
    AMB.filt = A.ctx.createBiquadFilter(); AMB.filt.type = 'lowpass'; AMB.filt.frequency.value = 400;
    AMB.gain = A.ctx.createGain(); AMB.gain.gain.value = 0.0;
    AMB.src.connect(AMB.filt); AMB.filt.connect(AMB.gain); AMB.gain.connect(A.sfx); AMB.src.start();
  }
  function ambienceUpdate(dt, zone, playing) {
    if (!A.ctx || !AMB.src) return;
    const t = A.ctx.currentTime;
    const target = !playing ? 0.0 : zone.desert ? 0.06 + 0.04 * Math.sin(t * 0.4) : zone.houses ? 0.02 : 0.045;
    AMB.gain.gain.setTargetAtTime(target, t, 0.5);
    AMB.filt.type = zone.desert ? 'bandpass' : 'lowpass';
    AMB.filt.frequency.setTargetAtTime(zone.desert ? 500 + 300 * Math.sin(t * 0.3) : 380, t, 0.5);
    if (!playing) return;
    AMB.t -= dt;
    if (AMB.t <= 0) {
      AMB.t = rand(2.5, 6);
      if (zone.houses || zone.id === 'isb') { const f = rand(2500, 3800); for (let i = 0; i < 3; i++) tone(f + i * 120, 0.07, 'sine', 0.025, f * 1.25, i * 0.11); }
      else if (!zone.desert) { const f = rand(380, 520); tone(f, 0.18, 'square', 0.012); tone(f * 1.26, 0.18, 'square', 0.01, null, 0.2); }
      else tone(rand(180, 240), 0.5, 'sine', 0.008);
    }
  }

  // Music: a light dhol-and-harmonium groove in a raga-like scale.
  const MUS = { on: false, step: 0, next: 0, timer: null, bar: 0 };
  const SCALE = [0, 1, 4, 5, 7, 8, 11, 12, 13, 16]; // Bhairav-like
  let phrase = [];
  function newPhrase() {
    phrase = [];
    let n = ri(2, 5);
    for (let i = 0; i < 16; i++) {
      if (Math.random() < 0.55) { n = clamp(n + ri(-2, 2), 0, SCALE.length - 1); phrase.push(n); } else phrase.push(-1);
    }
  }
  function musicTick() {
    if (!A.ctx || !MUS.on) return;
    const spb = 60 / 116 / 4; // sixteenth notes
    while (MUS.next < A.ctx.currentTime + 0.12) {
      const st = MUS.step % 16, t = MUS.next - A.ctx.currentTime;
      // dhol: low "dha" and sharp "tak"
      if (st === 0 || st === 6 || st === 10) tone(95, 0.22, 'sine', 0.32, 48, t, A.mus);
      if (st === 4 || st === 12) noise(0.09, 0.22, 2600, 'bandpass', t, A.mus);
      if (st % 2 === 1) noise(0.03, 0.06, 6000, 'highpass', t, A.mus);
      if (st === 14) tone(140, 0.12, 'sine', 0.18, 70, t, A.mus);
      // harmonium melody
      const n = phrase[st];
      if (n >= 0 && MUS.bar % 4 !== 3) {
        const f = 220 * Math.pow(2, SCALE[n] / 12);
        tone(f, spb * 1.8, 'sawtooth', 0.035, null, t, A.mus);
        tone(f * 2, spb * 1.6, 'square', 0.012, null, t, A.mus);
      }
      if (st === 0) { tone(110, spb * 15, 'triangle', 0.05, null, t, A.mus); tone(165, spb * 15, 'triangle', 0.03, null, t, A.mus); }
      MUS.step++; MUS.next += spb;
      if (MUS.step % 16 === 0) { MUS.bar++; if (MUS.bar % 4 === 0) newPhrase(); }
    }
  }
  function musicStart() { if (!A.ctx) return; if (!MUS.on) { MUS.on = true; MUS.next = A.ctx.currentTime + 0.05; newPhrase(); MUS.timer = setInterval(musicTick, 30); } }
  function musicStop() { MUS.on = false; clearInterval(MUS.timer); }

  // ================= renderer and scene =================
  let renderer, scene, camera, hemi, sun, world, ground, skyRing, sky, sunSprite, stars, skyKites = [], envRT = null, clouds = null, refl = null;
  let oc = G.LOOK === 'rain' ? 1 : 0, wetAll = 0, brk = 0.5; // overcast amount, total wetness, sun breaking through
  const isTouch = matchMedia('(pointer: coarse)').matches;
  if (!profile.quality || !['ultra', 'high', 'medium', 'low'].includes(profile.quality)) profile.quality = isTouch ? 'medium' : 'high';
  const Q = () => profile.quality;
  const HI = () => Q() === 'high' || Q() === 'ultra';
  if (profile.multi === null || profile.multi === undefined) profile.multi = !isTouch;
  const MP = () => !!profile.multi;
  if (profile.look !== 'sun') profile.look = 'rain';
  G.LOOK = profile.look; // 'rain' = overcast after rain, 'sun' = clear sky
  let renderScale = 1; // lowered automatically when the device struggles
  function basePR() { return Q() === 'ultra' ? Math.min(devicePixelRatio * 1.25, 3) : Q() === 'high' ? Math.min(devicePixelRatio, 2) : Q() === 'medium' ? Math.min(devicePixelRatio, 1.25) : Math.min(devicePixelRatio, 0.9); }
  let composer = null, finalPass = null;
  function applyPR() {
    const pr = Math.max(0.5, basePR() * renderScale);
    renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight);
    if (composer) { composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight); }
    if (refl) refl.getRenderTarget().setSize(Math.round(innerWidth * pr * 0.5), Math.round(innerHeight * pr * 0.5));
    if (dust) for (const f of [dust, spark]) f.mat.uniforms.uH.value = renderer.domElement.height / 2;
  }
  function setupPost() {
    if (!HI() || !T.EffectComposer || !T.UnrealBloomPass) return;
    try {
      const size = renderer.getDrawingBufferSize(new T.Vector2());
      const rt = renderer.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget
        ? new T.WebGLMultisampleRenderTarget(size.x, size.y, { format: T.RGBAFormat })
        : new T.WebGLRenderTarget(size.x, size.y, { format: T.RGBAFormat });
      composer = new T.EffectComposer(renderer, rt);
      composer.addPass(new T.RenderPass(scene, camera));
      composer.addPass(new T.UnrealBloomPass(new T.Vector2(innerWidth / 2, innerHeight / 2), 0.28, 0.45, 0.86));
      finalPass = new T.ShaderPass({
        uniforms: { tDiffuse: { value: null }, uBlur: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform sampler2D tDiffuse; uniform float uBlur; varying vec2 vUv;',
          'vec3 toSRGB(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }',
          'void main(){',
          '  vec2 d = vUv - 0.5; float r = length(d);',
          '  vec3 c = texture2D(tDiffuse, vUv).rgb;',
          '  float amt = uBlur * smoothstep(0.22, 0.75, r);',
          '  if (amt > 0.002) { vec3 acc = c; for (int i = 1; i < 6; i++) acc += texture2D(tDiffuse, vUv - d * amt * float(i) * 0.018).rgb; c = acc / 6.0; }',
          '  gl_FragColor = vec4(toSRGB(c), 1.0);',
          '}'].join('\n'),
      });
      composer.addPass(finalPass);
      composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight);
    } catch (e) { composer = null; }
  }
  function setupRenderer() {
    renderer = new T.WebGLRenderer({ antialias: Q() !== 'low', powerPreference: 'high-performance' });
    applyPR();
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = Q() !== 'low';
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    $('stage').appendChild(renderer.domElement);
    scene = new T.Scene();
    scene.background = new T.Color(0x9fd3f0);
    scene.fog = new T.Fog(0xcfdde6, 45, 190);
    camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 700);
    hemi = new T.HemisphereLight(0xdfeeff, 0x8a7a60, 0.55);
    scene.add(hemi);
    sun = new T.DirectionalLight(0xfff1d6, 1.6);
    sun.position.set(40, 80, 25);
    if (Q() !== 'low') {
      sun.castShadow = true;
      const ms = Q() === 'ultra' ? 4096 : Q() === 'high' ? 2048 : 1024;
      sun.shadow.mapSize.set(ms, ms);
      const c = sun.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 1; c.far = 220;
      sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    }
    scene.add(sun); scene.add(sun.target);
    ground = new T.Mesh(new T.PlaneGeometry(1600, 1600), G.mat({ color: 0x9e8f78, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true;
    scene.add(ground);
    // physically based sky with a moving sun
    if (T.Sky) {
      sky = new T.Sky(); sky.scale.setScalar(600); sky.renderOrder = -2;
      const u = sky.material.uniforms;
      u.turbidity.value = 7; u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.82;
      scene.add(sky);
    }
    // a moving cloud layer for the overcast look
    clouds = new T.Mesh(new T.SphereGeometry(380, 40, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), new T.MeshBasicMaterial({ map: cloudTexture(), transparent: true, side: T.BackSide, fog: false, depthWrite: false, opacity: 0 }));
    clouds.renderOrder = -1.5; clouds.position.y = -12;
    scene.add(clouds);
    const skyTex = G.TEX.sky; skyTex.repeat.set(3, 1);
    skyRing = new T.Mesh(new T.CylinderGeometry(430, 430, 150, 48, 1, true), new T.MeshBasicMaterial({ map: skyTex, transparent: true, side: T.BackSide, fog: false, depthWrite: false, color: 0xffffff, opacity: 0.9 }));
    skyRing.position.y = 40; skyRing.renderOrder = -1;
    scene.add(skyRing);
    // moon (and the sun disc when there is no sky shader)
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,245,1)'); g.addColorStop(0.22, 'rgba(240,240,255,0.95)'); g.addColorStop(0.3, 'rgba(220,225,255,0.25)'); g.addColorStop(1, 'rgba(200,210,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    sunSprite = new T.Sprite(new T.SpriteMaterial({ map: G.tex(c), fog: false, depthWrite: false }));
    sunSprite.scale.set(60, 60, 1);
    scene.add(sunSprite);
    const sp = [];
    for (let i = 0; i < 700; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2 + 0.12; sp.push(Math.cos(a) * Math.cos(e) * 400, Math.sin(e) * 400, Math.sin(a) * Math.cos(e) * 400); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    scene.add(stars);
    // kites flying over the city
    for (let i = 0; i < 7; i++) {
      const kc = document.createElement('canvas'); kc.width = kc.height = 64;
      const kx = kc.getContext('2d'); kx.fillStyle = pick(['#ff4fa3', '#ffd400', '#00b8d4', '#7c4dff', '#ff5722', '#43a047']);
      kx.beginPath(); kx.moveTo(32, 2); kx.lineTo(60, 28); kx.lineTo(32, 62); kx.lineTo(4, 28); kx.fill();
      kx.strokeStyle = 'rgba(0,0,0,0.3)'; kx.beginPath(); kx.moveTo(32, 2); kx.lineTo(32, 62); kx.moveTo(4, 28); kx.lineTo(60, 28); kx.stroke();
      const s = new T.Sprite(new T.SpriteMaterial({ map: G.tex(kc), fog: false }));
      s.scale.set(4, 4, 1);
      s.userData = { a: Math.random() * 6.28, r: rand(60, 140), h: rand(28, 55), sp: rand(0.05, 0.15) };
      scene.add(s); skyKites.push(s);
    }
    world = new G.World(scene);
    addEventListener('resize', () => { applyPR(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  }
  // soft cloud cover made from layered noise; it wraps around without a seam
  function cloudTexture() {
    const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
    const oct = [[6, 3, 0.48], [12, 6, 0.26], [24, 12, 0.14], [48, 24, 0.08], [96, 48, 0.04]];
    const grids = oct.map(([gx, gy]) => { const g = new Float32Array(gx * gy); for (let i = 0; i < g.length; i++) g[i] = Math.random(); return g; });
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      let v = 0;
      for (let o = 0; o < oct.length; o++) {
        const gx = oct[o][0], gy = oct[o][1], g = grids[o];
        const fx = i / W * gx, fy = j / H * gy, x0 = Math.floor(fx), y0 = Math.floor(fy);
        let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        const X0 = x0 % gx, X1 = (x0 + 1) % gx, Y0 = y0 % gy, Y1 = (y0 + 1) % gy;
        const a0 = g[Y0 * gx + X0] + (g[Y0 * gx + X1] - g[Y0 * gx + X0]) * tx, a1 = g[Y1 * gx + X0] + (g[Y1 * gx + X1] - g[Y1 * gx + X0]) * tx;
        v += (a0 + (a1 - a0) * ty) * oct[o][2];
      }
      const horizon = j / H; // 0 top, 1 horizon: thicker cover low in the sky
      const cov = clamp((v - 0.42 + horizon * 0.18) / 0.22, 0, 1);
      const k = (j * W + i) * 4, shade = clamp(1.02 - 0.55 * cov * v - 0.1 * horizon, 0, 1);
      d[k] = 255 * shade; d[k + 1] = 255 * shade * 1.0; d[k + 2] = 255 * Math.min(1, shade * 1.04); d[k + 3] = 255 * cov;
    }
    x.putImageData(img, 0, 0);
    const t = G.tex(c); t.wrapS = T.RepeatWrapping; t.repeat.set(2, 1);
    return t;
  }

  // ===== light bounce: capture the real street around the runner into a light probe and a reflection map =====
  const GI = { cube: null, cam: null, pm: null, probe: null, rt: null, step: 0, t: 0, capF: 1, on: false };
  function setupGI() {
    if (!HI() || !G.PBR || !T.LightProbeGenerator || !T.CubeCamera) return;
    try {
      GI.cube = new T.WebGLCubeRenderTarget(Q() === 'ultra' ? 192 : 128, { format: T.RGBAFormat, generateMipmaps: false, minFilter: T.LinearFilter });
      GI.cam = new T.CubeCamera(0.3, 260, GI.cube);
      GI.pm = new T.PMREMGenerator(renderer);
      GI.probe = new T.LightProbe(); GI.probe.intensity = 0; scene.add(GI.probe);
    } catch (e) { GI.cube = null; }
  }
  function requestGI(delay) { if (GI.cube) { GI.step = 1; GI.t = delay || 0; } }
  function updateGI(dt, all) {
    if (!GI.cube || !GI.step) return;
    if ((GI.t -= dt) > 0) return;
    try {
      do {
        if (GI.step === 1) {
          const hidden = [P && P.root, rain, refl, dizzy, dust && dust.pts, spark && spark.pts, goat && goat.root].filter((o) => o && o.visible);
          for (const o of hidden) o.visible = false;
          const pi = GI.probe.intensity; GI.probe.intensity = 0;
          if (P) GI.cam.position.set(P.root.position.x, 2.4, P.root.position.z); else GI.cam.position.copy(camera.position);
          if (sky) sky.position.copy(GI.cam.position);
          const sa = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
          const rt = renderer.getRenderTarget();
          GI.cam.update(renderer, scene);
          renderer.setRenderTarget(rt);
          renderer.shadowMap.autoUpdate = sa;
          GI.probe.intensity = pi;
          for (const o of hidden) o.visible = true;
          GI.step = 2;
        } else if (GI.step === 2) {
          const rt = GI.pm.fromCubemap(GI.cube.texture);
          if (GI.rt) GI.rt.dispose();
          GI.rt = rt; scene.environment = rt.texture;
          GI.step = 3;
        } else if (GI.step === 3) {
          const p = T.LightProbeGenerator.fromCubeRenderTarget(renderer, GI.cube);
          GI.probe.sh.copy(p.sh);
          GI.capF = Math.max(0.08, dayF); GI.on = true; GI.step = 0;
        }
      } while (all && GI.step);
    } catch (e) { GI.step = 0; console.warn("GI", e && e.message); }
  }

  // ===== Ultra: a true mirror image of the street in the wet road (planar reflection) =====
  function setupReflector() {
    if (Q() !== 'ultra' || !T.Reflector) return;
    try {
      const pr = renderer.getPixelRatio();
      const shader = {
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uWet: { value: 0 }, uFar: { value: 70 }, uOut: { value: 0 }, uSky: { value: 1 } },
        vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; varying float vD;\n' +
          'void main(){ vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }',
        fragmentShader: [
          'uniform sampler2D tDiffuse; uniform float uWet; uniform float uFar; uniform float uOut; uniform float uSky; varying vec4 vUv; varying vec3 vW; varying float vD;',
          'float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }',
          'vec3 s2l(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }',
          'vec3 l2s(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }',
          'void main(){',
          '  vec2 p = vW.xz;',
          '  float m = vn(p * 0.32) * 0.55 + vn(p * 1.05) * 0.3 + vn(p * 3.6) * 0.15;',
          '  float pud = smoothstep(0.64 - uWet * 0.2, 0.69 - uWet * 0.18, m);',
          '  float film = (0.12 + 0.2 * vn(p * 2.3)) * uWet;',
          '  float a = max(pud * uWet * 0.92, film);',
          '  vec2 dd = (vec2(vn(p * 7.0), vn(p * 7.0 + 9.1)) - 0.5) * 0.02 * (1.0 - pud);',
          '  vec4 uv = vUv; uv.xy += dd * uv.w;',
          '  vec3 c = s2l(texture2DProj(tDiffuse, uv).rgb) * (0.55 + 0.35 * pud) * uSky;',
          '  float fade = 1.0 - smoothstep(uFar * 0.45, uFar, vD);',
          '  gl_FragColor = vec4(uOut > 0.5 ? l2s(c) : c, a * fade);',
          '}'].join('\n'),
      };
      refl = new T.Reflector(new T.PlaneGeometry(G.ROADW || 8, 110), { shader, clipBias: 0.003, textureWidth: Math.round(innerWidth * pr * 0.5), textureHeight: Math.round(innerHeight * pr * 0.5) });
      refl.rotation.x = -Math.PI / 2;
      refl.material.transparent = true; refl.material.depthWrite = false;
      refl.renderOrder = 2; refl.frustumCulled = false;
    } catch (e) { refl = null; }
  }
  const _rl = new T.Vector3();
  function updateReflector() {
    if (!refl) return;
    const show = wetAll > 0.08 && !!world.cur && !!P;
    refl.visible = show;
    if (!show) { if (refl.parent) refl.parent.remove(refl); return; }
    const g = world.cur.group;
    if (refl.parent !== g) g.add(refl);
    g.updateMatrixWorld();
    g.worldToLocal(_rl.copy(P.root.position));
    refl.position.set(0, 0.02, _rl.z - 45);
    refl.material.uniforms.uWet.value = wetAll;
    refl.material.uniforms.uOut.value = composer ? 0 : 1;
    refl.material.uniforms.uSky.value = 0.25 + 0.75 * dayF;
  }

  // Reflections: render the sky once into an environment map so paint, glass and coins shine.
  function buildEnvironment() {
    if (!G.PBR || !sky) return;
    try {
      const pm = new T.PMREMGenerator(renderer);
      const es = new T.Scene();
      const s2 = new T.Sky(); s2.scale.setScalar(100);
      const u = s2.material.uniforms;
      for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) u[k].value = sky.material.uniforms[k].value;
      u.sunPosition.value.set(0.4, 0.55, -0.6).normalize();
      es.add(s2);
      const gnd = new T.Mesh(new T.PlaneGeometry(300, 300), new T.MeshBasicMaterial({ color: 0x6f6658 }));
      gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2; es.add(gnd);
      envRT = pm.fromScene(es, 0.02);
      scene.environment = envRT.texture;
      pm.dispose();
    } catch (e) { /* reflections are optional */ }
  }

  // ================= runner model =================
  let P = null; // player parts
  function lam(c) { const m = G.mat({ color: c, roughness: 0.7 }); m.color.convertSRGBToLinear(); return m; }
  function box(w, h, d, mat, x, y, z) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; return m; }
  function makePlayer(ci) {
    const ch = G.CHARS[ci ?? profile.char] || G.CHARS[0];
    const person = G.buildPerson(ch.spec);
    const root = person.root;
    const helmet = new T.Mesh(new T.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), G.mat({ color: 0x1e88e5, roughness: 0.25, metalness: 0.3 }));
    helmet.position.y = 0.035; helmet.scale.set(1, 1.05, 1.05); helmet.visible = false; person.head.add(helmet);
    // patang (kite) for the flying power-up
    const kite = new T.Group();
    const kg = new T.BufferGeometry();
    kg.setAttribute('position', new T.Float32BufferAttribute([0, 1.2, 0, -0.9, 0, 0, 0, -1.2, 0, 0, 1.2, 0, 0, -1.2, 0, 0.9, 0, 0], 3));
    kg.computeVertexNormals();
    const km = new T.Mesh(kg, new T.MeshBasicMaterial({ color: 0xff4fa3, side: T.DoubleSide }));
    const km2 = new T.Mesh(new T.PlaneGeometry(0.35, 0.5), new T.MeshBasicMaterial({ color: 0xffd400, side: T.DoubleSide }));
    km2.position.y = -1.35;
    kite.add(km, km2);
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute([0, -1.2, 0, 0, -4.4, 1.5], 3));
    kite.add(new T.Line(sg, new T.LineBasicMaterial({ color: 0xffffff })));
    kite.position.set(0, 5.6, -1.5); kite.visible = false;
    root.add(kite);
    // soft contact shadow under the feet
    const shc = document.createElement('canvas'); shc.width = shc.height = 64;
    const sx = shc.getContext('2d'); const gr = sx.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64);
    const shadow = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(shc), transparent: true, depthWrite: false, opacity: Q() === 'low' ? 1 : 0.55 }));
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);
    if (P) { scene.remove(P.root); scene.remove(P.shadow); }
    scene.add(root);
    P = { person, root, body: person.body, helmet, kite, shadow, ph: 0, stepPh: 0 };
  }

  // ================= the goat that chases you =================
  let goat = null;
  function makeGoat() {
    const w = lam(0xf3efe6), dark = lam(0x3a2f28);
    const root = new T.Group();
    root.add(box(0.55, 0.55, 1.1, w, 0, 0.85, 0));
    const head = new T.Group(); head.position.set(0, 1.15, -0.6); root.add(head);
    head.add(box(0.32, 0.34, 0.45, w, 0, 0, -0.12));
    for (const s of [-1, 1]) {
      const h = box(0.07, 0.36, 0.07, dark, s * 0.1, 0.27, 0.05); h.rotation.x = 0.5; head.add(h);
      const e = box(0.2, 0.06, 0.1, w, s * 0.22, 0.05, 0); head.add(e);
    }
    head.add(box(0.08, 0.18, 0.08, lam(0xd8d0c0), 0, -0.24, -0.25));
    head.add(box(0.05, 0.05, 0.02, lam(0x111111), -0.1, 0.06, -0.35)); head.add(box(0.05, 0.05, 0.02, lam(0x111111), 0.1, 0.06, -0.35));
    // a festive garland
    const gar = new T.Mesh(new T.TorusGeometry(0.28, 0.05, 6, 14), lam(0xff7a00)); gar.position.set(0, 1.0, -0.5); gar.rotation.x = 1.2; root.add(gar);
    const legs = [];
    for (const sx of [-0.18, 0.18]) for (const sz of [-0.4, 0.4]) { const l = new T.Group(); l.position.set(sx, 0.6, sz); l.add(box(0.11, 0.6, 0.11, w, 0, -0.3, 0)); root.add(l); legs.push(l); }
    root.add(box(0.08, 0.2, 0.08, w, 0, 1.1, 0.55));
    root.visible = false;
    scene.add(root);
    goat = { root, legs, head, gap: 6, ph: 0 };
  }

  // ================= game state =================
  let state = 'loading';
  let run = null;
  let cycle = 0.92; // time of day (0 = noon, 0.5 = midnight)
  const cam = { pos: new T.Vector3(0, 5, 10), look: new T.Vector3(), yaw: 0, shake: 0 };
  const turnOffset = new T.Vector3();
  let menuT = 0;

  function newRun() {
    profile.prog = profile.prog.map((p, i) => (RUN_KEYS.includes(MISSIONS[profile.active[i]][1]) ? 0 : p));
    const st = world.reset();
    run = {
      s: 9, x: 0, lane: 1, prevLane: 1, prevX: 0, y: 0, vy: 0, slideT: 0, speed: 17 * (CFG().speed || 1), t: 0, turbo: 0, turboT: 0, turbos: 0, djumps: 0, dj: false,
      coins: 0, score: 0, dist: 0, jumps: 0, turns: 0, zones: new Set([st.zone.id]), stumbleT: 0, invT: 0,
      power: { magnet: 0, kite: 0, helmet: 0, double: 0, chappal: 0 }, pendingTurn: null, revives: 0, dieT: 0, grounded: true, cleanupAt: -1,
    };
    turnOffset.set(0, 0, 0);
    cam.yaw = st.angle;
    for (const b of phys) scene.remove(b.o);
    phys.length = 0;
    if (dizzy) dizzy.visible = false;
    makePlayer();
    goat.gap = 3; goat.root.visible = true;
    cycle = 0.92;
    showToast(st.zone.name + ' · ' + st.zone.city, st.zone.ur);
    mEvent('w_' + st.zone.world, 1, true);
    if (G.LIVE) G.LIVE.runStart(st.zone);
    if (G.ADS) G.ADS.gameplayStart();
  }

  // ================= input =================
  function steer(dir) {
    if (state !== 'play') return;
    const st = world.cur, k = dir < 0 ? 'L' : 'R';
    if (st.opts[k] && !run.pendingTurn && run.s > st.L - 26 && run.s < st.L + 5.8) {
      if (run.s >= st.L) doTurn(k); else { run.pendingTurn = k; flashArrow(k); }
      return;
    }
    const nl = clamp(run.lane + dir, 0, 2);
    if (nl !== run.lane) { run.prevLane = run.lane; run.lane = nl; sfx.lane(); }
    else { cam.shake = 0.15; }
  }
  function jump() {
    if (state !== 'play' || run.power.kite > 0) return;
    if (run.y < 0.05 && run.vy <= 0.01) {
      run.vy = run.power.chappal > 0 ? 20 : 14; run.slideT = 0; run.jumps++; run.dj = false;
      mEvent('jump'); mEvent('jumpRun', run.jumps, true); sfx.jump();
    } else if (!run.dj && run.y > 0.35) {
      // double jump: one extra hop in the air
      run.dj = true; run.vy = Math.max(run.vy, 0) + (run.power.chappal > 0 ? 15 : 11.5); run.djumps++;
      mEvent('djump'); mEvent('djumpRun', run.djumps, true); sfx.jump();
      if (spark) spark.emit(P.root.position.x, P.root.position.y + 0.3, P.root.position.z, { n: 10, color: 0x9ee7ff, speed: 3, up: 0.5, size: 0.3, life: 0.4, alpha: 1, grav: 2, grow: -0.2, jitter: 0.3 });
    }
  }
  // Turbo: fills up as you collect coins; then a few seconds of super speed that smashes through things
  function turbo() {
    if (state !== 'play' || run.turbo < 1 || run.turboT > 0) return;
    run.turbo = 0; run.turboT = 3.2; run.turbos++;
    mEvent('turbo'); mEvent('turboRun', run.turbos, true);
    sfx.power(); cam.shake = 0.35;
    showToast('TURBO!', 'ٹربو', true);
  }
  function slide() {
    if (state !== 'play' || run.power.kite > 0) return;
    if (run.y > 0.05) run.vy = -26; // drop fast
    if (run.slideT <= 0) { mEvent('slide'); sfx.slide(); }
    run.slideT = 0.75;
  }
  addEventListener('keydown', (e) => {
    const k = e.key;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') steer(-1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') steer(1);
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') jump();
    else if (k === 'ArrowDown' || k === 's' || k === 'S') slide();
    else if (k === 'Shift' || k === 'e' || k === 'E' || k === 'f' || k === 'F') turbo();
    else if (k === 'p' || k === 'P' || k === 'Escape') { if (state === 'play') pause(); else if (state === 'paused') resume(); }
    else if (k === 'Enter' && (state === 'menu' || state === 'over') && !document.querySelector('.panel.show')) startGame();
  });
  let tStart = null;
  const stageEl = () => $('stage');
  addEventListener('touchstart', (e) => {
    if (e.target.closest('button, .panel, .menu')) return;
    const t = e.changedTouches[0]; tStart = { x: t.clientX, y: t.clientY, used: false };
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (!tStart || tStart.used) return;
    if (state === 'play') e.preventDefault();
    const t = e.changedTouches[0], dx = t.clientX - tStart.x, dy = t.clientY - tStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    tStart.used = true;
    if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 1 : -1); else if (dy < 0) jump(); else slide();
  }, { passive: false });
  addEventListener('touchend', () => { tStart = null; });
  addEventListener('touchcancel', () => { tStart = null; });
  // mouse drag works like a swipe on a laptop trackpad
  let mStart = null;
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.target.closest('button, .panel, .menu')) return; mStart = { x: e.clientX, y: e.clientY, used: false }; });
  addEventListener('pointermove', (e) => {
    if (!mStart || mStart.used) return;
    const dx = e.clientX - mStart.x, dy = e.clientY - mStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
    mStart.used = true;
    if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 1 : -1); else if (dy < 0) jump(); else slide();
  });
  addEventListener('pointerup', () => { mStart = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });

  // ================= turning into another street =================
  const _a = new T.Vector3(), _b = new T.Vector3();
  function doTurn(k) {
    const st = world.cur;
    world.makeBranches(st);
    const b = st.branches[k];
    if (!b) return;
    st.toWorld(run.s, run.x, 0, _a);
    run.s -= st.L;
    b.toWorld(run.s, run.x, 0, _b);
    turnOffset.add(_a.sub(_b));
    world.cur = b;
    b.ensureChunks(120, 45);
    run.pendingTurn = null;
    run.cleanupAt = 26;
    if (k !== 'S') { run.turns++; mEvent('turn'); mEvent('turnRun', run.turns, true); sfx.turn(); }
    if (b.zone !== st.zone || k !== 'S') showToast(b.zone.name + ' · ' + b.zone.city, b.zone.ur);
    run.zones.add(b.zone.id); mEvent('zones', run.zones.size, true); mEvent('w_' + b.zone.world, 1, true);
    hideArrows();
    requestGI(0.5);
  }

  // ================= power-ups =================
  function activate(kind) {
    run.power[kind] = dur(kind);
    mEvent('power'); sfx.power();
    showToast(G.POWER[kind].name, G.POWER[kind].ur, true);
    if (kind === 'kite') { mEvent('kite'); run.vy = 0; run.slideT = 0; skyCoins(); }
    if (kind === 'helmet') P.helmet.visible = true;
  }
  function skyCoins() {
    const st = world.cur;
    const list = [];
    let lane = run.lane;
    const end = Math.min(st.L - 12, run.s + run.speed * dur('kite'));
    for (let s = run.s + 18; s < end; s += 2.4) {
      if (Math.random() < 0.06) lane = clamp(lane + pick([-1, 1]), 0, 2);
      list.push({ s, x: (lane - 1) * G.LANE, y: 7.6, taken: false, ph: Math.random() * 6 });
    }
    if (!list.length) return;
    list.forEach((c, k) => { c.k = k; });
    const m = new T.InstancedMesh(G.coinGeo, G.M.coin, list.length);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    st.group.add(m);
    st.sky = st.sky || [];
    st.sky.push({ coinMesh: m, coins: list });
  }

  // ================= missions =================
  function mEvent(key, amount, absolute) {
    profile.active.forEach((mi, i) => {
      const m = MISSIONS[mi];
      if (!m || m[1] !== key) return;
      profile.prog[i] = absolute ? Math.max(profile.prog[i], amount) : profile.prog[i] + (amount || 1);
      if (profile.prog[i] >= m[2]) completeMission(i);
    });
  }
  function completeMission(i) {
    const m = MISSIONS[profile.active[i]];
    profile.missionsDone++;
    profile.coins += 100;
    let n = profile.next % MISSIONS.length;
    while (profile.active.includes(n)) n = (n + 1) % MISSIONS.length;
    profile.active[i] = n;
    profile.next = n + 1;
    profile.prog[i] = 0;
    // a new "in one run" mission starts from what this run already did
    if (run) {
      const k = MISSIONS[n][1];
      const now = { coinsRun: run.coins, distRun: run.dist, scoreRun: run.score, zones: run.zones.size, jumpRun: run.jumps, turnRun: run.turns }[k];
      if (now !== undefined) profile.prog[i] = now;
    }
    save();
    sfx.mission();
    showToast('Mission done: ' + m[0], 'Score multiplier is now x' + mult() + ' · +100 coins', true, 'mission');
  }

  // ================= particles (dust, sand, sparkles) =================
  class FX {
    constructor(n, additive) {
      this.n = n; this.i = 0;
      const g = new T.BufferGeometry();
      this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.al = new Float32Array(n); this.sz = new Float32Array(n);
      this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.grav = new Float32Array(n); this.grow = new Float32Array(n); this.a0 = new Float32Array(n);
      g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('acol', new T.BufferAttribute(this.col, 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('aal', new T.BufferAttribute(this.al, 1).setUsage(T.DynamicDrawUsage));
      g.setAttribute('asz', new T.BufferAttribute(this.sz, 1).setUsage(T.DynamicDrawUsage));
      this.g = g;
      this.mat = new T.ShaderMaterial({
        uniforms: { uH: { value: innerHeight / 2 }, uLin: { value: 0 } },
        vertexShader: 'attribute vec3 acol; attribute float aal; attribute float asz; uniform float uH; varying vec3 vC; varying float vA;' +
          'void main(){ vC = acol; vA = aal; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = asz * projectionMatrix[1][1] * uH / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uLin; varying vec3 vC; varying float vA;' +
          'void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d) * vA; if (a < 0.01) discard; vec3 c = uLin > 0.5 ? pow(vC, vec3(2.2)) : vC; gl_FragColor = vec4(c, a); }',
        transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending,
      });
      this.pts = new T.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5;
      scene.add(this.pts);
    }
    emit(x, y, z, o) {
      const c = new T.Color(o.color ?? 0xffffff);
      for (let k = 0; k < (o.n || 1); k++) {
        const i = this.i; this.i = (this.i + 1) % this.n;
        const sp = o.speed ?? 1, a = Math.random() * Math.PI * 2, e = Math.random() * (o.spread ?? 1);
        this.pos[i * 3] = x + rand(-1, 1) * (o.jitter || 0.1); this.pos[i * 3 + 1] = y + Math.random() * (o.jitterY || 0.05); this.pos[i * 3 + 2] = z + rand(-1, 1) * (o.jitter || 0.1);
        this.v[i * 3] = Math.cos(a) * sp * e + (o.vx || 0); this.v[i * 3 + 1] = (o.up ?? 1) * (0.5 + Math.random() * 0.5); this.v[i * 3 + 2] = Math.sin(a) * sp * e + (o.vz || 0);
        this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b;
        this.max[i] = this.life[i] = (o.life || 0.6) * (0.7 + Math.random() * 0.6);
        this.a0[i] = o.alpha ?? 0.5; this.sz[i] = (o.size || 0.4) * (0.7 + Math.random() * 0.6); this.grav[i] = o.grav ?? 6; this.grow[i] = o.grow ?? 1;
      }
    }
    update(dt) {
      for (let i = 0; i < this.n; i++) {
        if (this.life[i] <= 0) { this.al[i] = 0; continue; }
        this.life[i] -= dt;
        const k = i * 3;
        this.v[k + 1] -= this.grav[i] * dt;
        const drag = Math.exp(-dt * 2.2);
        this.v[k] *= drag; this.v[k + 2] *= drag;
        if (this.windy) { this.v[k] += WIND.x * WIND.str * 3 * dt; this.v[k + 2] += WIND.z * WIND.str * 3 * dt; }
        this.pos[k] += this.v[k] * dt; this.pos[k + 1] += this.v[k + 1] * dt; this.pos[k + 2] += this.v[k + 2] * dt;
        if (this.pos[k + 1] < 0.02) { this.pos[k + 1] = 0.02; this.v[k + 1] *= -0.3; }
        const t = Math.max(0, this.life[i] / this.max[i]);
        this.al[i] = this.a0[i] * Math.min(1, t * 2.5) * (t > 0.85 ? (1 - t) / 0.15 : 1);
        this.sz[i] += this.grow[i] * dt * 0.5;
      }
      this.g.attributes.position.needsUpdate = true; this.g.attributes.aal.needsUpdate = true; this.g.attributes.asz.needsUpdate = true; this.g.attributes.acol.needsUpdate = true;
    }
  }
  let dust = null, spark = null, dizzy = null;
  function setupFX() {
    dust = new FX(320, false);
    spark = new FX(140, true);
    G.FX = { dust: (x, y, z, o) => dust.emit(x, y, z, o), spark: (x, y, z, o) => spark.emit(x, y, z, o) };
    // cartoon stars that circle after a tumble
    dizzy = new T.Group();
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'); x.fillStyle = '#ffe14d'; x.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 12 : 30; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    x.fill();
    const sm = new T.SpriteMaterial({ map: G.tex(c), depthWrite: false });
    for (let i = 0; i < 4; i++) { const s = new T.Sprite(sm); const a = (i / 4) * Math.PI * 2; s.position.set(Math.cos(a) * 0.45, 0.1 * (i % 2), Math.sin(a) * 0.45); s.scale.setScalar(0.28); dizzy.add(s); }
    dizzy.visible = false;
    scene.add(dizzy);
  }
  const dustCol = () => (world.cur && world.cur.zone.desert ? 0xd8b67c : 0xb3a796);

  // ================= simple physics for things that get knocked =================
  const phys = [];
  const LIGHT = Object.assign({ barrier: 1, cart: 1, charpai: 1, sandbags: 1, banner: 1, bike: 1 }, G.LIGHT_X || {});
  let fruitGeo = null, fruitMats = null;
  const _fw = new T.Vector3();
  function streetForward(st, out) { return out.set(st.dir.x, 0, st.dir.y); }
  function knock(ob, power) {
    if (!ob.mesh || ob.knocked) return;
    if (ob.t === 'crates' && MP()) { breakCrates(ob, power * 0.7); return; }
    const st = world.cur;
    streetForward(st, _fw);
    ob.knocked = true;
    const m = ob.mesh;
    if (m.userData.blob) m.userData.blob.visible = false;
    scene.attach(m);
    const light = !!LIGHT[ob.t] || ob.t === 'crates';
    const p = light ? power : power * (MP() ? 0.4 : 0.15);
    const side = rand(-1, 1);
    phys.push({
      o: m, t: 0, light, life: light ? 5 : 3,
      v: new T.Vector3(_fw.x * p + st.right.x * side * p * 0.3, light ? p * 0.45 : 0, _fw.z * p + st.right.y * side * p * 0.3),
      w: new T.Vector3(light ? rand(-6, 6) : rand(-0.4, 0.4) * (MP() ? 2.5 : 1), light ? rand(-4, 4) : rand(-0.3, 0.3) * (MP() ? 3 : 1), light ? rand(-6, 6) : rand(-0.5, 0.5) * (MP() ? 2 : 1)),
      rest: m.position.y, yaw: MP() && !light ? rand(-1.2, 1.2) : 0,
    });
    if (ob.t === 'cart') scatterFruit(m.position);
    if (dust) dust.emit(m.position.x, 0.3, m.position.z, { n: 14, color: dustCol(), speed: 3, size: 0.9, life: 0.9, alpha: 0.45, grav: -0.4, grow: 2.5, jitter: 0.8 });
    sfx.clang(light);
  }
  function scatterFruit(at) {
    if (!fruitGeo) { fruitGeo = new T.SphereGeometry(0.13, 8, 6); fruitMats = [0xff8f00, 0xffd000, 0xc62828, 0x7cb342].map((c) => { const m = G.mat({ color: c, roughness: 0.45 }); m.color.convertSRGBToLinear(); return m; }); }
    for (let k = 0; k < 18; k++) {
      const f = new T.Mesh(fruitGeo, pick(fruitMats)); f.castShadow = true;
      f.position.set(at.x + rand(-0.5, 0.5), 0.9 + rand(0, 0.3), at.z + rand(-0.6, 0.6));
      scene.add(f);
      phys.push({ o: f, t: 0, light: true, life: 4, own: true, v: new T.Vector3(rand(-4, 4), rand(3, 7), rand(-4, 4)), w: new T.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)), r: 0.13 });
    }
    sfx.splat();
  }
  function updatePhys(dt) {
    for (let i = phys.length - 1; i >= 0; i--) {
      const b = phys[i];
      b.t += dt;
      const o = b.o;
      if (b.light) {
        b.v.y -= 24 * dt;
        o.position.addScaledVector(b.v, dt);
        o.rotation.x += b.w.x * dt; o.rotation.y += b.w.y * dt; o.rotation.z += b.w.z * dt;
        const floor = b.r || 0;
        if (o.position.y < floor) {
          o.position.y = floor;
          if (Math.abs(b.v.y) > 1.5) { b.v.y *= -0.38; b.v.x *= 0.65; b.v.z *= 0.65; b.w.multiplyScalar(0.6); }
          else { b.v.set(b.v.x * 0.9, 0, b.v.z * 0.9); b.w.multiplyScalar(0.85); }
        }
      } else {
        // heavy vehicles just shove forward a little and rock on their springs
        o.position.addScaledVector(b.v, dt); b.v.multiplyScalar(Math.exp(-dt * 3));
        const k = Math.exp(-b.t * 2.5) * Math.sin(b.t * 14);
        o.rotation.z = b.w.z * k; o.rotation.x = b.w.x * k;
        if (b.yaw) { o.rotation.y += b.yaw * dt * Math.exp(-b.t * 2); }
      }
      if (b.t > b.life) {
        scene.remove(o);
        phys.splice(i, 1);
      }
    }
  }

  // ================= multiphysics: wind, rain, splashes =================
  const WIND = { x: 1, z: 0, str: 0.4, t: 0 };
  let rain = null, wet = 0, raining = false, weatherT = 35, rainSnd = null;
  function setupRain() {
    const n = 900, pos = new Float32Array(n * 6);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
    rain = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xc4d2e0, transparent: true, opacity: 0, depthWrite: false }));
    rain.frustumCulled = false; rain.visible = false;
    rain.userData = { n, drops: Array.from({ length: n }, () => ({ x: 0, y: -1, z: 0 })) };
    scene.add(rain);
  }
  function updateWeather(dt) {
    const zone = world.cur ? world.cur.zone : G.ZONES[0];
    WIND.t += dt;
    WIND.str = 0.35 + 0.3 * Math.sin(WIND.t * 0.13) + 0.25 * Math.max(0, Math.sin(WIND.t * 0.9) * Math.sin(WIND.t * 0.37)) + (zone.desert ? 0.4 : 0) + wet * 0.3;
    const a = WIND.t * 0.03; WIND.x = Math.cos(a); WIND.z = Math.sin(a);
    if (state === 'play' && MP() && !zone.desert) {
      weatherT -= dt;
      if (weatherT <= 0) { raining = !raining; weatherT = raining ? rand(25, 40) : rand(40, 75); if (raining) showToast('Rain is coming', 'بارش', true); }
    } else if (!MP() || zone.desert) raining = false;
    wet += ((raining ? 1 : 0) - wet) * Math.min(1, dt * 0.35);
    if (!rain) return;
    rain.visible = wet > 0.02;
    rain.material.opacity = wet * 0.5;
    if (rain.visible) {
      const ud = rain.userData, p = rain.geometry.attributes.position.array, cx = camera.position.x, cz = camera.position.z;
      const vx = WIND.x * WIND.str * 4, vz = WIND.z * WIND.str * 4;
      for (let i = 0; i < ud.n; i++) {
        const d = ud.drops[i];
        d.y -= 28 * dt; d.x += vx * dt; d.z += vz * dt;
        if (d.y < 0 || Math.abs(d.x - cx) > 30 || Math.abs(d.z - cz) > 30) { d.x = cx + rand(-28, 28); d.z = cz + rand(-28, 28); d.y = rand(2, 22); }
        const k = i * 6;
        p[k] = d.x; p[k + 1] = d.y; p[k + 2] = d.z;
        p[k + 3] = d.x - vx * 0.03; p[k + 4] = d.y + 0.75; p[k + 5] = d.z - vz * 0.03;
      }
      rain.geometry.attributes.position.needsUpdate = true;
      // little splashes on the road around the runner
      if (dust && wet > 0.3 && P) for (let k = 0; k < 3; k++) dust.emit(P.root.position.x + rand(-12, 12), 0.03, P.root.position.z + rand(-12, 12), { n: 1, color: 0xdfe8f0, speed: 0.6, up: 1.6, size: 0.12, life: 0.3, alpha: 0.55 * wet, grav: 10, grow: 0.2, jitter: 0.1 });
    }
    // rain sound
    if (A.ctx && !rainSnd && wet > 0.02) {
      const s = A.ctx.createBufferSource(); s.buffer = A.noise; s.loop = true;
      const f = A.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800;
      const g = A.ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(A.sfx); s.start();
      rainSnd = g;
    }
    if (rainSnd) rainSnd.gain.setTargetAtTime(state === 'play' ? wet * 0.1 : 0, A.ctx.currentTime, 0.4);
  }
  function splashCheck() {
    // stepping into a puddle throws up water
    const cs = world.cur, r = run;
    if (!cs.puddles || !dust) return;
    for (const pd of cs.puddles) {
      if (Math.abs(pd.s - r.s) < pd.r && Math.abs(pd.x - r.x) < pd.r) {
        dust.emit(P.root.position.x, 0.05, P.root.position.z, { n: 12, color: 0xdbe6f0, speed: 2.2, up: 3.2, size: 0.16, life: 0.5, alpha: 0.75, grav: 12, grow: 0.3, jitter: 0.25 });
        sfx.splash();
        return;
      }
    }
  }
  // a stack of crates comes apart into separate boxes
  const crateMats = {};
  function breakCrates(ob, power) {
    const st = world.cur; streetForward(st, _fw);
    const tpl = G.tpl.crates[0];
    ob.mesh.updateMatrixWorld(true);
    for (const [x, y, z, s, c] of tpl.pieces) {
      const m = new T.Mesh(new T.BoxGeometry(s, s, s), crateMats[c] || (crateMats[c] = (() => { const mm = G.mat({ color: c, roughness: 0.8 }); mm.color.convertSRGBToLinear(); return mm; })()));
      m.castShadow = true;
      m.position.set(x, y, z).applyMatrix4(ob.mesh.matrixWorld);
      scene.add(m);
      phys.push({ o: m, t: 0, light: true, life: 6, own: true, r: s / 2, v: new T.Vector3(_fw.x * power * rand(0.5, 1.1) + rand(-2, 2), rand(2, 6) + y * 2, _fw.z * power * rand(0.5, 1.1) + rand(-2, 2)), w: new T.Vector3(rand(-5, 5), rand(-5, 5), rand(-5, 5)) });
    }
    const wp = new T.Vector3().setFromMatrixPosition(ob.mesh.matrixWorld);
    ob.mesh.parent.remove(ob.mesh);
    ob.knocked = true;
    sfx.clang(true); sfx.crateBreak();
    if (dust) dust.emit(wp.x, 0.6, wp.z, { n: 16, color: 0x9a7a52, speed: 3, size: 0.25, life: 0.8, alpha: 0.8, grav: 9, grow: 0, jitter: 0.6 });
  }
  function spillCoins(at) {
    for (let k = 0; k < 10; k++) {
      const c = new T.Mesh(G.coinGeo, G.M.coin); c.castShadow = true;
      c.position.set(at.x, 1, at.z); scene.add(c);
      phys.push({ o: c, t: 0, light: true, life: 3, own: true, r: 0.05, v: new T.Vector3(rand(-3, 3), rand(4, 8), rand(-3, 3)), w: new T.Vector3(rand(-12, 12), rand(-12, 12), 0) });
    }
  }

  // ================= hits =================
  function stumble() {
    sfx.bump(); cam.shake = 0.5;
    if (run.stumbleT > 0) { die('goat'); return; }
    run.stumbleT = 6; run.speed *= 0.85; run.wob = 1;
    goat.gap = 4; goat.root.visible = true; sfx.bleat();
  }
  function crash(ob) {
    if (run.power.helmet > 0) {
      run.power.helmet = 0; P.helmet.visible = false; run.invT = 1.5;
      ob.alive = false; knock(ob, 13);
      sfx.bump(); cam.shake = 0.6;
      showToast('Helmet saved you!', 'ہیلمٹ نے بچا لیا', true);
      return;
    }
    knock(ob, 6);
    if (MP()) spillCoins(P.root.position);
    die('crash');
  }
  // The runner tumbles like a rag doll: thrown back, spins, bounces, then lies still with
  // cartoon stars (no injuries, it is a children's game).
  function die(why) {
    sfx.crash(); cam.shake = 1;
    state = 'dying'; run.dieT = 0; run.why = why;
    goat.root.visible = true;
    const st = world.cur; streetForward(st, _fw);
    const back = why === 'goat' ? 0.4 : -1, sp = run.speed;
    run.rag = {
      p: P.root.position.clone(), lie: why === 'goat' ? -1 : 1,
      v: new T.Vector3(_fw.x * sp * 0.22 * back, why === 'goat' ? 2.5 : 4.5 + run.y * 0.3, _fw.z * sp * 0.22 * back),
      spin: why === 'goat' ? -5 : 7, settled: false,
      j: P.person.legs.concat(P.person.arms).map(() => ({ a: rand(-0.5, 0.5), w: rand(-9, 9) })),
    };
    P.root.visible = true;
    if (dust) dust.emit(run.rag.p.x, 0.4, run.rag.p.z, { n: 18, color: dustCol(), speed: 3.5, size: 1, life: 1, alpha: 0.5, grav: -0.3, grow: 2.2, jitter: 0.5 });
    setTimeout(() => sfx.bleat(), 500);
  }
  function finishRun() {
    state = 'over';
    const earned = run.coins;
    profile.coins += earned;
    profile.runs++;
    const newBest = run.score > profile.best;
    if (newBest) profile.best = Math.floor(run.score);
    save();
    $('ovScore').textContent = fmt(run.score);
    $('ovBest').textContent = fmt(profile.best);
    $('ovCoins').textContent = '+' + fmt(earned);
    $('ovDist').textContent = fmt(run.dist) + ' m';
    $('ovNew').hidden = !newBest;
    $('ovWhy').textContent = run.why === 'goat' ? 'The bakra caught you!' : run.why === 'wall' ? 'Oops! Turn left or right at the wall.' : 'Oops! You bumped into traffic.';
    const cost = 250 * Math.pow(2, run.revives);
    $('btnRevive').textContent = 'Keep running · ' + fmt(cost) + ' coins';
    $('btnRevive').disabled = profile.coins < cost || run.revives >= 3;
    const adsOn = G.ADS && G.ADS.ready;
    $('btnAdRevive').hidden = !(adsOn && CFG().rewardedRevive && run.revives < 3 && !run.adRevived);
    $('btnAdDouble').hidden = !(adsOn && CFG().rewardedDouble && earned > 0);
    $('btnAdDouble').textContent = '▶ Watch an ad · double your coins (+' + fmt(earned) + ')';
    run.earned = earned;
    if (G.LIVE) G.LIVE.runEnd(run);
    if (G.ADS) G.ADS.gameplayStop();
    showPanel(null); $('over').classList.add('show');
    $('hud').classList.remove('show');
    renderMissions();
  }
  function revive(free) {
    const cost = 250 * Math.pow(2, run.revives);
    if (!free && profile.coins < cost) return;
    if (free) run.adRevived = true; else profile.coins -= cost;
    run.coins = 0; run.revives++;
    if (G.ADS) G.ADS.gameplayStart();
    save();
    // clear what is right ahead
    for (const ob of world.cur.obstacles) if (ob.s > run.s - 3 && ob.s < run.s + 40) { ob.alive = false; if (ob.mesh) ob.mesh.visible = false; }
    if (!world.cur.opts.S && run.s > world.cur.L - 2) { run.pendingTurn = world.cur.opts.L ? 'L' : 'R'; doTurn(run.pendingTurn); }
    run.invT = 3; run.stumbleT = 0; run.y = 0; run.vy = 0; run.vx = 0; run.speed = Math.max(17, run.speed * 0.9); run.rag = null; dizzy.visible = false;
    state = 'play';
    $('over').classList.remove('show'); $('hud').classList.add('show');
    P.body.rotation.set(0, 0, 0);
  }

  // ================= main update =================
  const GRAV = 45;
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(1, 1, 1), _e = new T.Euler(), _zero = new T.Vector3(0, 0, 0);
  let time = 0;
  function update(dt) {
    time += dt;
    if (state === 'play') updatePlay(dt);
    else if (state === 'dying') updateDying(dt);
    else if (state === 'menu') updateMenu(dt);
    if (run && (state === 'play' || state === 'dying' || state === 'over' || state === 'paused')) { animatePlayer(dt); updateCoinsAndPickups(dt); }
    updatePhys(dt);
    updateWeather(dt);
    if (dust) {
      // wind-blown sand drifting across the desert road
      if (state === 'play' && world.cur.zone.desert && Math.random() < 0.7) {
        const st = world.cur; st.toWorld(run.s + rand(4, 30), rand(-9, 9), 0.1, _p);
        dust.emit(_p.x, _p.y, _p.z, { n: 1, color: 0xe2c48e, speed: 0.3, up: 0.2, vx: st.right.x * 3.5, vz: st.right.y * 3.5, size: 0.5, life: 2, alpha: 0.22, grav: -0.05, grow: 1.5, jitter: 2 });
      }
      dust.windy = MP();
      dust.update(dt); spark.update(dt);
    }
    updateSky(dt);
    updateCamera(dt);
  }

  function updatePlay(dt) {
    const st = world.cur, r = run;
    r.t += dt;
    const sk = CFG().speed || 1;
    r.speed = Math.min(36 * sk, r.speed + dt * 0.16 * sk);
    if (r.t < 1) r.speed = Math.max(r.speed, 17 * sk);
    r.turboT = Math.max(0, r.turboT - dt);
    const ds = r.speed * dt * (r.turboT > 0 ? 1.45 : 1);
    r.prevX = r.x;
    r.s += ds; r.dist += ds; world.distance += ds;
    r.score += ds * mult() * 0.5 * (r.turboT > 0 ? 2 : 1);
    if (r.turboT > 0 && spark && Math.random() < 0.8) spark.emit(P.root.position.x + rand(-0.3, 0.3), P.root.position.y + rand(0.2, 1.4), P.root.position.z, { n: 1, color: 0x7fe8ff, speed: 1, up: 0.3, size: 0.25, life: 0.35, alpha: 1, grav: 0, grow: -0.3, jitter: 0.2 });
    cycle = (cycle + dt / 160) % 1;
    for (const k in r.power) {
      if (r.power[k] > 0) {
        r.power[k] -= dt;
        if (r.power[k] <= 0) { r.power[k] = 0; if (k === 'kite') r.invT = Math.max(r.invT, 1.2); if (k === 'helmet') P.helmet.visible = false; }
      }
    }
    r.invT = Math.max(0, r.invT - dt);
    r.stumbleT = Math.max(0, r.stumbleT - dt);
    // sideways
    // sideways movement is a stiff spring, so the runner carries momentum and leans into it
    {
      const tx = (r.lane - 1) * G.LANE;
      let left = dt;
      r.vx = r.vx || 0;
      while (left > 0) { const h = Math.min(left, 1 / 120); r.vx += (340 * (tx - r.x) - 33 * r.vx) * h; r.x += r.vx * h; left -= h; }
    }
    // up and down
    if (r.power.kite > 0) { r.y += (7 - r.y) * Math.min(1, dt * 3); r.vy = 0; }
    else {
      const was = r.y;
      r.vy -= GRAV * dt; r.y += r.vy * dt;
      if (r.y <= 0) {
        if (was > 0.3) {
          sfx.land(); r.landT = 0.22; cam.dip = Math.min(0.5, -r.vy * 0.025);
          if (dust) dust.emit(P.root.position.x, 0.05, P.root.position.z, { n: 12, color: dustCol(), speed: 2.6, up: 0.6, size: 0.55, life: 0.7, alpha: 0.4, grav: -0.2, grow: 2 });
        }
        r.y = 0; r.vy = 0; r.dj = false;
      }
    }
    r.slideT -= dt;
    r.landT = Math.max(0, (r.landT || 0) - dt);
    // junctions
    if (r.s > st.L - 175) world.makeBranches(st);
    if (r.s >= st.L) {
      if (r.pendingTurn) doTurn(r.pendingTurn);
      else if (st.opts.S) doTurn('S');
      else if (r.s >= st.L + 5.6) {
        if (r.power.kite > 0 || r.invT > 0) doTurn(st.opts.L ? 'L' : 'R');
        else { run.why = 'wall'; crashWall(); return; }
      }
    }
    const cs = world.cur;
    if (r.cleanupAt > 0 && r.s > r.cleanupAt) { world.cleanup([cs]); r.cleanupAt = -1; }
    cs.ensureChunks(r.s + 200, r.s + 45);
    const behind = Math.floor((r.s - 30) / 40) - 1;
    for (let i = 0; i <= behind; i++) if (cs.chunks[i] && !cs.chunks[i].gone) cs.disposeChunk(i);
    // traffic
    cs.updateTraffic(dt, r.s, r.speed, (ob) => { mEvent('dodge'); if (ob && ob.train) mEvent('train'); }, { multi: MP(), lane: r.lane });
    for (const ob of cs.traffic) {
      if (!ob.honked && ob.alive && ob.lane === r.lane && ob.s - r.s < 34 && ob.s > r.s) { ob.honked = true; ob.t === 'pickup' ? sfx.truckHorn() : sfx.horn(); }
    }
    // collisions
    const ph = r.slideT > 0 ? 0.8 : 1.75, y0 = r.y, y1 = r.y + ph;
    for (const ob of cs.obstacles) {
      if (!ob.alive || ob.s > r.s + 2 || ob.s + ob.len < r.s - 2) continue;
      const so = r.s + 0.35 > ob.s && r.s - 0.35 < ob.s + ob.len;
      const xo = Math.abs(r.x - ob.x) < ob.hw + 0.38;
      const yo = y0 < ob.yt && y1 > ob.yb;
      if (!(so && xo && yo)) continue;
      if (r.turboT > 0) { if (!ob.knocked && !ob.train && ob.len < 7.5) { ob.alive = false; knock(ob, 24); } continue; }
      if (r.invT > 0 || r.power.kite > 0) continue;
      const wasX = Math.abs(r.prevX - ob.x) < ob.hw + 0.38;
      if (!wasX) { r.lane = r.prevLane; r.x = r.prevX; r.vx = -(r.vx || 0) * 0.6; stumble(); }
      else { crash(ob); }
      if (state !== 'play') return;
      break;
    }
    // anything in your own lane that is already behind you is hidden, so the camera never clips into it
    for (const ob of cs.obstacles) {
      if (ob.mesh && ob.mesh.visible && ob.kind === 'block' && ob.s + ob.len < r.s - 1.5 && ob.s + ob.len > r.s - 12 && Math.abs(ob.x - r.x) < ob.hw + 1.2) ob.mesh.visible = false;
    }
    // pickups
    for (const p of cs.pickups) {
      if (p.taken || !p.obj) continue;
      if (Math.abs(p.s - r.s) < 1.3 && Math.abs(p.x - r.x) < 1.2 && r.y < 3.5) { p.taken = true; p.obj.visible = false; activate(p.kind); }
    }
    // missions that track the whole run
    mEvent('distRun', r.dist, true); mEvent('scoreRun', r.score, true);
    // turn hints
    const inWin = r.s > st.L - 34 && r.s < st.L + 4 && world.cur === st;
    if (inWin) showArrows(st.opts, !st.opts.S); else hideArrows();
    updateHUD();
  }
  function crashWall() {
    if (run.power.helmet > 0) { run.power.helmet = 0; P.helmet.visible = false; doTurn(world.cur.opts.L ? 'L' : 'R'); sfx.bump(); return; }
    die('wall');
  }
  function updateDying(dt) {
    run.dieT += dt;
    goat.gap = Math.max(1.2, goat.gap - dt * 8);
    const g = run.rag;
    if (g) {
      g.v.y -= 25 * dt;
      g.p.addScaledVector(g.v, dt);
      if (!g.settled) P.body.rotation.x += g.spin * dt;
      if (g.p.y < 0) {
        g.p.y = 0;
        if (Math.abs(g.v.y) > 2.5) {
          g.v.y *= -0.35; g.v.x *= 0.55; g.v.z *= 0.55; g.spin *= 0.45;
          sfx.land(); cam.shake = Math.max(cam.shake, 0.35);
          if (dust) dust.emit(g.p.x, 0.1, g.p.z, { n: 10, color: dustCol(), speed: 2.5, size: 0.8, life: 0.8, alpha: 0.45, grav: -0.3, grow: 2 });
        } else { g.v.set(g.v.x * 0.8, 0, g.v.z * 0.8); g.settled = true; }
      }
      if (g.settled) {
        // come to rest lying down
        const target = (Math.PI / 2 - 0.08) * g.lie;
        let r = P.body.rotation.x % (Math.PI * 2);
        if (r > Math.PI) r -= Math.PI * 2; if (r < -Math.PI) r += Math.PI * 2;
        P.body.rotation.x = r + (target - r) * Math.min(1, dt * 8);
      }
      // floppy arms and legs settle into a limp pose
      const parts = [P.person.legs[0].thigh, P.person.legs[1].thigh, P.person.arms[0].up, P.person.arms[1].up];
      g.j.forEach((jt, k) => {
        const rest = k < 2 ? 0.15 * (k ? -1 : 1) : 1.3;
        jt.w += (-(jt.a - rest) * (MP() ? 22 : 40) - jt.w * (MP() ? 2.5 : 4)) * dt; jt.a += jt.w * dt;
        if (parts[k]) parts[k].rotation.x = jt.a;
      });
      if (MP()) {
        const k2 = Math.exp(-run.dieT * 2);
        P.person.legs.forEach((l, i) => { l.shin.rotation.x = -0.4 - Math.abs(Math.sin(run.dieT * 11 + i)) * 0.9 * k2; });
        P.person.arms.forEach((a, i) => { a.fore.rotation.x = 0.4 + Math.sin(run.dieT * 9 + i * 2) * 0.8 * k2; a.up.rotation.z = (i ? 1 : -1) * (0.5 + 0.4 * k2); });
        P.person.head.rotation.z = Math.sin(run.dieT * 7) * 0.3 * k2;
      }
      dizzy.visible = g.settled;
    }
    if (run.dieT > 2.2) finishRun();
  }
  function updateMenu(dt) {
    menuT += dt;
    cycle = (cycle + dt / 160) % 1;
  }

  function animatePlayer(dt) {
    const r = run, st = world.cur;
    turnOffset.multiplyScalar(Math.exp(-dt * 7));
    if (r.rag && (state === 'dying' || state === 'over')) P.root.position.copy(r.rag.p);
    else { st.toWorld(r.s, r.x, r.y, _p); P.root.position.copy(_p).add(turnOffset); }
    if (dizzy.visible) { P.person.head.getWorldPosition(dizzy.position); dizzy.position.y += 0.3; dizzy.rotation.y += dt * 4; }
    // turn the body to face along the street
    let dy = st.angle - P.root.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    P.root.rotation.y += dy * Math.min(1, dt * 12);
    const pp = P.person;
    r.wob = Math.max(0, (r.wob || 0) - dt * 1.2);
    if (state === 'play') P.body.rotation.z = clamp(-(r.vx || 0) * 0.03, -0.32, 0.32) + (MP() ? Math.sin(time * 16) * 0.22 * r.wob : 0);
    if (state === 'dying') {
      /* rag doll handled in updateDying */
    } else if (state === 'play') {
      const flying = r.power.kite > 0;
      if (r.slideT > 0 && !flying) {
        P.body.rotation.x += (1.15 - P.body.rotation.x) * Math.min(1, dt * 20);
        G.posePerson(pp, 'slide');
      } else if (flying) {
        P.body.rotation.x += (0 - P.body.rotation.x) * Math.min(1, dt * 10);
        P.ph += dt * 3;
        G.posePerson(pp, 'fly', P.ph);
      } else if (r.y > 0.05) {
        P.body.rotation.x += (0 - P.body.rotation.x) * Math.min(1, dt * 15);
        G.posePerson(pp, 'jump');
      } else {
        P.body.rotation.x += (0 - P.body.rotation.x) * Math.min(1, dt * 15);
        const before = Math.sin(P.ph);
        P.ph += dt * r.speed * 0.5 * Math.sqrt(1.75 / pp.h);
        if (Math.sign(Math.sin(P.ph)) !== Math.sign(before)) {
          sfx.step();
          if (MP()) splashCheck();
          if (dust) dust.emit(P.root.position.x, 0.05, P.root.position.z, { n: world.cur.zone.desert ? 4 : 2, color: dustCol(), speed: 0.8, size: 0.35, life: 0.6, alpha: world.cur.zone.desert ? 0.45 : 0.28, grav: -0.5, grow: 1.4 });
        }
        G.posePerson(pp, 'run', P.ph);
        // knees soak up the landing for a moment
        if (r.landT > 0) {
          const k = r.landT / 0.22;
          pp.legs[0].thigh.rotation.x += 0.9 * k; pp.legs[1].thigh.rotation.x += 0.9 * k;
          pp.legs[0].shin.rotation.x -= 1.4 * k; pp.legs[1].shin.rotation.x -= 1.4 * k;
          pp.torso.rotation.x -= 0.3 * k; P.body.position.y -= 0.16 * k;
        }
      }
      // cloth: the kameez hem and dupatta lag behind and flutter in the wind of running
      const cl = r.cloth || (r.cloth = { a: 0, w: 0 });
      const air = r.y > 0.05 || flying;
      const gust = MP() ? 1 + WIND.str * 1.5 : 1;
      const tgt = (air ? -0.35 : clamp(r.speed * 0.012, 0, 0.4)) + Math.sin(time * 13) * 0.04 * gust * Math.min(1, r.speed / 20);
      cl.w += ((tgt - cl.a) * 70 - cl.w * 7) * dt; cl.a += cl.w * dt;
      if (pp.skirt) { pp.skirt.rotation.x = r.slideT > 0 ? 0.5 : cl.a; pp.skirt.scale.x = 1 + Math.abs(cl.w) * 0.01; }
      if (pp.scarf) { pp.scarf.rotation.x = 0.5 + cl.a * 1.5 + Math.sin(time * 17) * 0.1 * gust; pp.scarf.rotation.z = Math.sin(time * 9) * 0.12 * gust; }
      if (r.slideT > 0 && dust && Math.random() < 0.6) dust.emit(P.root.position.x, 0.05, P.root.position.z, { n: 1, color: dustCol(), speed: 1.2, size: 0.5, life: 0.7, alpha: 0.35, grav: -0.3, grow: 1.6 });
      P.kite.visible = flying;
      if (flying) { P.kite.rotation.z = Math.sin(time * 2) * 0.25; P.kite.position.x = Math.sin(time * 1.3) * 0.6; }
      // blink while protected
      P.root.visible = r.invT > 0 ? Math.floor(time * 12) % 2 === 0 : true;
    }
    P.shadow.position.set(P.root.position.x, 0.03, P.root.position.z);
    const sc = clamp(1 - r.y / 9, 0.3, 1);
    P.shadow.scale.set(sc, sc, sc);
    // goat
    if (goat.root.visible) {
      if (state === 'play') {
        if (r.t < 3) goat.gap = lerp(3, 14, r.t / 3);
        else if (r.stumbleT > 0) goat.gap += (3.2 - goat.gap) * Math.min(1, dt * 3);
        else goat.gap += dt * 8;
        if (goat.gap > 30) goat.root.visible = false;
      }
      const gs = r.s - goat.gap;
      st.toWorld(gs, r.x * 0.8, 0, _p);
      goat.root.position.copy(_p).add(turnOffset);
      goat.root.rotation.y = P.root.rotation.y;
      goat.ph += dt * 16;
      goat.legs.forEach((l, i) => { l.rotation.x = Math.sin(goat.ph + (i % 2 ? 0 : Math.PI)) * 0.8; });
      goat.root.position.y = Math.abs(Math.sin(goat.ph)) * 0.15;
    }
  }

  function updateCoinsAndPickups(dt) {
    const r = run, cur = world.cur;
    coinComboT -= dt; if (coinComboT < 0) coinCombo = 0;
    const magnet = r.power.magnet > 0 && state === 'play';
    for (const st of world.streets) {
      if (st.disposed) continue;
      const sets = st.sky ? st.chunks.concat(st.sky) : st.chunks;
      for (const c of sets) {
        if (!c || c.gone || !c.coinMesh) continue;
        const live = st === cur && state === 'play';
        for (const coin of c.coins) {
          if (coin.taken) { if (!coin.hid) { coin.hid = true; _m.makeScale(0, 0, 0); c.coinMesh.setMatrixAt(coin.k ?? c.coins.indexOf(coin), _m); } continue; }
          if (live && Math.abs(coin.s - r.s) < 20) {
            if (magnet && coin.s > r.s - 1 && coin.s < r.s + 17) coin.att = true;
            if (coin.att) {
              const k = Math.min(1, dt * 12);
              coin.x += (r.x - coin.x) * k; coin.y += (r.y + 0.9 - coin.y) * k; coin.s += (r.s - coin.s) * k;
            }
            if (Math.abs(coin.s - r.s) < 0.95 && Math.abs(coin.x - r.x) < 0.95 && Math.abs(coin.y - (r.y + 0.9)) < 1.4) {
              coin.taken = true;
              r.coins += (r.power.double > 0 ? 2 : 1) * (CFG().coinMult || 1);
              r.turbo = Math.min(1, r.turbo + 0.022 * (CFG().turboRate || 1));
              r.score += 5 * mult();
              coinCombo++; coinComboT = 0.35; sfx.coin();
              if (spark) { st.toWorld(coin.s, coin.x, coin.y, _p); spark.emit(_p.x, _p.y, _p.z, { n: 6, color: 0xffe066, speed: 2.5, up: 2, size: 0.28, life: 0.45, alpha: 1, grav: 4, grow: -0.3, jitter: 0.15 }); }
              mEvent('coins', r.power.double > 0 ? 2 : 1); mEvent('coinsRun', r.coins, true);
              continue;
            }
          }
          _e.set(0, time * 3.5 + coin.ph, 0); _q.setFromEuler(_e);
          _p.set(coin.x, coin.y + Math.sin(time * 3 + coin.ph) * 0.06, -coin.s);
          _m.compose(_p, _q, _s);
          c.coinMesh.setMatrixAt(coin.k ?? c.coins.indexOf(coin), _m);
        }
        c.coinMesh.instanceMatrix.needsUpdate = true;
      }
      for (const p of st.pickups) {
        if (p.taken || !p.obj) continue;
        p.obj.position.y = 1.3 + Math.sin(time * 3 + p.s) * 0.18;
        p.ring.rotation.y = time * 2;
      }
    }
    // sky coins need indices
  }

  // ================= sky and light =================
  const C = (h) => new T.Color(h);
  const SKY = { day: C(0x9fd3f0), dusk: C(0xf3a65e), night: C(0x0b1433) };
  const _col = new T.Color(), _col2 = new T.Color();
  const _sunDir = new T.Vector3();
  let envMats = null, dayF = 1, skyT = 0;
  function followSun(p) {
    sun.position.set(p.x + _sunDir.x * 90, Math.max(8, _sunDir.y * 90), p.z + _sunDir.z * 90);
    sun.target.position.set(p.x, 0, p.z);
  }
  function updateSky(dt) {
    // sun path: high at noon (cycle 0), below the horizon at midnight (cycle 0.5)
    const ang = cycle * Math.PI * 2;
    _sunDir.set(Math.sin(ang) * 0.75, Math.cos(ang), -0.45).normalize();
    const f = clamp(_sunDir.y * 2.6 + 0.35, 0, 1); // 1 day, 0 night
    dayF = f; skyT += dt;
    const dusk = clamp(1 - Math.abs(_sunDir.y - 0.08) * 5, 0, 1);
    if (f > 0.5) _col.copy(SKY.dusk).lerp(SKY.day, (f - 0.5) * 2); else _col.copy(SKY.night).lerp(SKY.dusk, f * 2);
    const zone = world.cur ? world.cur.zone : G.ZONES[0];
    // overcast after rain (not in the desert), with the sun now and then breaking through the clouds
    oc += ((G.LOOK === 'rain' && !zone.desert ? 1 : 0) - oc) * Math.min(1, dt * 0.4);
    const bT = clamp(0.45 + 0.5 * Math.sin(skyT * 0.09) + 0.3 * Math.sin(skyT * 0.31 + 1.7), 0, 1);
    brk += (bT - brk) * Math.min(1, dt * 0.6);
    wetAll = Math.max(wet, oc * 0.72);
    if (oc > 0.01) _col.lerp(_col2.setRGB(0.62, 0.66, 0.7).multiplyScalar(0.2 + 0.8 * f), oc * (0.75 - 0.35 * brk));
    // fog matches the hazy horizon
    _col2.setHex(0xbfd3e2).lerp(C(zone.haze), 0.4 * (1 - oc)).lerp(C(0xa9b4bd), oc * 0.6).lerp(C(0xf0b27a), dusk * 0.5).multiplyScalar(0.15 + 0.85 * f);
    if (f < 0.35) _col2.lerp(C(0x0e1630), 1 - f / 0.35);
    scene.background.copy(_col);
    scene.fog.color.copy(_col2).convertSRGBToLinear();
    const far = Q() === 'ultra' ? 240 : Q() === 'high' ? 200 : Q() === 'medium' ? 170 : 140;
    scene.fog.far = far; scene.fog.near = far * 0.2;
    if (sky) {
      sky.visible = true;
      sky.material.uniforms.sunPosition.value.copy(_sunDir);
      sky.position.copy(camera.position);
      sky.material.uniforms.rayleigh.value = zone.desert ? 1.2 : 2.2;
      sky.material.uniforms.turbidity.value = (zone.desert ? 7 : zone.id === 'lahore' || zone.id === 'pindi' ? 5 : 3.5) + wet * 12 + oc * (7 - 4 * brk);
    }
    if (clouds) {
      clouds.position.x = camera.position.x; clouds.position.z = camera.position.z;
      clouds.material.map.offset.x += dt * 0.0016 * (0.5 + WIND.str);
      clouds.material.opacity = oc * (0.97 - 0.3 * brk);
      clouds.visible = clouds.material.opacity > 0.01;
      const lit = (0.18 + 0.82 * f) * (0.85 + 0.25 * brk);
      clouds.material.color.setRGB(lit, lit, lit * 1.03).lerp(_col2.setHex(0xffc48a), clamp(1 - Math.abs(_sunDir.y - 0.12) * 4, 0, 1) * 0.5);
    }
    renderer.toneMappingExposure = 0.5 + 0.45 * f;
    hemi.intensity = (0.1 + 0.32 * f) * (1 + oc * 0.2) * (GI.on ? 0.45 : 1);
    if (GI.probe) GI.probe.intensity = GI.on ? 0.62 * clamp(f / GI.capF, 0, 1.3) : 0;
    sun.intensity = (0.05 + 2.3 * clamp(_sunDir.y * 3, 0, 1)) * (1 - oc * (0.78 - 0.72 * brk * brk));
    sun.color.setHSL(0.08, 0.5, 0.62 + 0.3 * clamp(_sunDir.y * 2, 0, 1));
    const night = 1 - f;
    G.M.plaster.emissiveIntensity = G.M.brick.emissiveIntensity = G.M.glass.emissiveIntensity = night * 0.9;
    G.M.sign.emissiveIntensity = night * 0.85;
    G.M.glow.color.setScalar(0.55 + night * 1.2);
    G.M.halo.opacity = clamp(night * 1.4 - 0.25, 0, 0.9);
    if (!envMats) { envMats = []; for (const k in G.M) { const m = G.M[k]; if (m.isMeshStandardMaterial) envMats.push([m, m.envMapIntensity]); } }
    const envDay = GI.on ? clamp(f / GI.capF, 0.02, 1.3) * 1.25 : 0.12 + 0.88 * f;
    for (const [m, base] of envMats) m.envMapIntensity = base * envDay * (m === G.M.road ? 1 + 2.2 * wetAll : m === G.M.puddle ? 1 + 0.4 * wetAll : 1);
    if (G.M.road.roughness !== undefined) G.M.road.roughness = 0.93 - 0.6 * wetAll;
    renderer.toneMappingExposure *= (1 - 0.28 * wet) * (1 - oc * 0.06);
    scene.fog.far *= 1 - 0.3 * wet - 0.12 * oc; scene.fog.near *= 1 - 0.5 * wet;
    skyRing.material.color.setRGB(0.35 + 0.5 * f, 0.38 + 0.5 * f, 0.45 + 0.45 * f);
    skyRing.material.opacity = sky ? 0.55 : 0.9;
    stars.material.opacity = clamp(night * 1.3 - 0.35, 0, 1);
    ground.material.color.set(zone.ground).convertSRGBToLinear();
    // follow the camera
    skyRing.position.x = camera.position.x; skyRing.position.z = camera.position.z;
    stars.position.set(camera.position.x, 0, camera.position.z);
    ground.position.x = camera.position.x; ground.position.z = camera.position.z;
    // moon opposite the sun
    sunSprite.position.set(camera.position.x - _sunDir.x * 300, -_sunDir.y * 300 + 20, camera.position.z - _sunDir.z * 300);
    sunSprite.visible = _sunDir.y < 0.1;
    for (const k of skyKites) {
      const u = k.userData; u.a += dt * u.sp;
      k.position.set(camera.position.x + Math.cos(u.a) * u.r, u.h + Math.sin(u.a * 3) * 3, camera.position.z + Math.sin(u.a) * u.r);
      k.visible = f > 0.4 && !zone.desert && !zone.noKites;
    }
    if (G.onSky) G.onSky({ night, f, zone, scene, renderer, hemi });
    if (P && run) followSun(P.root.position);
  }

  function updateCamera(dt) {
    let target, yawT, back = 7.4, up = 4.3, ahead = 10;
    if (P) { back = 4.3 + P.person.h * 0.9; up = 1.75 + P.person.h; }
    if (state === 'menu' || state === 'loading') {
      const st = world.cur;
      if (!st) return;
      st.toWorld(9, 0, 0, _p);
      const a = st.angle + Math.sin(menuT * 0.25) * 0.7 + Math.PI * 0.15;
      const wide = camera.aspect > 1.15, dist = wide ? 3.6 : 4.4;
      camera.position.set(_p.x + Math.sin(a) * dist, 1.35 + Math.sin(menuT * 0.3) * 0.15, _p.z + Math.cos(a) * dist);
      // keep the runner clear of the menu card: to the right on wide screens, near the top on phones
      const side = wide ? 1.25 : 0, rx = Math.cos(a), rz = -Math.sin(a);
      camera.lookAt(_p.x - rx * side, wide ? 0.95 : -0.9, _p.z - rz * side);
      followSun(_p);
      if (P) { P.root.position.copy(_p); P.root.rotation.y = st.angle + Math.PI + Math.sin(menuT * 0.4) * 0.5; P.ph += dt * 2; P.body.rotation.set(0, 0, 0); G.posePerson(P.person, 'idle', P.ph); P.shadow.position.set(_p.x, 0.03, _p.z); P.root.visible = true; P.kite.visible = false; }
      return;
    }
    const st = world.cur;
    yawT = st.angle;
    let dy = yawT - cam.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    cam.yaw += dy * Math.min(1, dt * 5);
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
    target = P.root.position;
    const y = run.y;
    if (run.slideT > 0) up = 3.6;
    if (y > 1.5) { back += y * 0.45; up += y * 0.35; }
    cam.dip = Math.max(0, (cam.dip || 0) - dt * 2.5);
    const desired = _b.set(target.x - fx * back, up + y * 0.6 - cam.dip, target.z - fz * back);
    if (state === 'dying' || state === 'over') desired.set(target.x - fx * 5 + fz * 3, 3.2, target.z - fz * 5 - fx * 3);
    cam.pos.lerp(desired, Math.min(1, dt * (state === 'play' ? 10 : 2)));
    cam.look.set(target.x + fx * ahead, 1.3 + y * 0.7, target.z + fz * ahead);
    camera.position.copy(cam.pos);
    if (cam.shake > 0) {
      cam.shake = Math.max(0, cam.shake - dt * 2);
      camera.position.x += (Math.random() - 0.5) * cam.shake * 0.6; camera.position.y += (Math.random() - 0.5) * cam.shake * 0.6;
    }
    camera.lookAt(cam.look);
    const fov = (camera.aspect < 1 ? 76 : 64) + clamp((run.speed - 17) * 0.35, 0, 8) + (run.turboT > 0 ? 9 : 0);
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  // ================= HUD and menus =================
  let lastHud = {};
  function updateHUD() {
    const r = run;
    const sc = fmt(r.score), co = fmt(r.coins), mu = 'x' + mult(), di = fmt(r.dist) + ' m';
    if (sc !== lastHud.sc) $('hScore').textContent = (lastHud.sc = sc);
    if (co !== lastHud.co) $('hCoins').textContent = (lastHud.co = co);
    if (mu !== lastHud.mu) $('hMult').textContent = (lastHud.mu = mu);
    if (di !== lastHud.di) $('hDist').textContent = (lastHud.di = di);
    const pw = $('powers');
    let html = '';
    for (const k in r.power) {
      if (r.power[k] <= 0) continue;
      const pct = clamp(r.power[k] / dur(k), 0, 1) * 100;
      html += `<div class="pw"><img src="${G.ICON[k].url}" alt=""><span><i style="width:${pct.toFixed(0)}%"></i></span></div>`;
    }
    if (html !== lastHud.pw) pw.innerHTML = (lastHud.pw = html);
    $('chase').classList.toggle('show', r.stumbleT > 0);
    const tb = r.turboT > 0 ? r.turboT / 3.2 : r.turbo, tk = (tb * 100).toFixed(0) + (r.turboT > 0 ? 'a' : r.turbo >= 1 ? 'r' : '');
    if (tk !== lastHud.tb) { lastHud.tb = tk; $('turboFill').style.height = (tb * 100).toFixed(0) + '%'; $('btnTurbo').classList.toggle('ready', r.turbo >= 1 && r.turboT <= 0); $('btnTurbo').classList.toggle('active', r.turboT > 0); }
  }
  let toastT = null;
  function showToast(a, b, small, cls) {
    const t = $('toast');
    t.className = 'toast show' + (small ? ' small' : '') + (cls ? ' ' + cls : '');
    $('toastA').textContent = a; $('toastB').textContent = b || '';
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), small ? 1800 : 2600);
  }
  function showArrows(opts, mustTurn) {
    $('arrL').classList.toggle('show', !!opts.L);
    $('arrR').classList.toggle('show', !!opts.R);
    $('arrL').classList.toggle('chosen', run.pendingTurn === 'L');
    $('arrR').classList.toggle('chosen', run.pendingTurn === 'R');
    $('mustTurn').classList.toggle('show', mustTurn && !run.pendingTurn);
  }
  function hideArrows() { for (const id of ['arrL', 'arrR', 'mustTurn']) $(id).classList.remove('show', 'chosen'); }
  function flashArrow(k) { sfx.click(); $(k === 'L' ? 'arrL' : 'arrR').classList.add('chosen'); }

  function showPanel(id) {
    document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('show', p.id === id));
    if (id === 'pMissions') renderMissions();
    if (id === 'pShop') renderShop();
    if (id === 'pChars') renderChars();
    $('menu').classList.toggle('dim', id === 'pChars');
    if (id === 'pSettings') renderSettings();
  }
  function renderMenu() {
    $('mBest').textContent = fmt(profile.best);
    $('mCoins').textContent = fmt(profile.coins);
    $('mMult').textContent = 'x' + mult();
    $('btnMulti').textContent = 'Multiphysics: ' + (profile.multi ? 'On' : 'Off');
    $('btnMulti').classList.toggle('on', !!profile.multi);
    renderWorlds();
    const an = $('announce'); if (an) { const t = CFG().announce || ''; an.textContent = t; an.hidden = !t; }
    renderMissions();
  }
  function renderMissions() {
    const html = profile.active.map((mi, i) => {
      const m = MISSIONS[mi];
      const p = Math.min(profile.prog[i], m[2]);
      return `<li><b>${m[0]}</b><span class="bar"><i style="width:${((p / m[2]) * 100).toFixed(0)}%"></i></span><small>${fmt(p)} / ${fmt(m[2])}</small></li>`;
    }).join('');
    document.querySelectorAll('.missionList').forEach((el) => { el.innerHTML = html; });
    document.querySelectorAll('.multNow').forEach((el) => { el.textContent = 'x' + mult(); });
  }
  function renderShop() {
    $('shopCoins').textContent = fmt(profile.coins);
    const ups = Object.keys(G.POWER).map((k) => {
      const lv = profile.up[k], cost = (lv + 1) * 400, max = lv >= 5;
      return `<div class="item"><img src="${G.ICON[k].url}" alt=""><div><b>${G.POWER[k].name}</b><small>Lasts ${dur(k).toFixed(1)} s · level ${lv}/5</small><span class="pips">${'<i class="on"></i>'.repeat(lv)}${'<i></i>'.repeat(5 - lv)}</span></div><button data-up="${k}" ${max || profile.coins < cost ? 'disabled' : ''}>${max ? 'Max' : fmt(cost)}</button></div>`;
    }).join('');
    $('shopUps').innerHTML = ups;
    const ad = $('shopAd'); if (ad) { const n = CFG().rewardedCoins || 0; ad.hidden = !(G.ADS && G.ADS.ready && n > 0); ad.textContent = '▶ Watch a short ad · get ' + fmt(n) + ' free coins'; }
  }
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  function renderChars() {
    $('charCoins').textContent = fmt(profile.coins);
    $('charList').innerHTML = G.CHARS.map((c, i) => {
      const own = profile.chars.includes(i), on = profile.char === i;
      const sp = c.spec;
      return `<div class="item char${on ? ' on' : ''}"><span class="sw" style="background:linear-gradient(180deg,${hex(sp.hair)} 0 22%,${hex(sp.skin)} 22% 36%,${hex(sp.vest || sp.top)} 36% 70%,${hex(sp.bottom)} 70%)"></span><div><b>${c.name}, ${c.age}</b><small>${c.about}</small></div><button data-char="${i}" data-act="${own ? 'pick' : 'buy'}" ${on || (!own && profile.coins < c.price) ? 'disabled' : ''}>${on ? 'Playing' : own ? 'Choose' : fmt(c.price) + ' coins'}</button></div>`;
    }).join('');
  }
  function renderSettings() {
    $('sSound').textContent = profile.sound ? 'On' : 'Off';
    $('sMusic').textContent = profile.music ? 'On' : 'Off';
    $('sQuality').textContent = { ultra: 'Ultra (sharpest)', high: 'High', medium: 'Medium', low: 'Low (fastest)' }[profile.quality];
    $('sMulti').textContent = profile.multi ? 'On' : 'Off';
    $('sLook').textContent = profile.look === 'sun' ? 'Sunny' : 'After rain';
  }

  function startGame() {
    audioInit(); musicStart(); ambienceStart();
    showPanel(null);
    $('menu').classList.remove('show'); $('over').classList.remove('show'); $('pause').classList.remove('show');
    $('hud').classList.add('show');
    lastHud = {};
    chooseStart();
    newRun();
    state = 'play';
    requestGI(0.3);
    if (!profile.seenHelp) { profile.seenHelp = true; save(); $('tip').classList.add('show'); setTimeout(() => $('tip').classList.remove('show'), 6500); }
  }
  function pause() { if (state !== 'play') return; state = 'paused'; $('pause').classList.add('show'); renderMissions(); musicStop(); }
  function resume() { if (state !== 'paused') return; $('pause').classList.remove('show'); state = 'play'; audioInit(); musicStart(); last = performance.now(); }
  function goHome() {
    $('pause').classList.remove('show'); $('over').classList.remove('show'); $('hud').classList.remove('show');
    hideArrows();
    if (state === 'paused' && run) { profile.coins += run.coins; profile.best = Math.max(profile.best, Math.floor(run.score)); save(); }
    run = null;
    dizzy.visible = false;
    for (const b of phys) scene.remove(b.o);
    phys.length = 0;
    if (G.ADS) G.ADS.gameplayStop();
    chooseStart();
    world.reset();
    makePlayer();
    goat.root.visible = false;
    state = 'menu'; menuT = 0;
    renderMenu();
    $('menu').classList.add('show');
  }

  function bindUI() {
    const on = (id, fn) => $(id).addEventListener('click', (e) => { e.stopPropagation(); audioInit(); sfx.click(); fn(e); });
    on('btnPlay', startGame);
    on('btnMissions', () => showPanel('pMissions'));
    on('btnShop', () => showPanel('pShop'));
    on('btnChars', () => showPanel('pChars'));
    on('btnHow', () => showPanel('pHow'));
    on('btnSettings', () => showPanel('pSettings'));
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { sfx.click(); showPanel(null); }));
    on('btnPause', pause);
    on('btnResume', resume);
    on('btnRestart', () => { if (run) { profile.coins += run.coins; save(); } startGame(); });
    on('btnHome', goHome);
    on('btnAgain', async () => { if (G.ADS) await G.ADS.between(); startGame(); });
    on('btnTurbo', turbo);
    $('btnTurbo').addEventListener('touchstart', (e) => { e.stopPropagation(); }, { passive: true });
    on('btnAdRevive', async () => { if (await G.ADS.reward('revive')) revive(true); else showToast('No ad right now', 'Try again in a moment', true); });
    on('btnAdDouble', async () => {
      const b = $('btnAdDouble'); b.disabled = true;
      if (await G.ADS.reward('double')) { profile.coins += run.earned || 0; $('ovCoins').textContent = '+' + fmt((run.earned || 0) * 2); save(); b.hidden = true; sfx.power(); }
      b.disabled = false;
    });
    on('shopAd', async () => { if (await G.ADS.reward('coins')) { profile.coins += CFG().rewardedCoins || 0; save(); sfx.power(); renderShop(); renderMenu(); } });
    $('worldPick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-world]'); if (!b) return;
      e.stopPropagation(); audioInit(); sfx.click();
      profile.world = b.dataset.world; save(); G.urlZone = null;
      chooseStart(); world.reset(); makePlayer(); requestGI(0.2); renderWorlds();
    });
    on('btnOverHome', goHome);
    on('btnRevive', revive);
    on('sSound', () => { profile.sound = !profile.sound; applyAudio(); save(); renderSettings(); });
    const toggleMulti = () => { profile.multi = !profile.multi; save(); renderSettings(); renderMenu(); };
    on('sMulti', toggleMulti);
    on('btnMulti', toggleMulti);
    on('sLook', () => {
      profile.look = profile.look === 'sun' ? 'rain' : 'sun'; save(); renderSettings();
      $('qNote').hidden = false;
      clearTimeout(window.__qT); window.__qT = setTimeout(() => location.reload(), 900);
    });
    on('sMusic', () => { profile.music = !profile.music; applyAudio(); save(); renderSettings(); });
    on('sQuality', () => {
      profile.quality = { ultra: 'high', high: 'medium', medium: 'low', low: 'ultra' }[profile.quality]; save(); renderSettings();
      $('qNote').hidden = false;
      clearTimeout(window.__qT); window.__qT = setTimeout(() => location.reload(), 900);
    });
    on('sReset', () => {
      const b = $('sReset');
      if (b.dataset.armed) { profile = JSON.parse(JSON.stringify(DEFAULT)); profile.quality = isTouch ? 'medium' : 'high'; save(); delete b.dataset.armed; b.textContent = 'Reset progress'; renderSettings(); renderMenu(); makePlayer(); }
      else { b.dataset.armed = '1'; b.textContent = 'Tap again to erase everything'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'Reset progress'; }, 3000); }
    });
    $('pShop').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.up) { const k = b.dataset.up, cost = (profile.up[k] + 1) * 400; if (profile.coins >= cost && profile.up[k] < 5) { profile.coins -= cost; profile.up[k]++; sfx.power(); } }
      save(); renderShop(); renderMenu();
    });
    $('pChars').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-char]');
      if (!b || b.disabled) return;
      const i = +b.dataset.char, c = G.CHARS[i];
      if (!profile.chars.includes(i) && profile.coins >= c.price) { profile.coins -= c.price; profile.chars.push(i); sfx.power(); }
      if (profile.chars.includes(i)) { profile.char = i; makePlayer(); sfx.click(); }
      save(); renderChars(); renderMenu();
    });
  }

  // ================= loop =================
  let last = performance.now(), frozen = false;
  // Watch the frame rate while playing and lower the resolution, then shadows, if it drops.
  const AQ = { acc: 0, n: 0, t: 0, cool: 0 };
  let frameStart = 0;
  function autoQuality() {
    if (state !== 'play' || window.__galliNoAQ) { AQ.n = 0; AQ.acc = 0; return; }
    const ft = AQ.last ? performance.now() - AQ.last : 16; AQ.last = performance.now();
    if (ft > 200) return;
    AQ.acc += ft; AQ.n++;
    if (AQ.n < 90) return;
    const avg = AQ.acc / AQ.n; AQ.acc = 0; AQ.n = 0;
    if (avg > 21 && refl) { if (refl.parent) refl.parent.remove(refl); refl = null; }
    else if (avg > 21 && composer) { composer = null; for (const f of [dust, spark]) f.mat.uniforms.uLin.value = 0; }
    else if (avg > 21 && renderScale > 0.6) { renderScale = Math.max(0.6, renderScale - 0.12); applyPR(); }
    else if (avg > 21 && sun.castShadow) { sun.castShadow = false; P.shadow.material.opacity = 1; }
    else if (avg < 13 && renderScale < 1) { renderScale = Math.min(1, renderScale + 0.06); applyPR(); }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    frameStart = now;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state !== 'paused' && !frozen) { update(dt); if (G.onFrame) G.onFrame(dt, { world, camera, playing: state === 'play', runS: run ? run.s : 0 }); }
    pollPad();
    world.pump(state === 'play' ? 5 : 12);
    ambienceUpdate(dt, world.cur ? world.cur.zone : G.ZONES[0], state === 'play');
    autoQuality(now - frameStart);
    updateGI(dt);
    updateReflector();
    if (composer) {
      finalPass.uniforms.uBlur.value = state === 'play' ? clamp((run.speed - 22) / 14, 0, 1) * 0.8 + (run.power.kite > 0 ? 0.4 : 0) + (run.turboT > 0 ? 0.6 : 0) : 0;
      composer.render();
    } else renderer.render(scene, camera);
  }

  // ================= gamepad (Xbox / PlayStation controllers) =================
  const PAD = { prev: [], ax: 0 };
  function pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && Array.from(pads).find((p) => p && p.connected);
    if (!gp) return;
    const b = gp.buttons.map((x) => x.pressed), was = (i) => PAD.prev[i];
    const hit = (i) => b[i] && !was(i);
    if (hit(0) || hit(12)) { if (state === 'play') jump(); else if ((state === 'menu' || state === 'over') && !document.querySelector('.panel.show')) startGame(); }
    if (hit(1) || hit(13)) slide();
    if (hit(14)) steer(-1);
    if (hit(15)) steer(1);
    if (hit(5) || hit(7) || hit(3)) turbo();
    if (hit(9)) { if (state === 'play') pause(); else if (state === 'paused') resume(); }
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, dir = ax < -0.6 ? -1 : ax > 0.6 ? 1 : 0, vdir = ay < -0.7 ? -1 : ay > 0.7 ? 1 : 0;
    if (dir && dir !== PAD.ax) steer(dir);
    if (vdir && vdir !== PAD.ay) { if (vdir < 0) jump(); else slide(); }
    PAD.ax = dir; PAD.ay = vdir; PAD.prev = b;
  }

  // ================= worlds =================
  function chooseStart() {
    if (G.urlZone) { G.startZone = G.urlZone; return; }
    const w = G.WORLDS && (G.WORLDS.find((x) => x.id === profile.world && (!CFG().worlds || CFG().worlds[x.id] !== false)) || G.WORLDS[0]);
    const zs = w ? G.ZONES.filter((z) => z.world === w.id) : [G.ZONES[0]];
    G.startZone = profile.runs < 1 || chance(0.5) ? zs[0] : pick(zs.slice(0, 2));
  }
  function renderWorlds() {
    const el = $('worldPick');
    if (!el || !G.WORLDS) return;
    el.innerHTML = G.WORLDS.filter((w) => !CFG().worlds || CFG().worlds[w.id] !== false).map((w) => `<button class="wbtn${profile.world === w.id ? ' on' : ''}" data-world="${w.id}" title="${w.about}"><b>${w.name}</b><small>${w.about}</small></button>`).join('');
  }

  async function boot() {
    const bar = $('loadBar');
    bar.style.width = '20%';
    try {
      await Promise.race([
        Promise.all([document.fonts.load('700 40px "Noto Nastaliq Urdu"', 'چائے'), document.fonts.load('800 30px "Baloo 2"')]),
        new Promise((r) => setTimeout(r, 4000)),
      ]);
    } catch (e) { /* fonts are optional */ }
    bar.style.width = '55%';
    await new Promise((r) => setTimeout(r, 30));
    G.initAssets(Q());
    bar.style.width = '75%';
    await new Promise((r) => setTimeout(r, 30));
    setupRenderer();
    makeGoat();
    setupFX();
    setupRain();
    setupPost();
    setupGI();
    setupReflector();
    if (composer) for (const f of [dust, spark]) f.mat.uniforms.uLin.value = 1;
    applyPR();
    if (G.setupStreetLights) G.setupStreetLights(scene, Q());
    if (G.startZone) G.urlZone = G.startZone;
    chooseStart();
    world.reset();
    makePlayer();
    buildEnvironment();
    bar.style.width = '90%';
    // compile every shader once now, so nothing stutters the first time it appears
    try {
      const warm = new T.Group();
      for (const k in G.tpl) warm.add(G.instTemplate(G.tpl[k][0]));
      warm.position.set(0, -50, 0);
      scene.add(warm);
      updateSky(0);
      renderer.compile(scene, camera);
      scene.remove(warm);
      // first light capture and one full frame now, so the effects don't stutter later
      updateCamera(0.016); requestGI(0); updateGI(0, true); updateSky(0); updateReflector();
      if (composer) composer.render(); else renderer.render(scene, camera);
    } catch (e) { /* not essential */ }
    bindUI();
    renderMenu();
    if (G.ADS) { G.ADS.onMute = (b) => { try { if (A.ctx) b ? A.ctx.suspend() : A.ctx.resume(); } catch (e) { /* ignore */ } }; G.ADS.loadingDone(); }
    if (G.onConfig) G.onConfig(() => { renderMenu(); });
    bar.style.width = '100%';
    state = 'menu';
    $('loading').classList.add('gone');
    $('menu').classList.add('show');
    requestAnimationFrame(frame);
    // testing hook (harmless for players)
    window.__galli = { get state() { return state; }, get run() { return run; }, world: () => world, get renderer() { return renderer; }, steer, jump, slide, startGame, tick: (d) => update(d), freeze: (b) => { frozen = b; }, setCycle: (c) => { cycle = c; }, forceRain: () => { raining = true; weatherT = 60; }, gi: GI, get refl() { return refl; }, look: () => ({ oc, wetAll, brk }), setBrk: (b) => { brk = b; skyT = b > 0.5 ? 2 : 22; }, knock: (ob, p) => knock(ob, p), turbo: () => { if (run) { run.turbo = 1; turbo(); } }, camera: () => camera };
  }
  boot();
})(window.G);
