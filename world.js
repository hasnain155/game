// Galli Dash — world.js
// Streets, junctions, buildings, props, obstacles, coins and moving traffic.
// Each street is laid out in its own local frame: x = sideways (lanes at -2.4, 0, 2.4),
// s = distance along the street (local z = -s). A street ends in a junction where the
// runner can turn into a new street.
'use strict';
(function (G) {
  const T = THREE;
  const { rand, ri, pick, chance, clamp } = G;
  const LANE = 2.4, ROAD = 4, FOOT = 7, JW = 7, CH = 40;
  G.LANE = LANE; G.JW = JW;

  G.ZONES = [
    {
      id: 'lahore', name: 'Anarkali Bazaar', city: 'Lahore', ur: 'انارکلی بازار',
      facades: ['brick', 'brick', 'plaster'], colors: [0xfff4ea, 0xffe4cc, 0xf6d8bd, 0xffffff, 0xffeedd],
      hMin: 7, hMax: 13, wires: 1, carts: 0.45, jharoka: 0.6, trees: 0, dhaba: 0.08, mosque: 0.07, bunting: 0.55,
      haze: 0xc9a77c, ground: 0xa8977d, pave: 0x9a8f80,
      blockT: ['rickshaw', 'rickshaw', 'pickup', 'buffalo', 'donkey', 'truck', 'hatch'], movers: ['rickshaw', 'bike', 'hatch', 'taxi'],
    },
    {
      id: 'isb', name: 'Blue Area', city: 'Islamabad', ur: 'بلیو ایریا',
      facades: ['glass', 'glass', 'plaster'], colors: [0xffffff, 0xe8f1ff, 0xdfeaea, 0xf3f0ff],
      hMin: 12, hMax: 28, wires: 0, carts: 0.08, jharoka: 0, trees: 0.85, dhaba: 0.04, mosque: 0.05, bunting: 0.1,
      haze: 0xa9c4d8, ground: 0x7f9a6a, pave: 0xa3a6a2,
      blockT: ['sedan', 'suv', 'hatch', 'truck', 'van', 'taxi'], movers: ['sedan', 'suv', 'hatch', 'bike', 'taxi'],
    },
    {
      id: 'pindi', name: 'Raja Bazaar', city: 'Rawalpindi', ur: 'راجہ بازار',
      facades: ['plaster', 'plaster', 'brick'], colors: [0xffd6d6, 0xd6f0ff, 0xfff3b0, 0xd8ffd0, 0xf3d9ff, 0xffffff, 0xffe0b3],
      hMin: 8, hMax: 15, wires: 1.6, carts: 0.6, jharoka: 0.2, trees: 0, dhaba: 0.08, mosque: 0.06, bunting: 0.8,
      haze: 0xc8b8a0, ground: 0x9e958a, pave: 0x8f887f,
      blockT: ['rickshaw', 'pickup', 'donkey', 'rickshaw', 'truck', 'van'], movers: ['rickshaw', 'bike', 'pickup', 'hatch'],
    },
    {
      id: 'gt', name: 'GT Road Dhabas', city: 'Grand Trunk Road', ur: 'جی ٹی روڈ',
      facades: ['plaster'], colors: [0xffffff, 0xf5e6c8, 0xe0f0e0, 0xfde2c4],
      hMin: 4, hMax: 8, wires: 0.6, carts: 0.2, jharoka: 0, trees: 0.45, dhaba: 0.45, mosque: 0.07, bunting: 0.2,
      haze: 0xd8c29a, ground: 0xa58f68, pave: 0x978a73,
      blockT: ['truck', 'truck', 'pickup', 'buffalo', 'van', 'sedan'], movers: ['pickup', 'van', 'sedan', 'bike'],
    },
    {
      id: 'houses', name: 'Model Town', city: 'Lahore', ur: 'ماڈل ٹاؤن', houses: true,
      facades: ['plaster'], colors: [0xffffff, 0xf3ead8, 0xe8efe6, 0xfbe3d0, 0xe6e9f0],
      hMin: 6, hMax: 7.5, wires: 0.4, carts: 0.05, jharoka: 0, trees: 0.6, dhaba: 0, mosque: 0.04, bunting: 0.15,
      haze: 0xb9c8cf, ground: 0x6f8f4e, pave: 0x9fa19b,
      blockT: ['sedan', 'hatch', 'suv', 'van', 'rickshaw'], movers: ['hatch', 'sedan', 'bike', 'suv', 'taxi'],
    },
    {
      id: 'desert', name: 'Cholistan Desert', city: 'Bahawalpur', ur: 'چولستان', desert: true,
      facades: ['plaster'], colors: [0xe8d2a8], hMin: 3, hMax: 4, wires: 0, carts: 0, jharoka: 0, trees: 0, dhaba: 0, mosque: 0, bunting: 0,
      haze: 0xe9cf9e, ground: 0xd9b77e, pave: 0xc9a76f,
      blockT: ['truck', 'jeep', 'camel', 'pickup', 'van'], movers: ['jeep', 'pickup', 'van'],
    },
  ];

  // Obstacle catalogue: kind decides how to get past it.
  const OB = {
    rickshaw: { kind: 'block', len: 2.6, hw: 0.72, yt: 1.9 },
    truck: { kind: 'block', len: 8.6, hw: 1.15, yt: 4.0 },
    pickup: { kind: 'block', len: 3.7, hw: 0.75, yt: 1.75 },
    bike: { kind: 'block', len: 1.9, hw: 0.4, yt: 1.8 },
    buffalo: { kind: 'block', len: 2.9, hw: 0.6, yt: 1.6 },
    donkey: { kind: 'block', len: 4.6, hw: 0.8, yt: 1.6 },
    barrier: { kind: 'jump', len: 0.5, hw: 1.1, yt: 1.0 },
    cart: { kind: 'jump', len: 2.6, hw: 0.8, yt: 1.15 },
    charpai: { kind: 'jump', len: 2.0, hw: 0.65, yt: 0.6 },
    banner: { kind: 'slide', len: 0.3, hw: 1.2, yt: 3.0, yb: 1.2 },
    hatch: { kind: 'block', len: 3.8, hw: 0.82, yt: 1.45 },
    taxi: { kind: 'block', len: 3.8, hw: 0.82, yt: 1.6 },
    sedan: { kind: 'block', len: 4.6, hw: 0.88, yt: 1.45 },
    suv: { kind: 'block', len: 4.8, hw: 0.95, yt: 1.8 },
    van: { kind: 'block', len: 5.2, hw: 0.92, yt: 2.3 },
    jeep: { kind: 'block', len: 4.4, hw: 0.92, yt: 1.8 },
    camel: { kind: 'block', len: 2.8, hw: 0.55, yt: 2.4 },
    sandbags: { kind: 'jump', len: 0.6, hw: 1.1, yt: 0.7 },
    crates: { kind: 'block', len: 1.5, hw: 0.8, yt: 2.0 },
  };
  G.OB = OB;
  const laneX = (l) => (l - 1) * LANE;

  // ------------------------------------------------------------------
  class Street {
    constructor(world, origin, dir, zone, opts) {
      opts = opts || {};
      this.world = world;
      this.origin = origin.clone();
      this.dir = dir.clone();
      this.right = new T.Vector2(-dir.y, dir.x);
      this.angle = Math.atan2(-dir.x, -dir.y);
      this.zone = zone;
      this.L = opts.first ? 320 : ri(11, 17) * 20;
      this.group = new T.Group();
      this.group.position.set(origin.x, 0, origin.y);
      this.group.rotation.y = this.angle;
      world.scene.add(this.group);
      this.chunks = [];
      this.obstacles = [];
      this.coins = []; // per chunk arrays filled at build time
      this.pickups = [];
      this.specs = [];
      this.props = [];
      this.traffic = [];
      this.trafficTimer = rand(2, 4);
      this.branches = null;
      this.maxChunk = Math.floor((this.L + 20) / CH);
      // junction choices
      const r = Math.random();
      this.opts = r < 0.5 ? { L: 1, S: 1, R: 1 } : r < 0.7 ? { L: 1, R: 1 } : r < 0.85 ? { L: 1, S: 1 } : { S: 1, R: 1 };
      const others = G.ZONES.filter((z) => z !== zone);
      const shuffled = others.sort(() => Math.random() - 0.5);
      this.branchZones = { S: chance(0.45) ? zone : shuffled[0], L: shuffled[1 % shuffled.length], R: shuffled[2 % shuffled.length] };
      if (this.branchZones.S !== zone) this.branchZones.L = zone;
      this.layout(opts.first);
    }
    toWorld(s, x, y, out) {
      out = out || new T.Vector3();
      return out.set(this.origin.x + this.dir.x * s + this.right.x * x, y, this.origin.y + this.dir.y * s + this.right.y * x);
    }

    // ---------- layout: decide everything, build meshes later per chunk ----------
    layout(first) {
      const z = this.zone, L = this.L;
      if (z.desert) { this.layoutDesert(); this.layoutObstacles(first); return; }
      for (const side of [-1, 1]) {
        let s = JW;
        while (s < L - JW - 2) {
          let w = rand(5, 10);
          const r = Math.random();
          let kind = 'bld';
          if (r < z.mosque && L - JW - s > 18) { kind = 'mosque'; w = rand(15, 18); }
          else if (r < z.mosque + z.dhaba && L - JW - s > 12) { kind = 'dhaba'; w = rand(9, 11); }
          else if (r < z.mosque + z.dhaba + z.trees * 0.18) { kind = 'park'; w = rand(10, 16); }
          else if (r > 0.94 && !z.houses) { kind = 'alley'; w = rand(3, 4); }
          else if (z.houses) { kind = 'house'; w = rand(12, 16); }
          w = Math.min(w, L - JW - s);
          if (w < 3) break;
          const h = z.id === 'isb' && kind === 'bld' && chance(0.35) ? rand(6, 10) : rand(z.hMin, z.hMax);
          this.specs.push({
            side, s0: s, s1: s + w, kind, h,
            depth: kind === 'mosque' ? 18 : rand(8, 12),
            facade: pick(z.facades), color: pick(z.colors),
            sign: ri(0, G.SIGNS.length - 1), sign2: ri(0, G.SIGNS.length - 1),
            awning: pick([[0xc62828, 0xffffff], [0x1565c0, 0xffffff], [0x2e7d32, 0xfff176], [0xff8f00, 0xffffff], [0x6a1b9a, 0xffd54f]]),
            seed: Math.random(),
          });
          s += w + (z.houses ? 0.05 : chance(0.3) ? rand(0.2, 1.2) : 0.1);
        }
      }
      // fill the corners of the junction where there is no side street
      for (const [k, side] of [['L', -1], ['R', 1]]) {
        if (!this.opts[k]) this.specs.push({ side, s0: L - JW, s1: L + JW, kind: z.houses ? 'house' : 'bld', h: rand(z.hMin, z.hMax), depth: 10, facade: pick(z.facades), color: pick(z.colors), sign: ri(0, 31), sign2: ri(0, 31), awning: [0xc62828, 0xffffff], seed: Math.random() });
      }
      // street furniture along the footpaths
      for (const side of [-1, 1]) {
        for (let s = JW + 3 + rand(0, 4); s < L - JW - 2; s += rand(13, 18)) this.props.push({ t: 'pole', side, s });
        for (let s = JW + 5; s < L - JW - 3; s += rand(5, 14)) {
          const r = Math.random();
          if (r < z.trees * 0.6) this.props.push({ t: 'tree', side, s });
          else if (r < z.trees * 0.6 + 0.28) this.props.push({ t: 'people', side, s, n: ri(1, 3) });
          else if (r < z.trees * 0.6 + 0.36) this.props.push({ t: 'pbike', side, s });
          else if (r < z.trees * 0.6 + 0.36 + z.carts * 0.3) this.props.push({ t: 'pcart', side, s });
          else if (r < z.trees * 0.6 + 0.52 && (z.houses || z.id === 'isb' || z.id === 'pindi')) { this.props.push({ t: 'pcar', side, s }); s += 4; }
          else if (r < 0.8 && !z.houses) this.props.push({ t: 'crates', side, s });
        }
      }
      for (let s = JW + 20; s < L - JW - 10; s += rand(25, 45)) if (chance(z.bunting)) this.props.push({ t: 'bunting', s });
      for (let s = JW + 30; s < L - 20; s += rand(60, 110)) this.props.push({ t: 'kite', s, side: pick([-1, 1]) });

      this.layoutObstacles(first);
    }

    layoutDesert() {
      const L = this.L;
      for (const side of [-1, 1]) {
        for (let s = JW + 4; s < L - JW - 2; s += rand(8, 18)) {
          const r = Math.random();
          if (r < 0.3) this.props.push({ t: 'kikar', side, s, x: rand(9, 22) });
          else if (r < 0.45) { this.props.push({ t: 'hut', side, s, x: rand(14, 24) }); if (chance(0.6)) this.props.push({ t: 'hut', side, s: s + 5, x: rand(16, 26) }); }
          else if (r < 0.6) this.props.push({ t: 'camelS', side, s, x: rand(8, 16) });
          else if (r < 0.7) this.props.push({ t: 'people', side, s, n: ri(1, 2), x: rand(8, 12) });
        }
        for (let s = JW + 6; s < L - JW - 2; s += rand(28, 36)) this.props.push({ t: 'tpole', side, s });
      }
    }

    layoutObstacles(first) {
      const z = this.zone, L = this.L;
      const d = clamp(this.world.distance / 7000, 0, 1);
      const rows = [];
      let s = first ? 70 : 34;
      while (s < L - 45) {
        const row = [];
        const r = Math.random();
        const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
        const blockT = () => (!z.desert && chance(0.14) ? 'crates' : pick(z.blockT.filter((t) => t !== 'truck' || chance(0.6))));
        if (r < 0.24) row.push([lanes[0], blockT()]);
        else if (r < 0.44) { row.push([lanes[0], blockT()]); row.push([lanes[1], blockT()]); }
        else if (r < 0.54) { const t = z.desert ? pick(['sandbags', 'sandbags', 'barrier']) : pick(['barrier', 'barrier', 'cart', 'charpai']); for (const l of [0, 1, 2]) row.push([l, t === 'cart' && l === lanes[0] ? 'barrier' : t]); }
        else if (r < 0.63) { const b = ri(0, 3); for (const l of [0, 1, 2]) row.push([l, 'banner', b]); }
        else if (r < 0.76) { row.push([lanes[0], blockT()]); row.push([lanes[1], z.desert ? 'sandbags' : pick(['barrier', 'cart', 'charpai'])]); }
        else if (r < 0.86) { row.push([lanes[0], blockT()]); row.push([lanes[1], 'banner', ri(0, 3)]); }
        else { row.push([lanes[0], 'truck']); if (chance(0.5 + d * 0.4)) row.push([lanes[1], blockT()]); }
        let maxLen = 0;
        for (const [lane, t, v] of row) {
          const o = OB[t];
          const ob = { t, kind: o.kind, lane, x: laneX(lane), s: s + (o.len > 5 ? 0 : rand(0, 1.5)), len: o.len, hw: o.hw, yb: o.yb || 0, yt: o.yt, v: 0, variant: v ?? ri(0, G.tpl[t].length - 1), alive: true, face: chance(0.7) ? 1 : 0 };
          if (ob.s + ob.len > L - 40) continue;
          this.obstacles.push(ob);
          maxLen = Math.max(maxLen, ob.s + ob.len - s);
        }
        rows.push({ s, e: s + maxLen });
        s += maxLen + G.lerp(26, 15, d) + rand(0, 10);
      }
      this.obstacles.sort((a, b) => a.s - b.s);
      this.rows = rows;
      // coin trails
      this.coinSpecs = [];
      let cs = first ? 25 : 18;
      while (cs < L - 30) {
        const lane = ri(0, 2), n = ri(6, 14);
        const x = laneX(lane);
        for (let i = 0; i < n; i++) {
          const sc = cs + i * 2.3;
          if (sc > L - 25) break;
          let y = 1.0, skip = false;
          for (const ob of this.obstacles) {
            if (ob.lane !== lane || ob.s > sc + 5 || ob.s + ob.len < sc - 5) continue;
            const inside = sc > ob.s - 0.8 && sc < ob.s + ob.len + 0.8;
            if (ob.kind === 'block' && inside) skip = true;
            if (ob.kind === 'jump') { const mid = ob.s + ob.len / 2; y = Math.max(y, 1.0 + 1.7 * Math.max(0, 1 - Math.abs(sc - mid) / 4.5)); }
            if (ob.kind === 'slide' && inside) y = 0.55;
          }
          if (!skip) this.coinSpecs.push({ s: sc, x, y });
        }
        cs += n * 2.3 + rand(6, 22);
      }
      // power-ups
      this.pickSpecs = [];
      for (let ps = rand(60, 120); ps < L - 40; ps += rand(150, 260)) {
        const lane = ri(0, 2);
        if (this.obstacles.some((o) => o.lane === lane && o.s < ps + 5 && o.s + o.len > ps - 5)) continue;
        const kind = pick(['magnet', 'magnet', 'kite', 'helmet', 'double', 'double', 'chappal']);
        this.pickSpecs.push({ s: ps, x: laneX(lane), kind });
        // remove coins that overlap the power-up
        this.coinSpecs = this.coinSpecs.filter((c) => !(Math.abs(c.s - ps) < 1.5 && Math.abs(c.x - laneX(lane)) < 1));
      }
    }

    // ---------- meshes ----------
    // Chunks close to the runner are built at once; the rest wait in a queue and are
    // built one per frame so the game never stalls.
    ensureChunks(upTo, nowUpTo) {
      const last = Math.min(this.maxChunk, Math.floor(upTo / CH));
      for (let i = 0; i <= last; i++) {
        if (this.chunks[i]) continue;
        if (i * CH <= (nowUpTo ?? -1)) this.buildChunk(i); else this.world.enqueue(this, i);
      }
    }
    // Build a chunk now (finishing any half-built one)
    buildChunk(i) {
      this.gens = this.gens || {};
      const g = this.gens[i] || (this.gens[i] = this.chunkGen(i));
      while (!g.next().done) { /* run to the end */ }
      delete this.gens[i];
      if (this.world.job && this.world.job.st === this && this.world.job.i === i) this.world.job = null;
    }
    // The chunk is made in small steps so the queue can spread the work over several frames.
    *chunkGen(i) {
      const a = i * CH, b = a + CH, L = this.L, z = this.zone;
      const B = new G.Builders();
      const grp = new T.Group();
      const v = B.get('vc');
      const wires = [];
      const halos = [];
      this._halos = halos; this._grp = grp; this._B = B;
      // road surface
      const r0 = Math.max(a, this.isBranch ? JW : -6), r1 = Math.min(b, L - JW);
      if (r1 > r0) {
        const rb = B.get('road');
        rb.quad([-ROAD, 0, -r0], [ROAD, 0, -r0], [ROAD, 0, -r1], [-ROAD, 0, -r1], 0xffffff, [0, r0 / 8, 1, r1 / 8]);
        if (!z.desert) for (const side of [-1, 1]) {
          const a = B.get('ao'), xe = side * ROAD;
          a.quad([xe, 0.004, -r0], [xe, 0.004, -r1], [side * (ROAD - 0.8), 0.004, -r1], [side * (ROAD - 0.8), 0.004, -r0], 0xffffff, [0, 0, 1, 1]);
        }
        // rain puddles that mirror the sky
        const wetLook = G.LOOK === 'rain';
        if (!z.desert && Math.random() < (wetLook ? 0.95 : 0.7)) {
          const pb = B.get('puddle');
          for (let k = wetLook ? ri(2, 5) : ri(1, 3); k > 0; k--) {
            const px = rand(-3.3, 3.3), ps = rand(r0 + 2, r1 - 2);
            (this.puddles = this.puddles || []).push({ s: ps, x: px, r: 1.3 });
            for (let j = 0; j < 3; j++) pb.geo(G.PR.pool, G.mat4(px + rand(-0.6, 0.6), 0.004, -(ps + rand(-0.8, 0.8)), rand(0.5, 1.1), 0.003, rand(0.6, 1.3), 0, rand(0, 3), 0), 0xffffff);
          }
        }
        // footpaths with painted black-and-yellow curbs (sandy shoulders in the desert)
        if (z.desert) {
          const sb = B.get('sand');
          for (const side of [-1, 1]) {
            sb.box(side * (ROAD + FOOT) / 2, 0.02, -(r0 + r1) / 2, FOOT - ROAD, 0.04, r1 - r0, 0xcfae76);
            for (let s = r0; s < r1; s += rand(4, 9)) sb.geo(G.PR.sph, G.mat4(side * rand(4.5, 5.2), 0, -s, rand(0.5, 0.9), 0.06, rand(1.2, 2.4)), 0xd2b17a);
          }
          this.dunes(B, Math.max(r0, JW), r1);
        }
        for (const side of z.desert ? [] : [-1, 1]) {
          const cx = side * (ROAD + FOOT) / 2;
          v.box(cx, 0.11, -(r0 + r1) / 2, FOOT - ROAD, 0.22, r1 - r0, z.pave);
          for (let s = Math.ceil(r0); s < r1; s += 1) v.box(side * (ROAD + 0.1), 0.13, -(s + 0.5), 0.22, 0.26, 1, s % 2 ? 0x1a1a1a : 0xf2c200, 0);
        }
      }
      // junction square, zebra crossings and the far wall of a T junction
      if (i === Math.floor(L / CH)) {
        v.box(0, 0.005, -L, 2 * JW, 0.01, 2 * JW, 0x3f4045);
        for (let k = -3; k <= 3; k++) v.box(k * 1.1, 0.02, -(L - JW - 1.3), 0.6, 0.02, 2.2, 0xf2f0e8);
        for (const [k, side] of [['L', -1], ['R', 1]]) {
          if (!this.opts[k] && !z.desert) {
            v.box(side * (ROAD + FOOT) / 2, 0.11, -L, FOOT - ROAD, 0.22, 2 * JW, z.pave);
            for (let s = L - JW; s < L + JW; s += 1) v.box(side * (ROAD + 0.1), 0.13, -(s + 0.5), 0.22, 0.26, 1, Math.floor(s) % 2 ? 0x1a1a1a : 0xf2c200);
          }
        }
        if (!this.opts.S) {
          v.box(0, 0.11, -(L + JW - 1.5), 2 * JW + 20, 0.22, 3, z.pave);
          this.buildWall(B, L + JW, 24);
        }
        this.junctionSigns(grp);
      }
      if (this.isBranch && a === 0) {
        for (let k = -3; k <= 3; k++) v.box(k * 1.1, 0.02, -(JW + 1.3), 0.6, 0.02, 2.2, 0xf2f0e8);
      }
      yield;
      for (const sp of this.specs) if (sp.s0 >= a && sp.s0 < b) { this._halos = halos; this._grp = grp; this._B = B; this.buildSpec(B, sp, wires); yield; }
      let n = 0;
      for (const p of this.props) if (p.s >= a && p.s < b) { this._halos = halos; this._grp = grp; this._B = B; this.buildProp(B, p, wires, grp); if (++n % 6 === 0) yield; }
      B.meshes(grp);
      if (halos.length) {
        const hg = new T.BufferGeometry();
        hg.setAttribute('position', new T.Float32BufferAttribute(halos, 3));
        const pts = new T.Points(hg, G.M.halo);
        pts.frustumCulled = false;
        grp.add(pts);
      }
      this._halos = [];
      if (wires.length) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(wires, 3));
        grp.add(new T.LineSegments(g, G.M.wire));
      }
      // obstacles
      for (const ob of this.obstacles) {
        if (ob.s < a || ob.s >= b || ob.mesh) continue;
        ob.mesh = G.instTemplate(G.tpl[ob.t][ob.variant]);
        if (ob.kind === 'block') Street.blob(ob.mesh, ob.hw * 2.6, ob.len * 1.2);
        ob.mesh.position.set(ob.x, 0, -(ob.s + ob.len / 2));
        if (ob.kind === 'block' && ob.face) ob.mesh.rotation.y = Math.PI;
        if (ob.t === 'buffalo' || ob.t === 'donkey') ob.mesh.rotation.y = chance(0.5) ? Math.PI : 0;
        this.group.add(ob.mesh);
      }
      // coins in one instanced mesh per chunk
      const list = this.coinSpecs.filter((c) => c.s >= a && c.s < b).map((c) => ({ ...c, taken: false, ph: Math.random() * 6 }));
      let coinMesh = null;
      if (list.length) {
        coinMesh = new T.InstancedMesh(G.coinGeo, G.M.coin, list.length);
        coinMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        coinMesh.frustumCulled = false;
        list.forEach((c, k) => { c.k = k; });
        this.group.add(coinMesh);
      }
      // power-ups
      for (const p of this.pickSpecs) {
        if (p.s < a || p.s >= b || p.obj) continue;
        const o = new T.Group();
        const sp = new T.Sprite(new T.SpriteMaterial({ map: G.ICON[p.kind].tex, depthWrite: false }));
        sp.scale.set(1.25, 1.25, 1);
        o.add(sp);
        const ring = new T.Mesh(G.ringGeo, G.ringMat);
        o.add(ring);
        o.position.set(p.x, 1.3, -p.s);
        this.group.add(o);
        p.obj = o; p.ring = ring; p.taken = false;
        this.pickups.push(p);
      }
      this.group.add(grp);
      this.chunks[i] = { grp, coinMesh, coins: list };
    }

    junctionSigns(grp) {
      const L = this.L;
      const mk = (k) => {
        const zone = this.branchZones[k];
        const m = new T.Mesh(G.signPlane, new T.MeshLambertMaterial({ map: G.dirSignTex(zone, k), emissive: 0x222222 }));
        return m;
      };
      // a gantry above the road before the junction
      const keys = ['L', 'S', 'R'].filter((k) => this.opts[k]);
      const B = new G.Builders(), v = B.get('vc');
      const gs = L - JW - 14;
      for (const sx of [-4.6, 4.6]) v.bbox(sx, 0, -gs, 0.25, 9.2, 0.25, 0x707070);
      v.box(0, 9.0, -gs, 9.6, 0.3, 0.3, 0x707070);
      B.meshes(grp);
      keys.forEach((k, i) => {
        const m = mk(k);
        m.position.set((i - (keys.length - 1) / 2) * 3.1, 8.0, -gs + 0.2);
        m.scale.set(3.0, 1.5, 1);
        grp.add(m);
      });
      if (!this.opts.S) {
        const m = new T.Mesh(G.signPlane, new T.MeshBasicMaterial({ map: G.TEX.turn }));
        m.position.set(0, 3.4, -(L + JW) + 0.15);
        m.scale.set(6, 1.5, 1);
        grp.add(m);
      }
    }

    buildWall(B, s0, half) {
      const z = this.zone, f = B.get(pick(z.facades));
      const h = rand(z.hMin + 2, z.hMax + 2);
      f.box(0, h / 2, -(s0 + 6), half * 2, h, 12, pick(z.colors), 0, [16, 10.5]);
      // shopfronts facing the junction
      for (let x = -half + 3; x < half - 3; x += 6) {
        B.get('vc').box(x, 1.4, -(s0 - 0.02), 4.6, 2.8, 0.08, 0x2a2522);
        B.get('sign').panel(x, 3.6, -(s0 - 0.08), 5, 1.2, 0, G.signUV(ri(0, 31)));
      }
    }

    // ---------- buildings ----------
    buildSpec(B, sp, wires) {
      const v = B.get('vc');
      const side = sp.side, w = sp.s1 - sp.s0, sc = (sp.s0 + sp.s1) / 2, zc = -sc;
      const face = side * FOOT; // x of the facade line
      const ry = -side * Math.PI / 2; // panels face the road
      const out = (dx) => face - side * dx; // x a little in front of the facade
      if (sp.kind === 'alley') {
        v.box(side * (FOOT + 14), 4, zc, 2, 8, w, 0x8a7f72);
        v.box(side * (FOOT + 7), 0.01, zc, 14, 0.02, w, 0x55524c);
        for (let k = 0; k < 4; k++) wires.push(face, 5 + k * 0.4, zc - w / 2, side * (FOOT + 10), 4.5 + k * 0.5, zc + w / 2);
        return;
      }
      if (sp.kind === 'park') {
        v.box(side * (FOOT + 6), 0.15, zc, 12, 0.3, w, 0x5f8f3e);
        v.box(out(-0.2), 0.4, zc, 0.4, 0.8, w, 0x3f6f2e);
        for (let k = 0; k < Math.floor(w / 4); k++) this.tree(B, side * (FOOT + 2 + rand(0, 8)), -(sp.s0 + 2 + k * 4));
        v.bbox(side * (FOOT + 1.5), 0.3, zc, 0.5, 0.45, 2, 0x7a4a24);
        return;
      }
      if (sp.kind === 'mosque') { this.mosque(B, sp); return; }
      if (sp.kind === 'house') { this.house(B, sp, wires); return; }
      if (sp.kind === 'dhaba') { this.dhaba(B, sp, wires); return; }
      // regular building
      const z = this.zone, h = sp.h, d = sp.depth;
      const f = B.get(sp.facade);
      f.box(side * (FOOT + d / 2), h / 2, zc, d, h, w - 0.15, sp.color, 0, [16, 10.5], { topColor: 0x8d8478 });
      this.aoWall(B, side, zc, w - 0.15);
      const glass = sp.facade === 'glass';
      // ground-floor shop
      const shopW = Math.min(w - 0.8, 6.5);
      if (glass) {
        v.box(out(0.05), 1.6, zc, 0.1, 3.2, w - 0.6, 0x2d4a5e);
        B.get('sign').panel(out(0.12), 3.8, zc, Math.min(w - 1, 5), 1.1, ry, G.signUV(sp.sign));
        v.box(side * (FOOT + d / 2), h + 0.6, zc, d * 0.6, 1.2, (w - 0.15) * 0.6, 0x9fb1bd);
      } else {
        v.box(out(0.04), 1.45, zc, 0.08, 2.9, shopW, 0x2a2522);
        // goods inside the shop
        for (let k = 0; k < 6; k++) v.box(out(-0.4), 0.4 + (k % 3) * 0.7, zc - shopW / 2 + 0.6 + Math.floor(k / 3) * (shopW - 1.2), 0.5, 0.5, 0.9, pick([0xd84315, 0x6a1b9a, 0x00897b, 0xfbc02d, 0x1565c0, 0xef6c00]));
        v.box(out(0.06), 3.05, zc, 0.12, 0.3, shopW + 0.2, 0x7a7a7a); // rolled shutter
        B.get('sign').panel(out(0.14), 3.85, zc, Math.min(w - 0.5, 5.2), 1.25, ry, G.signUV(sp.sign));
        // striped awning
        const [c1, c2] = sp.awning;
        const n = Math.max(2, Math.round(shopW / 0.8));
        const sw = shopW / n;
        for (let k = 0; k < n; k++) {
          const z0 = zc + shopW / 2 - k * sw, z1 = z0 - sw;
          const A = [out(0), 3.25, z0], Bq = [out(1.5), 2.6, z0], C = [out(1.5), 2.6, z1], D = [out(0), 3.25, z1];
          if (side > 0) { v.quad(Bq, A, D, C, k % 2 ? c1 : c2); v.quad(A, Bq, C, D, k % 2 ? c1 : c2); }
          else { v.quad(A, Bq, C, D, k % 2 ? c1 : c2); v.quad(Bq, A, D, C, k % 2 ? c1 : c2); }
        }
        // upper floors: balconies, jharokas, AC units, second sign
        for (let y = 5.2; y < h - 1.5; y += 3.5) {
          const r = (sp.seed * 97 + y * 13) % 1;
          if (r < z.jharoka) {
            const jw = Math.min(2.6, w - 1);
            v.box(out(0.45), y + 0.9, zc, 0.9, 1.9, jw, 0x6d3f1f);
            v.box(out(0.5), y + 0.95, zc, 0.92, 1.1, jw - 0.5, 0x2b1a10);
            v.box(out(0.55), y + 2.0, zc, 1.1, 0.18, jw + 0.3, 0x4e2c14);
            v.box(out(0.45), y - 0.1, zc, 0.95, 0.15, jw + 0.1, 0x4e2c14);
          } else if (r < 0.7) {
            v.box(out(0.5), y - 0.05, zc, 1.0, 0.15, w - 1.2, 0xbdb6aa);
            for (let k = 0; k <= Math.floor((w - 1.2) / 0.6); k++) v.box(out(0.95), y + 0.45, zc - (w - 1.2) / 2 + k * 0.6, 0.04, 0.9, 0.04, 0x3a3a3a);
            v.box(out(0.95), y + 0.92, zc, 0.06, 0.06, w - 1.2, 0x3a3a3a);
            if (r < 0.4) v.box(out(0.6), y + 1.0, zc - w / 4, 0.05, 0.9, 1.3, pick([0xe91e63, 0x2196f3, 0xffeb3b, 0xffffff])); // laundry
          }
          if (r > 0.45) v.box(out(0.25), y + 1.6, zc + w / 3, 0.5, 0.5, 0.8, 0xeeeeee);
        }
        if (h > 9 && sp.seed > 0.5) B.get('sign').panel(out(0.1), 6.5 + sp.seed * 2, zc + (sp.seed > 0.75 ? w / 4 : -w / 4), 2.8, 1.4, ry, G.signUV(sp.sign2));
      }
      // rooftop: water tanks, small room, dish
      const rx = side * (FOOT + d / 2);
      if (!glass || sp.seed > 0.6) {
        const nt = 1 + Math.floor(sp.seed * 3);
        for (let k = 0; k < nt; k++) G.cyl(v, rx + rand(-2, 2), h, zc + rand(-w / 3, w / 3), 0.55, 1.1, k % 3 === 2 ? 0x1e88e5 : 0x1c1c1c);
        if (sp.seed > 0.35) v.bbox(rx + side * 1.5, h, zc - w / 5, 2.4, 2.2, 2.4, sp.color);
        if (sp.seed > 0.55) G.sph(v, rx - side * 2, h + 0.8, zc + w / 4, 0.45, 0xdddddd, 0.35);
        v.box(side * FOOT + side * 0.1, h + 0.4, zc, 0.2, 0.8, w - 0.15, 0x8d8478);
      }
      if (sp.seed > 0.88 && h < 14) { // rooftop billboard
        B.get('sign').panel(out(-2), h + 2.6, zc, Math.min(w, 7), 2.4, ry, G.signUV(sp.sign2));
        v.bbox(out(-2.1), h, zc - 2, 0.15, 1.6, 0.15, 0x555555); v.bbox(out(-2.1), h, zc + 2, 0.15, 1.6, 0.15, 0x555555);
      }
    }

    mosque(B, sp) {
      const v = B.get('vc'), side = sp.side, w = sp.s1 - sp.s0, zc = -(sp.s0 + sp.s1) / 2;
      const face = side * FOOT, back = side * (FOOT + 6), hall = side * (FOOT + 12);
      const white = 0xf4f1e8, green = 0x1b7a45;
      // courtyard wall with gate
      v.box(face + side * 0.2, 1.3, zc - w / 2 + 2.5, 0.4, 2.6, 5, white);
      v.box(face + side * 0.2, 1.3, zc + w / 2 - 2.5, 0.4, 2.6, 5, white);
      v.box(face + side * 0.2, 3.6, zc, 0.6, 1.2, w - 9.5, white);
      v.box(face + side * 0.2, 4.4, zc, 0.62, 0.3, w - 9.5, green);
      v.box(side * (FOOT + 4), 0.02, zc, 8, 0.04, w, 0xd9d0c0);
      // prayer hall and dome
      v.box(hall, 3.5, zc, 10, 7, w - 4, white, 0, null, { topColor: 0xe0dccf });
      for (let k = -1; k <= 1; k++) v.box(hall - side * 5.02, 2.6, zc + k * 3.4, 0.05, 3.6, 2.2, 0x2b5f45);
      v.box(hall - side * 5.03, 6.4, zc, 0.06, 0.35, w - 4, green);
      v.geo(G.PR.hemi, G.mat4(hall, 7, zc, 4.2, 4.6, 4.2), 0xffffff);
      G.cyl(v, hall, 11.4, zc, 0.08, 1.4, 0xd4af37);
      G.sph(v, hall, 12.9, zc, 0.22, 0xd4af37);
      for (const sz of [-1, 1]) v.geo(G.PR.hemi, G.mat4(hall, 7, zc + sz * (w / 2 - 4), 1.6, 1.8, 1.6), green);
      // two minarets at the front
      for (const sz of [-1, 1]) {
        const mx = back - side * 1.2, mz = zc + sz * (w / 2 - 1.2);
        G.cyl(v, mx, 0, mz, 0.75, 16, white, 6);
        for (const y of [6, 11, 15.4]) { G.cyl(v, mx, y, mz, 1.05, 0.35, green, 6); G.cyl(v, mx, y + 0.35, mz, 0.95, 0.6, white, 6); }
        G.cone(v, mx, 16, mz, 0.8, 3, green);
        G.sph(v, mx, 19.2, mz, 0.18, 0xd4af37);
        v.box(mx - side * 0.8, 12.3, mz, 0.3, 0.3, 0.3, 0x555555); // loudspeaker
      }
    }

    dhaba(B, sp, wires) {
      const v = B.get('vc'), side = sp.side, w = sp.s1 - sp.s0, zc = -(sp.s0 + sp.s1) / 2;
      const face = side * FOOT, out = (dx) => face - side * dx;
      v.box(side * (FOOT + 5), 1.6, zc, 0.3, 3.2, w, 0x9a8f80); // back wall
      v.box(side * (FOOT + 2.6), 3.2, zc, 5.6, 0.15, w + 0.4, 0x8a96a0, 0, null, { bottom: true }); // tin roof
      for (const zz of [zc - w / 2 + 0.3, zc + w / 2 - 0.3]) v.bbox(face + side * 0.2, 0, zz, 0.15, 3.2, 0.15, 0x5a4a3a);
      v.bbox(side * (FOOT + 3.6), 0, zc, 1.2, 1.0, w - 2, 0x6d4c33); // counter
      G.cyl(v, side * (FOOT + 3.6), 1.0, zc - 1, 0.35, 0.6, 0xb0b0b0); // big kettle
      G.cyl(v, side * (FOOT + 3.6), 1.0, zc + 1, 0.4, 0.35, 0x2d2d2d); // karahi pan
      G.cone(v, side * (FOOT + 4.4), 0, zc + w / 2 - 1.5, 0.6, 1.2, 0xa0522d); // clay tandoor
      B.get('sign').panel(out(0.05), 3.75, zc, Math.min(w - 1, 5), 1.0, -side * Math.PI / 2, G.signUV(pick([0, 28, 14, 15, 26])));
      for (let k = 0; k < 2; k++) this.addTpl(B, 'charpai', 0, out(-1.8), -(sp.s0 + 2.5 + k * (w - 5)), Math.PI / 2);
      // string of lights
      const gl = B.get('glow');
      for (let k = 0; k < w; k += 0.8) G.sph(gl, out(0.05), 3.05 - 0.15 * Math.sin((k / w) * Math.PI), zc - w / 2 + k, 0.06, [0xff4040, 0x40ff70, 0xffe040, 0x40a0ff][(k / 0.8 | 0) % 4]);
    }

    tree(B, x, zz) {
      const v = B.get('vc');
      G.cyl(v, x, 0, zz, 0.18, 2.6, 0x6b4a2b);
      const g = pick([0x3f7f3a, 0x4f8f3f, 0x2f6f35]);
      G.sph(v, x, 3.2, zz, 1.5, g, 0.85);
      G.sph(v, x + 0.6, 3.9, zz - 0.4, 1.0, g, 0.9);
    }

    addTpl(B, name, variant, x, zz, ry, scale, y) {
      const list = G.tpl[name];
      const tp = list[variant < 0 ? ri(0, list.length - 1) : variant];
      for (const p of tp) B.get(p.mat).geo(p.geo, G.mat4(x, y || 0, zz, scale || 1, scale || 1, scale || 1, 0, ry || 0, 0), null);
    }

    // soft darkening where a wall meets the footpath (ambient occlusion)
    aoWall(B, side, zc, w) {
      const a = B.get('ao'), x = side * (FOOT - 0.015), z0 = zc - w / 2, z1 = zc + w / 2, y0 = 0.22;
      a.quad([x, y0, z0], [x, y0, z1], [x, y0 + 1.5, z1], [x, y0 + 1.5, z0], 0xffffff, [0, 0, 1, 1]);
      a.quad([side * FOOT, y0 + 0.006, z0], [side * FOOT, y0 + 0.006, z1], [side * (FOOT - 1.4), y0 + 0.006, z1], [side * (FOOT - 1.4), y0 + 0.006, z0], 0xffffff, [0, 0, 1, 1]);
    }
    // a soft round shadow under a vehicle or object
    static blob(obj, w, l) {
      const m = new T.Mesh(G.aoBlobGeo, G.M.aoBlob);
      m.scale.set(w, 1, l); m.position.y = 0.025; m.renderOrder = 1;
      obj.add(m); obj.userData.blob = m;
    }
    // the same soft shadow, merged into the street piece (for things that never move)
    blobMerged(x, zz, w, l, ry) {
      const c = Math.cos(ry || 0), s = Math.sin(ry || 0), hw = w / 2, hl = l / 2;
      const P = (a, b) => [x + a * c + b * s, 0.024, zz - a * s + b * c];
      this._B.get('aoBlob').quad(P(-hw, hl), P(hw, hl), P(hw, -hl), P(-hw, -hl), 0xffffff, [0, 0, 1, 1]);
    }

    // shared geometry placed as its own object: costs nothing to build
    placeMesh(geo, mat, x, y, zz, ry) {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, zz); m.rotation.y = ry || 0; m.castShadow = true;
      m.matrixAutoUpdate = false; m.updateMatrix();
      this._grp.add(m);
    }
    placeTpl(name, x, y, zz, ry) {
      const g = G.instTemplate(pick(G.tpl[name]));
      if (this._B) this.blobMerged(x, zz, 2.4, name === 'camel' ? 2.8 : 5, ry); else Street.blob(g, 2.4, name === 'camel' ? 2.8 : 5);
      g.position.set(x, y, zz); g.rotation.y = ry || 0;
      g.matrixAutoUpdate = false; g.updateMatrix();
      this._grp.add(g);
    }

    // rolling sand dunes on both sides of a desert road
    dunes(B, s0, s1) {
      const sb = B.get('sand');
      const hgt = (x, s) => {
        const d = Math.max(0, Math.abs(x) - 7.5);
        const w = Math.sin(s * 0.045 + x * 0.09) * 1.6 + Math.sin(s * 0.11 - x * 0.05) * 0.9 + Math.sin(x * 0.21 + s * 0.02) * 0.6;
        return Math.min(d * 0.35, 1 + d * 0.06) * (2.2 + w);
      };
      const xs = [7, 8.5, 10.5, 13, 16, 20, 25, 32, 42, 55, 75];
      const ds = 4;
      const col = (h, x) => { const k = Math.min(1, h / 9); return new T.Color().setRGB(0.86 - k * 0.06, 0.71 - k * 0.04, 0.47 - k * 0.04).getHex(); };
      for (const side of [-1, 1]) {
        for (let s = s0; s < s1 - 0.01; s += ds) {
          const sn = Math.min(s + ds, s1);
          for (let i = 0; i < xs.length - 1; i++) {
            const x0 = side * xs[i], x1 = side * xs[i + 1];
            const a = [x0, hgt(x0, s), -s], b = [x1, hgt(x1, s), -s], c = [x1, hgt(x1, sn), -sn], d = [x0, hgt(x0, sn), -sn];
            const cc = col((a[1] + c[1]) / 2);
            if (side > 0) sb.quad(a, b, c, d, cc); else sb.quad(b, a, d, c, cc);
          }
        }
      }
    }

    // a Lahore-style family house behind a boundary wall with a gate
    house(B, sp, wires) {
      const v = B.get('vc'), side = sp.side, w = sp.s1 - sp.s0, zc = -(sp.s0 + sp.s1) / 2;
      const face = side * (FOOT + 0.15);
      const wallC = pick([0xf3ead8, 0xe8e0d0, 0xf6efe2, 0xe6ded2]);
      const gateW = 3.2, gz = zc + (sp.seed > 0.5 ? 1 : -1) * (w / 2 - gateW / 2 - 1.2);
      // boundary wall in two pieces around the gate
      const z0 = zc + w / 2, z1 = zc - w / 2, g0 = gz + gateW / 2, g1 = gz - gateW / 2;
      v.box(face, 1.1, (z0 + g0) / 2, 0.28, 2.2, z0 - g0, wallC);
      v.box(face, 1.1, (g1 + z1) / 2, 0.28, 2.2, g1 - z1, wallC);
      v.box(face, 2.25, (z0 + g0) / 2, 0.36, 0.1, z0 - g0, 0x9e9284);
      v.box(face, 2.25, (g1 + z1) / 2, 0.36, 0.1, g1 - z1, 0x9e9284);
      for (const pz of [g0, g1]) { v.box(face, 1.3, pz, 0.45, 2.6, 0.45, 0xb8ab98); G.sph(B.get('glow'), face, 2.75, pz, 0.12, 0xfff2c0); this._halos.push(face, 2.75, pz); }
      // black metal gate with bars
      v.box(face, 1.0, gz, 0.06, 2.0, gateW - 0.1, 0x1d1d1d);
      for (let i = 0; i < 12; i++) v.box(face - side * 0.04, 1.05, gz - gateW / 2 + 0.2 + i * 0.25, 0.04, 1.9, 0.05, 0x333333);
      // bougainvillea spilling over the wall
      if (sp.seed > 0.3) for (let i = 0; i < 5; i++) G.sph(v, face + side * rand(0, 0.3), 2.3 + rand(0, 0.4), zc + rand(-w / 2 + 1, w / 2 - 1) * (gz > zc ? -1 : 1) * 0.5 - (gz > zc ? w / 4 : -w / 4), rand(0.4, 0.7), pick([0xd81b60, 0xec407a, 0xc2185b, 0x7cb342]), 0.7);
      // lawn and driveway
      B.get('sand').box(side * (FOOT + 3.2), 0.05, zc, 5.8, 0.1, w - 0.3, 0x5e8a3a);
      v.box(side * (FOOT + 3.2), 0.11, gz, 5.8, 0.02, gateW, 0x8f8a82);
      if (sp.seed > 0.4) this.placeTpl(pick(['sedan', 'hatch', 'suv']), side * (FOOT + 3.4), 0.12, gz, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      else if (sp.seed < 0.15 && G.CRICKET_KID) this.placeMesh(G.CRICKET_KID, G.M.skin, side * (FOOT + 3), 0.1, zc + 1.5, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      if (sp.seed > 0.6) this.tree(B, side * (FOOT + 2), zc + (gz > zc ? -w / 3 : w / 3));
      // the house: two storeys with a porch, balcony and rooftop tank
      const hx0 = FOOT + 6.2, d = 9, h = 6.8;
      const hc = side * (hx0 + d / 2);
      B.get('plaster').box(hc, h / 2, zc, d, h, w - 1.5, sp.color, 0, [16, 10.5], { topColor: 0xa59a8a });
      v.box(side * (hx0 - 0.9), 3.4, zc, 1.8, 0.2, w * 0.6, 0xd8d0c2); // porch roof / balcony floor
      for (const pz of [-1, 1]) v.box(side * (hx0 - 1.6), 1.7, zc + pz * w * 0.27, 0.2, 3.4, 0.2, 0xd8d0c2);
      for (let k = 0; k <= Math.floor(w * 0.6 / 0.35); k++) v.box(side * (hx0 - 1.75), 3.9, zc - w * 0.3 + k * 0.35, 0.04, 0.8, 0.04, 0x333333);
      v.box(side * (hx0 - 1.75), 4.32, zc, 0.06, 0.06, w * 0.6, 0x333333);
      v.box(side * (hx0 - 0.02), 1.2, zc, 0.06, 2.4, 1.4, 0x5d3a1f); // front door
      v.box(side * (hx0 + d / 2), h + 0.45, zc, d, 0.9, w - 1.5, 0xd8d0c2, 0, null, { noTop: true }); // parapet band
      G.cyl(v, side * (hx0 + 2), h, zc + w / 4, 0.6, 1.2, sp.seed > 0.5 ? 0x1c1c1c : 0x1e88e5);
      if (sp.seed > 0.5) v.bbox(side * (hx0 + 6), h, zc - w / 5, 3, 2.4, 3, sp.color);
    }

    person(v, x, zz, ry) {
      const skin = pick([0x8d5a3b, 0xa06a46, 0x6f4430, 0xb57a53]);
      const kameez = pick([0xf2efe6, 0x5b8fd6, 0x2e7d4f, 0x8a3a2b, 0x9e9e9e, 0x37474f, 0xd7ccc8, 0xc2185b]);
      const cs = Math.cos(ry), sn = Math.sin(ry);
      const R = (dx, dz) => [x + dx * cs + dz * sn, zz - dx * sn + dz * cs];
      for (const s of [-0.12, 0.12]) { const [a, b] = R(s, 0); v.bbox(a, 0, b, 0.16, 0.8, 0.18, 0xe9e4d6, ry); }
      v.bbox(x, 0.6, zz, 0.5, 0.75, 0.3, kameez, ry);
      for (const s of [-0.32, 0.32]) { const [a, b] = R(s, 0); v.bbox(a, 0.75, b, 0.12, 0.6, 0.14, kameez, ry); }
      v.bbox(x, 1.35, zz, 0.26, 0.3, 0.26, skin, ry);
      v.bbox(x, 1.62, zz, 0.28, 0.08, 0.28, chance(0.4) ? 0xffffff : 0x1a1a1a, ry);
    }

    // ---------- small props ----------
    buildProp(B, p, wires, grp) {
      const v = B.get('vc'), z = this.zone, side = p.side, zz = -p.s;
      if (p.t === 'pole') {
        const x = side * 4.45;
        v.bbox(x, 0, zz, 0.22, 8.2, 0.22, 0x9a9a92);
        v.box(x, 7.6, zz, 1.6, 0.12, 0.12, 0x6a6a64, Math.PI / 2 + 0.0);
        v.box(x - side * 0.9, 7.0, zz, 1.8, 0.1, 0.1, 0x6a6a64);
        G.sph(B.get('glow'), x - side * 1.7, 6.85, zz, 0.2, 0xffe8a0, 0.6);
        this._halos.push(x - side * 1.7, 6.75, zz);
        v.box(x - side * 1.7, 7.0, zz, 0.6, 0.12, 0.3, 0x505050);
        if (p.s % 3 < 1) G.cyl(v, x + side * 0.4, 5.8, zz, 0.32, 0.9, 0x707a70);
        // wires: to the previous pole on the same side, sagging; sometimes across the street
        const prev = this._lastPole && this._lastPole[side];
        const nW = Math.round(2 + z.wires * 2);
        if (prev !== undefined && z.wires > 0) {
          for (let k = 0; k < nW; k++) {
            const y0 = 7.5 - k * 0.25, sag = 0.6 + rand(0, 0.9) * z.wires;
            const xo = (k - nW / 2) * 0.12;
            let px = x + xo, py = y0, pz = -prev;
            for (let t = 1; t <= 6; t++) {
              const u = t / 6, nz = G.lerp(-prev, zz, u), ny = y0 - sag * Math.sin(u * Math.PI);
              wires.push(px, py, pz, x + xo, ny, nz); py = ny; pz = nz;
            }
          }
        }
        if (z.wires > 0.5 && chance(0.35 * z.wires)) {
          for (let k = 0; k < 3; k++) {
            const y0 = 7.2 - k * 0.3, sag = rand(0.5, 1.6);
            let px = x, py = y0;
            for (let t = 1; t <= 6; t++) { const u = t / 6, nx = G.lerp(x, -x, u), ny = y0 - sag * Math.sin(u * Math.PI); wires.push(px, py, zz, nx, ny, zz - u * 0.5); px = nx; py = ny; }
          }
        }
        this._lastPole = this._lastPole || {};
        this._lastPole[side] = p.s;
      } else if (p.t === 'tree') this.tree(B, side * 5.9, zz);
      else if (p.t === 'people') {
        const y = this.zone.desert ? 0 : 0.22;
        for (let k = 0; k < p.n; k++) {
          const x = side * (p.x ? p.x + k * 0.6 : rand(5.2, 6.6));
          this.placeMesh(pick(G.PEOPLE), G.M.skin, x, y, zz - k * 0.75, side > 0 ? rand(-2.4, -0.7) : rand(0.7, 2.4));
        }
      }
      else if (p.t === 'pcar') this.placeTpl(pick(['hatch', 'sedan', 'suv', 'hatch', 'taxi']), side * 5.55, 0.22, zz, chance(0.5) ? 0 : Math.PI);
      else if (p.t === 'kikar') B.get('vc').geo(G.KIKAR, G.mat4(side * p.x, 0, zz, 1, rand(0.8, 1.3), 1, 0, rand(0, 6), 0), null);
      else if (p.t === 'hut') B.get('vc').geo(G.HUT, G.mat4(side * p.x, 0, zz, 1, 1, 1, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0), null);
      else if (p.t === 'camelS') this.placeTpl('camel', side * p.x, 0, zz, rand(0, 6));
      else if (p.t === 'tpole') {
        const x = side * 6.5;
        v.bbox(x, 0, zz, 0.18, 7, 0.18, 0x6d5a45);
        v.box(x, 6.6, zz, 1.4, 0.1, 0.1, 0x6d5a45);
        const prev = this._lastT && this._lastT[side];
        if (prev !== undefined) for (const dx of [-0.6, 0.6]) {
          let py = 6.65, pz = -prev;
          for (let t = 1; t <= 6; t++) { const u = t / 6, nz = G.lerp(-prev, zz, u), ny = 6.65 - 0.9 * Math.sin(u * Math.PI); wires.push(x + dx, py, pz, x + dx, ny, nz); py = ny; pz = nz; }
        }
        this._lastT = this._lastT || {}; this._lastT[side] = p.s;
      }
      else if (p.t === 'pbike') this.addTpl(B, 'bike', ri(0, 2), side * 5.3, zz, Math.PI / 2 * side + rand(-0.3, 0.3), 1);
      else if (p.t === 'pcart') this.addTpl(B, 'cart', 0, side * 5.4, zz, Math.PI / 2);
      else if (p.t === 'crates') {
        for (let k = 0; k < 3; k++) v.bbox(side * 6.3, 0.22 + (k === 2 ? 0.36 : 0), zz + (k % 2) * 0.45, 0.42, 0.36, 0.42, pick([0x8d6e63, 0x1565c0, 0xc62828, 0x2e7d32]));
        G.sph(v, side * 6.3, 0.95, zz + 0.2, 0.18, pick([0xff8f00, 0xc62828, 0x7cb342]), 0.7);
      } else if (p.t === 'bunting') {
        const cols = chance(0.5) ? [0x0b6e3a, 0xffffff] : [0xe53935, 0xfdd835, 0x1e88e5, 0x43a047, 0xff4fa3];
        const y0 = rand(5.6, 6.6);
        for (let k = 0; k < 2; k++) {
          const off = k * 1.2;
          let px = -4.4, py = y0;
          for (let i = 1; i <= 20; i++) {
            const u = i / 20, nx = G.lerp(-4.4, 4.4, u), ny = y0 - 0.8 * Math.sin(u * Math.PI);
            wires.push(px, py, zz - off, nx, ny, zz - off);
            const c = cols[i % cols.length];
            v.quad([px, py, zz - off], [nx, ny, zz - off], [(px + nx) / 2, (py + ny) / 2 - 0.45, zz - off], [(px + nx) / 2, (py + ny) / 2 - 0.45, zz - off], c);
            v.quad([nx, ny, zz - off], [px, py, zz - off], [(px + nx) / 2, (py + ny) / 2 - 0.45, zz - off], [(px + nx) / 2, (py + ny) / 2 - 0.45, zz - off], c);
            px = nx; py = ny;
          }
        }
      } else if (p.t === 'kite') {
        // a kite stuck high in the wires: a little Basant touch
        const x = side * rand(1, 4), y = rand(7, 9);
        const c = pick([0xff4fa3, 0xffd400, 0x00b8d4, 0x7c4dff, 0xff5722]);
        v.quad([x, y - 0.5, zz], [x + 0.4, y, zz], [x, y + 0.5, zz], [x - 0.4, y, zz], c);
        v.quad([x, y - 0.5, zz], [x - 0.4, y, zz], [x, y + 0.5, zz], [x + 0.4, y, zz], c);
      }
    }

    // ---------- traffic that drives towards the runner ----------
    updateTraffic(dt, ps, speed, onPass, ctx) {
      const L = this.L;
      this.trafficTimer -= dt;
      if (this.trafficTimer <= 0 && ps < L - 120) {
        const d = clamp(this.world.distance / 7000, 0, 1);
        this.trafficTimer = rand(2.2, 4.5) * (1 - 0.35 * d);
        const spawnS = ps + 125, vv = rand(7, 11);
        const sm = ps + ((spawnS - ps) * speed) / (speed + vv);
        for (const lane of [0, 1, 2].sort(() => Math.random() - 0.5)) {
          const x = laneX(lane);
          const blocked = this.obstacles.some((o) => o.alive && o.lane === lane && o.s < spawnS + 6 && o.s + o.len > sm - 8);
          if (blocked) continue;
          // the other two lanes must not both be blocked where the runner meets it
          const unfair = this.obstacles.some((o) => o.alive && o.lane !== lane && o.kind === 'block' && o.s < sm + 12 && o.s + o.len > sm - 25 &&
            this.obstacles.some((q) => q !== o && q.alive && q.lane !== lane && q.lane !== o.lane && q.kind === 'block' && Math.abs(q.s - o.s) < 14));
          if (unfair) continue;
          const t = pick(this.zone.movers), o = OB[t];
          const ob = { t, kind: 'block', lane, x, s: spawnS, len: o.len, hw: o.hw, yb: 0, yt: o.yt, v: vv, alive: true, moving: true, variant: ri(0, G.tpl[t].length - 1) };
          ob.mesh = G.instTemplate(G.tpl[t][ob.variant]);
          Street.blob(ob.mesh, ob.hw * 2.6, ob.len * 1.2);
          ob.mesh.rotation.y = Math.PI;
          ob.mesh.position.set(x, 0, -(ob.s + ob.len / 2));
          this.group.add(ob.mesh);
          this.obstacles.push(ob);
          this.traffic.push(ob);
          break;
        }
      }
      for (let i = this.traffic.length - 1; i >= 0; i--) {
        const ob = this.traffic[i];
        // multiphysics: drivers brake when the runner is in their lane, and the car dips forward
        if (ob.v0 === undefined) ob.v0 = ob.v;
        let brake = 0;
        if (ctx && ctx.multi && ob.alive) {
          const d = ob.s - ps;
          if (ob.lane === ctx.lane && d > 0 && d < 38) { ob.v = Math.max(1.5, ob.v - 9 * dt); brake = 1; }
          else ob.v = Math.min(ob.v0, ob.v + 4 * dt);
        }
        ob.brake = G.lerp(ob.brake || 0, brake, Math.min(1, dt * 6));
        if (ob.alive) ob.s -= ob.v * dt;
        if (ob.mesh && !ob.knocked) {
          ob.mesh.position.z = -(ob.s + ob.len / 2);
          const ud = ob.mesh.userData;
          if (ud.wheels) {
            // wheels roll and the body rides on its springs over the bumps
            for (const w of ud.wheels) w.rotation.x -= (ob.v * dt) / ud.r;
            ud.body.position.y = Math.sin(ob.s * 1.7) * 0.025 + Math.sin(ob.s * 4.3) * 0.01;
            ud.body.rotation.x = Math.sin(ob.s * 1.1) * 0.012 + ob.brake * 0.035;
            ud.body.rotation.z = Math.sin(ob.s * 0.9 + 1) * 0.01;
          } else ob.mesh.position.y = Math.abs(Math.sin(ob.s * 2.1)) * 0.04;
        }
        if (!ob.passed && ob.s + ob.len < ps - 0.5) { ob.passed = true; if (ob.alive) onPass(ob); }
        if (ob.mesh && ob.s + ob.len < ps - 2.5) ob.mesh.visible = false;
        if (ob.s + ob.len < ps - 25) {
          this.group.remove(ob.mesh);
          this.traffic.splice(i, 1);
          const j = this.obstacles.indexOf(ob);
          if (j >= 0) this.obstacles.splice(j, 1);
        }
      }
    }

    disposeChunk(i) {
      const c = this.chunks[i];
      if (!c || c.gone) return;
      c.grp.traverse((o) => { if (o.geometry && o.geometry !== G.signPlane) o.geometry.dispose(); if (o.material && o.material.map && o.material.map !== G.TEX.turn && o.material !== G.M.wire && !G.M[o.material]) { /* shared */ } });
      this.group.remove(c.grp);
      if (c.coinMesh) { this.group.remove(c.coinMesh); c.coinMesh.dispose(); }
      const a = i * CH, b = a + CH;
      for (const ob of this.obstacles) if (ob.mesh && !ob.moving && ob.s >= a && ob.s < b) { this.group.remove(ob.mesh); }
      for (const p of this.pickups) if (p.s >= a && p.s < b && p.obj) { this.group.remove(p.obj); p.obj.children[0].material.dispose(); }
      c.gone = true;
    }
    dispose() {
      for (let i = 0; i < this.chunks.length; i++) this.disposeChunk(i);
      this.world.scene.remove(this.group);
      this.disposed = true;
    }
  }

  // ------------------------------------------------------------------
  class World {
    constructor(scene) {
      this.scene = scene;
      this.distance = 0;
      this.streets = [];
      this.queue = [];
      G.signPlane = new T.PlaneGeometry(1, 1);
      G.ringGeo = new T.TorusGeometry(0.75, 0.07, 6, 24);
      G.ringMat = new T.MeshBasicMaterial({ color: 0xfff176, transparent: true, opacity: 0.85 });
      // "TURN" sign on the wall of a T junction
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const x = c.getContext('2d');
      x.fillStyle = '#ffd400'; x.fillRect(0, 0, 512, 128);
      for (let i = -2; i < 14; i++) { x.fillStyle = '#111'; x.beginPath(); x.moveTo(i * 40, 128); x.lineTo(i * 40 + 20, 128); x.lineTo(i * 40 + 60, 0); x.lineTo(i * 40 + 40, 0); x.fill(); }
      x.fillStyle = '#ffd400'; x.fillRect(70, 20, 372, 88);
      x.fillStyle = '#b3001b'; G.fitText(x, 'TURN  ←  مڑیں  →  TURN', 256, 66, 360, 46, G.EN, 900);
      G.TEX.turn = new T.CanvasTexture(c); G.TEX.turn.encoding = T.sRGBEncoding;
    }
    enqueue(st, i) {
      if (st.queued && st.queued[i]) return;
      (st.queued = st.queued || {})[i] = true;
      this.queue.push({ st, i });
    }
    // build waiting chunks, nearest first, within a small time budget
    pump(ms) {
      const t0 = performance.now();
      while (performance.now() - t0 < ms) {
        if (!this.job) {
          if (!this.queue.length) return;
          this.queue.sort((a, b) => (a.st === this.cur ? 0 : 1) - (b.st === this.cur ? 0 : 1) || a.i - b.i);
          const { st, i } = this.queue.shift();
          if (st.queued) delete st.queued[i];
          if (st.disposed || st.chunks[i]) continue;
          st.gens = st.gens || {};
          this.job = { st, i, gen: st.gens[i] || (st.gens[i] = st.chunkGen(i)) };
        }
        const j = this.job;
        if (j.st.disposed) { this.job = null; continue; }
        if (j.gen.next().done) { delete j.st.gens[j.i]; this.job = null; }
      }
    }
    reset() {
      this.queue = []; this.job = null;
      for (const s of this.streets) s.dispose();
      this.streets = [];
      this.distance = 0;
      const zone = G.startZone || G.ZONES[0];
      this.cur = new Street(this, new T.Vector2(0, 0), new T.Vector2(0, -1), zone, { first: true });
      this.streets.push(this.cur);
      this.cur.ensureChunks(200, 90);
      return this.cur;
    }
    makeBranches(st) {
      if (st.branches) return;
      st.branches = {};
      const C = new T.Vector2(st.origin.x + st.dir.x * st.L, st.origin.y + st.dir.y * st.L);
      const dirs = { L: new T.Vector2(-st.right.x, -st.right.y), S: st.dir.clone(), R: st.right.clone() };
      for (const k of ['L', 'S', 'R']) {
        if (!st.opts[k]) continue;
        const b = new Street(this, C, dirs[k], st.branchZones[k]);
        b.isBranch = true;
        b.ensureChunks(110, -1);
        st.branches[k] = b;
        this.streets.push(b);
      }
    }
    // streets that are fully behind the runner are removed
    cleanup(keep) {
      this.streets = this.streets.filter((s) => {
        if (keep.includes(s)) return true;
        s.dispose();
        return false;
      });
    }
  }
  G.World = World;
  G.Street = Street;
})(window.G);
