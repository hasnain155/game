// Galli Dash — worlds.js
// New worlds added on top of the Pakistani streets: New York (Midtown towers and Brooklyn
// brownstones) and a 1944 World War II old town and rail depot. Adds their buildings,
// vehicles (cabs, buses, limos, supercars, tanks), trains on rails, props, people, fires,
// searchlights, and night street lighting for every world.
'use strict';
(function (G) {
  const T = THREE;
  const { rand, ri, pick, chance, clamp } = G;
  const LANE = G.LANE, JW = G.JW, ROAD = 4, FOOT = 7, CH = 40;
  const laneX = (l) => (l - 1) * LANE;
  const M4 = (...a) => G.mat4(...a);
  const BOX = new T.BoxGeometry(1, 1, 1).toNonIndexed();

  // ------------------------------------------------------------------
  // Worlds group the streets. Turning usually keeps you in the same world;
  // now and then a junction leads to another world.
  G.WORLDS = [
    { id: 'pk', name: 'Pakistan', ur: 'پاکستان', about: 'Lahore bazaars, Islamabad, Pindi, GT Road and the desert', zones: ['lahore', 'isb', 'pindi', 'gt', 'houses', 'desert'] },
    { id: 'ny', name: 'New York', ur: 'نیو یارک', about: 'Midtown towers, yellow cabs, subway trains and Brooklyn', zones: ['ny', 'nyb'] },
    { id: 'ww', name: '1944', ur: '۱۹۴۴', about: 'A World War II old town, tanks, steam trains and searchlights', zones: ['ww', 'wwr'] },
  ];
  for (const z of G.ZONES) z.world = 'pk';
  { // high-class cars on Islamabad's Blue Area
    const isb = G.ZONES.find((z) => z.id === 'isb');
    if (isb) { isb.blockT.push('supercar', 'limo'); isb.movers.push('supercar', 'limo', 'supercar'); }
  }
  G.ZONES.push(
    {
      id: 'ny', world: 'ny', ny: true, name: 'Midtown Avenue', city: 'New York', ur: 'نیو یارک', noKites: true,
      facades: ['nyDeco', 'nyGlass', 'nyDeco', 'nyRed', 'nyGlass'], colors: [0xffffff, 0xf2ede4, 0xe8e2d6, 0xdfe6ea, 0xf6efe2],
      hMin: 22, hMax: 55, wMin: 9, wMax: 16, wires: 0, carts: 0, trees: 0.12, dhaba: 0, mosque: 0, bunting: 0, bill: 0.55,
      haze: 0xa9b4c2, ground: 0x55585c, pave: 0xa7a59f, rail: 0.55, signs: [0, 19],
      blockT: ['cab', 'cab', 'bus', 'supercar', 'limo', 'suv', 'cabv', 'firetruck'], movers: ['cab', 'cab', 'supercar', 'limo', 'sedan', 'suv', 'bus'],
      swap: { banner: 'scaffold', barrier: 'nybarrier', cart: 'hotdog', charpai: 'newsbox', crates: 'trash', truck: 'bus' }, train: 'subway',
    },
    {
      id: 'nyb', world: 'ny', ny: true, name: 'Brooklyn Brownstones', city: 'New York', ur: 'بروکلن', noKites: true,
      facades: ['nyBrown', 'nyRed', 'nyBrown'], colors: [0xffffff, 0xf3e7dc, 0xe9ddd2, 0xfff3ea],
      hMin: 10, hMax: 16, wMin: 6, wMax: 9, wires: 0, carts: 0, trees: 0.7, dhaba: 0, mosque: 0, bunting: 0, bill: 0.12, stoops: true,
      haze: 0xb6c0c8, ground: 0x66705a, pave: 0xa9a7a0, rail: 0.35, signs: [0, 19],
      blockT: ['cab', 'sedan', 'suv', 'cabv', 'supercar', 'trash'], movers: ['cab', 'sedan', 'suv', 'hatch', 'supercar'],
      swap: { banner: 'scaffold', barrier: 'nybarrier', cart: 'hotdog', charpai: 'newsbox', crates: 'trash', truck: 'firetruck' }, train: 'subway',
    },
    {
      id: 'ww', world: 'ww', war: true, name: 'Old Town, 1944', city: 'World War II', ur: 'جنگِ عظیم دوم', noKites: true,
      facades: ['ruin', 'ruinBrick', 'ruin'], colors: [0xffffff, 0xeee6da, 0xe2dbd0, 0xd9d2c8],
      hMin: 8, hMax: 15, wMin: 6, wMax: 11, wires: 0, carts: 0, trees: 0, dhaba: 0, mosque: 0, bunting: 0, fire: 0.45,
      haze: 0x8c7a66, ground: 0x6a6052, pave: 0x8d867b, rail: 0.4, signs: [20, 31],
      blockT: ['tank', 'mtruck', 'mjeep', 'hedgehog', 'mjeep', 'burnt'], movers: ['mjeep', 'mtruck', 'mjeep', 'tank'],
      swap: { banner: 'beam', barrier: 'wire', cart: 'rubble', charpai: 'sandbags', crates: 'hedgehog', truck: 'tank' }, train: 'steam',
    },
    {
      id: 'wwr', world: 'ww', war: true, depot: true, name: 'Rail Depot, 1944', city: 'World War II', ur: 'ریلوے ڈپو', noKites: true,
      facades: ['depot', 'ruinBrick', 'depot'], colors: [0xffffff, 0xeee6da, 0xe6ddd0],
      hMin: 7, hMax: 11, wMin: 10, wMax: 18, wires: 0, carts: 0, trees: 0, dhaba: 0, mosque: 0, bunting: 0, fire: 0.3,
      haze: 0x8f8170, ground: 0x5e584d, pave: 0x8a8378, rail: 1, signs: [20, 31],
      blockT: ['mtruck', 'tank', 'hedgehog', 'mjeep'], movers: ['mjeep', 'mtruck'],
      swap: { banner: 'beam', barrier: 'wire', cart: 'rubble', charpai: 'sandbags', crates: 'hedgehog', truck: 'mtruck' }, train: 'steam',
    },
  );

  // Obstacle sizes for the new things
  Object.assign(G.OB, {
    cab: { kind: 'block', len: 4.4, hw: 0.88, yt: 1.6 }, cabv: { kind: 'block', len: 5.0, hw: 0.92, yt: 2.3 },
    supercar: { kind: 'block', len: 4.5, hw: 0.98, yt: 1.25 }, limo: { kind: 'block', len: 6.6, hw: 0.94, yt: 1.45 },
    bus: { kind: 'block', len: 11, hw: 1.15, yt: 3.2 }, firetruck: { kind: 'block', len: 9, hw: 1.15, yt: 3.3 },
    tank: { kind: 'block', len: 6.6, hw: 1.15, yt: 2.4 }, mtruck: { kind: 'block', len: 7, hw: 1.1, yt: 3.1 },
    mjeep: { kind: 'block', len: 4.0, hw: 0.92, yt: 1.8 }, burnt: { kind: 'block', len: 4.4, hw: 0.88, yt: 1.45 },
    hedgehog: { kind: 'block', len: 1.6, hw: 0.95, yt: 1.9 }, trash: { kind: 'block', len: 1.5, hw: 0.95, yt: 1.55 },
    rubble: { kind: 'jump', len: 1.4, hw: 1.1, yt: 0.9 }, wire: { kind: 'jump', len: 0.8, hw: 1.15, yt: 1.0 },
    nybarrier: { kind: 'jump', len: 0.5, hw: 1.1, yt: 1.0 }, hotdog: { kind: 'jump', len: 2.2, hw: 0.7, yt: 1.15 },
    newsbox: { kind: 'jump', len: 0.7, hw: 1.1, yt: 0.95 },
    beam: { kind: 'slide', len: 0.5, hw: 1.2, yt: 3.0, yb: 1.2 }, scaffold: { kind: 'slide', len: 1.2, hw: 1.2, yt: 3.0, yb: 1.2 },
    subway: { kind: 'block', len: 36, hw: 1.12, yt: 3.6 }, steam: { kind: 'block', len: 31, hw: 1.12, yt: 3.8 },
  });
  // light things fly when knocked
  G.LIGHT_X = { rubble: 1, wire: 1, nybarrier: 1, newsbox: 1, hotdog: 1, scaffold: 1, beam: 1, trash: 1 };

  // Start in a chosen world: ?zone=ny in the address, or the menu's world picker
  try {
    const q = new URLSearchParams(location.search).get('zone');
    if (q) G.startZone = G.ZONES.find((z) => z.id === q) || null;
  } catch (e) { /* no address */ }
  G.zoneOn = (z) => !(G.CFG && G.CFG.worlds && G.CFG.worlds[z.world] === false);

  // ------------------------------------------------------------------
  // textures
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  let TS = 1;
  const FW = 512, FH = 384;
  function roughOf(src, glassL) {
    const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data;
    const [c, x] = cv(w, h); const out = x.createImageData(w, h), o = out.data;
    for (let i = 0; i < w * h; i++) {
      const k = i * 4, L = (d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11) / 255;
      const v = L < glassL ? 30 + Math.random() * 30 : 190 + Math.random() * 55;
      o[k] = o[k + 1] = o[k + 2] = v; o[k + 3] = 255;
    }
    x.putImageData(out, 0, 0);
    return G.tex(c, true, true);
  }
  function bricks(x, base, w, h, bw, bh, var1) {
    const c = new T.Color(base), R = c.r * 255, Gc = c.g * 255, Bc = c.b * 255;
    x.fillStyle = `rgb(${R * 0.62 | 0},${Gc * 0.62 | 0},${Bc * 0.62 | 0})`; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += bh) {
      const off = (y / bh) % 2 ? bw / 2 : 0;
      for (let i = -bw; i < w; i += bw) {
        const k = 1 - var1 / 2 + Math.random() * var1;
        x.fillStyle = `rgb(${Math.min(255, R * k) | 0},${Math.min(255, Gc * k) | 0},${Math.min(255, Bc * k) | 0})`;
        x.fillRect(i + off + 1, y + 1, bw - 2, bh - 2);
      }
    }
  }
  function grime(x, n, a) { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(25,20,16,${Math.random() * a})`; x.fillRect(Math.random() * FW, Math.random() * FH, 2 + Math.random() * 6, 2 + Math.random() * 6); } }
  function facadeW(style) {
    const [c, x] = cv(FW * TS, FH * TS), [ce, xe] = cv(FW * TS, FH * TS);
    x.scale(TS, TS); xe.scale(TS, TS);
    xe.fillStyle = '#000'; xe.fillRect(0, 0, FW, FH);
    const cw = FW / 4, ch = FH / 3;
    let plain = '#888';
    const glassWin = (wx, wy, ww, wh, frame) => {
      x.fillStyle = frame; x.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh);
      g.addColorStop(0, '#3d5466'); g.addColorStop(0.45, '#1c2731'); g.addColorStop(1, '#2d3f4d');
      x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
      x.fillStyle = 'rgba(200,225,245,0.18)'; x.fillRect(wx + 2, wy + 2, ww * 0.4, wh * 0.45);
    };
    const lit = (wx, wy, ww, wh, p, col) => { if (Math.random() < p) { xe.fillStyle = col || (Math.random() < 0.75 ? '#ffd38a' : '#d7e8ff'); xe.fillRect(wx, wy, ww, wh); } };
    if (style === 'nyBrown' || style === 'nyRed') {
      if (style === 'nyBrown') {
        x.fillStyle = '#6a4334'; x.fillRect(0, 0, FW, FH); plain = '#6a4334';
        for (let y = 0; y < FH; y += 24) { x.fillStyle = 'rgba(0,0,0,0.13)'; x.fillRect(0, y, FW, 1.5); for (let i = (y / 24) % 2 * 40; i < FW; i += 80) x.fillRect(i, y, 1.5, 24); }
        for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,220,190' : '20,10,5'},${Math.random() * 0.08})`; x.fillRect(Math.random() * FW, Math.random() * FH, 2, 2); }
      } else {
        bricks(x, '#86382a', FW, FH, 16, 8, 0.35); plain = '#7d3428';
        x.fillStyle = 'rgba(120,40,28,0.35)'; x.fillRect(0, 0, FW, FH);
      }
      for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
        const ox = k * cw, oy = r * ch, wx = ox + 34, wy = oy + 30, ww = cw - 68, wh = ch - 50;
        x.fillStyle = '#d8ccb4'; x.fillRect(wx - 9, wy - 15, ww + 18, 13); x.fillRect(wx - 6, wy + wh + 2, ww + 12, 7);
        x.fillStyle = '#c4b79c'; x.fillRect(wx + ww / 2 - 5, wy - 17, 10, 16);
        glassWin(wx, wy, ww, wh, '#161616');
        x.fillStyle = '#e8e2d4'; x.fillRect(wx, wy + wh / 2 - 1.5, ww, 3); x.fillRect(wx + ww / 2 - 1, wy, 2, wh);
        if (style === 'nyRed' && Math.random() < 0.22) { x.fillStyle = '#c9c9c4'; x.fillRect(wx + 6, wy + wh - 16, ww - 12, 15); x.fillStyle = '#8a8a86'; for (let i = 0; i < 4; i++) x.fillRect(wx + 8, wy + wh - 13 + i * 3, ww - 16, 1); }
        lit(wx, wy, ww, wh, 0.5);
      }
    } else if (style === 'nyDeco') {
      x.fillStyle = '#d6ccb8'; x.fillRect(0, 0, FW, FH); plain = '#d0c6b2';
      for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(60,50,40,${Math.random() * 0.06})`; x.fillRect(Math.random() * FW, Math.random() * FH, 2, 2); }
      for (let k = 0; k < 4; k++) {
        const ox = k * cw;
        x.fillStyle = '#e4dccb'; x.fillRect(ox, 0, 16, FH); x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(ox + 14, 0, 3, FH);
        for (let r = 0; r < 3; r++) {
          const oy = r * ch, wx = ox + 26, wy = oy + 14, ww = cw - 36, wh = ch - 46;
          glassWin(wx, wy, ww, wh, '#2a2a2a');
          x.fillStyle = '#2a2a2a'; x.fillRect(wx + ww / 3, wy, 2, wh); x.fillRect(wx + 2 * ww / 3, wy, 2, wh);
          // dark spandrel with a chevron pattern under each window
          x.fillStyle = '#4b4438'; x.fillRect(wx, wy + wh + 6, ww, ch - wh - 24);
          x.strokeStyle = '#a58e5c'; x.lineWidth = 2;
          for (let i = 0; i < 4; i++) { x.beginPath(); const cx0 = wx + (i + 0.5) * ww / 4; x.moveTo(cx0 - 8, wy + wh + 20); x.lineTo(cx0, wy + wh + 11); x.lineTo(cx0 + 8, wy + wh + 20); x.stroke(); }
          lit(wx, wy, ww, wh, 0.6);
        }
      }
    } else if (style === 'nyGlass') {
      const g = x.createLinearGradient(0, 0, FW, FH);
      g.addColorStop(0, '#30495c'); g.addColorStop(0.5, '#1a2a36'); g.addColorStop(1, '#2a4253');
      x.fillStyle = g; x.fillRect(0, 0, FW, FH); plain = '#5d6a72';
      // sky reflections
      for (let i = 0; i < 6; i++) { const y0 = Math.random() * FH; const g2 = x.createLinearGradient(0, y0, FW, y0 + 80); g2.addColorStop(0, 'rgba(170,205,230,0)'); g2.addColorStop(0.5, 'rgba(170,205,230,0.16)'); g2.addColorStop(1, 'rgba(170,205,230,0)'); x.fillStyle = g2; x.fillRect(0, y0, FW, 90); }
      x.fillStyle = '#8b98a2';
      for (let i = 0; i <= 8; i++) x.fillRect(i * FW / 8 - 1, 0, 3, FH);
      for (let r = 0; r <= 3; r++) { x.fillRect(0, r * ch - 3, FW, 7); }
      for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) {
        if (Math.random() < 0.55) { xe.fillStyle = Math.random() < 0.7 ? '#e6efff' : '#ffe2a8'; xe.globalAlpha = 0.75; xe.fillRect(i * FW / 8 + 3, r * ch + 5, FW / 8 - 6, ch - 12); xe.globalAlpha = 1; xe.fillStyle = 'rgba(0,0,0,0.5)'; for (let k = 0; k < 3; k++) xe.fillRect(i * FW / 8 + 3, r * ch + 30 + k * 30, FW / 8 - 6, 3); }
      }
    } else if (style === 'ruin' || style === 'ruinBrick' || style === 'depot') {
      if (style === 'ruin') {
        x.fillStyle = '#a39a8c'; x.fillRect(0, 0, FW, FH); plain = '#8f877b';
        for (let i = 0; i < 3500; i++) { x.fillStyle = `rgba(40,32,24,${Math.random() * 0.09})`; x.fillRect(Math.random() * FW, Math.random() * FH, 2, 2); }
        // plaster knocked off: bricks show through
        for (let i = 0; i < 7; i++) {
          const px = Math.random() * FW, py = Math.random() * FH, r0 = 15 + Math.random() * 40;
          x.save(); x.beginPath();
          for (let a = 0; a < 12; a++) { const rr = r0 * (0.6 + Math.random() * 0.6), an = (a / 12) * Math.PI * 2; x.lineTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr * 0.7); }
          x.closePath(); x.clip(); bricks(x, '#7b4a36', FW, FH, 16, 8, 0.3); x.restore();
        }
      } else if (style === 'ruinBrick') { bricks(x, '#5c3a2c', FW, FH, 16, 8, 0.3); plain = '#4e3428'; }
      else { bricks(x, '#7a4632', FW, FH, 16, 8, 0.3); plain = '#6d3f2e'; }
      for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
        const ox = k * cw, oy = r * ch;
        if (style === 'depot') {
          if (k % 2) continue;
          const wx = ox + 30, wy = oy + 26, ww = cw * 2 - 60, wh = ch - 40;
          x.fillStyle = '#c2b49a'; x.beginPath(); x.moveTo(wx - 6, wy + wh + 4); x.lineTo(wx - 6, wy + 30); x.arc(wx + ww / 2, wy + 30, ww / 2 + 6, Math.PI, 0); x.lineTo(wx + ww + 6, wy + wh + 4); x.fill();
          x.fillStyle = '#20262a'; x.beginPath(); x.moveTo(wx, wy + wh); x.lineTo(wx, wy + 30); x.arc(wx + ww / 2, wy + 30, ww / 2, Math.PI, 0); x.lineTo(wx + ww, wy + wh); x.fill();
          x.strokeStyle = '#555c5e'; x.lineWidth = 2;
          for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(wx + i * ww / 10, wy); x.lineTo(wx + i * ww / 10, wy + wh); x.stroke(); }
          for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(wx, wy + i * wh / 5); x.lineTo(wx + ww, wy + i * wh / 5); x.stroke(); }
          for (let i = 0; i < 10; i++) if (Math.random() < 0.3) { x.fillStyle = '#0b0b0b'; x.fillRect(wx + (i % 10) * ww / 10 + 1, wy + 30 + Math.random() * (wh - 40), ww / 10 - 2, wh / 5 - 2); }
          if (Math.random() < 0.15) { xe.fillStyle = '#ff9a3a'; xe.fillRect(wx, wy + 30, ww, wh - 30); }
          continue;
        }
        const wx = ox + 32, wy = oy + 28, ww = cw - 64, wh = ch - 48;
        x.fillStyle = '#c9bfae'; x.fillRect(wx - 6, wy + wh, ww + 12, 7);
        const rr = Math.random();
        if (rr < 0.25) { // boarded up
          x.fillStyle = '#17120e'; x.fillRect(wx, wy, ww, wh);
          for (let i = 0; i < 4; i++) { x.save(); x.translate(wx + ww / 2, wy + 10 + i * (wh / 4)); x.rotate(rand(-0.25, 0.25)); x.fillStyle = ['#6b5235', '#7d6142', '#5c462c'][i % 3]; x.fillRect(-ww / 2 - 4, -6, ww + 8, 12); x.restore(); }
        } else { // broken glass: a dark hole with jagged shards
          x.fillStyle = '#120e0b'; x.fillRect(wx, wy, ww, wh);
          x.fillStyle = 'rgba(120,140,150,0.45)';
          for (let i = 0; i < 4; i++) { x.beginPath(); const sx = wx + Math.random() * ww; x.moveTo(sx, wy); x.lineTo(sx + rand(-12, 12), wy + rand(10, 35)); x.lineTo(sx + rand(8, 20), wy); x.fill(); }
          if (Math.random() < 0.18) { xe.fillStyle = '#ff8a2a'; xe.fillRect(wx, wy, ww, wh); }
        }
        // scorch marks rising from the window
        if (Math.random() < 0.55) {
          const g = x.createRadialGradient(wx + ww / 2, wy, 4, wx + ww / 2, wy - 20, 60);
          g.addColorStop(0, 'rgba(10,8,6,0.75)'); g.addColorStop(1, 'rgba(10,8,6,0)');
          x.fillStyle = g; x.fillRect(wx - 50, wy - 80, ww + 100, 110);
        }
      }
      // soot along the top
      const g = x.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, 'rgba(15,12,10,0.4)'); g.addColorStop(1, 'rgba(15,12,10,0)');
      x.fillStyle = g; x.fillRect(0, 0, FW, 120);
    }
    // grime under windows
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
      const gx = k * cw + 30 + Math.random() * (cw - 70), gy = r * ch + ch - 16;
      const g = x.createLinearGradient(0, gy, 0, gy + 70);
      g.addColorStop(0, 'rgba(30,24,18,0.2)'); g.addColorStop(1, 'rgba(30,24,18,0)');
      x.fillStyle = g; x.fillRect(gx, gy, 8 + Math.random() * 18, 80);
    }
    grime(x, 700, 0.05);
    x.fillStyle = plain; x.fillRect(0, 0, 8, 8);
    return { map: G.tex(c, true), emit: G.tex(ce, true), canvas: c };
  }

  // English shop signs: 0-19 New York, 20-31 old Europe
  const SIGNS_W = [
    ['DELI', 'Sandwiches · Coffee'], ['PIZZA', 'By the slice'], ['BAGELS', 'Fresh every morning'], ['DINER', 'Open 24 hours'],
    ['PHARMACY', 'Open late'], ['COFFEE', 'Espresso bar'], ['BODEGA', 'Groceries · Snacks'], ['HOT DOGS', 'Since 1952'],
    ['THEATER', 'Tonight 8 PM'], ['HOTEL', 'Vacancy'], ['BOOKS', 'Used & rare'], ['LAUNDROMAT', 'Wash · Dry · Fold'],
    ['NOODLES', 'Hand pulled'], ['SHOES', 'Sneakers'], ['JEWELRY', 'Gold & silver'], ['BARBER', 'Walk-ins welcome'],
    ['DONUTS', 'Glazed daily'], ['GROCERY', 'Fruit · Flowers'], ['ELECTRONICS', 'Repairs'], ['RECORDS', 'Vinyl · CDs'],
    ['BOULANGERIE', 'Pain · Gâteaux'], ['CAFÉ', 'Bar · Tabac'], ['PHARMACIE', ''], ['HÔTEL', 'de la Gare'],
    ['BOUCHERIE', ''], ['LIBRAIRIE', 'Livres'], ['BAKERY', 'Est. 1921'], ['POST OFFICE', ''],
    ['TAILOR', 'Suits mended'], ['CINEMA', 'Newsreel daily'], ['GARAGE', 'Repairs · Fuel'], ['RAILWAY', 'Station →'],
  ];
  function signAtlasW() {
    const [c, x] = cv(1024, 1024);
    const NYC = [['#1b1b1b', '#ffd400'], ['#c8102e', '#fff'], ['#0b3d91', '#fff'], ['#ffffff', '#c8102e'], ['#006b3f', '#fff'], ['#111', '#ff4fa3'], ['#f2a900', '#111'], ['#3a1f5d', '#7ef9ff']];
    const OLD = [['#233d2c', '#e9dcb5'], ['#5b1d1d', '#efe2c0'], ['#1f2a3a', '#e8d9b0'], ['#e8dcc0', '#3a2a1a']];
    SIGNS_W.forEach((s, i) => {
      const cx = (i % 4) * 256, cy = Math.floor(i / 4) * 128;
      const old = i >= 20;
      const [bg, fg] = old ? OLD[i % OLD.length] : NYC[(i * 3) % NYC.length];
      x.fillStyle = bg; x.fillRect(cx, cy, 256, 128);
      const g = x.createLinearGradient(0, cy, 0, cy + 128); g.addColorStop(0, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
      x.fillStyle = g; x.fillRect(cx, cy, 256, 128);
      x.fillStyle = fg;
      if (old) {
        x.strokeStyle = fg; x.lineWidth = 2; x.strokeRect(cx + 8, cy + 8, 240, 112);
        G.fitText(x, s[0], cx + 128, cy + (s[1] ? 54 : 64), 226, 44, 'Georgia, "Times New Roman", serif', 700);
        if (s[1]) G.fitText(x, s[1], cx + 128, cy + 98, 220, 22, 'Georgia, serif', 400);
        for (let k = 0; k < 500; k++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.25})`; x.fillRect(cx + Math.random() * 256, cy + Math.random() * 128, 2, 2); }
      } else {
        x.shadowColor = fg; x.shadowBlur = 10;
        G.fitText(x, s[0], cx + 128, cy + 52, 230, 56, '"Baloo 2", "Arial Black", sans-serif', 800);
        x.shadowBlur = 0;
        G.fitText(x, s[1].toUpperCase(), cx + 128, cy + 100, 220, 20, '"Baloo 2", Arial, sans-serif', 700);
      }
    });
    return G.tex(c, false);
  }
  // Billboards: 2 x 4 made-up adverts (512 x 256 each)
  const BILLS = [
    ['GALLI DASH', 'Run the world · Play free', '#ff2e7e', '#ffcf1f'], ['FIZZ COLA', 'Taste the city', '#c8102e', '#ffffff'],
    ['BROADWAY TONIGHT', 'The Skyline Musical', '#1a0b3a', '#ffd76a'], ['SKYLINE AIR', 'Fly anywhere', '#0b5cad', '#ffffff'],
    ['PIZZA SLICE $1', 'Hot · Fresh · Fast', '#ffb300', '#7a1010'], ['VORTEX GT', 'The future of speed', '#0d0d0d', '#33e1ff'],
    ['NEON NIGHTS', 'Live music every night', '#290040', '#ff4fd8'], ['STARLIGHT HOTEL', 'Rooms with a view', '#0d2a24', '#f4e3b0'],
  ];
  function billAtlas() {
    const [c, x] = cv(1024, 1024);
    BILLS.forEach(([a, b, bg, fg], i) => {
      const cx = (i % 2) * 512, cy = Math.floor(i / 2) * 256;
      const g = x.createLinearGradient(cx, cy, cx + 512, cy + 256);
      g.addColorStop(0, bg); g.addColorStop(1, '#000');
      x.fillStyle = g; x.fillRect(cx, cy, 512, 256);
      for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; x.beginPath(); x.arc(cx + Math.random() * 512, cy + Math.random() * 256, 20 + Math.random() * 70, 0, 7); x.fill(); }
      x.strokeStyle = fg; x.lineWidth = 8; x.shadowColor = fg; x.shadowBlur = 18; x.strokeRect(cx + 12, cy + 12, 488, 232);
      x.fillStyle = fg; G.fitText(x, a, cx + 256, cy + 110, 460, 84, '"Baloo 2", "Arial Black", sans-serif', 800);
      x.shadowBlur = 6; x.fillStyle = '#fff'; G.fitText(x, b, cx + 256, cy + 190, 440, 34, '"Baloo 2", Arial, sans-serif', 700);
      x.shadowBlur = 0;
    });
    return G.tex(c, false);
  }
  const billUV = (i) => { const u0 = (i % 2) / 2, v1 = 1 - Math.floor(i / 2) / 4; return [u0, v1 - 0.25, u0 + 0.5, v1]; };
  function blobTex(stops) {
    const [c, x] = cv(64, 64); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [o, col] of stops) g.addColorStop(o, col);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return G.tex(c, false);
  }

  // ------------------------------------------------------------------
  // vehicles and obstacles (front faces -z, standing on y = 0)
  function bus(stripe, wall) {
    const B = new G.Builders(), v = B.get('vc'), p = B.get('paint'), gl = B.get('carglass'), glow = B.get('glow');
    const W = 2.3, L = 11, H = 3.1;
    p.bbox(0, 0.35, 0, W, H - 0.35, L, wall);
    gl.box(0, 2.12, 0.4, W + 0.02, 0.95, L - 2.6, 0xffffff);
    gl.box(0, 1.95, -L / 2 - 0.01, W - 0.25, 1.35, 0.04, 0xffffff);
    for (const s of [-1, 1]) { v.box(s * (W / 2 + 0.006), 1.15, 0, 0.012, 0.28, L * 0.96, stripe); v.box(s * (W / 2 + 0.006), 1.35, 0, 0.012, 0.06, L * 0.96, 0xffffff); }
    v.box(-W / 2 - 0.007, 1.4, -L / 2 + 1.6, 0.012, 2.2, 1.0, 0x2b3a44); // door
    v.bbox(0, H, 1.2, 1.7, 0.32, 3.2, 0xd6d6d6);
    glow.box(0, 2.85, -L / 2 - 0.02, 1.6, 0.26, 0.04, 0xffa000);
    v.box(0, 0.5, -L / 2 - 0.05, W, 0.3, 0.12, 0x222222); v.box(0, 0.5, L / 2 + 0.05, W, 0.3, 0.12, 0x222222);
    for (const s of [-1, 1]) { glow.box(s * 0.85, 0.85, -L / 2 - 0.03, 0.3, 0.16, 0.04, 0xfff3c4); glow.box(s * 0.9, 0.9, L / 2 + 0.03, 0.22, 0.3, 0.04, 0xff2a1a); }
    const tpl = B.template();
    tpl.wheels = [[-W / 2 + 0.18, 0.5, -L / 2 + 2.3], [W / 2 - 0.18, 0.5, -L / 2 + 2.3], [-W / 2 + 0.18, 0.5, L / 2 - 2.6], [W / 2 - 0.18, 0.5, L / 2 - 2.6]];
    tpl.wheelR = 0.5;
    return tpl;
  }
  function firetruck() {
    const B = new G.Builders(), v = B.get('vc'), p = B.get('paint'), gl = B.get('carglass'), glow = B.get('glow'), ch = B.get('chrome');
    const W = 2.3, L = 9;
    p.bbox(0, 0.4, -3.2, W, 2.4, 2.6, 0xc8102e);
    gl.box(0, 2.15, -4.51, W - 0.3, 0.8, 0.04, 0xffffff); gl.box(0, 2.1, -3.4, W + 0.02, 0.7, 1.4, 0xffffff);
    p.bbox(0, 0.4, 1.3, W, 2.0, 6.4, 0xc8102e);
    for (const s of [-1, 1]) { v.box(s * (W / 2 + 0.006), 1.0, 1.3, 0.012, 0.12, 6.2, 0xffffff); for (let k = 0; k < 4; k++) ch.box(s * (W / 2 + 0.01), 1.6, -0.9 + k * 1.5, 0.02, 0.5, 1.2, 0xffffff); }
    for (const s of [-0.5, 0.5]) ch.box(s, 2.65, 1.3, 0.08, 0.08, 7.5, 0xffffff);
    for (let k = 0; k < 14; k++) ch.box(0, 2.65, -2.2 + k * 0.55, 1.0, 0.05, 0.05, 0xffffff);
    glow.box(0, 2.9, -3.6, 1.6, 0.15, 0.3, 0xff2020);
    for (const s of [-1, 1]) glow.box(s * 0.85, 0.9, -4.52, 0.3, 0.16, 0.04, 0xfff3c4);
    v.box(0, 0.55, -4.6, W, 0.3, 0.15, 0xd9d9d9);
    const tpl = B.template();
    tpl.wheels = [[-W / 2 + 0.18, 0.5, -3.3], [W / 2 - 0.18, 0.5, -3.3], [-W / 2 + 0.18, 0.5, 2.6], [W / 2 - 0.18, 0.5, 2.6]];
    tpl.wheelR = 0.5;
    return tpl;
  }
  const OLIVE = 0x4b5320, OLIVE2 = 0x3b421a, TRACK = 0x2a2a26;
  function tank(col) {
    const B = new G.Builders(), v = B.get('vc');
    v.bbox(0, 0.55, 0.2, 2.0, 0.75, 5.6, col);
    v.geo(BOX, M4(0, 1.0, -2.75, 1.96, 0.55, 1.0, 0.55, 0, 0), col);
    for (const s of [-1, 1]) {
      v.bbox(s * 1.05, 0.08, 0, 0.42, 0.85, 6.3, TRACK);
      for (let k = 0; k < 6; k++) v.geo(G.PR.wheel, M4(s * 1.08, 0.45, -2.5 + k * 1.0, 0.44, 0.36, 0.36), 0x3a3a33);
      v.bbox(s * 1.05, 0.95, 0, 0.5, 0.08, 6.0, OLIVE2);
      v.geo(G.PR.cyl, M4(s * 1.02, 0.85, 0.8, 0.32, 0.01, 0.32, 0, 0, Math.PI / 2), 0xe8e4d4); // white roundel
    }
    G.cyl(v, 0, 1.3, 0.5, 0.95, 0.65, col);
    v.bbox(0, 1.3, 0.4, 1.5, 0.6, 1.9, col);
    G.cyl(v, 0, 1.95, 0.8, 0.32, 0.18, OLIVE2);
    v.geo(G.PR.cyl, M4(0, 1.68, -1.45, 0.09, 2.9, 0.09, Math.PI / 2 - 0.08, 0, 0), 0x2e3317);
    v.geo(G.PR.cyl, M4(0, 1.6, -0.35, 0.16, 0.6, 0.16, Math.PI / 2, 0, 0), 0x2e3317);
    for (let k = 0; k < 3; k++) v.bbox(rand(-0.6, 0.6), 1.3, 2.3 + k * 0.25, 0.5, 0.25, 0.2, 0x5e5a3a);
    return B.template();
  }
  function mtruck(cover) {
    const B = new G.Builders(), v = B.get('vc'), gl = B.get('carglass'), glow = B.get('glow');
    const W = 2.2, L = 7;
    v.bbox(0, 0.5, -2.75, 1.7, 0.9, 1.5, OLIVE); // bonnet
    v.bbox(0, 0.5, -1.55, W, 1.9, 1.1, OLIVE); // cab
    gl.box(0, 1.95, -2.11, W - 0.4, 0.55, 0.03, 0xffffff);
    v.bbox(0, 0.85, 1.4, W, 0.25, 4.6, OLIVE2);
    // canvas cover over hoops
    v.bbox(0, 1.1, 1.4, W, 1.4, 4.6, cover);
    v.geo(G.PR.cyl, M4(0, 2.5, 1.4, W / 2, 4.6, 0.45, Math.PI / 2, 0, 0), cover);
    for (const s of [-1, 1]) glow.box(s * 0.65, 1.05, -3.52, 0.22, 0.22, 0.04, 0xfff0b0);
    v.box(0, 0.75, -3.55, 1.9, 0.18, 0.12, 0x2a2a20);
    v.geo(G.PR.cyl, M4(0, 2.3, -2.05, 0.6, 0.01, 0.6, Math.PI / 2, 0, 0), 0xe8e4d4);
    const tpl = B.template();
    tpl.wheels = [[-W / 2 + 0.15, 0.48, -2.6], [W / 2 - 0.15, 0.48, -2.6], [-W / 2 + 0.15, 0.48, 1.2], [W / 2 - 0.15, 0.48, 1.2], [-W / 2 + 0.15, 0.48, 2.5], [W / 2 - 0.15, 0.48, 2.5]];
    tpl.wheelR = 0.48;
    return tpl;
  }
  function hedgehog() {
    const B = new G.Builders(), v = B.get('vc');
    const c = 0x5a4e44;
    v.geo(BOX, M4(0, 0.85, 0, 0.16, 2.3, 0.16, 0, 0, 0.75), c);
    v.geo(BOX, M4(0, 0.85, 0, 0.16, 2.3, 0.16, 0, 0, -0.75), c);
    v.geo(BOX, M4(0, 0.85, 0, 0.16, 2.3, 0.16, 0.75, 0, 0), c);
    v.geo(BOX, M4(0.5, 0.85, 0, 0.12, 2.1, 0.12, -0.7, 0.6, 0), 0x4a3f36);
    return B.template();
  }
  function rubble() {
    const B = new G.Builders(), v = B.get('vc');
    const cols = [0x8b8378, 0x7a6e60, 0x9c8f7d, 0x6d4a3a, 0x5a5550];
    for (let i = 0; i < 16; i++) G.sphL(v, rand(-1.0, 1.0), rand(0.05, 0.25), rand(-0.6, 0.6), rand(0.25, 0.5), pick(cols), 0.55);
    for (let i = 0; i < 10; i++) v.geo(BOX, M4(rand(-1, 1), rand(0.2, 0.6), rand(-0.5, 0.5), rand(0.2, 0.35), 0.1, 0.16, rand(0, 3), rand(0, 3), rand(0, 3)), pick([0x8a3e2b, 0x9d4a33]));
    v.geo(BOX, M4(0.2, 0.55, 0, 1.6, 0.12, 0.14, 0, 0.3, 0.35), 0x2c241c);
    return B.template();
  }
  function wire() {
    const B = new G.Builders(), v = B.get('vc');
    for (const s of [-1, 1]) {
      v.geo(BOX, M4(s * 1.05, 0.5, 0, 0.08, 1.2, 0.08, 0.5, 0, 0), 0x5d4630);
      v.geo(BOX, M4(s * 1.05, 0.5, 0, 0.08, 1.2, 0.08, -0.5, 0, 0), 0x5d4630);
    }
    const tor = new T.TorusGeometry(0.42, 0.012, 3, 14).toNonIndexed();
    for (let k = -7; k <= 7; k++) v.geo(tor, M4(k * 0.14, 0.45, 0, 1, 1, 1, 0, Math.PI / 2 + rand(-0.15, 0.15), 0), 0x8a8a8a);
    for (const y of [0.25, 0.85]) v.box(0, y, 0, 2.2, 0.015, 0.015, 0x777777);
    return B.template();
  }
  function beam() {
    const B = new G.Builders(), v = B.get('vc'), glow = B.get('glow');
    for (const s of [-1, 1]) v.bbox(s * 1.12, 0, 0, 0.22, 3.2, 0.22, 0x2a211a);
    v.geo(BOX, M4(0, 1.75, 0, 2.6, 0.42, 0.36, 0, 0, 0.08), 0x231a13);
    v.geo(BOX, M4(-0.3, 1.45, 0.05, 0.9, 0.18, 0.2, 0, 0, -0.35), 0x2e241b);
    for (let k = 0; k < 6; k++) glow.box(rand(-1.1, 1.1), 1.75 + rand(-0.15, 0.15), 0.19, 0.12, 0.05, 0.02, 0xff7a1a);
    for (let k = 0; k < 4; k++) v.box(rand(-1, 1), rand(1.3, 1.5), 0, 0.04, 0.4, 0.04, 0x1a1410);
    return B.template();
  }
  function scaffold() {
    const B = new G.Builders(), v = B.get('vc');
    const G1 = 0x2f4f3a;
    for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) v.bbox(s * 1.15, 0, z, 0.12, 3.0, 0.12, G1);
    v.bbox(0, 1.3, 0, 2.5, 0.35, 1.25, 0x3c5a44);
    for (let k = 0; k < 8; k++) v.box(-1.05 + k * 0.3, 1.47, -0.63, 0.3, 0.34, 0.02, k % 2 ? 0xff7a00 : 0xffffff);
    v.bbox(0, 1.65, -0.6, 2.4, 0.05, 0.05, G1); v.bbox(0, 2.3, -0.6, 2.4, 0.05, 0.05, G1);
    v.box(0, 2.0, -0.62, 2.3, 0.6, 0.01, 0xff8c1a);
    return B.template();
  }
  function nybarrier() {
    const B = new G.Builders(), v = B.get('vc');
    for (const s of [-1, 1]) { v.geo(BOX, M4(s * 1.0, 0.5, 0, 0.07, 1.05, 0.07, 0.35, 0, 0), 0xdddddd); v.geo(BOX, M4(s * 1.0, 0.5, 0, 0.07, 1.05, 0.07, -0.35, 0, 0), 0xdddddd); }
    for (const y of [0.55, 0.9]) for (let k = 0; k < 8; k++) v.box(-0.98 + k * 0.28, y, 0, 0.28, 0.2, 0.04, k % 2 ? 0xff6a00 : 0xffffff);
    B.get('glow').box(0.9, 1.05, 0, 0.12, 0.12, 0.12, 0xffa000);
    return B.template();
  }
  function hotdog() {
    const B = new G.Builders(), v = B.get('vc'), ch = B.get('chrome');
    ch.bbox(0, 0.35, 0, 1.15, 0.75, 1.9, 0xffffff);
    v.bbox(0, 0.35, 0, 1.17, 0.18, 1.92, 0xffd400);
    v.box(0, 0.75, 0, 1.18, 0.2, 1.4, 0x0b3d91);
    for (const z of [-0.7, 0.7]) G.wheel(v, 0, 0.2, z, 0.2, 1.2);
    v.bbox(0, 1.1, 0.6, 0.5, 0.05, 0.5, 0xdddddd);
    return B.template();
  }
  function newsbox() {
    const B = new G.Builders(), v = B.get('vc');
    [0xc8102e, 0x0b3d91, 0xffd400, 0x1b8a3a].forEach((c, i) => {
      const x = -0.84 + i * 0.56;
      v.bbox(x, 0, 0, 0.48, 0.88, 0.48, c);
      v.box(x, 0.62, -0.245, 0.36, 0.22, 0.01, 0xe8e8e8);
    });
    return B.template();
  }
  function trash() {
    const B = new G.Builders(), v = B.get('vc');
    v.bbox(0, 0.15, 0, 1.9, 1.15, 1.4, 0x1f5f3a);
    v.geo(BOX, M4(0, 1.38, 0.1, 1.95, 0.08, 1.5, -0.12, 0, 0), 0x173f28);
    G.wheel(v, -0.8, 0.12, -0.5, 0.12, 0.1); G.wheel(v, 0.8, 0.12, -0.5, 0.12, 0.1);
    for (let k = 0; k < 3; k++) G.sphL(v, rand(-0.6, 0.6), 1.45, rand(-0.3, 0.4), 0.28, 0x111111, 0.8);
    return B.template();
  }
  // A two-car New York subway train, silver with a blue stripe
  function subway() {
    const B = new G.Builders(), v = B.get('vc'), ch = B.get('chrome'), gl = B.get('carglass'), glow = B.get('glow');
    const W = 2.2;
    for (const zc of [-9, 9]) {
      ch.bbox(0, 0.62, zc, W, 2.85, 17.6, 0xffffff);
      v.box(0, 3.5, zc, W - 0.2, 0.14, 17.4, 0x9a9ea3);
      v.bbox(0, 0.15, zc, 1.8, 0.5, 15.5, 0x222222);
      for (const s of [-1, 1]) {
        gl.box(s * (W / 2 + 0.01), 2.3, zc, 0.02, 0.85, 16.4, 0xffffff);
        v.box(s * (W / 2 + 0.012), 1.55, zc, 0.012, 0.16, 17.4, 0x1e5bd6);
        for (const dz of [-6, -2, 2, 6]) v.box(s * (W / 2 + 0.015), 1.75, zc + dz, 0.012, 2.1, 1.3, 0x8f959c);
        for (const dz of [-7, 7]) G.wheel(v, s * 0.75, 0.42, zc + dz, 0.4, 0.2);
      }
    }
    gl.box(0, 2.3, -17.82, 1.5, 1.0, 0.04, 0xffffff);
    glow.box(0, 3.15, -17.83, 0.9, 0.3, 0.04, 0xffb000);
    for (const s of [-1, 1]) glow.box(s * 0.75, 1.1, -17.83, 0.25, 0.18, 0.04, 0xfff6d0);
    glow.box(0.75, 1.1, 17.83, 0.25, 0.18, 0.04, 0xff2a1a);
    return B.template();
  }
  // A steam locomotive pulling two box wagons
  function steam(wagon) {
    const B = new G.Builders(), v = B.get('vc'), glow = B.get('glow');
    const blk = 0x1c1c1e;
    // locomotive: z from -15.5 to -3.5
    v.geo(G.PR.cyl, M4(0, 2.0, -10.6, 0.85, 7.6, 0.85, Math.PI / 2, 0, 0), blk);
    v.geo(G.PR.cyl, M4(0, 2.0, -14.42, 0.87, 0.12, 0.87, Math.PI / 2, 0, 0), 0x3a3a3a);
    G.cyl(v, 0, 2.6, -13.4, 0.24, 1.15, blk); G.cyl(v, 0, 3.7, -13.4, 0.34, 0.2, blk);
    G.sph(v, 0, 2.85, -10.6, 0.35, 0x8a6a2a);
    v.bbox(0, 0.9, -5.6, 2.2, 2.6, 3.4, blk);
    v.bbox(0, 3.5, -5.6, 2.4, 0.15, 3.8, 0x2a2a2a);
    B.get('carglass').box(0, 2.6, -7.31, 1.4, 0.6, 0.03, 0xffffff);
    v.bbox(0, 0.55, -10, 1.9, 0.5, 11, 0x2a2a2a);
    for (const s of [-1, 1]) {
      for (const z of [-12.6, -10.8, -9.0]) { v.geo(G.PR.wheel, M4(s * 0.95, 0.75, z, 0.16, 0.75, 0.75), 0xa31a1a); v.geo(G.PR.wheel, M4(s * 1.0, 0.75, z, 0.05, 0.2, 0.2), 0xdddddd); }
      v.box(s * 1.04, 0.75, -10.8, 0.05, 0.08, 3.8, 0x9a9a9a);
      v.box(s * 1.1, 1.3, -10.6, 0.02, 0.05, 7.6, 0xc9a227);
    }
    v.geo(BOX, M4(0, 0.45, -15.6, 2.0, 0.6, 0.9, -0.6, 0, 0), 0x4a4a4a); // cow-catcher
    glow.box(0, 2.95, -14.5, 0.36, 0.36, 0.06, 0xfff2b0);
    // wagons
    for (const zc of [0.9, 10.5]) {
      v.bbox(0, 0.9, zc, 2.2, 2.6, 9.0, wagon);
      v.bbox(0, 3.5, zc, 2.3, 0.12, 9.1, 0x3a2a20);
      for (const s of [-1, 1]) {
        for (let k = 0; k < 9; k++) v.box(s * 1.105, 2.2, zc - 4 + k, 0.01, 2.5, 0.04, 0x2a1d15);
        v.box(s * 1.107, 2.0, zc, 0.012, 2.0, 1.8, 0x3e2a1e);
        for (const dz of [-3.2, 3.2]) G.wheel(v, s * 0.95, 0.5, zc + dz, 0.48, 0.16);
      }
      v.bbox(0, 0.5, zc, 1.8, 0.4, 8.6, 0x1f1f1f);
    }
    return B.template();
  }
  // geometry for static decoration
  function nyLampGeo() {
    const b = new G.MB();
    b.box(0, 0.15, 0, 0.42, 0.3, 0.42, 0x2d3b34);
    G.cyl(b, 0, 0, 0, 0.1, 7.6, 0x2d3b34);
    b.box(-0.7, 7.5, 0, 1.5, 0.1, 0.1, 0x2d3b34);
    b.box(-1.4, 7.32, 0, 0.6, 0.2, 0.36, 0x2d3b34);
    return b.geometry();
  }
  function gasLampGeo() {
    const b = new G.MB();
    G.cyl(b, 0, 0, 0, 0.07, 3.6, 0x161616);
    b.box(0, 3.4, 0, 0.5, 0.06, 0.06, 0x161616);
    b.box(0, 3.95, 0, 0.32, 0.08, 0.32, 0x161616);
    G.cone(b, 0, 4.0, 0, 0.26, 0.22, 0x161616);
    return b.geometry();
  }
  function waterTower(v, x, y, z) {
    for (const dx of [-0.8, 0.8]) for (const dz of [-0.8, 0.8]) v.bbox(x + dx, y, z + dz, 0.1, 1.4, 0.1, 0x3a3a3a);
    v.bbox(x, y + 1.3, z, 2.0, 0.1, 2.0, 0x4a4a4a);
    G.cyl(v, x, y + 1.4, z, 1.1, 2.4, 0x6b4a32);
    for (let k = 0; k < 3; k++) G.cyl(v, x, y + 1.7 + k * 0.7, z, 1.12, 0.05, 0x2a2a2a);
    G.cone(v, x, y + 3.8, z, 1.2, 0.9, 0x4a3828);
  }

  // ------------------------------------------------------------------
  // people for the new worlds
  function personSet(kind, n) {
    const out = [];
    const skins = [0xf1c6a0, 0xe0b08a, 0xc68a62, 0x8d5a3b, 0x5a3825, 0xb57a53];
    for (let i = 0; i < n; i++) {
      let spec;
      const kid = chance(0.22);
      if (kind === 'ny') {
        const woman = chance(0.5);
        spec = {
          h: kid ? rand(1.15, 1.4) : rand(1.6, 1.85), kid, skin: pick(skins), hair: pick([0x15100c, 0x3b2414, 0x7a4a24, 0xd8b25a, 0x222222]),
          hairStyle: woman ? pick(['ponytail', 'braid', 'short']) : 'short', cap: !woman && chance(0.3) ? 'cap' : null, capColor: pick([0x0b3d91, 0x111111, 0xc8102e]),
          top: pick([0x111111, 0x1e3a5f, 0x8e1b1b, 0xd9d9d9, 0xf2a900, 0x2e7d32, 0x6a1b9a, 0xffffff, 0x5d4037]), topType: 'tshirt', stripe: chance(0.3) ? 0xffffff : null,
          bottom: pick([0x2f4d7a, 0x1b1b1b, 0x6b6b6b, 0x3e3328]), bottomType: 'pants', shoes: pick([0xffffff, 0x111111, 0x8a3a2b]),
        };
      } else {
        const soldier = !kid && chance(0.35);
        spec = soldier ? {
          h: rand(1.68, 1.85), skin: pick(skins), hair: 0x2a1d12, hairStyle: 'short', cap: 'cap', capColor: OLIVE,
          top: 0x5b5f34, topType: 'tshirt', bottom: 0x5b5f34, bottomType: 'pants', vest: 0x4a4e2a, shoes: 0x2a1d12,
        } : {
          h: kid ? rand(1.15, 1.4) : rand(1.55, 1.8), kid, skin: pick(skins), hair: pick([0x15100c, 0x3b2414, 0x7a4a24, 0x9a9a9a]),
          hairStyle: chance(0.5) ? 'short' : pick(['braid', 'ponytail']), cap: chance(0.3) ? 'cap' : null, capColor: pick([0x3a3a3a, 0x5d4037]),
          top: pick([0x4e4a44, 0x5d4037, 0x37474f, 0x6d5d4b, 0x7a2e2e, 0x8a8170]), topType: kid ? 'tshirt' : chance(0.4) ? 'frock' : 'tshirt',
          bottom: pick([0x3e3a34, 0x2b2b2b, 0x4e4236]), bottomType: 'pants', vest: chance(0.4) ? pick([0x3a3530, 0x2b2b2b]) : null, shoes: 0x2a1d12,
        };
      }
      const p = G.buildPerson(spec);
      G.posePerson(p, i % 3 === 0 ? 'walk' : 'idle', rand(0, 3));
      p.root.updateMatrixWorld(true);
      const b = new G.MB();
      p.root.traverse((o) => { if (o.isMesh) b.geo(o.geometry, o.matrixWorld, null); });
      out.push(b.geometry());
    }
    return out;
  }

  // more runners to choose from
  G.CHARS.push(
    { name: 'Leo', age: 11, price: 1500, about: 'Skates to school through Brooklyn', world: 'ny', spec: { h: 1.4, kid: 1, skin: 0xe0b08a, hair: 0x5a3a20, hairStyle: 'short', cap: 'cap', capColor: 0x0b3d91, top: 0xc8102e, topType: 'tshirt', stripe: 0xffffff, bottom: 0x2f4d7a, bottomType: 'pants', shoes: 0xffffff } },
    { name: 'Mia', age: 13, price: 2000, about: 'Knows every subway line by heart', world: 'ny', spec: { h: 1.5, kid: 1, skin: 0xf1c6a0, hair: 0xd8b25a, hairStyle: 'ponytail', top: 0xffc107, topType: 'tshirt', bottom: 0x1b1b1b, bottomType: 'pants', shoes: 0xff4fa3 } },
    { name: 'Jamal', age: 16, price: 2500, about: 'Point guard, fastest feet on the block', world: 'ny', spec: { h: 1.74, skin: 0x5a3825, hair: 0x111111, hairStyle: 'short', top: 0x2e7d32, topType: 'tshirt', stripe: 0xffd400, bottom: 0x6b6b6b, bottomType: 'pants', shoes: 0xd32f2f } },
    { name: 'Dada Rashid', age: 68, price: 3500, about: 'Still beats his grandsons in a race', world: 'pk', spec: { h: 1.7, skin: 0x9a6440, hair: 0xe8e8e8, hairStyle: 'short', cap: 'topi', capColor: 0xffffff, top: 0xf4f1e8, topType: 'kameez', bottom: 0xf4f1e8, bottomType: 'shalwar', vest: 0x5d4037, shoes: 0x6d4c41 } },
    { name: 'Nani Zubeda', age: 64, price: 3500, about: 'Never late for the market', world: 'pk', spec: { h: 1.58, skin: 0xa86e48, hair: 0xeeeeee, hairStyle: 'hijab', top: 0x9575cd, topType: 'kameez', bottom: 0xffffff, bottomType: 'shalwar', shoes: 0x4e342e } },
    { name: 'Tom the Courier', age: 15, price: 4000, about: 'Carries letters across the old town, 1944', world: 'ww', spec: { h: 1.62, skin: 0xe8c4a0, hair: 0x7a4a24, hairStyle: 'short', cap: 'cap', capColor: OLIVE, top: 0x6b6b3a, topType: 'tshirt', bottom: 0x8a7a55, bottomType: 'pants', vest: 0x5d4f37, shoes: 0x3e2723 } },
    { name: 'Nurse Clara', age: 22, price: 4000, about: 'Runs supplies to the field hospital, 1944', world: 'ww', spec: { h: 1.66, skin: 0xf1c6a0, hair: 0x5a3a20, hairStyle: 'braid', top: 0xf2f2f2, topType: 'frock', stripe: 0xc8102e, bottom: 0x8a8a8a, bottomType: 'pants', shoes: 0x2a2a2a } },
    { name: 'Captain Noor', age: 24, price: 6000, about: 'Pilot on leave, loves a good sprint', world: 'pk', spec: { h: 1.68, skin: 0xb07a52, hair: 0x15100c, hairStyle: 'ponytail', cap: 'cap', capColor: 0x1a237e, top: 0x1a237e, topType: 'tshirt', stripe: 0xffd400, bottom: 0xf4f4f4, bottomType: 'pants', shoes: 0x111111 } },
    { name: 'Robo Z-1', age: 1, price: 10000, about: 'A friendly robot built in Islamabad', world: 'pk', spec: { h: 1.6, skin: 0xb0bec5, hair: 0x29b6f6, hairStyle: 'short', cap: 'cap', capColor: 0x29b6f6, top: 0x455a64, topType: 'tshirt', stripe: 0x29b6f6, bottom: 0x37474f, bottomType: 'pants', shoes: 0x29b6f6 } },
  );

  // ------------------------------------------------------------------
  // hook into asset creation
  const lightPool = blobTex([[0, 'rgba(255,226,170,0.95)'], [0.35, 'rgba(255,205,130,0.45)'], [1, 'rgba(255,190,110,0)']]);
  const baseInitAssets = G.initAssets;
  G.initAssets = function (quality) {
    TS = quality === 'ultra' || quality === 'high' ? 2 : 1;
    // models.js' initModels runs inside; extend it to build the new things too
    const baseModels = G.initModels;
    G.initModels = function () {
      if (baseModels) baseModels();
      const car = G.carTemplate, P = G.CAR_PROFILES;
      P.supercar = { len: 4.5, wid: 1.95, r: 0.34, body: [[-2.25, 0.5], [-2.18, 0.66], [-1.3, 0.82], [-1.15, 0.86], [-0.35, 1.16], [0.55, 1.18], [1.45, 0.98], [2.2, 0.92], [2.27, 0.55]],
        win: [[-1.0, 0.9], [-0.35, 1.12], [0.5, 1.14], [1.3, 0.97]], front: [[-1.15, 0.88], [-0.37, 1.14]], back: [[0.57, 1.16], [1.43, 0.99]] };
      P.limo = { len: 6.6, wid: 1.86, r: 0.36, body: [[-3.3, 0.62], [-3.2, 0.86], [-2.1, 0.94], [-1.9, 0.97], [-1.25, 1.44], [2.0, 1.44], [2.6, 1.0], [3.25, 0.96], [3.3, 0.62]],
        win: [[-1.82, 1.02], [-1.2, 1.39], [1.95, 1.39], [2.45, 1.03]], front: [[-1.9, 0.99], [-1.27, 1.42]], back: [[2.02, 1.42], [2.58, 1.02]] };
      Object.assign(G.tpl, {
        cab: [car('sedan', 0xf7c600, { taxi: true }), car('sedan', 0xffcc00, { taxi: true })],
        cabv: [car('van', 0xf7c600), car('van', 0xf2f2f2)],
        supercar: [0xd50000, 0x76ff03, 0xff6d00, 0xf5f5f5, 0x111111, 0x1565c0, 0xffd600].map((c) => car('supercar', c)),
        limo: [car('limo', 0x0d0d0d), car('limo', 0xf4f4f4), car('limo', 0x1a1a2e)],
        bus: [bus(0x1e5bd6, 0xf4f4f4), bus(0x1e5bd6, 0xf4f4f4), bus(0xc8102e, 0xf4f4f4)],
        firetruck: [firetruck()],
        tank: [tank(OLIVE), tank(0x56603a)], mtruck: [mtruck(0x6b6a4a), mtruck(0x5a5a3c)],
        mjeep: [car('jeep', OLIVE), car('jeep', 0x56603a)], burnt: [car('sedan', 0x2b2622), car('hatch', 0x3a302a)],
        hedgehog: [hedgehog()], rubble: [rubble(), rubble()], wire: [wire()], beam: [beam()],
        scaffold: [scaffold()], nybarrier: [nybarrier()], hotdog: [hotdog()], newsbox: [newsbox()], trash: [trash()],
        subway: [subway()], steam: [steam(0x5a3a28), steam(0x3d4a3a)],
      });
      G.PEOPLE_NY = personSet('ny', 10);
      G.PEOPLE_WW = personSet('ww', 10);
      G.NYLAMP = nyLampGeo();
      G.GASLAMP = gasLampGeo();
    };
    baseInitAssets(quality);
    G.initModels = baseModels;
    // new facade materials
    const pbr = G.PBR, nS = new T.Vector2(0.8, 0.8);
    const fm = (style, nStr, rough, glassL, extra) => {
      const f = facadeW(style);
      const m = G.mat(Object.assign({ map: f.map, emissiveMap: f.emit, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, normalMap: pbr ? G.normalMap(f.canvas, nStr, true) : null, normalScale: nS, roughness: rough, envMapIntensity: 0.35 }, extra || {}));
      if (pbr) { m.roughnessMap = roughOf(f.canvas, glassL); m.roughness = 1; }
      return m;
    };
    Object.assign(G.M, {
      nyBrown: fm('nyBrown', 3, 0.9, 0.18), nyRed: fm('nyRed', 4, 0.92, 0.16), nyDeco: fm('nyDeco', 2.5, 0.85, 0.2),
      nyGlass: fm('nyGlass', 1.5, 0.15, 0.5, { metalness: 0.6, envMapIntensity: 1.5 }),
      ruin: fm('ruin', 4, 0.95, 0.1), ruinBrick: fm('ruinBrick', 4, 0.95, 0.1), depot: fm('depot', 4, 0.93, 0.15),
      signW: G.mat({ map: signAtlasW(), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.5, envMapIntensity: 0.4 }),
      bill: G.mat({ map: billAtlas(), emissive: 0xffffff, emissiveIntensity: 0.3, vertexColors: true, roughness: 0.4, envMapIntensity: 0.3 }),
      pool: new T.MeshBasicMaterial({ map: lightPool, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    });
    G.M.signW.emissiveMap = G.M.signW.map; G.M.bill.emissiveMap = G.M.bill.map;
    G.M.fire = new T.PointsMaterial({ size: 2.4, map: blobTex([[0, 'rgba(255,250,200,1)'], [0.25, 'rgba(255,160,40,0.85)'], [0.6, 'rgba(220,60,10,0.3)'], [1, 'rgba(120,20,0,0)']]), transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xffffff });
    G.M.beam = new T.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    G.beamGeo = new T.CylinderGeometry(3.2, 0.35, 60, 16, 1, true).translate(0, 30, 0);
  };

  // ------------------------------------------------------------------
  // street layout for the new worlds
  const S = G.Street.prototype;
  const baseLayout = S.layout;
  function fixBranches(st) {
    const w = st.zone.world;
    const same = G.ZONES.filter((z) => z.world === w && z !== st.zone && G.zoneOn(z));
    const other = G.ZONES.filter((z) => z.world !== w && G.zoneOn(z));
    const portal = (G.CFG && G.CFG.portalChance != null) ? G.CFG.portalChance : 0.1;
    const pickZ = () => (other.length && chance(portal) ? pick(other) : same.length && chance(0.6) ? pick(same) : st.zone);
    st.branchZones = { S: chance(0.5) ? st.zone : pickZ(), L: pickZ(), R: pickZ() };
    if (st.branchZones.L === st.branchZones.R && same.length) st.branchZones.R = st.branchZones.L === st.zone ? pick(same) : st.zone;
  }
  S.layout = function (first) {
    fixBranches(this);
    const z = this.zone;
    this.railLane = z.rail && !first && chance(z.rail) ? ri(0, 2) : z.rail && first && chance(z.rail) ? pick([0, 2]) : -1;
    this.fires = []; this.vents = []; this.beams = []; this.lamps = [];
    if (z.ny || z.war) layoutW.call(this, first); else baseLayout.call(this, first);
  };
  const AWN = [0x1f4d2b, 0x8e1b1b, 0x0b3d91, 0x111111, 0x5d1f4f];
  function layoutW(first) {
    const z = this.zone, L = this.L;
    for (const side of [-1, 1]) {
      let s = JW;
      while (s < L - JW - 2) {
        let w = rand(z.wMin, z.wMax), kind = 'bld';
        const r = Math.random();
        if (z.war && r < 0.16) { kind = 'gap'; w = rand(6, 12); }
        else if (z.depot && r < 0.55) kind = 'shed';
        else if (z.ny && r < 0.06) { kind = 'plaza'; w = rand(10, 14); }
        w = Math.min(w, L - JW - s);
        if (w < 3) break;
        const h = rand(z.hMin, z.hMax) * (z.id === 'ny' && chance(0.3) ? rand(1.4, 2.2) : 1);
        this.specs.push({ side, s0: s, s1: s + w, kind, h, depth: rand(9, 13), facade: pick(z.facades), color: pick(z.colors), sign: ri(z.signs[0], z.signs[1]), awning: pick(AWN), seed: Math.random() });
        s += w + 0.06;
      }
    }
    for (const [k, side] of [['L', -1], ['R', 1]]) {
      if (!this.opts[k]) this.specs.push({ side, s0: L - JW, s1: L + JW, kind: 'bld', h: rand(z.hMin, z.hMax), depth: 10, facade: pick(z.facades), color: pick(z.colors), sign: ri(z.signs[0], z.signs[1]), awning: pick(AWN), seed: Math.random() });
    }
    for (const side of [-1, 1]) {
      for (let s = JW + 3 + rand(0, 4); s < L - JW - 2; s += rand(14, 18)) this.props.push({ t: z.ny ? 'nylamp' : 'gaslamp', side, s });
      for (let s = JW + 5; s < L - JW - 3; s += rand(5, 12)) {
        const r = Math.random();
        if (z.ny) {
          if (r < z.trees * 0.5) this.props.push({ t: 'tree', side, s });
          else if (r < z.trees * 0.5 + 0.22) this.props.push({ t: 'people', side, s, n: ri(1, 3) });
          else if (r < z.trees * 0.5 + 0.3) this.props.push({ t: 'hydrant', side, s });
          else if (r < z.trees * 0.5 + 0.38) { this.props.push({ t: 'pcarNY', side, s }); s += 4; }
          else if (r < z.trees * 0.5 + 0.44) this.props.push({ t: 'vent', side, s });
          else if (r < z.trees * 0.5 + 0.48 && z.id === 'ny') { this.props.push({ t: 'subwayIn', side, s }); s += 5; }
          else if (r < z.trees * 0.5 + 0.54) this.props.push({ t: 'newsS', side, s });
          else if (r < 0.75) this.props.push({ t: 'bags', side, s });
        } else {
          if (r < 0.2) this.props.push({ t: 'people', side, s, n: ri(1, 3) });
          else if (r < 0.36) this.props.push({ t: 'rubbleS', side, s });
          else if (r < 0.44) this.props.push({ t: 'sandwall', side, s });
          else if (r < 0.5) { this.props.push({ t: 'burntS', side, s }); s += 4; }
          else if (r < 0.55) { this.props.push({ t: 'tankS', side, s }); s += 6; }
          else if (r < 0.62) this.props.push({ t: 'fireS', side, s });
          else if (r < 0.7) this.props.push({ t: 'crateS', side, s });
        }
      }
    }
    if (z.war) for (let s = JW + 25; s < L - JW - 10; s += rand(45, 80)) this.props.push({ t: 'search', side: pick([-1, 1]), s });
    this.layoutObstacles(first);
  }

  // obstacle swaps and trains
  const baseObs = S.layoutObstacles;
  S.layoutObstacles = function (first) {
    const z = this.zone, OB = G.OB;
    if (!z.swap) { baseObs.call(this, first); return; }
    const keep = {};
    for (const k in z.swap) { keep[k] = OB[k]; OB[k] = OB[z.swap[k]]; }
    try { baseObs.call(this, first); } finally { for (const k in keep) OB[k] = keep[k]; }
    for (const ob of this.obstacles) {
      const n = z.swap[ob.t];
      if (n) { ob.t = n; ob.variant = ri(0, G.tpl[n].length - 1); }
    }
    if (this.railLane >= 0) placeTrains(this, first);
  };
  function placeTrains(st, first) {
    const lane = st.railLane, L = st.L, o = G.OB[st.zone.train];
    st.obstacles = st.obstacles.filter((ob) => ob.lane !== lane || ob.kind === 'jump');
    for (let s = first ? 120 : 60; s < L - o.len - 50; s += rand(70, 140)) {
      if (!chance(0.65)) continue;
      const a = s - 10, b = s + o.len + 10;
      const others = [0, 1, 2].filter((l) => l !== lane);
      const esc = pick(others);
      st.obstacles = st.obstacles.filter((ob) => !(ob.lane === lane && ob.s < b && ob.s + ob.len > a) && !(ob.lane === esc && ob.kind === 'block' && ob.s < b && ob.s + ob.len > a));
      st.obstacles.push({ t: st.zone.train, kind: 'block', lane, x: laneX(lane), s, len: o.len, hw: o.hw, yb: 0, yt: o.yt, v: 0, variant: ri(0, G.tpl[st.zone.train].length - 1), alive: true, face: chance(0.5) ? 1 : 0, train: true });
      st.coinSpecs = st.coinSpecs.filter((c) => !(Math.abs(c.x - laneX(lane)) < 0.5 && c.s > a + 6 && c.s < b - 6));
      st.pickSpecs = st.pickSpecs.filter((p) => !(Math.abs(p.x - laneX(lane)) < 0.5 && p.s > a && p.s < b));
      s += o.len;
    }
    st.obstacles.sort((x, y) => x.s - y.s);
  }

  // moving trains come down the rail lane
  const baseTraffic = S.updateTraffic;
  S.updateTraffic = function (dt, ps, speed, onPass, ctx) {
    if (this.railLane >= 0) {
      this.trainT = (this.trainT ?? rand(2, 5)) - dt;
      if (this.trainT <= 0 && ps < this.L - 190) {
        this.trainT = rand(6, 12);
        const t = this.zone.train, o = G.OB[t], lane = this.railLane, v = rand(9, 13);
        const spawnS = ps + 150, sm = ps + ((spawnS - ps) * speed) / (speed + v);
        const tail = sm + (o.len * speed) / (speed + v);
        const railClear = !this.obstacles.some((q) => q.alive && q.lane === lane && q.kind === 'block' && q.s + q.len > sm - 20 && q.s < spawnS + o.len + 5);
        const free = [0, 1, 2].filter((l) => l !== lane).some((l) => !this.obstacles.some((q) => q.alive && q.lane === l && q.kind === 'block' && q.s < tail + 12 && q.s + q.len > sm - 12));
        if (railClear && free) {
          const ob = { t, kind: 'block', lane, x: laneX(lane), s: spawnS, len: o.len, hw: o.hw, yb: 0, yt: o.yt, v, alive: true, moving: true, train: true, variant: ri(0, G.tpl[t].length - 1) };
          ob.mesh = G.instTemplate(G.tpl[t][ob.variant]);
          G.Street.blob(ob.mesh, ob.hw * 2.6, ob.len * 1.05);
          ob.mesh.rotation.y = Math.PI;
          ob.mesh.position.set(ob.x, 0, -(ob.s + ob.len / 2));
          this.group.add(ob.mesh);
          this.obstacles.push(ob); this.traffic.push(ob);
        }
      }
    }
    baseTraffic.call(this, dt, ps, speed, onPass, ctx);
  };

  // ------------------------------------------------------------------
  // buildings
  const baseSpec = S.buildSpec;
  S.buildSpec = function (B, sp, wires) {
    const z = this.zone;
    if (z.ny) return nyBuilding.call(this, B, sp);
    if (z.war) return warBuilding.call(this, B, sp);
    return baseSpec.call(this, B, sp, wires);
  };
  function nyBuilding(B, sp) {
    const v = B.get('vc'), side = sp.side, w = sp.s1 - sp.s0, zc = -(sp.s0 + sp.s1) / 2, face = side * FOOT, ry = -side * Math.PI / 2;
    const out = (dx) => face - side * dx;
    const z = this.zone;
    if (sp.kind === 'plaza') {
      v.box(side * (FOOT + 6), 0.12, zc, 12, 0.24, w, 0x8d8a82);
      for (let k = 0; k < Math.floor(w / 5); k++) this.tree(B, side * (FOOT + 2 + rand(0, 7)), -(sp.s0 + 2.5 + k * 5));
      for (let k = 0; k < 2; k++) v.bbox(side * (FOOT + 1.2), 0.24, zc + (k - 0.5) * 4, 0.6, 0.45, 2, 0x5d4037);
      v.box(side * (FOOT + 12), 3, zc, 0.5, 6, w, 0x9a9590);
      return;
    }
    const f = B.get(sp.facade), h = sp.h, d = sp.depth;
    const brown = sp.facade === 'nyBrown' || sp.facade === 'nyRed';
    f.box(side * (FOOT + d / 2), h / 2, zc, d, h, w - 0.12, sp.color, 0, [16, 10.5], { topColor: 0x5d5a57 });
    this.aoWall(B, side, zc, w - 0.12);
    const corn = brown ? 0x3a2a22 : 0xc9bfa9;
    v.box(out(0.25), h - 0.3, zc, 0.5, 0.6, w - 0.1, corn);
    v.box(out(0.08), 3.6, zc, 0.16, 0.3, w - 0.1, corn);
    // ground floor: a stoop up to the front door, or a shop
    if (z.stoops && brown && chance(0.65)) {
      const dz = zc + rand(-w / 4, w / 4);
      v.box(out(0.03), 1.9, dz, 0.06, 2.4, 1.2, 0x2a1a12);
      B.get('glow').box(out(0.08), 3.25, dz, 0.1, 0.2, 0.3, 0xffe1a0);
      for (let k = 0; k < 6; k++) v.bbox(out(0.25 + k * 0.32), 0.22, dz, 0.32, 0.9 - k * 0.15 + 0.05, 1.6, 0x5a3c2e);
      for (const s of [-1, 1]) v.geo(BOX, M4(out(1.0), 1.4, dz + s * 0.82, 0.04, 0.04, 2.2, 0, 0, side * 0.45), 0x111111);
      v.box(out(0.03), 0.6, zc, 0.06, 0.8, w - 0.4, 0x3a2a22);
    } else {
      const shopW = Math.min(w - 0.6, 8);
      v.box(out(0.04), 1.6, zc, 0.08, 3.2, shopW + 0.3, 0x1d2328);
      B.get('carglass').box(out(0.07), 1.55, zc, 0.03, 2.6, shopW - 0.4, 0xffffff);
      for (let k = 0; k < 5; k++) v.box(out(-0.35), 0.5 + (k % 2) * 0.6, zc - shopW / 2 + 0.8 + k * (shopW - 1.6) / 4, 0.5, 0.5, 0.8, pick([0xd84315, 0x1565c0, 0xfbc02d, 0x2e7d32, 0xffffff]));
      B.get('signW').panel(out(0.12), 3.25, zc, Math.min(w - 0.6, 5.5), 0.9, ry, G.signUV(sp.sign));
      if (chance(0.7)) {
        const aw = Math.min(shopW, 6.5);
        v.geo(BOX, M4(out(0.75), 2.85, zc, 1.5, 0.08, aw, 0, 0, side * 0.25), sp.awning);
        v.box(out(1.45), 2.55, zc, 0.04, 0.32, aw, sp.awning);
      }
      B.get('glow').box(out(0.1), 3.05, zc, 0.06, 0.05, Math.min(w - 0.8, 5), 0xfff0c8);
    }
    // fire escapes on the older buildings
    if (brown && h > 8) {
      const fw = Math.min(w - 1.6, 4.2), fz = zc + (chance(0.5) ? 1 : -1) * Math.max(0, (w - fw) / 2 - 0.8);
      for (let y = 4.3; y < h - 1.5; y += 3.5) {
        v.box(out(0.6), y, fz, 1.2, 0.06, fw, 0x1b1b1b);
        v.box(out(1.18), y + 0.9, fz, 0.04, 0.04, fw, 0x1b1b1b);
        for (const dz of [-fw / 2, 0, fw / 2]) v.box(out(1.18), y + 0.45, fz + dz, 0.04, 0.9, 0.04, 0x1b1b1b);
        if (y + 3.5 < h - 1.5) { const len = Math.hypot(3.5, fw * 0.7); v.geo(BOX, M4(out(0.6), y + 1.75, fz, 0.5, 0.06, len, Math.atan2(3.5, fw * 0.7), 0, 0), 0x1b1b1b); }
      }
    }
    // setbacks and spires on the towers
    let top = h;
    if (h > 26) {
      let dd = d, ww = w - 0.12;
      for (let k = 0; k < 2; k++) {
        if (!chance(0.8)) break;
        dd -= 2.4; ww -= 2.4;
        if (ww < 3 || dd < 4) break;
        const h2 = rand(8, h * 0.45);
        f.box(side * (FOOT + d - dd / 2), top + h2 / 2, zc, dd, h2, ww, sp.color, 0, [16, 10.5], { topColor: 0x5d5a57 });
        v.box(side * (FOOT + d - dd) - side * 0.2, top + h2 - 0.3, zc, 0.4, 0.6, ww, corn);
        top += h2;
      }
      if (chance(0.4)) {
        const hx = side * (FOOT + d - Math.max(dd, 4) / 2);
        G.cone(v, hx, top, zc, 1.2, rand(5, 12), 0xb8bcc0);
        v.bbox(hx, top, zc, 0.12, rand(10, 16), 0.12, 0x9a9a9a);
        B.get('glow').box(hx, top + 15.5, zc, 0.3, 0.3, 0.3, 0xff2020);
      }
    } else if (chance(0.45)) waterTower(v, side * (FOOT + d / 2 + rand(-1, 1)), h, zc + rand(-w / 4, w / 4));
    // billboards
    if (chance(z.bill) && h > 10 && w > 6) {
      const bw = Math.min(w - 1.2, 10), bh = bw / 2;
      if (chance(0.5) || h > 30) {
        const by = rand(7, Math.min(h - bh / 2 - 1, 16));
        v.box(out(0.12), by, zc, 0.1, bh + 0.3, bw + 0.3, 0x111111);
        B.get('bill').panel(out(0.2), by, zc, bw, bh, ry, billUV(ri(0, BILLS.length - 1)));
      } else {
        for (const dz of [-bw / 3, bw / 3]) v.bbox(out(-1.5), h, zc + dz, 0.18, 1.8, 0.18, 0x333333);
        v.box(out(-1.4), h + 1.8 + bh / 2, zc, 0.12, bh + 0.3, bw + 0.3, 0x111111);
        B.get('bill').panel(out(-1.3), h + 1.8 + bh / 2, zc, bw, bh, ry, billUV(ri(0, BILLS.length - 1)));
      }
    }
  }
  function warBuilding(B, sp) {
    const v = B.get('vc'), side = sp.side, w = sp.s1 - sp.s0, zc = -(sp.s0 + sp.s1) / 2, face = side * FOOT, ry = -side * Math.PI / 2;
    const out = (dx) => face - side * dx;
    const z = this.zone, f = B.get(sp.facade), d = sp.depth;
    const debris = [0x8b8378, 0x7a6e60, 0x9c8f7d, 0x6d4a3a, 0x5a5550];
    const rubbleAt = (x0, x1, z0, z1, n, y) => { for (let k = 0; k < n; k++) G.sphL(v, side * rand(x0, x1), y || 0.15, rand(z0, z1), rand(0.3, 0.9), pick(debris), 0.5); };
    if (sp.kind === 'gap') {
      v.box(side * (FOOT + 6), 0.1, zc, 12, 0.2, w, 0x5e574e);
      rubbleAt(FOOT + 0.5, FOOT + 9, zc - w / 2, zc + w / 2, Math.floor(w * 2.5), 0.3);
      const fh = rand(4, sp.h * 0.8);
      f.box(side * (FOOT + 9), fh / 2, zc, 0.5, fh, w * 0.8, sp.color, 0, [16, 10.5], { topColor: 0x4a4540 });
      for (let k = 0; k < 3; k++) v.geo(BOX, M4(side * (FOOT + rand(2, 7)), rand(0.6, 1.5), zc + rand(-w / 3, w / 3), 0.2, 0.2, rand(2.5, 4), rand(-0.5, 0.5), rand(0, 3), rand(-0.4, 0.4)), 0x2a211a);
      if (chance(0.6)) this.fires.push({ x: side * (FOOT + rand(2, 6)), y: 0.8, s: -zc + rand(-w / 4, w / 4), big: true });
      return;
    }
    if (sp.kind === 'shed') {
      const h = Math.min(sp.h, 9);
      f.box(side * (FOOT + d / 2), h / 2, zc, d, h, w - 0.1, sp.color, 0, [16, 10.5], { topColor: 0x3d3833 });
      for (let k = 0; k < Math.floor(w / 4); k++) v.geo(BOX, M4(side * (FOOT + d / 2), h + 0.9, -(sp.s0 + 2 + k * 4), d, 0.12, 2.6, 0.7, 0, 0), 0x3d3833);
      v.box(out(0.05), 2.2, zc, 0.1, 4.4, Math.min(w - 2, 5), 0x2b2520);
      for (let k = 0; k < 5; k++) v.box(out(0.11), 0.4 + k * 0.9, zc, 0.03, 0.06, Math.min(w - 2, 5), 0x4a3f35);
      B.get('signW').panel(out(0.12), h - 1.5, zc, Math.min(w - 1, 6), 1.1, ry, G.signUV(pick([27, 30, 31])));
      this.aoWall(B, side, zc, w - 0.1);
      return;
    }
    // a bombed building: broken roof line, shell holes, rubble at its feet
    const n = Math.max(1, Math.round(w / 4)), segW = (w - 0.12) / n;
    let tallest = 0;
    for (let k = 0; k < n; k++) {
      const segH = sp.h * (chance(0.4) ? rand(0.4, 0.85) : 1), sz = -(sp.s0 + 0.06 + segW * (k + 0.5));
      tallest = Math.max(tallest, segH);
      f.box(side * (FOOT + d / 2), segH / 2, sz, d, segH, segW + 0.02, sp.color, 0, [16, 10.5], { topColor: 0x4a4540 });
      for (let j = 0; j < 3; j++) v.bbox(side * (FOOT + rand(0.2, d * 0.5)), segH, sz + rand(-segW / 2.5, segW / 2.5), rand(0.3, 0.9), rand(0.3, 1.4), rand(0.3, 0.8), pick(debris));
      if (chance(0.35)) v.geo(BOX, M4(side * (FOOT + d * 0.3), segH + 0.3, sz, 0.18, 0.18, rand(2, 3.5), rand(-0.4, 0.4), 0, side * rand(0.2, 0.7)), 0x2a211a);
      if (chance(0.3) && segH > 6) this.fires.push({ x: out(0.15), y: rand(4, segH - 1.5), s: -sz, big: false });
    }
    this.aoWall(B, side, zc, w - 0.12);
    // shell holes in the wall
    for (let k = ri(0, 2); k > 0; k--) {
      const hy = rand(4, Math.max(4.5, tallest - 2)), hz = zc + rand(-w / 3, w / 3), hs = rand(0.9, 2.2);
      v.box(out(0.02), hy, hz, 0.05, hs, hs * rand(0.9, 1.4), 0x100c0a);
      for (let j = 0; j < 5; j++) v.box(out(0.05), hy + rand(-hs / 2, hs / 2), hz + rand(-hs / 2, hs / 2), 0.08, 0.2, 0.25, 0x6e5a48);
    }
    // the old shop on the ground floor, boarded up with a faded sign
    const shopW = Math.min(w - 0.8, 6);
    v.box(out(0.04), 1.45, zc, 0.08, 2.9, shopW, 0x241c16);
    for (let k = 0; k < 3; k++) v.geo(BOX, M4(out(0.1), 1.0 + k * 0.7, zc, 0.04, 0.22, shopW + 0.2, rand(-0.25, 0.25), 0, 0), pick([0x6b5235, 0x7d6142, 0x5c462c]));
    B.get('signW').panel(out(0.12), 3.4, zc, Math.min(w - 0.6, 5), 1.05, ry, G.signUV(sp.sign));
    rubbleAt(FOOT - 1.6, FOOT - 0.3, zc - w / 2.5, zc + w / 2.5, Math.floor(w * 0.8), 0.25);
  }
  // junction wall in the new worlds
  const baseWall = S.buildWall;
  S.buildWall = function (B, s0, half) {
    const z = this.zone;
    if (!z.ny && !z.war) return baseWall.call(this, B, s0, half);
    const f = B.get(pick(z.facades)), h = rand(z.hMin, Math.min(z.hMax, 30));
    f.box(0, h / 2, -(s0 + 6), half * 2, h, 12, pick(z.colors), 0, [16, 10.5]);
    for (let x = -half + 3; x < half - 3; x += 6) {
      B.get('vc').box(x, 1.4, -(s0 - 0.02), 4.6, 2.8, 0.08, 0x1d2328);
      B.get('signW').panel(x, 3.4, -(s0 - 0.08), 4.6, 0.95, 0, G.signUV(ri(z.signs[0], z.signs[1])));
    }
    if (z.ny) B.get('bill').panel(0, Math.min(h - 3, 12), -(s0 - 0.1), 12, 6, 0, billUV(0));
  };

  // ------------------------------------------------------------------
  // props
  const baseProp = S.buildProp;
  S.buildProp = function (B, p, wires, grp) {
    const z = this.zone, v = B.get('vc'), side = p.side, zz = -p.s;
    if (p.t === 'pole' || p.t === 'tpole') {
      baseProp.call(this, B, p, wires, grp);
      const x = p.t === 'pole' ? side * 4.45 - side * 1.7 : side * 6.5;
      if (p.t === 'tpole') { B.get('vc').box(x - side * 0.7, 6.4, zz, 1.4, 0.08, 0.08, 0x6d5a45); G.sph(B.get('glow'), x - side * 1.3, 6.25, zz, 0.18, 0xffe8a0, 0.6); this._halos.push(x - side * 1.3, 6.15, zz); }
      this.lamps.push({ x: p.t === 'pole' ? x : x - side * 1.3, y: p.t === 'pole' ? 6.75 : 6.15, s: p.s });
      return;
    }
    if (p.t === 'people') {
      const keep = G.PEOPLE;
      if (z.ny) G.PEOPLE = G.PEOPLE_NY; else if (z.war) G.PEOPLE = G.PEOPLE_WW;
      try { baseProp.call(this, B, p, wires, grp); } finally { G.PEOPLE = keep; }
      return;
    }
    switch (p.t) {
      case 'nylamp': {
        const x = side * 4.5;
        v.geo(G.NYLAMP, M4(x, 0.22, zz, 1, 1, 1, 0, side > 0 ? 0 : Math.PI, 0), null);
        G.sph(B.get('glow'), x - side * 1.4, 7.15, zz, 0.2, 0xfff1c8, 0.5);
        this._halos.push(x - side * 1.4, 7.0, zz);
        this.lamps.push({ x: x - side * 1.4, y: 7.0, s: p.s });
        return;
      }
      case 'gaslamp': {
        const x = side * 4.6;
        v.geo(G.GASLAMP, M4(x, 0.22, zz, 1, 1, 1), null);
        const ok = chance(0.8);
        B.get(ok ? 'glow' : 'vc').box(x, 4.05, zz, 0.24, 0.36, 0.24, ok ? 0xffc870 : 0x222222);
        if (ok) { this._halos.push(x, 4.05, zz); this.lamps.push({ x, y: 4.1, s: p.s, warm: true }); }
        return;
      }
      case 'hydrant': {
        const x = side * 4.6, c = pick([0xc62828, 0xc62828, 0xffc107, 0x9e9e9e]);
        G.cyl(v, x, 0.22, zz, 0.15, 0.65, c); G.sph(v, x, 0.9, zz, 0.16, c); v.box(x, 0.65, zz, 0.5, 0.12, 0.12, c); v.box(x, 0.65, zz, 0.12, 0.12, 0.45, c);
        return;
      }
      case 'pcarNY': this.placeTpl(pick(['cab', 'sedan', 'suv', 'limo', 'supercar', 'cab', 'hatch']), side * 5.55, 0.22, zz, chance(0.5) ? 0 : Math.PI); return;
      case 'vent': {
        const x = side * rand(4.6, 5.2);
        for (let k = 0; k < 5; k++) G.cyl(v, x, 0.22 + k * 0.35, zz, 0.32 - k * 0.02, 0.35, k % 2 ? 0xffffff : 0xff6a00);
        this.vents.push({ x, y: 2.0, s: p.s });
        return;
      }
      case 'subwayIn': {
        const x = side * 5.6;
        v.box(x, 0.23, zz, 1.6, 0.02, 3.6, 0x111111);
        for (const dx of [-0.85, 0.85]) v.box(x + dx, 0.75, zz, 0.06, 1.05, 3.6, 0x1f4d2b);
        v.box(x, 0.75, zz + 1.8, 1.76, 1.05, 0.06, 0x1f4d2b);
        for (const dx of [-0.85, 0.85]) { v.bbox(x + dx, 0.22, zz - 1.9, 0.1, 2.4, 0.1, 0x1f4d2b); G.sph(B.get('glow'), x + dx, 2.75, zz - 1.9, 0.22, 0x5cff7a); }
        return;
      }
      case 'newsS': this.addTpl(B, 'newsbox', 0, side * 6.2, zz, side * Math.PI / 2, 0.7); return;
      case 'bags': for (let k = 0; k < 4; k++) G.sphL(v, side * rand(6.0, 6.7), 0.45, zz + rand(-0.6, 0.6), rand(0.28, 0.4), 0x111111, 0.8); return;
      case 'rubbleS': this.addTpl(B, 'rubble', ri(0, 1), side * 5.7, zz, rand(0, 3), 1); return;
      case 'sandwall': for (let k = 0; k < 2; k++) this.addTpl(B, 'sandbags', 0, side * 5.2, zz + k * 2.1, Math.PI / 2, 1); return;
      case 'burntS': this.placeTpl('burnt', side * 5.6, 0.22, zz, rand(-0.4, 0.4) + (chance(0.5) ? Math.PI : 0)); if (chance(0.5)) this.fires.push({ x: side * 5.6, y: 1.2, s: p.s, big: false }); return;
      case 'tankS': this.placeTpl('tank', side * 5.6, 0.22, zz, chance(0.5) ? 0 : Math.PI); return;
      case 'fireS': {
        const x = side * rand(5.2, 6.3);
        G.cyl(v, x, 0.22, zz, 0.35, 0.9, 0x3a3a3a);
        this.fires.push({ x, y: 1.3, s: p.s, big: false });
        return;
      }
      case 'crateS': for (let k = 0; k < 3; k++) v.bbox(side * 6.2, 0.22 + (k === 2 ? 0.7 : 0), zz + (k % 2) * 0.8, 0.75, 0.7, 0.75, pick([0x6b5a3a, 0x5d4f33, 0x4a5a32])); return;
      case 'search': {
        const x = side * 6.2;
        v.bbox(x, 0.22, zz, 1.0, 0.9, 1.0, 0x3b421a);
        G.cyl(v, x, 1.1, zz, 0.4, 0.5, 0x2a2a2a);
        const m = new T.Mesh(G.beamGeo, G.M.beam);
        m.position.set(x, 1.5, zz); m.userData.ph = Math.random() * 6; m.userData.side = side;
        m.renderOrder = 3; m.frustumCulled = false;
        grp.add(m); this.beams.push(m);
        return;
      }
    }
    baseProp.call(this, B, p, wires, grp);
  };

  // ------------------------------------------------------------------
  // after each chunk: rails, fires and light pools under the lamps
  const baseGen = S.chunkGen;
  S.chunkGen = function* (i) {
    yield* baseGen.call(this, i);
    const ch = this.chunks[i];
    if (!ch) return;
    const a = i * CH, b = a + CH, L = this.L;
    const B = new G.Builders();
    // rails with sleepers and gravel
    if (this.railLane >= 0) {
      const r0 = Math.max(a, this.isBranch ? JW : -6), r1 = Math.min(b, L - JW);
      if (r1 > r0) {
        const x = laneX(this.railLane), v = B.get('vc'), m = (r0 + r1) / 2, len = r1 - r0;
        v.box(x, 0.02, -m, 2.3, 0.04, len, 0x4a4844);
        for (let s = Math.ceil(r0 / 0.7) * 0.7; s < r1; s += 0.7) v.box(x, 0.06, -s, 2.1, 0.07, 0.22, 0x4a3426);
        for (const dx of [-0.72, 0.72]) B.get('chrome').box(x + dx, 0.13, -m, 0.08, 0.1, len, 0xffffff);
      }
    }
    // pools of light on the road under each street lamp
    const pools = B.get('pool');
    for (const l of this.lamps) {
      if (l.s < a || l.s >= b) continue;
      const r = l.warm ? 3.2 : 4.4, px = Math.sign(l.x) * Math.min(Math.abs(l.x), 3.6), y = 0.03;
      pools.quad([px - r, y, -l.s + r], [px + r, y, -l.s + r], [px + r, y, -l.s - r], [px - r, y, -l.s - r], 0xffffff, [0, 0, 1, 1]);
    }
    if (!B.b.pool || B.b.pool.empty) delete B.b.pool;
    for (const k in B.b) {
      if (B.b[k].empty) continue;
      const mesh = new T.Mesh(B.b[k].geometry(), G.M[k]);
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      mesh.receiveShadow = k !== 'pool'; mesh.castShadow = false;
      if (k === 'pool') mesh.renderOrder = 2;
      ch.grp.add(mesh);
    }
    // fires: glowing points (animated in onFrame) plus a glow core
    const fl = this.fires.filter((f) => f.s >= a && f.s < b);
    if (fl.length) {
      const pos = [];
      for (const f of fl) { for (let k = 0; k < (f.big ? 5 : 3); k++) pos.push(f.x + rand(-0.4, 0.4), f.y + rand(0, 0.8), -f.s + rand(-0.4, 0.4)); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      const pts = new T.Points(g, G.M.fire); pts.frustumCulled = false;
      ch.grp.add(pts);
    }
  };

  // ------------------------------------------------------------------
  // per-frame effects: fire flicker, smoke and steam, searchlights,
  // street lights near the runner at night
  const LIGHTS = { list: [], n: 0 };
  let nightF = 0;
  G.setupStreetLights = function (scene, quality) {
    const n = quality === 'ultra' ? 8 : quality === 'high' ? 6 : quality === 'medium' ? 3 : 0;
    for (let i = 0; i < n; i++) {
      const l = new T.PointLight(0xffd9a0, 0, 22, 1.6);
      l.position.set(0, -100, 0); scene.add(l); LIGHTS.list.push(l);
    }
    // a soft light that always travels just ahead of the runner at night, so the lane is clear
    LIGHTS.lead = new T.SpotLight(0xfff0d8, 0, 60, 0.7, 0.6, 1.2);
    scene.add(LIGHTS.lead); scene.add(LIGHTS.lead.target);
  };
  const _v = new T.Vector3(), _c1 = new T.Color();
  G.onSky = function (o) {
    const { night, zone, scene, renderer } = o;
    nightF = night;
    const M = G.M;
    for (const k of ['nyBrown', 'nyRed', 'nyDeco', 'ruin', 'ruinBrick', 'depot']) M[k].emissiveIntensity = night * 0.9;
    M.nyGlass.emissiveIntensity = night * 1.1;
    M.signW.emissiveIntensity = night * 1.0;
    M.bill.emissiveIntensity = 0.3 + night * 1.3;
    M.pool.opacity = clamp(night * 1.25 - 0.15, 0, 0.75) * (zone.war ? 0.8 : 1);
    M.beam.opacity = clamp(night * 1.3 - 0.3, 0, 0.16);
    // clearer nights: lift the darkest exposure a little so the road always reads
    if (night > 0.3) {
      renderer.toneMappingExposure = Math.max(renderer.toneMappingExposure, 0.5 + 0.18 * night);
      if (o.hemi) o.hemi.intensity = Math.max(o.hemi.intensity, 0.16 + 0.1 * night);
    }
    // the 1944 world: smoky orange haze
    if (zone.war) {
      scene.fog.color.lerp(_c1.setRGB(0.36, 0.27, 0.2).multiplyScalar(0.25 + 0.75 * (1 - night)), 0.45);
      if (scene.background && scene.background.isColor) scene.background.lerp(_c1.setRGB(0.55, 0.42, 0.32).multiplyScalar(0.2 + 0.8 * (1 - night)), 0.35);
      scene.fog.far *= 0.82;
    }
    if (zone.ny && night > 0.5) scene.fog.color.lerp(_c1.setRGB(0.09, 0.07, 0.16), 0.3);
  };
  let T0 = 0, smokeT = 0;
  G.onFrame = function (dt, ctx) {
    T0 += dt; smokeT -= dt;
    const world = ctx.world, cam = ctx.camera;
    if (!world || !world.cur) return;
    G.M.fire.size = 2.2 + Math.sin(T0 * 17) * 0.25 + Math.sin(T0 * 7.3) * 0.3;
    G.M.fire.opacity = 0.8 + Math.sin(T0 * 23) * 0.15;
    const FX = G.FX;
    for (const st of world.streets) {
      if (st.disposed) continue;
      for (const m of st.beams || []) {
        const u = m.userData;
        m.rotation.z = Math.sin(T0 * 0.35 + u.ph) * 0.55 * -u.side - u.side * 0.25;
        m.rotation.x = Math.sin(T0 * 0.27 + u.ph * 2) * 0.35;
        m.visible = G.M.beam.opacity > 0.01;
      }
      if (FX && smokeT <= 0 && ctx.playing && st === world.cur) {
        const rs = ctx.runS;
        for (const f of st.fires || []) {
          if (f.s < rs - 5 || f.s > rs + 70) continue;
          st.toWorld(f.s, f.x, f.y + 1, _v);
          FX.dust(_v.x, _v.y, _v.z, { n: f.big ? 2 : 1, color: 0x2a2622, speed: 0.4, up: 2.2, size: f.big ? 2.6 : 1.6, life: 3.2, alpha: 0.4, grav: -0.6, grow: 3.5, jitter: 0.4 });
          if (chance(0.3)) FX.spark(_v.x, _v.y - 0.6, _v.z, { n: 2, color: 0xffa040, speed: 1, up: 3, size: 0.12, life: 1.2, alpha: 1, grav: -0.5, grow: 0, jitter: 0.3 });
        }
        for (const vt of st.vents || []) {
          if (vt.s < rs - 5 || vt.s > rs + 60) continue;
          st.toWorld(vt.s, vt.x, vt.y, _v);
          FX.dust(_v.x, _v.y, _v.z, { n: 2, color: 0xeeeeee, speed: 0.5, up: 2.6, size: 1.4, life: 2.2, alpha: 0.35, grav: -0.4, grow: 3, jitter: 0.25 });
        }
        for (const ob of st.traffic) {
          if (ob.t !== 'steam' || !ob.mesh || !ob.mesh.visible) continue;
          if (ob.s < rs || ob.s > rs + 120) continue;
          st.toWorld(ob.s + 2.1, ob.x, 4.2, _v);
          FX.dust(_v.x, _v.y, _v.z, { n: 2, color: 0x5a5651, speed: 0.6, up: 3, size: 1.8, life: 2.4, alpha: 0.5, grav: -0.8, grow: 3.5, jitter: 0.3 });
        }
      }
    }
    if (smokeT <= 0) smokeT = 0.12;
    // street lights: put the real lights on the lamps nearest the runner
    const on = nightF > 0.35;
    const cur = world.cur, rs = ctx.runS ?? 0;
    if (LIGHTS.list.length) {
      const near = [];
      if (on) for (const st of [cur].concat(cur.branches ? Object.values(cur.branches) : [])) {
        for (const l of st.lamps || []) {
          const ds = st === cur ? l.s - rs : l.s + (cur.L - rs);
          if (ds < -6 || ds > 70) continue;
          near.push({ st, l, d: Math.abs(ds - 14) });
        }
      }
      near.sort((p, q) => p.d - q.d);
      LIGHTS.list.forEach((L0, i) => {
        const n = near[i];
        if (!n) { L0.intensity = 0; return; }
        n.st.toWorld(n.l.s, n.l.x, n.l.y - 0.4, _v);
        L0.position.copy(_v);
        L0.color.setHex(n.l.warm ? 0xffb860 : n.st.zone.ny ? 0xffe6c0 : 0xffd9a0);
        L0.intensity = 1.6 * clamp((nightF - 0.35) * 3, 0, 1);
      });
    }
    if (LIGHTS.lead) {
      const L1 = LIGHTS.lead;
      if (!(on && ctx.playing)) L1.intensity = 0;
      else {
        cur.toWorld(rs - 4, 0, 6.5, _v); L1.position.copy(_v);
        cur.toWorld(rs + 22, 0, 0, _v); L1.target.position.copy(_v); L1.target.updateMatrixWorld();
        L1.intensity = 1.1 * clamp((nightF - 0.35) * 3, 0, 1);
      }
    }
  };
})(window.G);
