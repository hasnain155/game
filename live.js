// Galli Dash — live.js
// Settings that can change while the game is live, the live player counter and simple
// play statistics. Uses Firebase Realtime Database when config.js has a firebase block;
// without it the game runs normally and nothing is sent anywhere.
'use strict';
(function (G) {
  const C = window.GALLI_CONFIG || {};
  const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) a[k] = merge(Object.assign({}, a[k] || {}), b[k]); else if (b[k] !== undefined) a[k] = b[k]; } return a; };
  G.CFG = merge({
    speed: 1, coinMult: 1, turboRate: 1, portalChance: 0.1, worlds: { pk: true, ny: true, ww: true }, announce: '',
    interstitialEvery: 2, minSecondsBetweenAds: 90, rewardedRevive: true, rewardedDouble: true, rewardedCoins: 150,
  }, C);
  // only these keys may be changed from the admin panel
  const LIVE_KEYS = ['speed', 'coinMult', 'turboRate', 'portalChance', 'worlds', 'announce', 'interstitialEvery', 'minSecondsBetweenAds', 'rewardedRevive', 'rewardedDouble', 'rewardedCoins'];
  const listeners = [];
  G.onConfig = (fn) => { listeners.push(fn); fn(G.CFG); };
  const fire = () => listeners.forEach((fn) => { try { fn(G.CFG); } catch (e) { /* ignore */ } });

  const day = () => new Date().toISOString().slice(0, 10);
  const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  let db = null, me = null, fb = null, playStart = 0;
  const q = [];
  const inc = (path, by) => { if (!db) { q.push([path, by]); return; } db.ref(path).transaction((n) => (n || 0) + (by || 1)); };
  G.LIVE = {
    on: false,
    runStart(zone) {
      playStart = performance.now();
      inc(`stats/${day()}/runs`); inc(`stats/${day()}/runs_${zone.world}`);
      if (me) me.update({ st: 'play', w: zone.world, z: zone.id, t: fb.database.ServerValue.TIMESTAMP });
    },
    runEnd(r) {
      const secs = Math.round((performance.now() - playStart) / 1000);
      inc(`stats/${day()}/playSeconds`, Math.min(secs, 3600));
      inc(`stats/${day()}/coins`, Math.min(r.coins | 0, 5000));
      if (db && r.score > 0) db.ref(`stats/${day()}/best`).transaction((b) => Math.max(b || 0, Math.floor(r.score)));
      if (me) me.update({ st: 'menu', t: fb.database.ServerValue.TIMESTAMP });
    },
    ad(kind) { inc(`stats/${day()}/ads_${kind}`); },
  };
  function load(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  async function start() {
    if (!C.firebase || !C.firebase.databaseURL) return;
    const V = '10.12.2';
    try {
      await load(`https://www.gstatic.com/firebasejs/${V}/firebase-app-compat.js`);
      await load(`https://www.gstatic.com/firebasejs/${V}/firebase-database-compat.js`);
    } catch (e) { return; }
    fb = window.firebase;
    fb.initializeApp(C.firebase);
    db = fb.database();
    G.LIVE.on = true;
    while (q.length) inc(...q.shift());
    // live settings pushed from the admin panel
    db.ref('config').on('value', (s) => {
      const v = s.val() || {};
      const pick = {};
      for (const k of LIVE_KEYS) if (v[k] !== undefined) pick[k] = v[k];
      merge(G.CFG, pick); fire();
    });
    // this player counts as online until the tab closes
    me = db.ref('presence').push();
    db.ref('.info/connected').on('value', (s) => {
      if (!s.val()) return;
      me.onDisconnect().remove();
      me.set({ t: fb.database.ServerValue.TIMESTAMP, st: 'menu', m: mobile ? 1 : 0, ref: (document.referrer || '').split('/')[2] || '' });
    });
    let seen = false; try { seen = !!localStorage.getItem('galliSeen'); localStorage.setItem('galliSeen', '1'); } catch (e) { /* private mode */ }
    inc(`stats/${day()}/sessions`); if (!seen) inc(`stats/${day()}/newPlayers`);
    if (mobile) inc(`stats/${day()}/mobile`);
  }
  start();
})(window.G = window.G || {});
