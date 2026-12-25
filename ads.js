// Galli Dash — ads.js
// One small layer over the ad services, so the game code just says "show an ad here".
// Works with Google AdSense H5 Games Ads, CrazyGames and Poki. Choose one in config.js.
'use strict';
(function (G) {
  const C = window.GALLI_CONFIG || {};
  const host = location.hostname;
  let provider = C.adsProvider || 'none';
  if (provider === 'auto') provider = /crazygames|1001juegos/.test(host) || /crazygames/.test(document.referrer) ? 'crazygames' : /poki/.test(host) || /poki/.test(document.referrer) ? 'poki' : 'none';
  let ready = false, lastAd = 0, runsSince = 0, busy = false;
  const A = G.ADS = {
    provider,
    get ready() { return ready; },
    onMute: null, // set by the game: onMute(true) mutes and pauses sound
    loadingDone() { try { if (provider === 'poki' && ready) PokiSDK.gameLoadingFinished(); if (provider === 'crazygames' && ready) window.CrazyGames.SDK.game.loadingStop(); } catch (e) { /* ignore */ } },
    gameplayStart() { try { if (provider === 'poki' && ready) PokiSDK.gameplayStart(); if (provider === 'crazygames' && ready) window.CrazyGames.SDK.game.gameplayStart(); } catch (e) { /* ignore */ } },
    gameplayStop() { try { if (provider === 'poki' && ready) PokiSDK.gameplayStop(); if (provider === 'crazygames' && ready) window.CrazyGames.SDK.game.gameplayStop(); } catch (e) { /* ignore */ } },
    // a short ad between runs; resolves when the game may continue
    async between() {
      runsSince++;
      const cfg = G.CFG || C;
      if (!ready || busy) return;
      if (runsSince < (cfg.interstitialEvery || 2)) return;
      if ((performance.now() - lastAd) / 1000 < (cfg.minSecondsBetweenAds || 90)) return;
      runsSince = 0;
      await show('mid');
    },
    // an ad the player chose to watch; resolves true if they earned the reward
    async reward(name) { if (!ready || busy) return false; return show('reward', name); },
  };
  const mute = (b) => { try { A.onMute && A.onMute(b); } catch (e) { /* ignore */ } };
  async function show(kind, name) {
    busy = true; mute(true);
    let ok = false;
    try {
      if (provider === 'poki') {
        if (kind === 'reward') ok = await PokiSDK.rewardedBreak(() => {}); else await PokiSDK.commercialBreak(() => {});
      } else if (provider === 'crazygames') {
        ok = await new Promise((res) => window.CrazyGames.SDK.ad.requestAd(kind === 'reward' ? 'rewarded' : 'midgame', { adStarted: () => {}, adFinished: () => res(true), adError: () => res(false) }));
      } else if (provider === 'adsense') {
        ok = await new Promise((res) => {
          let viewed = false;
          const o = { name: name || kind, beforeAd: () => {}, afterAd: () => {}, adBreakDone: () => res(kind === 'reward' ? viewed : true) };
          if (kind === 'reward') { o.type = 'reward'; o.beforeReward = (showAd) => showAd(); o.adViewed = () => { viewed = true; }; o.adDismissed = () => { viewed = false; }; } else o.type = 'next';
          window.adBreak(o);
        });
      }
    } catch (e) { ok = false; }
    lastAd = performance.now();
    if (G.LIVE) G.LIVE.ad(kind);
    mute(false); busy = false;
    return ok;
  }
  function load(src, attrs) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; for (const k in attrs || {}) s.setAttribute(k, attrs[k]); s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  (async () => {
    try {
      if (provider === 'poki') { await load('https://game-cdn.poki.com/scripts/v2/poki-sdk.js'); await PokiSDK.init().catch(() => {}); ready = true; }
      else if (provider === 'crazygames') { await load('https://sdk.crazygames.com/crazygames-sdk-v3.js'); await window.CrazyGames.SDK.init(); ready = true; try { window.CrazyGames.SDK.game.loadingStart(); } catch (e) { /* ignore */ } }
      else if (provider === 'adsense' && /^ca-pub-\d{10,}$/.test(C.adsenseClient || '') && !/^ca-pub-0+$/.test(C.adsenseClient)) {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
        const at = { 'data-ad-client': C.adsenseClient, 'data-ad-frequency-hint': (C.minSecondsBetweenAds || 90) + 's', crossorigin: 'anonymous' };
        if (C.adsenseTestMode) at['data-adbreak-test'] = 'on';
        await load('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + C.adsenseClient, at);
        window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
        ready = true;
      }
    } catch (e) { ready = false; }
    A.provider = ready ? provider : 'none';
  })();
})(window.G = window.G || {});
