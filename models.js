// Galli Dash — models.js
// People (players and pedestrians), cars, camels and desert props, all built from code.
'use strict';
(function (G) {
  const T = THREE;
  const { rand, ri, pick, chance } = G;
  const V2 = T.Vector2;

  // ---------- shape helpers ----------
  const geoCache = {};
  let LOW = false; // pedestrians use fewer polygons than the runner
  const SPH = () => (LOW ? G.PR.sphLow : G.PR.sph), HEMI = () => (LOW ? G.PR.hemiLow : G.PR.hemi);
  // capsule hanging down from its top (y = 0 to y = -len), radius rTop at the top, rBot at the bottom
  function capsule(rTop, rBot, len, seg) {
    if (LOW) seg = 6;
    const key = [rTop, rBot, len, seg, LOW].join();
    if (geoCache[key]) return geoCache[key];
    const pts = [], n = LOW ? 2 : 5;
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * (Math.PI / 2); pts.push(new V2(Math.max(0.0001, Math.cos(a) * rBot), -len + rBot + Math.sin(a) * rBot)); }
    for (let i = 0; i <= n; i++) { const a = (i / n) * (Math.PI / 2); pts.push(new V2(Math.max(0.0001, Math.cos(a) * rTop), -rTop + Math.sin(a) * rTop)); }
    return (geoCache[key] = new T.LatheGeometry(pts, seg || 10).toNonIndexed());
  }
  function lathe(profile, seg) {
    return new T.LatheGeometry(profile.map(([r, y]) => new V2(Math.max(0.0001, r), y)), LOW ? 7 : seg || 12).toNonIndexed();
  }
  const M4 = G.mat4;
  function partGeo(fn) { const b = new G.MB(); fn(b); return b.geometry(); }

  // ---------- people ----------
  // spec: { h, kid, skin, hair, hairStyle: short|braid|ponytail|hijab|long, cap, top, topType: kameez|frock|tshirt,
  //         bottom, bottomType: shalwar|pants, vest, shoes, dupatta, stripe }
  function buildPerson(spec) {
    const k = spec.h / 1.75;
    const headK = spec.kid ? 1.17 : 1;
    const root = new T.Group();
    const body = new T.Group(); root.add(body);
    const mat = G.M.skin;
    const mesh = (g) => { const m = new T.Mesh(g, mat); m.castShadow = true; return m; };
    const hipY = 0.92;
    const hips = new T.Group(); hips.position.y = hipY; body.add(hips);
    const loose = spec.bottomType === 'shalwar';
    const legR = loose ? 0.095 : 0.07, shinR = loose ? 0.085 : 0.058;
    const legs = [];
    for (const sx of [-1, 1]) {
      const thigh = new T.Group(); thigh.position.set(sx * 0.095, 0, 0); hips.add(thigh);
      thigh.add(mesh(partGeo((b) => b.geo(capsule(legR, legR * 0.9, 0.47), M4(0, 0, 0, 1, 1, 1), spec.bottom))));
      const shin = new T.Group(); shin.position.y = -0.44; thigh.add(shin);
      shin.add(mesh(partGeo((b) => {
        b.geo(capsule(shinR, shinR * (loose ? 0.85 : 0.9), 0.44), M4(0, 0, 0, 1, 1, 1), spec.bottom);
        if (loose) b.geo(capsule(0.06, 0.06, 0.06), M4(0, -0.36, 0, 1, 1, 1), spec.skin); // ankle
        // shoe
        b.geo(SPH(), M4(0, -0.45, -0.045, 0.062, 0.05, 0.13), spec.shoes);
        b.box(0, -0.485, -0.045, 0.12, 0.025, 0.26, 0xf4f4f4);
      })));
      legs.push({ thigh, shin });
    }
    // torso
    const torso = new T.Group(); hips.add(torso);
    torso.add(mesh(partGeo((b) => {
      const tg = lathe([[0.0, -0.05], [0.15, -0.04], [0.155, 0.08], [0.175, 0.3], [0.19, 0.45], [0.16, 0.53], [0.06, 0.56], [0.0, 0.57]], 14);
      b.geo(tg, M4(0, 0, 0, 1, 1, 0.66), spec.top);
      b.geo(capsule(0.05, 0.055, 0.12), M4(0, 0.66, 0, 1, 1, 1), spec.skin); // neck
      if (spec.topType === 'kameez' || spec.topType === 'frock') {
        b.geo(lathe([[0.158, 0.03], [0.165, -0.05], [0.0, -0.05]], 14), M4(0, 0, 0, 1, 1, 0.7), spec.top);
      } else {
        b.geo(lathe([[0.158, 0.02], [0.16, -0.08], [0.0, -0.08]], 14), M4(0, 0, 0, 1, 1, 0.66), spec.top);
      }
      if (spec.vest) {
        const vg = lathe([[0.0, 0.05], [0.165, 0.05], [0.18, 0.3], [0.196, 0.45], [0.17, 0.52], [0.12, 0.54], [0.0, 0.545]], 14);
        b.geo(vg, M4(0, 0, 0, 1, 1, 0.7), spec.vest);
        b.box(0, 0.32, -0.128, 0.05, 0.5, 0.01, spec.top); // shirt showing at the front
        if (!LOW) for (let i = 0; i < 4; i++) b.geo(SPH(), M4(0.04, 0.12 + i * 0.1, -0.13, 0.012, 0.012, 0.012), 0xd4af37);
      }
      if (spec.stripe) { b.box(0, 0.38, -0.124, 0.33, 0.05, 0.01, spec.stripe); b.box(0, 0.32, -0.123, 0.33, 0.02, 0.01, 0xffffff); }
      if (spec.dupatta) {
        const dg = new T.TorusGeometry(0.14, 0.035, 6, 16, Math.PI * 1.3);
        b.geo(dg, M4(0, 0.52, 0.0, 1.15, 1, 0.8, Math.PI / 2, 0, Math.PI * 0.85), spec.dupatta);
      }
    })));
    // cloth pieces: the kameez hem and the ends of the dupatta swing as the runner moves
    let skirt = null, scarf = null;
    if (spec.topType === 'kameez' || spec.topType === 'frock') {
      skirt = new T.Group(); skirt.position.y = -0.02; torso.add(skirt);
      const flare = spec.topType === 'frock' ? 0.3 : 0.22, len = spec.topType === 'frock' ? 0.5 : 0.46;
      skirt.add(mesh(partGeo((b) => {
        const sk = lathe([[0.16, 0.04], [0.17, -0.03], [flare * 0.8, -len * 0.5], [flare, -len], [flare - 0.012, -len - 0.012], [0.152, 0.02]], 16);
        b.geo(sk, M4(0, 0, 0, 1, 1, 0.75), spec.top);
      })));
    }
    if (spec.dupatta) {
      scarf = new T.Group(); scarf.position.set(0, 0.52, 0.1); torso.add(scarf);
      scarf.add(mesh(partGeo((b) => {
        b.box(0.12, -0.27, 0.0, 0.1, 0.55, 0.02, spec.dupatta, 0.2);
        b.box(-0.12, -0.22, 0.01, 0.1, 0.45, 0.02, spec.dupatta, -0.2);
      })));
    }
    // head
    const head = new T.Group(); head.position.y = 0.74; torso.add(head);
    head.scale.setScalar(headK);
    head.add(mesh(partGeo((b) => {
      b.geo(SPH(), M4(0, 0, 0, 0.108, 0.128, 0.115), spec.skin);
      b.geo(SPH(), M4(0, -0.06, -0.035, 0.085, 0.07, 0.08), spec.skin); // jaw
      for (const sx of [-1, 1]) {
        b.geo(SPH(), M4(sx * 0.04, 0.012, -0.096, 0.02, 0.016, 0.012), 0xffffff);
        if (!LOW) b.geo(SPH(), M4(sx * 0.04, 0.012, -0.106, 0.011, 0.011, 0.006), 0x2a1a10);
        b.box(sx * 0.042, 0.045, -0.1, 0.04, 0.009, 0.012, spec.hair, sx * 0.1);
        if (!LOW) b.geo(SPH(), M4(sx * 0.108, 0.0, 0.0, 0.016, 0.03, 0.022), spec.skin); // ears
      }
      b.geo(SPH(), M4(0, -0.012, -0.115, 0.016, 0.022, 0.02), spec.skin); // nose
      b.box(0, -0.06, -0.103, 0.038, 0.008, 0.01, 0x9a4a40); // mouth
      const hs = spec.hairStyle;
      if (hs === 'hijab') {
        b.geo(SPH(), M4(0, 0.012, 0.028, 0.13, 0.15, 0.13), spec.hair);
        b.geo(G.PR.cone, M4(0, -0.27, 0.01, 0.17, 0.2, 0.14), spec.hair);
      } else {
        b.geo(HEMI(), M4(0, 0.018, 0.008, 0.114, 0.125, 0.121), spec.hair);
        b.geo(SPH(), M4(0, -0.01, 0.04, 0.11, 0.1, 0.09), spec.hair); // back of the head
        if (hs === 'braid') {
          for (let i = 0; i < 6; i++) b.geo(SPH(), M4(0, -0.08 - i * 0.055, 0.1 + i * 0.006, 0.032 - i * 0.002, 0.034, 0.032), spec.hair);
          b.geo(SPH(), M4(0, -0.42, 0.13, 0.025, 0.025, 0.025), 0xff4fa3);
        } else if (hs === 'ponytail') {
          b.geo(SPH(), M4(0, 0.05, 0.13, 0.03, 0.03, 0.03), 0xe53935);
          b.geo(capsule(0.035, 0.02, 0.24), M4(0, 0.05, 0.14, 1, 1, 1, -0.35, 0, 0), spec.hair);
        } else if (hs === 'long') {
          b.box(0, -0.12, 0.08, 0.2, 0.25, 0.06, spec.hair);
        }
      }
      if (spec.cap === 'topi') { G.cyl(b, 0, 0.085, 0, 0.112, 0.06, spec.capColor || 0xffffff); }
      else if (spec.cap === 'cap') { b.geo(HEMI(), M4(0, 0.035, 0.0, 0.118, 0.1, 0.122), spec.capColor); b.box(0, 0.04, -0.15, 0.17, 0.012, 0.1, spec.capColor); }
    })));
    // arms
    const arms = [];
    const sleeve = spec.topType === 'tshirt' ? 0.16 : 0.3;
    for (const sx of [-1, 1]) {
      const up = new T.Group(); up.position.set(sx * 0.2, 0.5, 0); torso.add(up);
      up.add(mesh(partGeo((b) => {
        b.geo(capsule(0.052, 0.045, 0.3), M4(0, 0, 0, 1, 1, 1), spec.skin);
        b.geo(capsule(0.058, 0.054, sleeve), M4(0, 0.005, 0, 1, 1, 1), spec.vest && spec.topType !== 'kameez' ? spec.vest : spec.top);
      })));
      const fore = new T.Group(); fore.position.y = -0.28; up.add(fore);
      fore.add(mesh(partGeo((b) => {
        b.geo(capsule(0.044, 0.036, 0.26), M4(0, 0, 0, 1, 1, 1), spec.topType === 'tshirt' ? spec.skin : spec.top);
        if (spec.topType !== 'tshirt') b.geo(capsule(0.038, 0.034, 0.08), M4(0, -0.18, 0, 1, 1, 1), spec.skin);
        b.geo(SPH(), M4(0, -0.28, -0.005, 0.04, 0.05, 0.03), spec.skin);
      })));
      arms.push({ up, fore });
    }
    body.scale.setScalar(k);
    return { root, body, hips, torso, head, legs, arms, skirt, scarf, h: spec.h };
  }
  G.buildPerson = buildPerson;

  // Pose helpers shared by the runner and the pedestrians
  G.posePerson = (p, pose, ph) => {
    const [L, R] = p.legs, [AL, AR] = p.arms;
    const s = Math.sin(ph || 0), c = Math.cos(ph || 0);
    if (pose === 'run') {
      L.thigh.rotation.x = s * 0.95; R.thigh.rotation.x = -s * 0.95;
      L.shin.rotation.x = -Math.max(0, -Math.cos(ph)) * 1.5 - 0.15; R.shin.rotation.x = -Math.max(0, Math.cos(ph)) * 1.5 - 0.15;
      AL.up.rotation.x = -s * 0.85; AR.up.rotation.x = s * 0.85;
      AL.fore.rotation.x = AR.fore.rotation.x = 1.25;
      AL.up.rotation.z = -0.12; AR.up.rotation.z = 0.12;
      p.torso.rotation.x = -0.22; p.head.rotation.x = 0.15;
      p.body.position.y = Math.abs(c) * 0.07;
    } else if (pose === 'jump') {
      L.thigh.rotation.x = 1.25; R.thigh.rotation.x = 0.35; L.shin.rotation.x = -1.6; R.shin.rotation.x = -0.9;
      AL.up.rotation.x = 2.4; AR.up.rotation.x = 2.1; AL.fore.rotation.x = AR.fore.rotation.x = 0.4;
      AL.up.rotation.z = -0.35; AR.up.rotation.z = 0.35;
      p.torso.rotation.x = -0.1; p.head.rotation.x = 0; p.body.position.y = 0;
    } else if (pose === 'slide') {
      L.thigh.rotation.x = 1.35; R.thigh.rotation.x = 1.1; L.shin.rotation.x = -0.2; R.shin.rotation.x = -0.9;
      AL.up.rotation.x = 0.9; AR.up.rotation.x = 1.2; AL.fore.rotation.x = AR.fore.rotation.x = 0.3;
      p.torso.rotation.x = 0.35; p.head.rotation.x = -0.4; p.body.position.y = 0;
    } else if (pose === 'fly') {
      L.thigh.rotation.x = s * 0.4; R.thigh.rotation.x = -s * 0.4; L.shin.rotation.x = R.shin.rotation.x = -0.5;
      AL.up.rotation.x = AR.up.rotation.x = 2.95; AL.fore.rotation.x = AR.fore.rotation.x = 0.1;
      AL.up.rotation.z = -0.1; AR.up.rotation.z = 0.1;
      p.torso.rotation.x = 0; p.head.rotation.x = -0.2; p.body.position.y = 0;
    } else if (pose === 'walk') {
      L.thigh.rotation.x = s * 0.4; R.thigh.rotation.x = -s * 0.4; L.shin.rotation.x = -0.25; R.shin.rotation.x = -0.1;
      AL.up.rotation.x = -s * 0.3; AR.up.rotation.x = s * 0.3; AL.fore.rotation.x = AR.fore.rotation.x = 0.3;
      AL.up.rotation.z = -0.06; AR.up.rotation.z = 0.06; p.torso.rotation.x = 0; p.head.rotation.x = 0;
    } else { // idle / stand
      L.thigh.rotation.x = R.thigh.rotation.x = 0; L.shin.rotation.x = R.shin.rotation.x = 0;
      AL.up.rotation.x = AR.up.rotation.x = 0.05 + s * 0.03; AL.fore.rotation.x = AR.fore.rotation.x = 0.15;
      AL.up.rotation.z = -0.08; AR.up.rotation.z = 0.08; p.torso.rotation.x = 0; p.head.rotation.x = 0; p.body.position.y = c * 0.004;
    }
  };

  // Characters the player can choose. Kids first: this is a family game.
  G.CHARS = [
    { name: 'Ali', age: 10, price: 0, about: 'Loves cricket and jalebis', spec: { h: 1.36, kid: 1, skin: 0x9a6440, hair: 0x15100c, hairStyle: 'short', cap: 'topi', capColor: 0xffffff, top: 0xf4f1e8, topType: 'kameez', bottom: 0xf4f1e8, bottomType: 'shalwar', vest: 0x2f5d8a, shoes: 0x1e88e5 } },
    { name: 'Ayesha', age: 9, price: 0, about: 'Fastest runner in her class', spec: { h: 1.3, kid: 1, skin: 0xa86e48, hair: 0x120d0a, hairStyle: 'braid', top: 0xf06292, topType: 'frock', bottom: 0xffffff, bottomType: 'shalwar', dupatta: 0xffc1d9, shoes: 0xe91e63 } },
    { name: 'Hamza', age: 12, price: 800, about: 'Never misses a match', spec: { h: 1.45, kid: 1, skin: 0x8d5a3b, hair: 0x1a120c, hairStyle: 'short', cap: 'cap', capColor: 0x0b6e3a, top: 0x0b8a45, topType: 'tshirt', stripe: 0xffd400, bottom: 0x1d2a44, bottomType: 'pants', shoes: 0xf4f4f4 } },
    { name: 'Zainab', age: 11, price: 1200, about: 'Kite-flying champion', spec: { h: 1.42, kid: 1, skin: 0xb07a52, hair: 0x00897b, hairStyle: 'hijab', top: 0xf2b134, topType: 'kameez', bottom: 0xf7f1e1, bottomType: 'shalwar', shoes: 0x6d4c41 } },
    { name: 'Bilal', age: 17, price: 2000, about: 'Knows every shortcut in the bazaar', spec: { h: 1.72, skin: 0x9a6440, hair: 0x151515, hairStyle: 'short', top: 0xf2efe6, topType: 'kameez', bottom: 0xe9e4d6, bottomType: 'shalwar', vest: 0x2b2b2b, shoes: 0xd32f2f } },
    { name: 'Sana', age: 15, price: 3000, about: 'Trains for the school sports day', spec: { h: 1.6, skin: 0xa06a46, hair: 0x1a110b, hairStyle: 'ponytail', top: 0xd32f2f, topType: 'tshirt', stripe: 0xffffff, bottom: 0x212121, bottomType: 'pants', shoes: 0xffffff } },
  ];

  // Pedestrians: a set of baked, posed people merged into one geometry each
  const SKINS = [0x8d5a3b, 0xa06a46, 0x6f4430, 0xb57a53, 0x9a6440];
  function randomPerson() {
    const r = Math.random();
    const kid = r < 0.35, woman = r > 0.35 && r < 0.62 || (kid && chance(0.5));
    const brights = [0xe91e63, 0x8e24aa, 0x1e88e5, 0x00897b, 0xf4511e, 0xfdd835, 0x43a047, 0xd81b60, 0xffffff, 0x5c6bc0];
    const calm = [0xf2efe6, 0x9e9e9e, 0x5d4037, 0x37474f, 0xd7ccc8, 0x6d8aa8, 0x263238, 0x8a3a2b];
    const top = woman ? pick(brights) : pick(calm);
    return {
      h: kid ? rand(1.1, 1.4) : rand(1.58, 1.8), kid, skin: pick(SKINS), hair: woman && chance(0.35) ? pick(brights) : 0x15100c,
      hairStyle: woman ? (chance(0.35) ? 'hijab' : 'braid') : 'short', cap: !woman && chance(0.3) ? 'topi' : null, capColor: chance(0.5) ? 0xffffff : 0x2b2b2b,
      top, topType: woman ? (kid && chance(0.5) ? 'frock' : 'kameez') : kid && chance(0.4) ? 'tshirt' : 'kameez',
      bottom: woman ? pick([0xffffff, top, 0xf7f1e1]) : top, bottomType: kid && !woman && chance(0.4) ? 'pants' : 'shalwar',
      vest: !woman && !kid && chance(0.35) ? pick([0x2b2b2b, 0x4e342e, 0x263238]) : null,
      shoes: pick([0x3e2723, 0x212121, 0x6d4c41, 0xd32f2f]), dupatta: woman && !kid && chance(0.7) ? pick(brights) : null,
    };
  }
  function bake(person) {
    person.root.updateMatrixWorld(true);
    const b = new G.MB();
    person.root.traverse((o) => { if (o.isMesh) b.geo(o.geometry, o.matrixWorld, null); });
    return b.geometry();
  }
  G.initModels = function () {
    // pedestrians
    G.PEOPLE = [];
    LOW = true;
    for (let i = 0; i < 14; i++) {
      const p = buildPerson(randomPerson());
      G.posePerson(p, i % 3 === 0 ? 'walk' : 'idle', rand(0, 3));
      if (i % 5 === 4) { p.arms[1].up.rotation.x = 1.2; p.arms[1].fore.rotation.x = 1.0; } // waving
      G.PEOPLE.push(bake(p));
    }
    // a child with a cricket bat
    {
      const p = buildPerson(Object.assign(randomPerson(), { h: 1.3, kid: 1, topType: 'tshirt', top: 0x0b8a45, bottomType: 'pants', bottom: 0x1d2a44, hairStyle: 'short' }));
      G.posePerson(p, 'idle');
      p.arms[0].up.rotation.x = p.arms[1].up.rotation.x = 0.5; p.arms[0].up.rotation.z = 0.4; p.arms[1].up.rotation.z = -0.4;
      p.root.updateMatrixWorld(true);
      const b = new G.MB();
      p.root.traverse((o) => { if (o.isMesh) b.geo(o.geometry, o.matrixWorld, null); });
      b.box(0, 0.45, -0.38, 0.09, 0.7, 0.03, 0xe0c08a, 0); b.box(0, 0.86, -0.38, 0.03, 0.2, 0.03, 0x333333);
      G.CRICKET_KID = b.geometry();
    }
    LOW = false;
    const cars = {};
    const colors = [0xf4f4f4, 0xb8bcc2, 0x1b1b1b, 0xb71c1c, 0x1e4f9a, 0x6d1f2b, 0x2e5f3a];
    cars.hatch = colors.map((c) => carTemplate('hatch', c));
    cars.sedan = colors.map((c) => carTemplate('sedan', c));
    cars.suv = [0xf4f4f4, 0x1b1b1b, 0x9aa0a6, 0x6d1f2b].map((c) => carTemplate('suv', c));
    cars.taxi = [carTemplate('hatch', 0xffcc00, { taxi: true })];
    cars.van = [0xf4f4f4, 0xf4f4f4, 0xe9e2cf].map((c) => carTemplate('van', c, { decor: true }));
    cars.jeep = [0xc9b27c, 0x6b7a4b, 0xf4f4f4].map((c) => carTemplate('jeep', c));
    Object.assign(G.tpl, cars);
    LOW = true;
    G.tpl.camel = [camel(true), camel(false)];
    G.tpl.sandbags = [sandbags()];
    // geometry for static decoration
    G.HUT = hut();
    G.KIKAR = kikar();
    LOW = false;
  };

  // ---------- cars ----------
  const PROFILES = {
    hatch: { len: 3.6, wid: 1.6, r: 0.31, body: [[-1.8, 0.62], [-1.7, 0.82], [-0.9, 0.9], [-0.75, 0.93], [-0.15, 1.42], [1.42, 1.42], [1.74, 1.06], [1.8, 0.62]],
      win: [[-0.66, 0.98], [-0.12, 1.37], [1.38, 1.37], [1.62, 1.02]], front: [[-0.75, 0.95], [-0.17, 1.4]], back: [[1.46, 1.4], [1.72, 1.08]] },
    sedan: { len: 4.4, wid: 1.72, r: 0.33, body: [[-2.2, 0.62], [-2.12, 0.84], [-1.0, 0.94], [-0.85, 0.97], [-0.2, 1.42], [0.78, 1.42], [1.45, 1.0], [2.15, 0.96], [2.22, 0.62]],
      win: [[-0.76, 1.02], [-0.16, 1.37], [0.74, 1.37], [1.3, 1.03]], front: [[-0.85, 0.99], [-0.22, 1.4]], back: [[0.8, 1.4], [1.43, 1.02]] },
    suv: { len: 4.6, wid: 1.86, r: 0.39, body: [[-2.3, 0.78], [-2.2, 1.06], [-1.1, 1.14], [-0.9, 1.17], [-0.42, 1.76], [2.2, 1.76], [2.3, 1.42], [2.32, 0.78]],
      win: [[-0.82, 1.23], [-0.4, 1.7], [2.1, 1.7], [2.2, 1.25]], front: [[-0.9, 1.19], [-0.44, 1.74]], back: [[2.22, 1.72], [2.3, 1.32]] },
    van: { len: 5.0, wid: 1.8, r: 0.35, body: [[-2.5, 0.8], [-2.45, 1.3], [-2.0, 2.08], [2.45, 2.12], [2.52, 1.9], [2.52, 0.8]],
      win: [[-1.88, 1.38], [-1.58, 1.98], [2.3, 1.98], [2.35, 1.38]], front: [[-2.42, 1.33], [-2.02, 2.03]], back: null },
    jeep: { len: 4.0, wid: 1.8, r: 0.43, body: [[-1.95, 0.85], [-1.85, 1.12], [-0.9, 1.17], [-0.7, 1.19], [-0.35, 1.74], [0.55, 1.74], [0.55, 1.17], [1.95, 1.17], [1.98, 0.85]],
      win: [[-0.62, 1.24], [-0.32, 1.68], [0.47, 1.68], [0.47, 1.24]], front: [[-0.7, 1.21], [-0.37, 1.72]], back: null },
  };
  function carShape(P) {
    const s = new T.Shape();
    const L = P.len / 2, R = P.r + 0.07, base = 0.28;
    const ax = [-L + 0.78, L - 0.78];
    // bottom edge from front to back with wheel arches
    s.moveTo(-L, base);
    for (const a of ax) {
      s.lineTo(a - R, base);
      for (let i = 0; i <= 10; i++) { const t = Math.PI - (i / 10) * Math.PI; s.lineTo(a + Math.cos(t) * R, P.r + Math.sin(t) * R * 0.95); }
      s.lineTo(a + R, base);
    }
    s.lineTo(L, base);
    for (let i = P.body.length - 1; i >= 0; i--) s.lineTo(P.body[i][0], P.body[i][1]);
    s.lineTo(-L, base);
    return { s, ax };
  }
  function carTemplate(type, color, opt) {
    opt = opt || {};
    const P = PROFILES[type];
    const B = new G.Builders();
    const paint = B.get('paint'), gl = B.get('carglass'), v = B.get('vc'), ch = B.get('chrome'), glow = B.get('glow');
    const { s, ax } = carShape(P);
    const W = P.wid;
    const eg = new T.ExtrudeGeometry(s, { depth: W - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 3, curveSegments: 6 });
    eg.translate(0, 0, -(W - 0.16) / 2);
    eg.rotateY(-Math.PI / 2);
    paint.geo(eg, M4(0, 0, 0, 1, 1, 1), color);
    // side windows
    const ws = new T.Shape(P.win.map(([u, y]) => new V2(u, y)));
    const wg = new T.ExtrudeGeometry(ws, { depth: W + 0.0, bevelEnabled: false });
    wg.translate(0, 0, -W / 2); wg.rotateY(-Math.PI / 2);
    gl.geo(wg, M4(0, 0, 0, 1, 1, 1), 0xffffff);
    // windscreen and rear glass: flat panels lying on the sloped parts
    const slope = (a, b, inset) => {
      if (!a) return;
      const hw = W / 2 - inset;
      const off = 0.06;
      const dx = b[0] - a[0], dy = b[1] - a[1], ln = Math.hypot(dx, dy), nx = -dy / ln, ny = dx / ln;
      const sgn = a[0] < 0 ? 1 : -1;
      const A = [hw, a[1] + ny * off * sgn, a[0] + nx * off * sgn], Bp = [-hw, a[1] + ny * off * sgn, a[0] + nx * off * sgn];
      const C = [-hw, b[1] + ny * off * sgn, b[0] + nx * off * sgn], D = [hw, b[1] + ny * off * sgn, b[0] + nx * off * sgn];
      gl.quad(A, Bp, C, D, 0xffffff); gl.quad(Bp, A, D, C, 0xffffff);
    };
    slope(P.front[0], P.front[1], 0.14);
    if (P.back) slope(P.back[0], P.back[1], 0.16);
    // wheels are separate so they can spin (see wheelGeo)
    const wheels = [];
    for (const a of ax) for (const sx of [-1, 1]) wheels.push([sx * (W / 2 - 0.12), P.r, a]);
    wheelGeo(P.r);
    // bumpers, grille, lights, mirrors, number plates
    const L = P.len / 2;
    v.box(0, 0.42, -L - 0.02, W * 0.98, 0.22, 0.14, 0x1c1c1c);
    v.box(0, 0.42, L + 0.02, W * 0.98, 0.22, 0.14, 0x1c1c1c);
    v.box(0, 0.66, -L - 0.03, W * 0.45, 0.14, 0.04, 0x111111);
    v.box(0, 0.45, -L - 0.1, 0.5, 0.12, 0.02, 0xffffff); v.box(0, 0.45, L + 0.1, 0.5, 0.12, 0.02, 0xffffff);
    v.box(0, 0.45, -L - 0.111, 0.46, 0.03, 0.005, 0x0b6e3a);
    for (const sx of [-1, 1]) {
      glow.box(sx * (W / 2 - 0.25), 0.7, -L - 0.03, 0.32, 0.12, 0.05, 0xfff3c4);
      glow.box(sx * (W / 2 - 0.2), 0.75, L + 0.03, 0.3, 0.12, 0.05, 0xff2a1a);
      const mz = P.front[0][0] + 0.1;
      paint.box(sx * (W / 2 + 0.06), P.front[0][1] + 0.05, mz, 0.12, 0.1, 0.16, color);
    }
    if (opt.taxi) {
      v.box(0, P.body[4][1] + 0.12, 0.5, 0.7, 0.2, 0.3, 0x111111);
      glow.box(0, P.body[4][1] + 0.12, 0.5, 0.6, 0.12, 0.32, 0xffe066);
    }
    if (opt.decor) {
      for (const sx of [-1, 1]) {
        v.box(sx * (W / 2 + 0.005), 1.05, 0.2, 0.01, 0.1, P.len * 0.85, 0xe53935);
        v.box(sx * (W / 2 + 0.005), 0.92, 0.2, 0.01, 0.06, P.len * 0.85, 0x0b6e3a);
        v.box(sx * (W / 2 + 0.005), 0.82, 0.2, 0.01, 0.04, P.len * 0.85, 0xfdd835);
      }
      for (let i = 0; i < 4; i++) v.box(rand(-0.5, 0.5), 2.22 + (i > 1 ? 0.2 : 0), -1 + i * 0.6, 0.6, 0.25, 0.5, pick([0x6d4c41, 0x1565c0, 0x7b1fa2, 0xc62828]));
      for (const sx of [-1, 1]) v.box(sx * 0.7, 2.15, 0, 0.05, 0.05, 3.5, 0x555555);
    }
    if (type === 'jeep') {
      v.geo(G.PR.wheel, M4(0, 1.05, L + 0.2, 0.25, 0.4, 0.4, 0, Math.PI / 2, 0), 0x161616); // spare tyre
      for (const sx of [-1, 1]) v.box(sx * 0.85, 1.45, 1.2, 0.05, 0.05, 1.5, 0x333333); // roll bar
      v.box(0, 1.65, 0.6, 1.7, 0.05, 0.05, 0x333333);
    }
    const tpl = B.template();
    tpl.wheels = wheels; tpl.wheelR = P.r;
    return tpl;
  }

  // a tyre with a spoked silver rim, centred on its axle (x axis)
  const wheelCache = {};
  function wheelGeo(r) {
    if (wheelCache[r]) return wheelCache[r];
    const b = new G.MB();
    b.geo(G.PR.wheel, M4(0, 0, 0, 0.22, r, r), 0x161616);
    for (const sx of [-1, 1]) {
      b.geo(G.PR.wheel, M4(sx * 0.012, 0, 0, 0.2, r * 0.6, r * 0.6), 0xb9bdc2);
      for (let k = 0; k < 5; k++) b.box(sx * 0.115, 0, 0, 0.01, r * 1.05, 0.05, 0x7a7f86, 0, null, null), b.box(sx * 0.116, 0, 0, 0.012, 0.06, r * 1.05, 0x7a7f86);
      b.geo(G.PR.wheel, M4(sx * 0.02, 0, 0, 0.2, r * 0.18, r * 0.18), 0x4a4a4a);
    }
    return (wheelCache[r] = b.geometry());
  }
  G.wheelGeo = wheelGeo;
  G.carTemplate = carTemplate; G.CAR_PROFILES = PROFILES;

  // ---------- desert things ----------
  function camel(decorated) {
    const B = new G.Builders(), v = B.get('vc');
    const c = 0xb98a52;
    v.geo(G.PR.sphLow, M4(0, 1.55, 0, 0.45, 0.42, 0.85), c);
    v.geo(G.PR.sphLow, M4(0, 1.95, 0.05, 0.3, 0.35, 0.4), c); // hump
    for (const sx of [-0.25, 0.25]) for (const sz of [-0.6, 0.6]) {
      v.geo(capsule(0.09, 0.06, 0.9), M4(sx, 1.4, sz, 1, 1, 1), c);
      v.geo(capsule(0.06, 0.06, 0.6), M4(sx, 0.62, sz, 1, 1, 1), c);
    }
    v.geo(capsule(0.12, 0.09, 0.9), M4(0, 1.6, -0.75, 1, 1, 1, -2.3, 0, 0), c); // neck
    v.geo(G.PR.sphLow, M4(0, 2.2, -1.42, 0.13, 0.13, 0.25), c); // head
    v.geo(G.PR.sphLow, M4(0, 2.12, -1.62, 0.09, 0.08, 0.1), 0xa47a48);
    for (const sx of [-1, 1]) v.geo(G.PR.sphLow, M4(sx * 0.1, 2.3, -1.32, 0.03, 0.06, 0.03), c);
    if (decorated) {
      v.box(0, 1.92, 0, 0.95, 0.12, 1.1, 0xc62828);
      for (let i = 0; i < 10; i++) v.box(i % 2 ? 0.48 : -0.48, 1.78, -0.5 + (i >> 1) * 0.25, 0.04, 0.25, 0.08, [0xfdd835, 0x1e88e5, 0x43a047, 0xff4fa3][i % 4]);
      v.geo(G.PR.sphLow, M4(0, 1.95, -1.0, 0.16, 0.05, 0.16), 0xfdd835);
    }
    return B.template();
  }
  function sandbags() {
    const B = new G.Builders(), v = B.get('vc');
    for (let i = 0; i < 4; i++) v.geo(G.PR.sphLow, M4(-0.75 + i * 0.5, 0.18, 0, 0.3, 0.17, 0.22), 0xc8b27a);
    for (let i = 0; i < 3; i++) v.geo(G.PR.sphLow, M4(-0.5 + i * 0.5, 0.48, 0, 0.3, 0.17, 0.22), 0xbfa66c);
    v.box(0.95, 0.4, 0, 0.08, 0.8, 0.08, 0xff5a1f);
    return B.template();
  }
  function hut() {
    const b = new G.MB();
    G.cyl(b, 0, 0, 0, 1.8, 1.9, 0xc9a37a);
    b.geo(G.PR.cone, M4(0, 2.6, 0, 2.2, 1.6, 2.2), 0xb89a5a);
    G.cyl(b, 0, 1.25, 0, 1.82, 0.12, 0xf4efe4);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.box(Math.cos(a) * 1.81, 0.6, Math.sin(a) * 1.81, 0.14, 0.14, 0.02, [0xc62828, 0x1e88e5, 0xfdd835][i % 3], -a + Math.PI / 2); }
    b.box(0, 0.8, -1.79, 0.8, 1.6, 0.08, 0x4e342e);
    return b.geometry();
  }
  function kikar() {
    const b = new G.MB();
    b.geo(capsule(0.12, 0.16, 2.2), M4(0, 2.2, 0, 1, 1, 1, 0.12, 0, 0.1), 0x5d4630);
    b.geo(capsule(0.07, 0.09, 1.2), M4(0.15, 2.0, 0.1, 1, 1, 1, 0.5, 0, -0.9), 0x5d4630);
    b.geo(capsule(0.07, 0.09, 1.1), M4(-0.1, 1.9, -0.1, 1, 1, 1, -0.4, 0, 0.8), 0x5d4630);
    for (const [x, y, z, s] of [[0, 2.5, 0, 1.8], [1.0, 2.3, 0.4, 1.1], [-0.9, 2.25, -0.3, 1.2]]) b.geo(G.PR.sphLow, M4(x, y, z, s, s * 0.32, s * 0.9), 0x6b7d3a);
    return b.geometry();
  }
})(window.G);
