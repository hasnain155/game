// Galli Dash — core.js
// Shared helpers, procedural textures, a small mesh builder that merges many
// boxes into one draw call, and the vehicle / prop models.
'use strict';
window.G = window.G || {};
(function (G) {
  const T = THREE;

  // ---------- small helpers ----------
  G.rand = (a, b) => a + Math.random() * (b - a);
  G.ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  G.pick = (a) => a[Math.floor(Math.random() * a.length)];
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.chance = (p) => Math.random() < p;
  const { rand, ri, pick } = G;

  function cv(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  }
  function tex(c, repeat, linear) {
    const t = new T.CanvasTexture(c);
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
    if (!linear) t.encoding = T.sRGBEncoding;
    return t;
  }
  G.tex = tex;
  // Turns a picture into a bump (normal) map: dark areas read as dents, so bricks,
  // window frames and asphalt grain catch the light like real surfaces.
  function normalMap(src, strength, repeat) {
    const w = src.width, h = src.height;
    const d = src.getContext('2d').getImageData(0, 0, w, h).data;
    const [c, x] = cv(w, h);
    const out = x.createImageData(w, h), o = out.data;
    const L = (i, j) => { i = (i + w) % w; j = (j + h) % h; const k = (j * w + i) * 4; return (d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11) / 255; };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = (L(i + 1, j) - L(i - 1, j)) * strength, dy = (L(i, j + 1) - L(i, j - 1)) * strength;
      const len = Math.hypot(dx, dy, 1), k = (j * w + i) * 4;
      o[k] = (-dx / len * 0.5 + 0.5) * 255; o[k + 1] = (dy / len * 0.5 + 0.5) * 255; o[k + 2] = (1 / len * 0.5 + 0.5) * 255; o[k + 3] = 255;
    }
    x.putImageData(out, 0, 0);
    return tex(c, repeat, true);
  }
  G.normalMap = normalMap;
  // Roughness map (green channel): dark glass is glossy, walls are matte with random wear.
  function roughMap(src, style) {
    const w = src.width, h = src.height;
    const d = src.getContext('2d').getImageData(0, 0, w, h).data;
    const [c, x] = cv(w, h);
    const out = x.createImageData(w, h), o = out.data;
    for (let i = 0; i < w * h; i++) {
      const k = i * 4, L = (d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11) / 255;
      const glassy = style === 'glass' ? L < 0.6 : L < 0.22;
      const v = glassy ? 25 + Math.random() * 25 : 185 + Math.random() * 60 - (style === 'brick' ? 0 : L * 30);
      o[k] = o[k + 1] = o[k + 2] = v; o[k + 3] = 255;
    }
    x.putImageData(out, 0, 0);
    return tex(c, true, true);
  }
  function roadRough() {
    const [c, x] = cv(256, 256);
    x.fillStyle = 'rgb(215,215,215)'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2500; i++) { const v = 150 + Math.random() * 105 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3); }
    // polished tyre tracks and smooth patches hold water and shine
    x.fillStyle = 'rgba(70,70,70,0.55)';
    for (const lx of [0.18, 0.32, 0.43, 0.57, 0.68, 0.82]) x.fillRect(lx * 256 - 7, 0, 14, 256);
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(40,40,40,0.5)'; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 30, 6 + Math.random() * 20, Math.random() * 3, 0, 7); x.fill(); }
    return tex(c, true, true);
  }
  // soft contact shadow textures (ambient occlusion)
  function aoTex(radial) {
    const [c, x] = cv(64, 64);
    const g = radial ? x.createRadialGradient(32, 32, 2, 32, 32, 32) : x.createLinearGradient(0, 64, 0, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.45, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return tex(c, false, true);
  }
  function speckle(x, w, h, n, a, dark) {
    for (let i = 0; i < n; i++) {
      const v = dark ? 0 : 255;
      x.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`;
      x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  }
  const UR = '"Noto Nastaliq Urdu", "Noto Naskh Arabic", "Jameel Noori Nastaleeq", serif';
  const EN = '"Baloo 2", "Trebuchet MS", sans-serif';
  // Writes text centred in a box, shrinking it until it fits.
  function fitText(x, text, cx, cy, maxW, size, font, weight) {
    let s = size;
    do { x.font = `${weight || 700} ${s}px ${font}`; s -= 2; } while (x.measureText(text).width > maxW && s > 8);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, cx, cy);
  }
  G.fitText = fitText; G.UR = UR; G.EN = EN;

  // ---------- facade textures (tile = 16 m wide x 10.5 m tall: 4 windows x 3 floors) ----------
  const FW = 512, FH = 384;
  let TS = 1; // texture detail: 2 on High and Ultra
  function facade(style) {
    const [c, x] = cv(FW * TS, FH * TS);
    const [ce, xe] = cv(FW * TS, FH * TS);
    x.scale(TS, TS); xe.scale(TS, TS);
    xe.fillStyle = '#000'; xe.fillRect(0, 0, FW, FH);
    if (style === 'brick') {
      x.fillStyle = '#c98a63'; x.fillRect(0, 0, FW, FH);
      for (let y = 0; y < FH; y += 8) {
        const off = (y / 8) % 2 ? 8 : 0;
        for (let i = -16; i < FW; i += 16) {
          const k = 0.85 + Math.random() * 0.3;
          x.fillStyle = `rgb(${190 * k | 0},${110 * k | 0},${78 * k | 0})`;
          x.fillRect(i + off + 1, y + 1, 14, 6);
        }
      }
    } else if (style === 'glass') {
      x.fillStyle = '#e9eef2'; x.fillRect(0, 0, FW, FH);
    } else {
      x.fillStyle = '#f5f2ea'; x.fillRect(0, 0, FW, FH);
      speckle(x, FW, FH, 1600, 0.08, true);
      // rain streaks
      for (let i = 0; i < 30; i++) {
        x.fillStyle = 'rgba(80,70,60,0.05)';
        x.fillRect(Math.random() * FW, Math.random() * FH, 3 + Math.random() * 6, 30 + Math.random() * 90);
      }
    }
    // parapet band at the top of each tile
    x.fillStyle = style === 'glass' ? '#cfd8de' : 'rgba(0,0,0,0.10)';
    x.fillRect(0, 0, FW, 10);
    const cw = FW / 4, ch = FH / 3;
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < 4; k++) {
        const ox = k * cw, oy = r * ch;
        const lit = Math.random() < 0.55;
        const warm = Math.random() < 0.7 ? '#ffd27a' : '#cfe8ff';
        if (style === 'glass') {
          x.fillStyle = '#3e6f93';
          x.fillRect(ox + 4, oy + 14, cw - 8, ch - 18);
          const g = x.createLinearGradient(ox, oy, ox + cw, oy + ch);
          g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0.0)'); g.addColorStop(1, 'rgba(255,255,255,0.18)');
          x.fillStyle = g; x.fillRect(ox + 4, oy + 14, cw - 8, ch - 18);
          x.fillStyle = '#9fb1bd'; x.fillRect(ox + cw / 2 - 1, oy + 14, 2, ch - 18);
          if (lit) { xe.fillStyle = warm; xe.globalAlpha = 0.75; xe.fillRect(ox + 6, oy + 16, cw - 12, ch - 22); xe.globalAlpha = 1; }
        } else {
          const wx = ox + 30, wy = oy + 30, ww = cw - 60, wh = ch - 50;
          if (style === 'brick') {
            // arched window with painted wooden shutters
            x.fillStyle = '#e8d9c0';
            x.beginPath(); x.moveTo(wx - 6, wy + wh + 6); x.lineTo(wx - 6, wy + 14); x.arc(wx + ww / 2, wy + 14, ww / 2 + 6, Math.PI, 0); x.lineTo(wx + ww + 6, wy + wh + 6); x.fill();
            x.fillStyle = '#26323a';
            x.beginPath(); x.moveTo(wx, wy + wh); x.lineTo(wx, wy + 14); x.arc(wx + ww / 2, wy + 14, ww / 2, Math.PI, 0); x.lineTo(wx + ww, wy + wh); x.fill();
            const sh = pick(['#2f7d6d', '#3b6ea5', '#7a4b2a', '#2f7d6d']);
            x.fillStyle = sh; x.fillRect(wx - 16, wy + 10, 14, wh - 10); x.fillRect(wx + ww + 2, wy + 10, 14, wh - 10);
            x.fillStyle = 'rgba(0,0,0,0.25)';
            for (let i = 0; i < 6; i++) { x.fillRect(wx - 16, wy + 14 + i * 9, 14, 2); x.fillRect(wx + ww + 2, wy + 14 + i * 9, 14, 2); }
          } else {
            x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(wx - 5, wy - 5, ww + 10, wh + 12);
            x.fillStyle = '#2c3a44'; x.fillRect(wx, wy, ww, wh);
            x.fillStyle = 'rgba(160,200,230,0.25)'; x.fillRect(wx + 3, wy + 3, ww / 2 - 4, wh - 6);
            // iron grill
            x.strokeStyle = '#6b6b6b'; x.lineWidth = 2;
            for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(wx + (ww * i) / 5, wy); x.lineTo(wx + (ww * i) / 5, wy + wh); x.stroke(); }
            x.beginPath(); x.moveTo(wx, wy + wh / 2); x.lineTo(wx + ww, wy + wh / 2); x.stroke();
            x.fillStyle = '#d8d2c4'; x.fillRect(wx - 8, wy + wh + 2, ww + 16, 6); // sill
          }
          if (lit) {
            xe.fillStyle = warm;
            if (style === 'brick') { xe.beginPath(); xe.moveTo(wx, wy + wh); xe.lineTo(wx, wy + 14); xe.arc(wx + ww / 2, wy + 14, ww / 2, Math.PI, 0); xe.lineTo(wx + ww, wy + wh); xe.fill(); }
            else xe.fillRect(wx, wy, ww, wh);
          }
        }
      }
    }
    // grime: dirty streaks under each window and dust collected near the floor line
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
      const gx = k * cw + 30 + Math.random() * (cw - 70), gy = r * ch + ch - 18;
      const g = x.createLinearGradient(0, gy, 0, gy + 40 + Math.random() * 50);
      g.addColorStop(0, 'rgba(40,32,24,0.22)'); g.addColorStop(1, 'rgba(40,32,24,0)');
      x.fillStyle = g; x.fillRect(gx, gy, 8 + Math.random() * 20, 90);
    }
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(30,25,20,${Math.random() * 0.06})`; x.fillRect(Math.random() * FW, Math.random() * FH, 2 + Math.random() * 5, 2 + Math.random() * 5); }
    // keep the top-left pixels plain wall: roofs sample them
    x.fillStyle = style === 'brick' ? '#b87a56' : style === 'glass' ? '#d7dde2' : '#ece8de';
    x.fillRect(0, 0, 8, 8);
    return { map: tex(c, true), emit: tex(ce, true), canvas: c, rough: roughMap(c, style) };
  }

  // ---------- shop sign atlas (4 x 8 cells of 256 x 128) ----------
  G.SIGNS = [
    ['چائے خانہ', 'Chai Khana'], ['جنرل سٹور', 'General Store'], ['موبائل سنٹر', 'Mobile Centre'], ['کباب ہاؤس', 'Kabab House'],
    ['مٹھائی', 'Sweets'], ['کپڑا ہاؤس', 'Cloth House'], ['بریانی سنٹر', 'Biryani Centre'], ['دودھ دہی', 'Milk & Dahi'],
    ['میڈیکل سٹور', 'Medical Store'], ['ٹیلر ماسٹر', 'Tailor Master'], ['تندور', 'Tandoor'], ['شوز سنٹر', 'Shoes Centre'],
    ['ہیئر سیلون', 'Hair Salon'], ['فروٹ شاپ', 'Fruit Shop'], ['حلیم', 'Haleem'], ['نہاری', 'Nihari'],
    ['پان شاپ', 'Paan Shop'], ['الیکٹرونکس', 'Electronics'], ['بیکری', 'Bakery'], ['کریانہ سٹور', 'Kiryana Store'],
    ['جوس کارنر', 'Juice Corner'], ['ہارڈ ویئر', 'Hardware'], ['کتاب گھر', 'Book House'], ['پراپرٹی ڈیلر', 'Property Dealer'],
    ['لسی', 'Lassi'], ['چاٹ', 'Chaat'], ['سموسے', 'Samosay'], ['پکوڑے', 'Pakoray'],
    ['کڑاہی', 'Karahi'], ['آپٹیکل', 'Optical'], ['جیولرز', 'Jewellers'], ['پرنٹنگ پریس', 'Printing Press'],
  ];
  const SIGN_COLORS = [
    ['#c8102e', '#fff'], ['#0b6e3a', '#fff'], ['#1d4fa3', '#fff'], ['#ffd400', '#b3001b'], ['#ff7a00', '#fff'],
    ['#ffffff', '#c8102e'], ['#6a1b9a', '#ffd400'], ['#00838f', '#fff'], ['#212121', '#ffd400'], ['#e91e63', '#fff'],
  ];
  function signAtlas() {
    const [c, x] = cv(1024, 1024);
    G.SIGNS.forEach((s, i) => {
      const cx = (i % 4) * 256, cy = Math.floor(i / 4) * 128;
      const [bg, fg] = SIGN_COLORS[(i * 7) % SIGN_COLORS.length];
      x.fillStyle = bg; x.fillRect(cx, cy, 256, 128);
      const g = x.createLinearGradient(0, cy, 0, cy + 128);
      g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
      x.fillStyle = g; x.fillRect(cx, cy, 256, 128);
      x.strokeStyle = fg; x.lineWidth = 5; x.strokeRect(cx + 6, cy + 6, 244, 116);
      x.fillStyle = fg;
      fitText(x, s[0], cx + 128, cy + 52, 220, 48, UR, 700);
      fitText(x, s[1].toUpperCase(), cx + 128, cy + 104, 220, 22, EN, 800);
    });
    const t = tex(c, false);
    return t;
  }
  G.signUV = (i) => { const u0 = (i % 4) / 4, v1 = 1 - Math.floor(i / 4) / 8; return [u0, v1 - 1 / 8, u0 + 0.25, v1]; };

  // ---------- truck art atlas (2 x 2 panels) ----------
  function artAtlas() {
    const [c, x] = cv(512, 512);
    const bright = ['#e6194b', '#ffe119', '#3cb44b', '#4363d8', '#f58231', '#911eb4', '#46f0f0', '#f032e6', '#ffffff'];
    // panel 0: floral mandala on red
    x.fillStyle = '#b5121b'; x.fillRect(0, 0, 256, 256);
    for (let r = 120; r > 10; r -= 14) {
      x.fillStyle = bright[(r / 14 | 0) % bright.length];
      x.beginPath();
      for (let a = 0; a <= 24; a++) {
        const ang = (a / 24) * Math.PI * 2, rr = r * (a % 2 ? 0.86 : 1);
        x.lineTo(128 + Math.cos(ang) * rr, 128 + Math.sin(ang) * rr);
      }
      x.fill();
    }
    for (let i = 0; i < 4; i++) { // corner flowers
      const fx = i % 2 ? 228 : 28, fy = i > 1 ? 228 : 28;
      for (let p = 0; p < 6; p++) { x.fillStyle = bright[(p + i) % 9]; x.beginPath(); x.arc(fx + Math.cos(p) * 12, fy + Math.sin(p) * 12, 9, 0, 7); x.fill(); }
      x.fillStyle = '#ffe119'; x.beginPath(); x.arc(fx, fy, 7, 0, 7); x.fill();
    }
    // panel 1: slogan
    x.fillStyle = '#0d6b3c'; x.fillRect(256, 0, 256, 256);
    for (let i = 0; i < 16; i++) { x.fillStyle = bright[i % 9]; x.beginPath(); x.arc(256 + 8 + i * 16, 10, 8, 0, Math.PI); x.fill(); x.beginPath(); x.arc(256 + 8 + i * 16, 246, 8, Math.PI, 0); x.fill(); }
    x.fillStyle = '#ffe119';
    fitText(x, 'ماں کی دعا', 384, 90, 220, 54, UR, 700);
    x.fillStyle = '#ffffff';
    fitText(x, 'جنت کی ہوا', 384, 170, 220, 54, UR, 700);
    // panel 2: chevrons and scallops
    for (let i = 0; i < 16; i++) {
      x.fillStyle = bright[i % 9];
      x.beginPath(); x.moveTo(0, i * 16 + 256); x.lineTo(128, i * 16 + 256 + 16); x.lineTo(256, i * 16 + 256); x.lineTo(256, i * 16 + 256 + 16); x.lineTo(128, i * 16 + 256 + 32); x.lineTo(0, i * 16 + 256 + 16); x.fill();
    }
    x.strokeStyle = '#fff'; x.lineWidth = 3;
    for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(16 + i * 32, 256 + 128, 14, 0, 7); x.stroke(); }
    // panel 3: playful slogan with eyes
    x.fillStyle = '#ffd400'; x.fillRect(256, 256, 256, 256);
    x.fillStyle = '#1d4fa3'; x.fillRect(262, 262, 244, 244);
    for (const ex of [330, 438]) {
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, 330, 34, 22, 0, 0, 7); x.fill();
      x.fillStyle = '#111'; x.beginPath(); x.arc(ex, 330, 12, 0, 7); x.fill();
      x.strokeStyle = '#e6194b'; x.lineWidth = 4; x.beginPath(); x.ellipse(ex, 330, 38, 26, 0, 0, 7); x.stroke();
    }
    x.fillStyle = '#fff';
    fitText(x, 'پپو یار تنگ نہ کر', 384, 430, 220, 46, UR, 700);
    return tex(c, false);
  }
  G.artUV = (p) => { const u0 = (p % 2) * 0.5, v1 = p < 2 ? 1 : 0.5; return [u0, v1 - 0.5, u0 + 0.5, v1]; };

  // ---------- banners hung across the road (slide under) ----------
  G.BANNERS = [
    { bg: '#0b6e3a', fg: '#fff', ur: 'جشن آزادی مبارک', flag: true },
    { bg: '#c8102e', fg: '#ffe119', ur: 'سیل! سیل! سیل!' },
    { bg: '#ffffff', fg: '#1d4fa3', ur: 'خوش آمدید' },
    { bg: '#ffd400', fg: '#b3001b', ur: 'شادی مبارک' },
  ];
  function bannerAtlas() {
    const [c, x] = cv(512, 512);
    G.BANNERS.forEach((b, i) => {
      const y = i * 128;
      x.fillStyle = b.bg; x.fillRect(0, y, 512, 128);
      x.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 0; k < 512; k += 24) x.fillRect(k, y, 2, 128);
      if (b.flag) {
        x.fillStyle = '#fff'; x.fillRect(0, y, 90, 128);
        x.fillStyle = '#0b6e3a'; x.fillRect(90, y, 6, 128);
        x.fillStyle = '#fff'; x.beginPath(); x.arc(470, y + 64, 40, 0, 7); x.fill();
        x.fillStyle = b.bg; x.beginPath(); x.arc(482, y + 54, 36, 0, 7); x.fill();
        star(x, 470, y + 50, 12, '#fff');
      }
      x.fillStyle = b.fg;
      fitText(x, b.ur, b.flag ? 270 : 256, y + 62, b.flag ? 320 : 440, 70, UR, 700);
    });
    return tex(c, false);
  }
  function star(x, cx, cy, r, col) {
    x.fillStyle = col; x.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.fill();
  }
  G.bannerUV = (i) => [0, 1 - (i + 1) / 4, 1, 1 - i / 4];

  // ---------- road ----------
  function roadTex() {
    const [c, x] = cv(512, 512);
    x.scale(2, 2);
    x.fillStyle = '#45464b'; x.fillRect(0, 0, 256, 256);
    speckle(x, 256, 256, 3000, 0.18, false);
    speckle(x, 256, 256, 2000, 0.25, true);
    x.fillStyle = 'rgba(30,30,30,0.35)'; // tyre wear
    for (const lx of [0.18, 0.32, 0.43, 0.57, 0.68, 0.82]) x.fillRect(lx * 256 - 8, 0, 16, 256);
    x.fillStyle = '#e9e4d6';
    x.fillRect(6, 0, 5, 256); x.fillRect(245, 0, 5, 256);
    x.fillStyle = '#f2f0e8';
    for (const lx of [0.35, 0.65]) x.fillRect(lx * 256 - 3, 0, 6, 120);
    // cracks and patches
    x.strokeStyle = 'rgba(20,20,20,0.55)'; x.lineWidth = 1;
    for (let i = 0; i < 6; i++) { let px = Math.random() * 256, py = Math.random() * 256; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (Math.random() - 0.5) * 30; py += Math.random() * 20; x.lineTo(px, py); } x.stroke(); }
    x.fillStyle = 'rgba(30,30,32,0.45)'; for (let i = 0; i < 3; i++) x.fillRect(40 + Math.random() * 170, Math.random() * 220, 20 + Math.random() * 30, 14 + Math.random() * 20);
    x.setTransform(1, 0, 0, 1, 0, 0);
    G.roadCanvas = c;
    return tex(c, true);
  }

  // ---------- distant skyline (hills, minarets, domes, tanks) ----------
  function skylineTex() {
    const [c, x] = cv(2048, 256);
    // far hills
    x.fillStyle = '#7d93a1';
    x.beginPath(); x.moveTo(0, 256);
    for (let i = 0; i <= 2048; i += 16) x.lineTo(i, 150 - 45 * Math.sin(i / 260) - 25 * Math.sin(i / 97 + 1) - 12 * Math.sin(i / 31));
    x.lineTo(2048, 256); x.fill();
    x.fillStyle = '#5f7a6a';
    x.beginPath(); x.moveTo(0, 256);
    for (let i = 0; i <= 2048; i += 16) x.lineTo(i, 190 - 22 * Math.sin(i / 180 + 2) - 10 * Math.sin(i / 53));
    x.lineTo(2048, 256); x.fill();
    // city silhouettes
    x.fillStyle = '#4c5560';
    for (let i = 0; i < 2048;) {
      const w = 20 + Math.random() * 50, h = 20 + Math.random() * 45;
      x.fillRect(i, 256 - h, w, h);
      if (Math.random() < 0.4) x.fillRect(i + w * 0.3, 256 - h - 8, 10, 8); // water tank
      i += w + Math.random() * 10;
    }
    // mosques with minarets and domes
    for (let k = 0; k < 6; k++) {
      const mx = 150 + k * 340 + Math.random() * 80;
      x.fillStyle = '#56606b';
      x.fillRect(mx - 40, 200, 80, 56);
      x.beginPath(); x.arc(mx, 200, 26, Math.PI, 0); x.fill();
      x.beginPath(); x.moveTo(mx - 4, 176); x.lineTo(mx, 160); x.lineTo(mx + 4, 176); x.fill();
      for (const s of [-1, 1]) {
        const tx = mx + s * 52;
        x.fillRect(tx - 5, 130, 10, 126);
        x.fillRect(tx - 8, 150, 16, 5); x.fillRect(tx - 8, 185, 16, 5);
        x.beginPath(); x.moveTo(tx - 6, 130); x.lineTo(tx, 112); x.lineTo(tx + 6, 130); x.fill();
      }
    }
    // a tall tent-like mosque and a telecom tower for variety
    x.fillStyle = '#56606b';
    for (const s of [-1, 1]) { x.fillRect(1180 + s * 70, 90, 8, 166); x.beginPath(); x.moveTo(1180 + s * 70 - 2, 90); x.lineTo(1184 + s * 70, 66); x.lineTo(1190 + s * 70, 90); x.fill(); }
    x.beginPath(); x.moveTo(1120, 256); x.lineTo(1184, 175); x.lineTo(1250, 256); x.fill();
    x.fillRect(1700, 120, 4, 136); x.fillRect(1692, 140, 20, 4);
    return tex(c, true);
  }

  // ---------- power-up icons ----------
  G.POWER = {
    magnet: { name: 'Magnet', ur: 'مقناطیس', color: '#e53935' },
    kite: { name: 'Patang', ur: 'پتنگ', color: '#ff4fa3' },
    helmet: { name: 'Helmet', ur: 'ہیلمٹ', color: '#1e88e5' },
    double: { name: '2x Coins', ur: 'ڈبل', color: '#fbc02d' },
    chappal: { name: 'Super Chappal', ur: 'چپل', color: '#8d5524' },
  };
  function iconCanvas(kind) {
    const [c, x] = cv(128, 128);
    const p = G.POWER[kind];
    x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill();
    x.fillStyle = p.color; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round';
    if (kind === 'magnet') {
      x.lineWidth = 16; x.beginPath(); x.arc(64, 60, 22, Math.PI, 0, true); x.stroke();
      x.beginPath(); x.moveTo(42, 60); x.lineTo(42, 86); x.moveTo(86, 60); x.lineTo(86, 86); x.stroke();
      x.fillStyle = '#263238'; x.fillRect(34, 80, 16, 12); x.fillRect(78, 80, 16, 12);
    } else if (kind === 'kite') {
      x.beginPath(); x.moveTo(64, 22); x.lineTo(96, 58); x.lineTo(64, 100); x.lineTo(32, 58); x.closePath(); x.fill();
      x.strokeStyle = p.color; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 22); x.lineTo(64, 100); x.moveTo(32, 58); x.lineTo(96, 58); x.stroke();
      x.fillStyle = '#ffe119'; x.beginPath(); x.moveTo(64, 100); x.lineTo(56, 114); x.lineTo(72, 114); x.fill();
    } else if (kind === 'helmet') {
      x.beginPath(); x.arc(64, 72, 34, Math.PI, 0); x.fill(); x.fillRect(26, 70, 76, 10);
      x.fillStyle = p.color; x.fillRect(60, 40, 8, 30);
    } else if (kind === 'double') {
      x.font = `900 58px ${EN}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#5d3a00'; x.fillText('2x', 64, 70);
    } else {
      x.beginPath(); x.ellipse(64, 66, 22, 40, 0.5, 0, 7); x.fill();
      x.strokeStyle = p.color; x.lineWidth = 6; x.beginPath(); x.moveTo(48, 50); x.lineTo(80, 70); x.stroke();
      x.fillStyle = '#ffe119'; x.beginPath(); x.moveTo(30, 100); x.lineTo(40, 84); x.lineTo(46, 104); x.fill();
    }
    return c;
  }

  // ---------- junction direction signs ----------
  const signCache = {};
  G.dirSignTex = (zone, dir) => {
    const key = zone.id + dir;
    if (signCache[key]) return signCache[key];
    const [c, x] = cv(512, 256);
    x.fillStyle = '#0a6b3a'; x.fillRect(0, 0, 512, 256);
    x.strokeStyle = '#fff'; x.lineWidth = 8; x.strokeRect(10, 10, 492, 236);
    x.fillStyle = '#fff';
    // arrow
    x.save(); x.translate(dir === 'R' ? 430 : dir === 'L' ? 82 : 256, dir === 'S' ? 60 : 128);
    x.rotate(dir === 'R' ? 0 : dir === 'L' ? Math.PI : -Math.PI / 2);
    x.beginPath(); x.moveTo(-40, -12); x.lineTo(10, -12); x.lineTo(10, -32); x.lineTo(46, 0); x.lineTo(10, 32); x.lineTo(10, 12); x.lineTo(-40, 12); x.fill();
    x.restore();
    const cx = dir === 'R' ? 210 : dir === 'L' ? 300 : 256;
    fitText(x, zone.ur, cx, dir === 'S' ? 140 : 105, 330, 64, UR, 700);
    fitText(x, zone.name, cx, dir === 'S' ? 212 : 196, 330, 40, EN, 800);
    return (signCache[key] = tex(c, false));
  };

  // ---------- mesh builder: merges many shapes into one geometry ----------
  const _v = new T.Vector3(), _n = new T.Vector3(), _c = new T.Color(), _m3 = new T.Matrix3();
  class MB {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
    col(c) { if (typeof c === 'number') { _c.setHex(c); _c.convertSRGBToLinear(); } else _c.copy(c); return _c; }
    vert(x, y, z, nx, ny, nz, c, u, v) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c.r, c.g, c.b); this.u.push(u, v); }
    // a, b, c, d: [x,y,z] counter-clockwise seen from the front; uv: [u0,v0,u1,v1]
    quad(a, b, cc, d, color, uv) {
      const c = this.col(color);
      const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const u0 = uv ? uv[0] : 0.004, v0 = uv ? uv[1] : 0.996, u1 = uv ? uv[2] : 0.004, v1 = uv ? uv[3] : 0.996;
      const p = this.p, n = this.n, cl = this.c, u = this.u, r = c.r, g = c.g, bl = c.b;
      p.push(a[0], a[1], a[2], b[0], b[1], b[2], cc[0], cc[1], cc[2], a[0], a[1], a[2], cc[0], cc[1], cc[2], d[0], d[1], d[2]);
      for (let i = 0; i < 6; i++) { n.push(nx, ny, nz); cl.push(r, g, bl); }
      u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    }
    // Axis box centred at (cx, cy, cz) with base at cy - h/2. ry rotates it about its centre.
    // uv: [metres per tile across, metres per tile up] for facade textures.
    box(cx, cy, cz, w, h, d, color, ry, uv, opts) {
      const hw = w / 2, hh = h / 2, hd = d / 2;
      const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
      const P = (x, y, z) => [cx + x * cs + z * sn, cy + y, cz - x * sn + z * cs];
      const c = typeof color === 'number' ? color : color.getHex();
      const side = (wd) => (uv ? [0, 1 - h / uv[1], wd / uv[0], 1] : null);
      const o = opts || {};
      // +z, -z, +x, -x, top, bottom
      this.quad(P(-hw, -hh, hd), P(hw, -hh, hd), P(hw, hh, hd), P(-hw, hh, hd), c, side(w));
      this.quad(P(hw, -hh, -hd), P(-hw, -hh, -hd), P(-hw, hh, -hd), P(hw, hh, -hd), c, side(w));
      this.quad(P(hw, -hh, hd), P(hw, -hh, -hd), P(hw, hh, -hd), P(hw, hh, hd), c, side(d));
      this.quad(P(-hw, -hh, -hd), P(-hw, -hh, hd), P(-hw, hh, hd), P(-hw, hh, -hd), c, side(d));
      if (!o.noTop) this.quad(P(-hw, hh, hd), P(hw, hh, hd), P(hw, hh, -hd), P(-hw, hh, -hd), o.topColor ?? c, null);
      if (o.bottom) this.quad(P(-hw, -hh, -hd), P(hw, -hh, -hd), P(hw, -hh, hd), P(-hw, -hh, hd), c, null);
    }
    // box given by its base centre (bx, by, bz) — easier for props standing on the ground
    bbox(bx, by, bz, w, h, d, color, ry, uv, opts) { this.box(bx, by + h / 2, bz, w, h, d, color, ry, uv, opts); }
    // a flat textured panel facing +z rotated by ry, centred at (cx,cy,cz)
    panel(cx, cy, cz, w, h, ry, uv, color) {
      const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0), hw = w / 2, hh = h / 2;
      const P = (x, y) => [cx + x * cs, cy + y, cz - x * sn];
      this.quad(P(-hw, -hh), P(hw, -hh), P(hw, hh), P(-hw, hh), color ?? 0xffffff, uv);
    }
    // add a three.js geometry transformed by matrix m
    // add a three.js geometry transformed by matrix m (color null keeps the geometry's own colours)
    geo(g, m, color) {
      const gi = g.index ? g.toNonIndexed() : g;
      const pos = gi.attributes.position, nor = gi.attributes.normal, uv = gi.attributes.uv, ca = gi.attributes.color;
      const own = color == null && ca;
      const c = own ? new T.Color() : this.col(color ?? 0xffffff).clone();
      _m3.getNormalMatrix(m);
      const e = m.elements, q = _m3.elements, P = pos.array, N = nor.array, U = uv ? uv.array : null, CA = own ? ca.array : null;
      const p = this.p, n = this.n, cl = this.c, u = this.u;
      for (let i = 0, k = 0; i < pos.count; i++, k += 3) {
        const x = P[k], y = P[k + 1], z = P[k + 2];
        p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        const a = N[k], b = N[k + 1], cz = N[k + 2];
        let nx = q[0] * a + q[3] * b + q[6] * cz, ny = q[1] * a + q[4] * b + q[7] * cz, nz = q[2] * a + q[5] * b + q[8] * cz;
        const l = Math.hypot(nx, ny, nz) || 1;
        n.push(nx / l, ny / l, nz / l);
        if (CA) cl.push(CA[k], CA[k + 1], CA[k + 2]); else cl.push(c.r, c.g, c.b);
        if (U) u.push(U[i * 2], U[i * 2 + 1]); else u.push(0, 0);
      }
    }
    get empty() { return this.p.length === 0; }
    geometry() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
      g.computeBoundingSphere();
      return g;
    }
  }
  G.MB = MB;

  // A set of builders, one per material, that turns into one mesh each.
  class Builders {
    constructor() { this.b = {}; }
    get(k) { return this.b[k] || (this.b[k] = new MB()); }
    meshes(group) {
      for (const k in this.b) {
        if (this.b[k].empty) continue;
        const m = new T.Mesh(this.b[k].geometry(), G.M[k]);
        m.matrixAutoUpdate = false; m.updateMatrix();
        m.castShadow = k !== 'road' && k !== 'glow' && k !== 'sand' && k !== 'ao' && k !== 'aoBlob';
        m.receiveShadow = k !== 'glow' && k !== 'ao' && k !== 'aoBlob';
        if (k === 'ao' || k === 'aoBlob') m.renderOrder = 1;
        group.add(m);
      }
    }
    template() {
      const out = [];
      for (const k in this.b) if (!this.b[k].empty) out.push({ geo: this.b[k].geometry(), mat: k });
      return out;
    }
  }
  G.Builders = Builders;
  G.instTemplate = (tpl) => {
    const g = new T.Group();
    const body = tpl.wheels ? new T.Group() : g; // cars: body on springs above spinning wheels
    if (body !== g) g.add(body);
    for (const p of tpl) { const m = new T.Mesh(p.geo, G.M[p.mat]); m.castShadow = p.mat !== 'glow'; m.receiveShadow = true; body.add(m); }
    if (tpl.wheels) {
      g.userData.wheels = tpl.wheels.map(([x, y, z]) => { const w = new T.Mesh(G.wheelGeo(tpl.wheelR), G.M.vc); w.position.set(x, y, z); w.castShadow = true; g.add(w); return w; });
      g.userData.body = body; g.userData.r = tpl.wheelR;
    }
    return g;
  };

  // reusable primitive geometries
  const PR = {};
  function prims() {
    PR.cyl = new T.CylinderGeometry(1, 1, 1, 12).toNonIndexed();
    PR.cyl6 = new T.CylinderGeometry(1, 1, 1, 6).toNonIndexed();
    PR.cone = new T.ConeGeometry(1, 1, 10).toNonIndexed();
    PR.sph = new T.SphereGeometry(1, 10, 8).toNonIndexed();
    PR.sphLow = new T.SphereGeometry(1, 6, 4).toNonIndexed();
    PR.pool = new T.SphereGeometry(1, 18, 4, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(); // smooth-edged puddle
    PR.hemiLow = new T.SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
    PR.hemi = new T.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
    PR.wheel = new T.CylinderGeometry(1, 1, 1, 12).rotateZ(Math.PI / 2).toNonIndexed();
  }
  G.PR = PR;
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
  G.mat4 = (x, y, z, sx, sy, sz, rx, ry, rz) => {
    _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e);
    return _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
  };
  const M4 = G.mat4;
  // helpers that add primitives to a builder
  G.cyl = (b, x, y, z, r, h, col, seg) => b.geo(seg === 6 ? PR.cyl6 : PR.cyl, M4(x, y + h / 2, z, r, h, r), col);
  G.sph = (b, x, y, z, r, col, sy) => b.geo(PR.sph, M4(x, y, z, r, r * (sy || 1), r), col);
  G.sphL = (b, x, y, z, r, col, sy) => b.geo(PR.sphLow, M4(x, y, z, r, r * (sy || 1), r), col);
  G.cone = (b, x, y, z, r, h, col) => b.geo(PR.cone, M4(x, y + h / 2, z, r, h, r), col);
  G.wheel = (b, x, y, z, r, w) => { b.geo(PR.wheel, M4(x, y, z, w, r, r), 0x1b1b1b); b.geo(PR.wheel, M4(x, y, z, w * 1.05, r * 0.5, r * 0.5), 0x9a9a9a); };

  // ---------- vehicles and obstacle models (front faces -z) ----------
  function rickshaw(body, trim) {
    const B = new Builders(), v = B.get('vc'), gl = B.get('glow');
    v.bbox(0, 0.35, 0.2, 1.3, 0.55, 1.9, body);
    v.bbox(0, 0.9, 0.55, 1.32, 0.12, 1.2, trim);
    v.bbox(0, 0.35, -0.95, 0.75, 0.9, 0.55, body); // nose
    v.bbox(0, 0.35, -1.2, 0.5, 0.25, 0.1, trim);
    v.bbox(0, 1.25, -0.85, 0.75, 0.55, 0.06, 0x8ab4c9); // windscreen
    for (const sx of [-0.6, 0.6]) { v.bbox(sx, 0.9, -0.55, 0.06, 0.95, 0.06, 0x222222); v.bbox(sx, 0.9, 1.05, 0.06, 0.95, 0.06, 0x222222); }
    v.bbox(0, 1.82, 0.2, 1.42, 0.1, 2.0, 0x1d1d1d); // canopy
    v.bbox(0, 1.62, 0.2, 1.44, 0.2, 2.02, trim, 0, null, { noTop: true }); // fringe band
    v.bbox(0, 0.95, 0.75, 1.1, 0.35, 0.35, 0x6b2b2b); // back seat
    v.bbox(0, 1.45, 1.2, 1.3, 0.25, 0.05, 0xffffff); // rear panel stripe
    G.wheel(v, 0, 0.28, -1.0, 0.28, 0.16);
    G.wheel(v, -0.62, 0.28, 0.75, 0.28, 0.16); G.wheel(v, 0.62, 0.28, 0.75, 0.28, 0.16);
    G.sph(gl, 0, 0.7, -1.24, 0.1, 0xfff2b0);
    G.sph(gl, -0.55, 0.55, 1.22, 0.07, 0xff3020); G.sph(gl, 0.55, 0.55, 1.22, 0.07, 0xff3020);
    return B.template();
  }
  function truck(cab) {
    const B = new Builders(), v = B.get('vc'), a = B.get('art'), gl = B.get('glow');
    v.bbox(0, 0.5, 0, 2.2, 0.4, 8.2, 0x2b2b2b); // chassis
    v.bbox(0, 0.9, -3.3, 2.3, 2.0, 1.7, cab); // cab
    v.bbox(0, 1.95, -4.16, 2.0, 0.8, 0.04, 0x9cc3d5); // windscreen
    v.bbox(0, 0.7, -4.25, 2.4, 0.35, 0.25, 0xd9d9d9); // bumper
    for (let i = 0; i < 12; i++) v.bbox(-1.1 + i * 0.2, 0.25, -4.38, 0.05, 0.45, 0.05, i % 2 ? 0xffd400 : 0xe6194b); // dangling chains
    v.bbox(0, 0.9, 1.0, 2.4, 2.6, 6.2, 0xb71c1c); // cargo box
    // decorated panels on cargo sides and back
    const p0 = G.artUV(0), p2 = G.artUV(2), p1 = G.artUV(1), p3 = G.artUV(3);
    for (let i = 0; i < 3; i++) {
      const z = -1.0 + i * 2.05;
      a.panel(1.21, 2.2, z, 2.0, 2.4, Math.PI / 2, i === 1 ? p0 : p2);
      a.panel(-1.21, 2.2, z, 2.0, 2.4, -Math.PI / 2, i === 1 ? p0 : p2);
    }
    a.panel(0, 2.2, 4.11, 2.3, 2.4, 0, p3);
    // crown (taj) above the cab, leaning forward
    a.panel(0, 3.45, -4.0, 2.4, 1.1, Math.PI, p1);
    v.bbox(0, 2.9, -3.95, 2.45, 0.08, 0.3, 0xffd400);
    a.panel(1.16, 1.9, -3.3, 1.6, 1.4, Math.PI / 2, p2);
    a.panel(-1.16, 1.9, -3.3, 1.6, 1.4, -Math.PI / 2, p2);
    for (const z of [-3.2, 1.6, 3.0]) for (const sx of [-1.05, 1.05]) G.wheel(v, sx, 0.5, z, 0.5, 0.4);
    G.sph(gl, -0.85, 0.95, -4.2, 0.15, 0xfff2b0); G.sph(gl, 0.85, 0.95, -4.2, 0.15, 0xfff2b0);
    for (let i = 0; i < 6; i++) G.sph(gl, -1.0 + i * 0.4, 3.1, -4.1, 0.06, [0xff3030, 0x30ff60, 0x40a0ff][i % 3]);
    return B.template();
  }
  function pickup(body) {
    const B = new Builders(), v = B.get('vc'), gl = B.get('glow');
    v.bbox(0, 0.3, 0, 1.5, 0.55, 3.6, body);
    v.bbox(0, 0.85, -1.05, 1.45, 0.8, 1.4, body);
    v.bbox(0, 1.15, -1.76, 1.3, 0.45, 0.04, 0x8ab4c9);
    for (const sx of [-0.73, 0.73]) v.bbox(sx, 0.85, 0.75, 0.05, 0.4, 2.0, body);
    v.bbox(0, 0.85, 1.76, 1.5, 0.4, 0.05, body);
    // sacks in the back
    for (let i = 0; i < 4; i++) v.bbox(-0.35 + (i % 2) * 0.7, 0.85, 0.3 + Math.floor(i / 2) * 0.8, 0.6, 0.45, 0.7, 0xd9c79e);
    for (const z of [-1.1, 1.1]) for (const sx of [-0.7, 0.7]) G.wheel(v, sx, 0.3, z, 0.3, 0.2);
    G.sph(gl, -0.5, 0.6, -1.82, 0.09, 0xfff2b0); G.sph(gl, 0.5, 0.6, -1.82, 0.09, 0xfff2b0);
    return B.template();
  }
  function bike(body, shirt) {
    const B = new Builders(), v = B.get('vc'), gl = B.get('glow');
    G.wheel(v, 0, 0.32, -0.7, 0.32, 0.1); G.wheel(v, 0, 0.32, 0.7, 0.32, 0.1);
    v.bbox(0, 0.4, 0, 0.35, 0.4, 1.2, body);
    v.bbox(0, 0.75, 0.15, 0.3, 0.14, 0.8, 0x111111);
    v.bbox(0, 0.6, -0.6, 0.12, 0.7, 0.12, 0x555555);
    v.bbox(0, 1.25, -0.62, 0.8, 0.06, 0.06, 0x333333);
    // rider
    v.bbox(0, 0.85, 0.1, 0.45, 0.65, 0.3, shirt);
    v.bbox(0, 1.5, 0.05, 0.28, 0.3, 0.28, 0x8d5a3b);
    v.bbox(0, 1.75, 0.07, 0.3, 0.1, 0.3, 0x1a1a1a);
    for (const sx of [-0.18, 0.18]) v.bbox(sx, 0.5, -0.1, 0.14, 0.45, 0.55, 0x2c2c2c);
    G.sph(gl, 0, 0.95, -0.72, 0.09, 0xfff2b0);
    return B.template();
  }
  function barrier() {
    const B = new Builders(), v = B.get('vc');
    for (let i = 0; i < 5; i++) v.bbox(-0.88 + i * 0.44, 0.15, 0, 0.44, 0.55, 0.35, i % 2 ? 0xffffff : 0xff5a1f);
    for (const sx of [-0.95, 0.95]) v.bbox(sx, 0, 0, 0.15, 0.95, 0.45, 0x333333);
    v.bbox(0, 0.7, 0, 2.1, 0.12, 0.3, 0xffd400);
    G.sph(B.get('glow'), 0, 0.88, 0, 0.09, 0xff7a1a);
    return B.template();
  }
  function cart() {
    const B = new Builders(), v = B.get('vc');
    v.bbox(0, 0.55, 0, 1.5, 0.12, 2.0, 0x8b5a2b);
    for (const sx of [-0.72, 0.72]) v.bbox(sx, 0.67, 0, 0.06, 0.18, 2.0, 0x6d4520);
    G.wheel(v, -0.8, 0.35, 0.3, 0.35, 0.08); G.wheel(v, 0.8, 0.35, 0.3, 0.35, 0.08);
    v.bbox(0, 0, -0.8, 0.08, 0.55, 0.08, 0x6d4520);
    v.bbox(0, 0.67, -1.25, 0.06, 0.06, 0.6, 0x6d4520); // handles
    const fruits = [0xff8f00, 0xffd000, 0xc62828, 0x7cb342];
    for (let i = 0; i < 26; i++) G.sphL(v, rand(-0.55, 0.55), 0.78 + rand(0, 0.22), rand(-0.85, 0.85), 0.13, fruits[i % 4]);
    return B.template();
  }
  function charpai() {
    const B = new Builders(), v = B.get('vc');
    for (const sx of [-0.55, 0.55]) for (const sz of [-0.95, 0.95]) v.bbox(sx, 0, sz, 0.1, 0.5, 0.1, 0x7a4a24);
    v.bbox(0, 0.42, 0, 1.2, 0.08, 2.0, 0x8b5a2b);
    for (let i = 0; i < 8; i++) v.bbox(-0.5 + i * 0.143, 0.47, 0, 0.07, 0.03, 1.85, i % 2 ? 0xe9d7a3 : 0xc0392b);
    return B.template();
  }
  function banner(i) {
    const B = new Builders(), v = B.get('vc'), bn = B.get('banner');
    for (const sx of [-1.15, 1.15]) v.bbox(sx, 0, 0, 0.12, 3.0, 0.12, 0x6d6d6d);
    bn.panel(0, 1.85, 0.0, 2.3, 1.2, 0, G.bannerUV(i));
    bn.panel(0, 1.85, -0.01, 2.3, 1.2, Math.PI, G.bannerUV(i));
    v.bbox(0, 2.48, 0, 2.4, 0.06, 0.06, 0x6d6d6d);
    return B.template();
  }
  function buffalo() {
    const B = new Builders(), v = B.get('vc');
    const c = 0x262626;
    v.bbox(0, 0.75, 0.1, 1.0, 0.85, 2.1, c);
    v.bbox(0, 1.0, -1.15, 0.55, 0.6, 0.7, c);
    v.bbox(0, 0.85, -1.55, 0.45, 0.35, 0.25, 0x3a3a3a);
    for (const sx of [-1, 1]) { v.bbox(sx * 0.4, 1.35, -1.2, 0.35, 0.1, 0.12, 0x5a4a3a, sx * 0.3); v.bbox(sx * 0.58, 1.45, -1.12, 0.1, 0.18, 0.1, 0x5a4a3a); }
    for (const sx of [-0.35, 0.35]) for (const sz of [-0.75, 0.85]) v.bbox(sx, 0, sz, 0.22, 0.8, 0.22, c);
    v.bbox(0, 1.0, 1.25, 0.08, 0.6, 0.08, c);
    return B.template();
  }
  function donkeyCart() {
    const B = new Builders(), v = B.get('vc');
    // donkey
    v.bbox(0, 0.7, -1.6, 0.45, 0.55, 1.1, 0x8a8a8a);
    v.bbox(0, 1.05, -2.25, 0.3, 0.45, 0.45, 0x8a8a8a);
    for (const sx of [-0.08, 0.08]) v.bbox(sx, 1.45, -2.2, 0.06, 0.3, 0.08, 0x777777);
    for (const sx of [-0.15, 0.15]) for (const sz of [-1.95, -1.25]) v.bbox(sx, 0, sz, 0.12, 0.72, 0.12, 0x6d6d6d);
    // cart with hay
    v.bbox(0, 0.55, 0.4, 1.5, 0.12, 2.2, 0x8b5a2b);
    v.bbox(0, 0.67, 0.4, 1.4, 0.9, 2.0, 0xd8b45a);
    G.wheel(v, -0.8, 0.45, 0.6, 0.45, 0.08); G.wheel(v, 0.8, 0.45, 0.6, 0.45, 0.08);
    for (const sx of [-0.3, 0.3]) v.bbox(sx, 0.7, -0.9, 0.06, 0.06, 1.2, 0x6d4520);
    return B.template();
  }
  // a stack of wooden crates; its pieces can break apart in multiphysics mode
  function crates() {
    const B = new Builders(), v = B.get('vc');
    const pieces = [];
    const add = (x, y, z, s, c) => { v.bbox(x, y, z, s, s, s, c); v.bbox(x, y + s * 0.45, z, s * 1.02, s * 0.06, s * 1.02, 0x5a3b1e); v.bbox(x, y + s * 0.05, z, s * 1.02, s * 0.06, s * 1.02, 0x5a3b1e); pieces.push([x, y + s / 2, z, s, c]); };
    add(-0.45, 0, -0.1, 0.75, 0xa67c4a); add(0.4, 0, 0.05, 0.72, 0x9a6f3f); add(-0.05, 0, 0.5, 0.7, 0xb08552);
    add(-0.2, 0.75, 0.0, 0.68, 0x9a6f3f); add(0.45, 0.72, 0.2, 0.6, 0xb08552);
    add(0.1, 1.42, 0.1, 0.55, 0xa67c4a);
    const t = B.template(); t.pieces = pieces; return t;
  }
  function coinGeo() {
    const g = new T.CylinderGeometry(0.42, 0.42, 0.1, 18);
    g.rotateX(Math.PI / 2);
    return g;
  }

  // ---------- init everything that needs the fonts ----------
  // quality: 'high' and 'medium' use physically based materials, 'low' uses cheaper ones
  G.initAssets = function (quality) {
    prims();
    TS = quality === 'ultra' || quality === 'high' ? 2 : 1;
    const plaster = facade('plaster'), brick = facade('brick'), glass = facade('glass');
    G.TEX = { sign: signAtlas(), art: artAtlas(), road: roadTex(), sky: skylineTex(), banner: bannerAtlas() };
    const pbr = quality !== 'low';
    G.PBR = pbr;
    const M = (p) => {
      const o = Object.assign({}, p); const r = o.roughness, m = o.metalness, ei = o.envMapIntensity;
      delete o.roughness; delete o.metalness; delete o.envMapIntensity;
      if (pbr) return new T.MeshStandardMaterial(Object.assign(o, { roughness: r ?? 0.85, metalness: m ?? 0, envMapIntensity: ei ?? 1 }));
      delete o.normalMap; delete o.normalScale;
      return new T.MeshLambertMaterial(o);
    };
    G.mat = M;
    const nScale = new T.Vector2(0.8, 0.8);
    const fm = (f, n, extra) => { const m = M(Object.assign({ map: f.map, emissiveMap: f.emit, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, normalMap: n, normalScale: nScale }, extra)); if (pbr) { m.roughnessMap = f.rough; m.roughness = 1; } return m; };
    G.M = {
      vc: M({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.35 }),
      skin: M({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.4 }),
      plaster: fm(plaster, pbr ? normalMap(plaster.canvas, 3, true) : null, { roughness: 0.9, envMapIntensity: 0.35 }),
      brick: fm(brick, pbr ? normalMap(brick.canvas, 4, true) : null, { roughness: 0.92, envMapIntensity: 0.35 }),
      glass: fm(glass, pbr ? normalMap(glass.canvas, 2, true) : null, { roughness: 0.18, metalness: 0.55, envMapIntensity: 1.4 }),
      sign: M({ map: G.TEX.sign, emissiveMap: G.TEX.sign, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.55, envMapIntensity: 0.4 }),
      art: M({ map: G.TEX.art, vertexColors: true, side: T.DoubleSide, roughness: 0.5 }),
      banner: M({ map: G.TEX.banner, vertexColors: true, side: T.DoubleSide, roughness: 0.9 }),
      glow: new T.MeshBasicMaterial({ vertexColors: true, color: 0x8a8a8a }),
      road: M({ map: G.TEX.road, normalMap: pbr ? normalMap(G.roadCanvas, 2.5, true) : null, normalScale: new T.Vector2(1, 1), roughness: 0.93, envMapIntensity: 0.3 }),
      ao: new T.MeshBasicMaterial({ map: aoTex(false), transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      aoBlob: new T.MeshBasicMaterial({ map: aoTex(true), transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      paint: pbr && (quality === 'high' || quality === 'ultra') ? new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.3 }) : M({ vertexColors: true, roughness: 0.22, metalness: 0.55, envMapIntensity: 1.3 }),
      carglass: M({ color: 0x0d141b, roughness: 0.05, metalness: 0.9, envMapIntensity: 1.6 }),
      chrome: M({ color: 0xd8d8d8, roughness: 0.18, metalness: 1, envMapIntensity: 1.2 }),
      sand: M({ vertexColors: true, roughness: 1, envMapIntensity: 0.3 }),
      puddle: M({ color: 0x101418, roughness: 0.04, metalness: 0.05, envMapIntensity: 0.95 }), // still water: dark, glossy, mirror-like at low angles
      coin: M({ color: 0xffc928, emissive: 0x6a4200, roughness: 0.25, metalness: 1, envMapIntensity: 1.5 }),
      wire: new T.LineBasicMaterial({ color: 0x161616 }),
    };
    G.M.coin.color.convertSRGBToLinear();
    { // soft glow sprites around street lamps at night
      const [c, x] = cv(64, 64); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.2, 'rgba(255,210,140,0.55)'); g.addColorStop(1, 'rgba(255,180,90,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      G.M.halo = new T.PointsMaterial({ size: 4.5, map: tex(c, false), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, color: 0xffffff });
    }
    G.coinGeo = coinGeo();
    G.ICON = {};
    for (const k in G.POWER) {
      const c = iconCanvas(k);
      G.ICON[k] = { tex: tex(c, false), url: c.toDataURL() };
    }
    G.tpl = {
      rickshaw: [rickshaw(0x1f8a4c, 0xffd400), rickshaw(0x1d4fa3, 0xffd400), rickshaw(0xffd400, 0x1f8a4c)],
      truck: [truck(0xffd400), truck(0x1f8a4c), truck(0xe6194b)],
      pickup: [pickup(0xf2f2f2), pickup(0x2f6db5), pickup(0xb71c1c)],
      bike: [bike(0xc62828, 0x3d6fb6), bike(0x222222, 0xe9e2cf), bike(0x1d4fa3, 0x8a3a2b)],
      barrier: [barrier()], cart: [cart()], charpai: [charpai()],
      banner: [banner(0), banner(1), banner(2), banner(3)],
      buffalo: [buffalo()], donkey: [donkeyCart()], crates: [crates()],
    };
    if (pbr) { G.M.road.roughnessMap = roadRough(); }
    G.aoBlobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    if (G.initModels) G.initModels();
  };
})(window.G);
