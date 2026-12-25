// =====================================================================
//  GALLI DASH — YOUR SETTINGS FILE
//  This is the only file you need to edit by hand. Change the values
//  after the colons, save, and upload the file again.
//  Text values go inside 'single quotes'. true / false have no quotes.
// =====================================================================
window.GALLI_CONFIG = {

  // ---------- ADS ----------
  // Which ad service shows ads in the game:
  //   'none'        no ads (use this until you are approved somewhere)
  //   'adsense'     Google AdSense "H5 Games Ads" (needs approval from Google)
  //   'crazygames'  when the game is published on CrazyGames.com
  //   'poki'        when the game is published on Poki.com
  //   'auto'        picks CrazyGames or Poki by itself when it runs on their site
  adsProvider: 'auto',

  // Only for 'adsense': your publisher ID from AdSense (starts with ca-pub-)
  adsenseClient: 'ca-pub-0000000000000000',
  // true = Google shows TEST ads (use this while testing), false = real ads that earn money
  adsenseTestMode: true,

  // Show a short ad after every N finished runs (2 = every second run)
  interstitialEvery: 2,
  // Never show two of those ads closer together than this many seconds
  minSecondsBetweenAds: 90,
  // Players can choose to watch an ad for a reward:
  rewardedRevive: true,   // "Watch an ad to keep running"
  rewardedDouble: true,   // "Watch an ad to double your coins"
  rewardedCoins: 150,     // "Watch an ad for free coins" in the shop (0 = off)

  // ---------- GAME BALANCE (you can also change these live from admin.html) ----------
  speed: 1,          // 1 = normal, 1.2 = 20% faster
  coinMult: 1,       // 2 = double-coin weekend
  turboRate: 1,      // how fast the Turbo meter fills
  portalChance: 0.1, // chance a junction leads to another world (0 to 1)
  worlds: { pk: true, ny: true, ww: true }, // switch a world off with false
  announce: '',      // a message shown on the main menu, e.g. 'Double coins this weekend!'

  // ---------- LIVE PLAYER COUNTER + ADMIN PANEL (Firebase) ----------
  // Leave this as null until you make a free Firebase project (see the guide).
  // Then paste the "firebaseConfig" Firebase gives you between the { }.
  firebase: null,
  /* Example of how it looks when filled in:
  firebase: {
    apiKey: 'AIza...............',
    authDomain: 'galli-dash.firebaseapp.com',
    databaseURL: 'https://galli-dash-default-rtdb.firebaseio.com',
    projectId: 'galli-dash',
    appId: '1:1234567890:web:abcdef',
  },
  */
};
