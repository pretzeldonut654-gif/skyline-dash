/* ═══════════════════════════════════════════════════════════════════
   SKYLINE DASH — DELUXE  ·  single-file game source (built by tools/build_js.py)
   Sections: core · data · audio · art · planes · engine · shop · ui · boot
   ═══════════════════════════════════════════════════════════════════ */
'use strict';

/* ───────────────────────── Core helpers ───────────────────────── */
const TAU = Math.PI * 2;
const PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const wrap = (v, m) => ((v % m) + m) % m;
const wrapRange = (v, a, b) => a + wrap(v - a, b - a);
const byId = (id) => document.getElementById(id);

function hash2(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const _rgbCache = new Map();
function hexToRgb(hex) {
  let v = _rgbCache.get(hex);
  if (v) return v;
  let h = hex.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  _rgbCache.set(hex, v);
  return v;
}
function rgba(hex, a) {
  const c = hexToRgb(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}
function fmtNum(n) {
  n = Math.max(0, Math.round(n || 0));
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function pad2(n) { return (n < 10 ? '0' : '') + n; }

function roundRectPath(c, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.lineTo(x + w - rr, y);
  c.arcTo(x + w, y, x + w, y + rr, rr);
  c.lineTo(x + w, y + h - rr);
  c.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  c.lineTo(x + rr, y + h);
  c.arcTo(x, y + h, x, y + h - rr, rr);
  c.lineTo(x, y + rr);
  c.arcTo(x, y, x + rr, y, rr);
  c.closePath();
}
function rr(c, x, y, w, h, r) { roundRectPath(c, x, y, w, h, r); }
function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); }

function glow(c, x, y, r, c0, c1) {
  const g = c.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
  g.addColorStop(0, c0);
  g.addColorStop(1, c1 || 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, Math.max(1, r), 0, TAU);
  c.fill();
}

const REDUCED_MOTION = (() => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
})();

/* ───────────────────────── DOM references ───────────────────────── */
const dom = {
  app: byId('app'),
  canvas: byId('game'),
  home: byId('home'),
  hud: byId('hud'),
  hudPause: byId('hudPause'),
  hudScore: byId('hudScore'),
  hudCoins: byId('hudCoins'),
  hudCoinPill: byId('hudCoinPill'),
  comboText: byId('comboText'),
  chipCombo: byId('chipCombo'),
  chipShield: byId('chipShield'),
  shieldText: byId('shieldText'),
  chipRevive: byId('chipRevive'),
  reviveText: byId('reviveText'),
  chipDouble: byId('chipDouble'),
  chipDoubleText: byId('chipDouble').querySelector('span'),
  doubleBar: byId('doubleBar'),
  chipMagnet: byId('chipMagnet'),
  magnetBar: byId('magnetBar'),
  readyHint: byId('readyHint'),
  crashBanner: byId('crashBanner'),

  btnHelp: byId('btnHelp'),
  btnSound: byId('btnSound'),
  btnShare: byId('btnShare'),
  btnPlay: byId('btnPlay'),
  btnShop: byId('btnShop'),
  btnDaily: byId('btnDaily'),
  dailyDot: byId('dailyDot'),
  shopDot: byId('shopDot'),
  coinPillHome: byId('coinPillHome'),
  homeCoins: byId('homeCoins'),
  homeBest: byId('homeBest'),
  bestBadge: byId('bestBadge'),
  loadout: byId('loadout'),
  loadoutText: byId('loadoutText'),
  loadoutAvatar: byId('loadoutAvatar'),
  leaderboard: byId('leaderboard'),
  missions: byId('missions'),
  chipFever: byId('chipFever'),
  feverText: byId('feverText'),
  feverBar: byId('feverBar'),

  gameoverModal: byId('gameoverModal'),
  goKicker: byId('goKicker'),
  goTitle: byId('goTitle'),
  goSub: byId('goSub'),
  goScore: byId('goScore'),
  goScoreSub: byId('goScoreSub'),
  goBest: byId('goBest'),
  goBestSub: byId('goBestSub'),
  goNewBest: byId('goNewBest'),
  goCoinsTotal: byId('goCoinsTotal'),
  goBreakCount: byId('goBreakCount'),
  goBreakBuild: byId('goBreakBuild'),
  goPickCount: byId('goPickCount'),
  goBreakPick: byId('goBreakPick'),
  goBreakBonus: byId('goBreakBonus'),
  goBalance: byId('goBalance'),
  goRetry: byId('goRetry'),
  goShop: byId('goShop'),
  goShare: byId('goShare'),
  goHome: byId('goHome'),

  pauseModal: byId('pauseModal'),
  pauseDesc: byId('pauseDesc'),
  pauseScore: byId('pauseScore'),
  pauseCoins: byId('pauseCoins'),
  pauseShields: byId('pauseShields'),
  pauseResume: byId('pauseResume'),
  pauseRestart: byId('pauseRestart'),
  pauseShop: byId('pauseShop'),
  pauseHome: byId('pauseHome'),

  shopModal: byId('shopModal'),
  shopBody: byId('shopBody'),
  shopCoins: byId('shopCoins'),
  shopClose: byId('shopClose'),
  shopCanvas: byId('shopCanvas'),
  shopDetail: byId('shopDetail'),
  shopList: byId('shopList'),
  tabCountChars: byId('tabCountChars'),
  tabCountThemes: byId('tabCountThemes'),
  tabCountUpgrades: byId('tabCountUpgrades'),

  dailyModal: byId('dailyModal'),
  dailyContent: byId('dailyContent'),
  helpModal: byId('helpModal'),
  pilotStats: byId('pilotStats'),
  toasts: byId('toasts'),
};
const ctx = dom.canvas.getContext('2d');


/* ───────────────────────── Game data: pilots ───────────────────────── */
const RARITY = {
  common: { label: 'Common', cls: 'rarity-common', color: '#8a8171' },
  uncommon: { label: 'Uncommon', cls: 'rarity-uncommon', color: '#229153' },
  rare: { label: 'Rare', cls: 'rarity-rare', color: '#2368dc' },
  epic: { label: 'Epic', cls: 'rarity-epic', color: '#7c3ae0' },
  legendary: { label: 'Legendary', cls: 'rarity-legendary', color: '#b56c00' },
};

const CHARS = [
  {
    id: 'rusty', name: 'Rusty', title: 'The Reliable Prop-Plane', rarity: 'common', price: 0,
    desc: 'A trusty red prop-plane that has seen a thousand sunrises. No fuss, no drama — just good, honest flying.',
    ability: 'Lucky Ride', abilityDesc: '+5% coins from every source.',
    gravity: 1, flap: 1, hitbox: 1, magnet: 0, coinMult: 1.05, startShield: 0, revives: 0,
    bars: [3, 3, 3, 2],
  },
  {
    id: 'zephyr', name: 'Zephyr', title: 'The Featherlight Glider', rarity: 'uncommon', price: 250,
    desc: 'A whisper-quiet sailplane that hangs in the air like a paper kite. Perfect for learning the winds.',
    ability: 'Tailwind', abilityDesc: '20% more hang time and a gentler climb. Float through tricky gaps.',
    gravity: 0.84, flap: 0.93, hitbox: 1.0, magnet: 0, coinMult: 1, startShield: 0, revives: 0,
    bars: [2, 4, 2, 2],
  },
  {
    id: 'cargo', name: 'Cargo', title: 'The Heavy Lifter', rarity: 'rare', price: 500,
    desc: 'Big, bright and built for freight. What it lacks in grace it makes up for in sheer hauling power.',
    ability: 'Bulk Haul', abilityDesc: '+70 magnet reach and +15% coin value. A flying vacuum for loose change.',
    gravity: 1.05, flap: 1.07, hitbox: 1.08, magnet: 70, coinMult: 1.15, startShield: 0, revives: 0,
    bars: [3, 1, 5, 3],
  },
  {
    id: 'jet', name: 'Jetstream', title: 'The Afterburner Ace', rarity: 'rare', price: 750,
    desc: 'A razor-sharp interceptor with a need for speed and an eye on the early jackpot.',
    ability: 'Afterburner', abilityDesc: 'Double coin value for the first 6 seconds of every flight.',
    gravity: 1.1, flap: 1.16, hitbox: 0.88, magnet: 0, coinMult: 1, startShield: 0, revives: 0,
    afterburner: 6,
    bars: [4, 4, 3, 2],
  },
  {
    id: 'phantom', name: 'Phantom', title: 'The Ghost of the Skyline', rarity: 'epic', price: 1100,
    desc: 'A stealth-wing spectre that slips between towers like it was never there. Blink and it is gone.',
    ability: 'Ghost Frame', abilityDesc: '24% smaller hitbox, plus a 12% chance for each coin to count double.',
    gravity: 0.95, flap: 0.97, hitbox: 0.76, magnet: 0, coinMult: 1, startShield: 0, revives: 0,
    phantomDouble: 0.12,
    bars: [3, 5, 3, 3],
  },
  {
    id: 'blaze', name: 'Blaze', title: 'The Rocket With a Grudge', rarity: 'epic', price: 1500,
    desc: 'Half plane, half firework. Blaze hits hard and climbs like a startled cat — hold on tight.',
    ability: 'Hot Streak', abilityDesc: 'Every 10 towers cleared pays a +20 coin bonus on the spot.',
    gravity: 1.18, flap: 1.24, hitbox: 0.86, magnet: 0, coinMult: 1, startShield: 0, revives: 0,
    blazeBonus: true,
    bars: [5, 3, 4, 2],
  },
  {
    id: 'orbit', name: 'Orbit', title: 'The Friendly Flying Saucer', rarity: 'legendary', price: 2000,
    desc: 'A curious little UFO with a tractor beam and a soft spot for earthling coins. Beep boop.',
    ability: 'Tractor Beam', abilityDesc: 'Start every flight with +1 shield and +45 magnet reach.',
    gravity: 0.9, flap: 0.94, hitbox: 1.0, magnet: 45, coinMult: 1.05, startShield: 1, revives: 0,
    bars: [3, 4, 4, 5],
  },
  {
    id: 'quack', name: 'Quack', title: 'The Indestructible Rubber Legend', rarity: 'legendary', price: 2600,
    desc: 'Part duck, part plane, entirely ridiculous. Somehow, it just keeps bouncing back.',
    ability: 'Rubber Soul', abilityDesc: 'One free revive every flight, plus +10% coin value.',
    gravity: 0.97, flap: 1.0, hitbox: 0.92, magnet: 0, coinMult: 1.1, startShield: 0, revives: 1,
    bars: [3, 4, 5, 5],
  },
  {
    id: 'nova', name: 'Nova', title: 'The Cosmic Comet', rarity: 'legendary', price: 3000,
    desc: 'A star-born comet that burns brighter the longer it flies. The skyline has never seen anything like it.',
    ability: 'Supernova', abilityDesc: 'Every 15 towers triggers FEVER instant­ly — plus +30 magnet reach and +10% coin value.',
    gravity: 0.98, flap: 1.05, hitbox: 0.9, magnet: 30, coinMult: 1.1, startShield: 0, revives: 0, novaBonus: true,
    bars: [4, 4, 4, 4],
  },
];
const CHAR_MAP = Object.fromEntries(CHARS.map((c) => [c.id, c]));

/* ───────────────────────── Game data: skies (themes) ───────────────────────── */
const THEMES = [
  {
    id: 'dawn', name: 'Dawn City', rarity: 'common', price: 0,
    desc: 'The original golden-hour skyline. Warm peach clouds, sleepy teal towers and a sun that always shows up on time.',
    sky: ['#2b88d8', '#62c5ee', '#a8e6f4', '#ffe0a8'],
    far: '#4b91b2', mid: '#2d7898', farLights: '#ffe7ae',
    cloud: { fill: '#ffffff', shade: '#ffe4cf', alpha: 0.86, count: 5 },
    ground: { top: '#70cd90', body: '#3b4768', body2: '#2a3554', lane: '#f5cf6c', pattern: 'city' },
    ambient: 'motes',
    palettes: [
      { body: '#f08b6d', light: '#ffb495', dark: '#c95c54', roof: '#ffe2b0', trim: '#fff1d8', win: '#ffe38f', winDark: '#b34a55', style: 'classic' },
      { body: '#48ada4', light: '#7fd7c8', dark: '#2a807d', roof: '#fdf0cf', trim: '#ffe6b0', win: '#fff0a6', winDark: '#226872', style: 'classic' },
      { body: '#f0bd58', light: '#ffe08a', dark: '#c58a2e', roof: '#fff1d0', trim: '#e85d5a', win: '#fff4c2', winDark: '#a66b2b', style: 'classic' },
    ],
  },
  {
    id: 'neon', name: 'Neon Nights', rarity: 'uncommon', price: 200,
    desc: 'A synthwave skyline drenched in magenta and cyan. Giant striped sun, glowing outlines and a grid that hums under your wings.',
    sky: ['#05021c', '#140838', '#35125c', '#c92d80'],
    far: '#170c3c', mid: '#241150', farLights: '#54f4ff',
    cloud: { fill: '#34125e', shade: '#ff3fa4', alpha: 0.3, count: 4 },
    ground: { top: '#ff3fa4', body: '#0b0620', body2: '#130a36', lane: '#42f5ff', pattern: 'neon' },
    ambient: 'glow',
    palettes: [
      { body: '#1b1140', light: '#2b1a60', dark: '#0e0828', roof: '#ff3fa4', trim: '#5cf2ff', win: '#5cf2ff', winDark: '#2d1e60', neon: '#ff3fa4', style: 'neon' },
      { body: '#0f2742', light: '#184063', dark: '#081426', roof: '#5cf2ff', trim: '#ffe66d', win: '#ffe66d', winDark: '#183355', neon: '#5cf2ff', style: 'neon' },
      { body: '#2b124e', light: '#43216f', dark: '#170928', roof: '#ffd23f', trim: '#ff6ad5', win: '#ff6ad5', winDark: '#3b1c64', neon: '#ffd23f', style: 'neon' },
    ],
  },
  {
    id: 'sakura', name: 'Sakura Springs', rarity: 'uncommon', price: 350,
    desc: 'A soft pink morning over Mount Fuji. Petals drift across plum-coloured towers and paper lanterns glow in the windows.',
    sky: ['#78aeea', '#f0b6d6', '#ffe0e9', '#fff0f3'],
    far: '#b688b8', mid: '#895893', farLights: '#ffe9f2',
    cloud: { fill: '#ffffff', shade: '#ffd3e4', alpha: 0.82, count: 5 },
    ground: { top: '#ffc6dd', body: '#6f426b', body2: '#553156', lane: '#ffd7e6', pattern: 'sakura' },
    ambient: 'petals',
    palettes: [
      { body: '#7d4a78', light: '#a3689d', dark: '#5a3160', roof: '#f6c6da', trim: '#ffe1ec', win: '#ffe9a8', winDark: '#4e2a55', style: 'sakura' },
      { body: '#b85c7c', light: '#dd83a0', dark: '#8c3e62', roof: '#ffe1ec', trim: '#fff3f7', win: '#fff0b8', winDark: '#7a3152', style: 'sakura' },
      { body: '#5b5a8f', light: '#8080b8', dark: '#3d3c68', roof: '#f2b8d0', trim: '#ffe4ed', win: '#ffe9a8', winDark: '#35345c', style: 'classic' },
    ],
  },
  {
    id: 'arctic', name: 'Arctic Aurora', rarity: 'rare', price: 550,
    desc: 'Midnight-blue ice fields under dancing green auroras. Frosted skyscrapers, snow banks and a sky full of glitter.',
    sky: ['#061a3c', '#0e3b6d', '#3785b7', '#caeeff'],
    far: '#2b6c9b', mid: '#194f7f', farLights: '#c2f4ff',
    cloud: { fill: '#e8f8ff', shade: '#a6d6f2', alpha: 0.42, count: 4 },
    ground: { top: '#ffffff', body: '#b6e0f6', body2: '#7db6da', lane: '#e8fbff', pattern: 'ice' },
    ambient: 'snow',
    palettes: [
      { body: '#8fd0f2', light: '#c6efff', dark: '#4f96c9', roof: '#ffffff', trim: '#e3f8ff', win: '#ffe6a0', winDark: '#3b77a8', style: 'ice' },
      { body: '#69b5e6', light: '#a4e0fa', dark: '#387bab', roof: '#f4fdff', trim: '#c9f0ff', win: '#ffefb8', winDark: '#2f6c9d', style: 'ice' },
      { body: '#b6e4fb', light: '#e8f9ff', dark: '#6da8d2', roof: '#ffffff', trim: '#d5f3ff', win: '#ffd98a', winDark: '#4f8dbb', style: 'ice' },
    ],
  },
  {
    id: 'sahara', name: 'Golden Sahara', rarity: 'rare', price: 750,
    desc: 'A blazing desert dusk of amber dunes, giant sun and sandstone towers. Dust hangs in the warm air like gold.',
    sky: ['#291d56', '#773b78', '#dd6a61', '#ffcd84'],
    far: '#9d5567', mid: '#773b5c', farLights: '#ffe0a0',
    cloud: { fill: '#ffb58a', shade: '#d97785', alpha: 0.4, count: 4 },
    ground: { top: '#ffd58a', body: '#c9784c', body2: '#954d3c', lane: '#ffdf9e', pattern: 'sand' },
    ambient: 'sand',
    palettes: [
      { body: '#e0a15e', light: '#f6c783', dark: '#a86742', roof: '#ffe1a7', trim: '#fff0ce', win: '#fff2b5', winDark: '#965a3c', style: 'sahara' },
      { body: '#cc7e55', light: '#eba47a', dark: '#8f4c3f', roof: '#ffd699', trim: '#ffe9be', win: '#ffe9a8', winDark: '#7c3f36', style: 'sahara' },
      { body: '#e9c27d', light: '#ffe1a2', dark: '#b08045', roof: '#fff0cc', trim: '#d47b4c', win: '#fff5c7', winDark: '#9c6f3e', style: 'sahara' },
    ],
  },
  {
    id: 'space', name: 'Deep Space', rarity: 'epic', price: 1000,
    desc: 'Blast past ringed planets and violet nebulae. Chrome towers with cyan light strips rise from a silent moon deck.',
    sky: ['#020013', '#08052c', '#170d4d', '#3c1f69'],
    far: '#100b38', mid: '#1b1152', farLights: '#7ef5ff',
    cloud: { fill: '#3c2a78', shade: '#6d5ac9', alpha: 0.16, count: 3 },
    ground: { top: '#69f0ff', body: '#111330', body2: '#07081a', lane: '#a78bfa', pattern: 'space' },
    ambient: 'star',
    palettes: [
      { body: '#2b2d68', light: '#4a4f9e', dark: '#141639', roof: '#69f0ff', trim: '#a78bfa', win: '#7ef5ff', winDark: '#262859', neon: '#69f0ff', style: 'space' },
      { body: '#3d2b6e', light: '#6448a8', dark: '#1e1542', roof: '#ff7ad9', trim: '#69f0ff', win: '#ffd98a', winDark: '#32215e', neon: '#ff7ad9', style: 'space' },
      { body: '#1f3f63', light: '#3a6392', dark: '#0e2140', roof: '#ffe27a', trim: '#69f0ff', win: '#69f0ff', winDark: '#1b3454', neon: '#ffe27a', style: 'space' },
    ],
  },
  {
    id: 'atlantis', name: 'Lost Atlantis', rarity: 'epic', price: 1300,
    desc: 'Dive beneath a turquoise sea where sunbeams pierce ancient coral towers and silver bubbles race you to the surface.',
    sky: ['#022a44', '#075a78', '#0f8d9c', '#5fd9c4'],
    far: '#0b526c', mid: '#083c58', farLights: '#8ff5df',
    cloud: { fill: '#7ff5e0', shade: '#2ba4b5', alpha: 0.12, count: 3 },
    ground: { top: '#6fe3cf', body: '#0c4f62', body2: '#06313f', lane: '#9ff3dd', pattern: 'sea' },
    ambient: 'bubble',
    palettes: [
      { body: '#2a9d9a', light: '#58c9bc', dark: '#16646d', roof: '#ffc9a3', trim: '#d9fff3', win: '#ffe6a0', winDark: '#1e6b74', neon: '#ff9e8a', style: 'atlantis' },
      { body: '#e08d7e', light: '#f7b5a3', dark: '#a85a5a', roof: '#ffe0b8', trim: '#fff0db', win: '#fff0b5', winDark: '#8e4a52', neon: '#7ef5df', style: 'atlantis' },
      { body: '#3c84a8', light: '#6ab6d2', dark: '#225578', roof: '#9ff3dd', trim: '#d8fff6', win: '#ffe9a8', winDark: '#2a5c7c', neon: '#9ff3dd', style: 'atlantis' },
    ],
  },
  {
    id: 'candy', name: 'Candy Clouds', rarity: 'legendary', price: 1600,
    desc: 'A pastel dream of frosted towers, sprinkle rain and cotton-candy clouds. Ridiculously sweet — zero calories.',
    sky: ['#8fd4ff', '#ffc6e6', '#fff0bc', '#ffd7ea'],
    far: '#e59ac6', mid: '#c974ae', farLights: '#fff6c9',
    cloud: { fill: '#ffffff', shade: '#ffd1ec', alpha: 0.9, count: 5 },
    ground: { top: '#fff7fb', body: '#ffa3d4', body2: '#e277b4', lane: '#fff0a8', pattern: 'candy' },
    ambient: 'sprinkle',
    palettes: [
      { body: '#ff9bcb', light: '#ffc4e0', dark: '#d86a9e', roof: '#fff7fb', trim: '#8fe3d2', win: '#fff6b0', winDark: '#c45a8f', neon: '#8fe3d2', style: 'candy' },
      { body: '#8fdccf', light: '#bdf3e9', dark: '#58ad9f', roof: '#fff7fb', trim: '#ffb3d6', win: '#fff6b0', winDark: '#4d9a8d', neon: '#ff9bcb', style: 'candy' },
      { body: '#b8a4ff', light: '#d7c9ff', dark: '#8370cf', roof: '#fff7fb', trim: '#ffd76a', win: '#fff6b0', winDark: '#7260bd', neon: '#ffd76a', style: 'candy' },
    ],
  },
];
const THEME_MAP = Object.fromEntries(THEMES.map((t) => [t.id, t]));

/* ───────────────────────── Game data: upgrades ───────────────────────── */
const UPGRADE_ORDER = ['magnet', 'mint', 'shield', 'revive'];
const UPGRADES = {
  magnet: {
    id: 'magnet', name: 'Coin Magnet', icon: 'i-magnet', iconCls: 'u-magnet', rarity: 'uncommon',
    max: 3, costs: [300, 700, 1300],
    desc: 'A permanent personal gravity well. Coins inside its reach drift toward your plane automatically.',
    currentLabel: (lvl) => (lvl === 0 ? 'No passive pull' : `+${[0, 55, 95, 140][lvl]}px pull radius`),
    nextLabel: (lvl) => (lvl >= 3 ? null : `+${[0, 55, 95, 140][lvl + 1]}px pull radius`),
    fx: (lvl) => lvl === 0 ? 'Buy level 1 to unlock a 55px pull radius.' : `Passive reach: ${[0, 55, 95, 140][lvl]}px. Pairs beautifully with Cargo & Orbit.`,
  },
  mint: {
    id: 'mint', name: 'Lucky Mint', icon: 'i-spark', iconCls: 'u-mint', rarity: 'rare',
    max: 3, costs: [250, 650, 1200],
    desc: 'Freshly pressed luck. Every upgrade multiplies the value of coins you collect and the coins you earn from towers.',
    currentLabel: (lvl) => `+${lvl * 10}% coin value`,
    nextLabel: (lvl) => (lvl >= 3 ? null : `+${(lvl + 1) * 10}% coin value`),
    fx: (lvl) => lvl === 0 ? 'Buy level 1 for +10% coins from everything.' : `All coin income is boosted by +${lvl * 10}%.`,
  },
  shield: {
    id: 'shield', name: 'Aegis Core', icon: 'i-shield', iconCls: 'u-shield', rarity: 'rare',
    max: 3, costs: [400, 900, 1600],
    desc: 'A shimmering energy bubble that absorbs one crash, then shatters. Start each flight with a fresh set of shields.',
    currentLabel: (lvl) => (lvl === 0 ? 'No starting shield' : `Start with ${lvl} shield${lvl > 1 ? 's' : ''}`),
    nextLabel: (lvl) => (lvl >= 3 ? null : `Start with ${lvl + 1} shield${lvl > 0 ? 's' : ''}`),
    fx: (lvl) => lvl === 0 ? 'Buy level 1 to start every flight with 1 shield.' : 'Shields also stack with Orbit\'s built-in shield. In-flight shield pickups can top you up.',
  },
  revive: {
    id: 'revive', name: 'Second Wind', icon: 'i-retry', iconCls: 'u-revive', rarity: 'legendary',
    max: 1, costs: [1400],
    desc: 'A second chance when the skyline gets the better of you. Once per flight, you bounce back with a burst of invincibility.',
    currentLabel: (lvl) => (lvl === 0 ? 'No revive' : 'Revive once per flight'),
    nextLabel: (lvl) => (lvl >= 1 ? null : 'Revive once per flight'),
    fx: (lvl) => lvl === 0 ? 'Buy to survive one crash per flight and keep your run going.' : 'Stacks with Quack\'s Rubber Soul for two revives in a single flight.',
  },
};

/* ───────────────────────── Game data: daily rewards ───────────────────────── */
const DAILY_REWARDS = [50, 75, 100, 125, 150, 200, 300];
const SAVE_KEY = 'skylineDash_deluxe_v1';


/* ───────────────────────── Sound: 100% synthesised WebAudio (no files) ───────────────────────── */
const Sound = (() => {
  let ac = null;
  let master = null;
  let noiseBuf = null;
  let muted = false;
  const VOL = 0.46;

  function ensure() {
    if (ac) {
      if (ac.state === 'suspended') { try { ac.resume(); } catch (e) { /* ignore */ } }
      return ac;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = VOL;
      master.connect(ac.destination);
      // shared white-noise buffer
      const len = Math.floor(ac.sampleRate * 1.2);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
    return ac;
  }

  function tone(opt) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    try {
      const { freq = 440, to = null, type = 'sine', dur = 0.15, gain = 0.15, delay = 0, attack = 0.008 } = opt;
      const t0 = c.currentTime + delay;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + Math.max(0.02, dur));
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + attack + dur + 0.04);
    } catch (e) { /* ignore */ }
  }

  function noise(opt) {
    if (muted) return;
    const c = ensure(); if (!c || !noiseBuf) return;
    try {
      const { dur = 0.2, gain = 0.15, delay = 0, type = 'lowpass', freq = 800, to = null, q = 0.8 } = opt;
      const t0 = c.currentTime + delay;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(Math.max(30, freq), t0);
      if (to) f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t0, Math.random() * 0.4); src.stop(t0 + dur + 0.05);
    } catch (e) { /* ignore */ }
  }

  return {
    unlock() { if (!muted) ensure(); },
    setMuted(v) { muted = !!v; if (!muted) { const c = ensure(); if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} } } },
    isMuted() { return muted; },

    ui() { tone({ freq: 660, to: 880, type: 'triangle', dur: 0.06, gain: 0.07 }); },

    start() {
      tone({ freq: 392, type: 'triangle', dur: 0.1, gain: 0.1 });
      tone({ freq: 523, type: 'triangle', dur: 0.1, gain: 0.1, delay: 0.08 });
      tone({ freq: 784, type: 'triangle', dur: 0.18, gain: 0.12, delay: 0.16 });
    },

    flap() {
      tone({ freq: 540, to: 300, type: 'triangle', dur: 0.075, gain: 0.11, attack: 0.004 });
      noise({ dur: 0.07, gain: 0.06, type: 'bandpass', freq: 1500, to: 700, q: 0.9 });
    },

    coin(level = 1) {
      const base = 880 * Math.pow(1.0595, Math.min(9, Math.max(0, (level - 1) * 2)));
      tone({ freq: base, type: 'triangle', dur: 0.065, gain: 0.11, attack: 0.004 });
      tone({ freq: base * 1.5, type: 'sine', dur: 0.12, gain: 0.1, delay: 0.04, attack: 0.004 });
      if (level >= 3) tone({ freq: base * 2, type: 'sine', dur: 0.1, gain: 0.055, delay: 0.085, attack: 0.004 });
    },

    powerup() {
      [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.12, gain: 0.12, delay: i * 0.055 }));
      noise({ dur: 0.3, gain: 0.05, type: 'highpass', freq: 2500 });
    },

    shieldGain() {
      tone({ freq: 659, type: 'sine', dur: 0.16, gain: 0.13 });
      tone({ freq: 988, type: 'sine', dur: 0.22, gain: 0.11, delay: 0.07 });
      tone({ freq: 1318, type: 'triangle', dur: 0.28, gain: 0.08, delay: 0.14 });
    },

    shieldBreak() {
      noise({ dur: 0.22, gain: 0.24, type: 'highpass', freq: 1600, to: 600 });
      tone({ freq: 880, to: 1320, type: 'triangle', dur: 0.16, gain: 0.13, attack: 0.004 });
      tone({ freq: 440, to: 220, type: 'sine', dur: 0.25, gain: 0.16, delay: 0.05 });
    },

    closeCall() {
      tone({ freq: 1320, to: 1760, type: 'sine', dur: 0.12, gain: 0.08, attack: 0.004 });
    },

    milestone() {
      [659, 784, 988, 1318].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.13, gain: 0.11, delay: i * 0.065 }));
    },

    revive() {
      noise({ dur: 0.35, gain: 0.16, type: 'bandpass', freq: 300, to: 2600, q: 0.7 });
      [392, 523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.16, gain: 0.11, delay: 0.05 + i * 0.06 }));
    },

    /* The signature "stock market crash": low thud, plunging brass, panic alarm, ticker cascade. */
    crash() {
      // low market thud
      tone({ freq: 130, to: 34, type: 'sine', dur: 0.55, gain: 0.7, attack: 0.004 });
      // plunging brass (two detuned saws)
      tone({ freq: 280, to: 48, type: 'sawtooth', dur: 0.95, gain: 0.15, attack: 0.01 });
      tone({ freq: 285, to: 50, type: 'sawtooth', dur: 0.95, gain: 0.12, attack: 0.01, delay: 0.025 });
      // debris / crash noise
      noise({ dur: 0.75, gain: 0.36, type: 'lowpass', freq: 1400, to: 110 });
      noise({ dur: 0.16, gain: 0.28, type: 'highpass', freq: 2000 });
      // panicked descending alarm hits
      [659, 554, 466, 392, 330, 262].forEach((f, i) => {
        tone({ freq: f, to: f * 0.84, type: 'square', dur: 0.105, gain: 0.045, delay: 0.07 + i * 0.085, attack: 0.005 });
      });
      // closing bell of doom
      tone({ freq: 92, to: 38, type: 'triangle', dur: 1.0, gain: 0.32, delay: 0.46, attack: 0.01 });
      tone({ freq: 196, to: 98, type: 'sine', dur: 0.7, gain: 0.1, delay: 0.5 });
    },

    buy() {
      tone({ freq: 1046, type: 'triangle', dur: 0.09, gain: 0.12, attack: 0.004 });
      tone({ freq: 1318, type: 'triangle', dur: 0.13, gain: 0.12, delay: 0.08, attack: 0.004 });
      tone({ freq: 1568, type: 'sine', dur: 0.22, gain: 0.09, delay: 0.16, attack: 0.004 });
      noise({ dur: 0.08, gain: 0.07, type: 'highpass', freq: 3000, delay: 0.01 });
    },

    equip() {
      tone({ freq: 523, type: 'triangle', dur: 0.07, gain: 0.09 });
      tone({ freq: 784, type: 'triangle', dur: 0.12, gain: 0.1, delay: 0.06 });
    },

    deny() {
      tone({ freq: 190, to: 150, type: 'square', dur: 0.09, gain: 0.06 });
      tone({ freq: 160, to: 120, type: 'square', dur: 0.11, gain: 0.06, delay: 0.1 });
    },

    daily() {
      [784, 988, 1175, 1568, 1318, 1568].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.15, gain: 0.11, delay: i * 0.075 }));
      noise({ dur: 0.45, gain: 0.05, type: 'highpass', freq: 3200, delay: 0.05 });
    },

    best() {
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.22, gain: 0.11, delay: i * 0.09 }));
    },
  };
})();


/* ───────────────────────── Art: skies, skylines, ground, weather ───────────────────────── */
const sceneCaches = new Map();

function getSceneCache(key, theme, width, height) {
  const ck = `${key}|${theme.id}|${Math.round(width)}x${Math.round(height)}`;
  const hit = sceneCaches.get(ck);
  if (hit) return hit;
  if (sceneCaches.size > 36) sceneCaches.clear();
  const rnd = mulberry32(hashStr(theme.id) + 1337);
  const span = Math.ceil(Math.max(width, 900) + 560);
  const far = [];
  let x = 0;
  while (x < span) {
    const w = 26 + rnd() * 44;
    far.push({ x, w, h: 0.09 + rnd() * 0.21, roof: Math.floor(rnd() * 4), seed: Math.floor(rnd() * 1e6) });
    x += w + 2 + rnd() * 8;
  }
  const mid = [];
  x = -10;
  while (x < span) {
    const w = 46 + rnd() * 56;
    mid.push({ x, w, h: 0.15 + rnd() * 0.25, roof: Math.floor(rnd() * 4), seed: Math.floor(rnd() * 1e6) });
    x += w + 10 + rnd() * 30;
  }
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rnd(), y: rnd() * 0.8, r: 0.6 + rnd() * 1.7, ph: rnd() * TAU, sp: 0.5 + rnd() * 1.9, big: rnd() < 0.14 });
  }
  const cache = { far, mid, span, stars };
  sceneCaches.set(ck, cache);
  return cache;
}

function drawStars(c, cache, W_, gy, t, alpha) {
  const a0 = alpha == null ? 1 : alpha;
  for (const s of cache.stars) {
    const x = s.x * W_;
    const y = s.y * gy;
    const a = a0 * (0.3 + 0.7 * Math.abs(Math.sin(t * s.sp + s.ph)));
    c.globalAlpha = a;
    c.fillStyle = s.big ? '#fff4d6' : '#dfe9ff';
    if (s.big) {
      c.beginPath(); c.arc(x, y, s.r * 0.9, 0, TAU); c.fill();
      c.globalAlpha = a * 0.55; c.fillRect(x - s.r * 3.2, y - 0.6, s.r * 6.4, 1.2); c.fillRect(x - 0.6, y - s.r * 3.2, 1.2, s.r * 6.4);
    } else {
      c.beginPath(); c.arc(x, y, s.r, 0, TAU); c.fill();
    }
  }
  c.globalAlpha = 1;
}

function drawCloud(c, x, y, s, cloud) {
  c.save();
  c.globalAlpha = cloud.alpha;
  c.translate(x, y);
  c.scale(s, s);
  // soft underside
  c.fillStyle = cloud.shade;
  c.beginPath(); c.ellipse(0, 13, 66, 17, 0, 0, TAU); c.fill();
  c.beginPath(); c.arc(34, 9, 23, 0, TAU); c.fill();
  c.beginPath(); c.arc(-36, 9, 24, 0, TAU); c.fill();
  // puffs
  c.fillStyle = cloud.fill;
  const puffs = [[-48, 6, 19], [-22, -5, 25], [8, -13, 29], [36, -5, 23], [58, 7, 15], [-68, 12, 11]];
  for (const p of puffs) { c.beginPath(); c.arc(p[0], p[1], p[2], 0, TAU); c.fill(); }
  c.beginPath(); c.ellipse(0, 10, 62, 15, 0, 0, TAU); c.fill();
  c.restore();
}

function drawClouds(c, theme, W_, H_, t, scroll) {
  const cl = theme.cloud;
  if (!cl || cl.count <= 0) return;
  const n = cl.count + (W_ > 900 ? 3 : 0);
  const span = W_ + 360;
  for (let i = 0; i < n; i++) {
    const speed = 0.12 + (i % 3) * 0.035;
    const drift = t * (3 + (i % 4) * 1.7);
    let x = wrap(i * (span / n) + hash2(i + 7, 3) * 210 - scroll * speed - drift, span) - 180;
    const y = H_ * (0.07 + ((i * 0.173) % 0.27));
    const s = 0.58 + ((i * 29) % 10) / 18;
    drawCloud(c, x, y, s, cl);
  }
}

/* ── Theme-specific sky art ── */
function drawMountainRange(c, W_, gy, H_, baseFrac, peaks, color, snowColor, snowFrac) {
  const base = gy + 2;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-30, base);
  for (const p of peaks) {
    c.lineTo(W_ * p.x - W_ * p.w, base);
    c.lineTo(W_ * p.x, base - H_ * p.h);
    c.lineTo(W_ * p.x + W_ * p.w, base);
  }
  c.lineTo(W_ + 30, base);
  c.closePath(); c.fill();
  if (snowColor) {
    c.fillStyle = snowColor;
    for (const p of peaks) {
      const px = W_ * p.x, py = base - H_ * p.h, hw = W_ * p.w;
      const drop = H_ * p.h * (snowFrac || 0.34);
      const halfAt = hw * (drop / (H_ * p.h));
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px + halfAt, py + drop);
      c.lineTo(px + halfAt * 0.45, py + drop * 0.72);
      c.lineTo(px + halfAt * 0.05, py + drop * 1.05);
      c.lineTo(px - halfAt * 0.35, py + drop * 0.72);
      c.lineTo(px - halfAt, py + drop);
      c.closePath(); c.fill();
    }
  }
}

function drawThemeBg(c, W_, H_, gy, theme, t, cache) {
  switch (theme.id) {
    case 'dawn': {
      glow(c, W_ * 0.78, H_ * 0.2, H_ * 0.44, 'rgba(255,240,175,.8)', 'rgba(255,240,175,0)');
      c.fillStyle = '#fff7d4'; circle(c, W_ * 0.78, H_ * 0.2, H_ * 0.082); c.fill();
      // little birds gliding far away
      c.strokeStyle = 'rgba(40,68,100,.5)'; c.lineWidth = 2; c.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const bx = wrapRange(W_ * 0.16 + i * 44 + t * 7, -40, W_ + 80);
        const by = H_ * (0.2 + i * 0.035) + Math.sin(t * 1.3 + i) * 6;
        const sz = 7 - i * 1.2;
        c.beginPath(); c.moveTo(bx - sz, by - sz * 0.25);
        c.quadraticCurveTo(bx - sz * 0.4, by - sz * 0.8, bx, by);
        c.quadraticCurveTo(bx + sz * 0.4, by - sz * 0.8, bx + sz, by - sz * 0.25);
        c.stroke();
      }
      break;
    }
    case 'neon': {
      drawStars(c, cache, W_, gy, t, 0.85);
      const sx = W_ * 0.7, sy = H_ * 0.35, r = H_ * 0.185;
      glow(c, sx, sy, r * 1.85, 'rgba(255,79,162,.3)', 'rgba(255,79,162,0)');
      c.save();
      c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.clip();
      const sg = c.createLinearGradient(0, sy - r, 0, sy + r);
      sg.addColorStop(0, '#ffe66d'); sg.addColorStop(0.42, '#ff8c5c'); sg.addColorStop(0.78, '#ff3f9e'); sg.addColorStop(1, '#b02bd0');
      c.fillStyle = sg; c.fillRect(sx - r, sy - r, r * 2, r * 2);
      for (let i = 0; i < 7; i++) {
        const yy = sy - r * 0.02 + i * r * 0.145;
        c.fillStyle = `rgba(38,12,78,${0.86 - i * 0.04})`;
        c.fillRect(sx - r, yy, r * 2, r * (0.03 + i * 0.015));
      }
      c.restore();
      // horizon glow
      const hg = c.createLinearGradient(0, gy - H_ * 0.16, 0, gy);
      hg.addColorStop(0, 'rgba(255,63,164,0)'); hg.addColorStop(1, 'rgba(255,92,190,.42)');
      c.fillStyle = hg; c.fillRect(0, gy - H_ * 0.16, W_, H_ * 0.16);
      break;
    }
    case 'sakura': {
      glow(c, W_ * 0.24, H_ * 0.2, H_ * 0.34, 'rgba(255,246,250,.65)', 'rgba(255,246,250,0)');
      c.fillStyle = '#fff8fb'; circle(c, W_ * 0.24, H_ * 0.2, H_ * 0.062); c.fill();
      // Mt Fuji
      const fx = W_ * 0.7, base = gy + 2, fh = H_ * 0.29, fw = H_ * 0.46;
      c.fillStyle = '#9485bd';
      c.beginPath(); c.moveTo(fx - fw / 2, base); c.lineTo(fx - fw * 0.085, base - fh); c.lineTo(fx + fw * 0.105, base - fh); c.lineTo(fx + fw / 2, base); c.closePath(); c.fill();
      c.fillStyle = 'rgba(104,80,150,.34)';
      c.beginPath(); c.moveTo(fx + fw * 0.02, base - fh * 0.98); c.lineTo(fx + fw * 0.105, base - fh); c.lineTo(fx + fw / 2, base); c.lineTo(fx + fw * 0.16, base); c.closePath(); c.fill();
      // snow cap
      c.fillStyle = '#fff4f9';
      c.beginPath();
      c.moveTo(fx - fw * 0.085, base - fh); c.lineTo(fx + fw * 0.105, base - fh);
      c.lineTo(fx + fw * 0.185, base - fh * 0.8); c.lineTo(fx + fw * 0.13, base - fh * 0.84);
      c.lineTo(fx + fw * 0.085, base - fh * 0.73); c.lineTo(fx + fw * 0.03, base - fh * 0.83);
      c.lineTo(fx - fw * 0.025, base - fh * 0.74); c.lineTo(fx - fw * 0.075, base - fh * 0.86);
      c.lineTo(fx - fw * 0.14, base - fh * 0.8); c.closePath(); c.fill();
      // haze at base
      const hz = c.createLinearGradient(0, base - fh * 0.35, 0, base);
      hz.addColorStop(0, 'rgba(255,225,236,0)'); hz.addColorStop(1, 'rgba(255,225,236,.65)');
      c.fillStyle = hz; c.fillRect(0, base - fh * 0.35, W_, fh * 0.35);
      break;
    }
    case 'arctic': {
      drawStars(c, cache, W_, gy, t, 0.65);
      glow(c, W_ * 0.2, H_ * 0.16, H_ * 0.2, 'rgba(220,245,255,.5)', 'rgba(220,245,255,0)');
      c.fillStyle = '#eefaff'; circle(c, W_ * 0.2, H_ * 0.16, H_ * 0.055); c.fill();
      c.fillStyle = 'rgba(180,210,235,.4)'; circle(c, W_ * 0.185, H_ * 0.15, H_ * 0.012); c.fill(); circle(c, W_ * 0.22, H_ * 0.172, H_ * 0.018); c.fill();
      // aurora ribbons
      c.save();
      c.globalCompositeOperation = 'screen';
      const ribbons = [
        ['rgba(100,255,195,.36)', 'rgba(100,255,195,0)'],
        ['rgba(115,165,255,.3)', 'rgba(115,165,255,0)'],
        ['rgba(215,125,255,.24)', 'rgba(215,125,255,0)'],
      ];
      for (let k = 0; k < 3; k++) {
        const yBase = H_ * (0.15 + k * 0.075), amp = H_ * 0.04, hgt = H_ * (0.1 - k * 0.012);
        const grad = c.createLinearGradient(0, yBase - amp, 0, yBase + hgt + amp);
        grad.addColorStop(0, ribbons[k][1]); grad.addColorStop(0.3, ribbons[k][0]); grad.addColorStop(1, ribbons[k][1]);
        c.fillStyle = grad;
        c.beginPath();
        const step = Math.max(18, W_ / 34);
        let first = true;
        for (let x = -40; x <= W_ + 40; x += step) {
          const y = yBase + Math.sin(x * 0.006 + t * 0.28 + k * 1.6) * amp + Math.sin(x * 0.013 - t * 0.2 + k * 0.9) * amp * 0.35;
          if (first) { c.moveTo(x, y); first = false; } else c.lineTo(x, y);
        }
        for (let x = W_ + 40; x >= -40; x -= step) {
          const y = yBase + hgt + Math.sin(x * 0.006 + t * 0.28 + k * 1.6 + 0.8) * amp + Math.sin(x * 0.013 - t * 0.2 + k * 0.9) * amp * 0.35;
          c.lineTo(x, y);
        }
        c.closePath(); c.fill();
      }
      c.restore();
      // snowy peaks
      drawMountainRange(c, W_, gy, H_, 0, [
        { x: 0.1, w: 0.2, h: 0.2 }, { x: 0.36, w: 0.26, h: 0.3 }, { x: 0.64, w: 0.23, h: 0.24 }, { x: 0.9, w: 0.22, h: 0.28 },
      ], '#3f7fb0', '#e9f9ff', 0.36);
      break;
    }
    case 'sahara': {
      glow(c, W_ * 0.68, H_ * 0.32, H_ * 0.42, 'rgba(255,206,120,.62)', 'rgba(255,206,120,0)');
      const sg = c.createLinearGradient(0, H_ * 0.32 - H_ * 0.15, 0, H_ * 0.32 + H_ * 0.15);
      sg.addColorStop(0, '#fff4b5'); sg.addColorStop(0.55, '#ffcf6b'); sg.addColorStop(1, '#ff8e4f');
      c.fillStyle = sg; circle(c, W_ * 0.68, H_ * 0.34, H_ * 0.145); c.fill();
      // pyramids
      const pyr = (cx, w, h, l, r) => {
        const base = gy + 4, lx = cx - w / 2, rx = cx + w / 2;
        c.fillStyle = l; c.beginPath(); c.moveTo(lx, base); c.lineTo(cx - w * 0.05, base - h); c.lineTo(cx + w * 0.02, base); c.closePath(); c.fill();
        c.fillStyle = r; c.beginPath(); c.moveTo(cx - w * 0.05, base - h); c.lineTo(rx, base); c.lineTo(cx + w * 0.02, base); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,225,160,.35)'; c.beginPath(); c.moveTo(lx, base); c.lineTo(cx - w * 0.05, base - h); c.lineTo(cx - w * 0.02, base - h * 0.97); c.closePath(); c.fill();
      };
      pyr(W_ * 0.2, H_ * 0.3, H_ * 0.17, '#bd6e59', '#8a4659');
      pyr(W_ * 0.37, H_ * 0.2, H_ * 0.115, '#cb7d62', '#954e5e');
      pyr(W_ * 0.88, H_ * 0.24, H_ * 0.13, '#b56759', '#844259');
      // warm dunes
      c.fillStyle = 'rgba(238,168,98,.78)';
      c.beginPath(); c.moveTo(-20, gy + 2);
      for (let x = -20; x <= W_ + 40; x += 24) c.lineTo(x, gy - H_ * 0.045 - Math.sin(x * 0.007 + 1.2) * H_ * 0.032 - Math.sin(x * 0.017) * H_ * 0.012);
      c.lineTo(W_ + 40, gy + 2); c.closePath(); c.fill();
      c.fillStyle = 'rgba(206,126,82,.75)';
      c.beginPath(); c.moveTo(-20, gy + 2);
      for (let x = -20; x <= W_ + 40; x += 24) c.lineTo(x, gy - H_ * 0.02 - Math.sin(x * 0.009 - 0.6) * H_ * 0.026);
      c.lineTo(W_ + 40, gy + 2); c.closePath(); c.fill();
      break;
    }
    case 'space': {
      glow(c, W_ * 0.22, H_ * 0.3, H_ * 0.5, 'rgba(124,92,255,.3)', 'rgba(124,92,255,0)');
      glow(c, W_ * 0.8, H_ * 0.45, H_ * 0.45, 'rgba(255,63,164,.19)', 'rgba(255,63,164,0)');
      glow(c, W_ * 0.48, H_ * 0.72, H_ * 0.35, 'rgba(60,180,255,.14)', 'rgba(60,180,255,0)');
      drawStars(c, cache, W_, gy, t, 1);
      const px = W_ * 0.76, py = H_ * 0.23, pr = H_ * 0.13;
      c.save();
      c.translate(px, py); c.rotate(-0.28);
      c.strokeStyle = 'rgba(255,214,170,.5)'; c.lineWidth = pr * 0.16;
      c.beginPath(); c.ellipse(0, 0, pr * 1.85, pr * 0.5, 0, PI, TAU); c.stroke();
      c.restore();
      const pg = c.createRadialGradient(px - pr * 0.35, py - pr * 0.35, pr * 0.08, px, py, pr);
      pg.addColorStop(0, '#ffd2a4'); pg.addColorStop(0.42, '#ff8f90'); pg.addColorStop(0.78, '#a557b9'); pg.addColorStop(1, '#47267f');
      c.fillStyle = pg; circle(c, px, py, pr); c.fill();
      c.save();
      c.beginPath(); c.arc(px, py, pr, 0, TAU); c.clip();
      c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(px - pr, py - pr * 0.28, pr * 2, pr * 0.1);
      c.fillStyle = 'rgba(60,20,100,.2)'; c.fillRect(px - pr, py + pr * 0.16, pr * 2, pr * 0.11);
      c.fillStyle = 'rgba(255,230,200,.12)'; c.fillRect(px - pr, py + pr * 0.48, pr * 2, pr * 0.08);
      c.restore();
      c.save();
      c.translate(px, py); c.rotate(-0.28);
      c.strokeStyle = 'rgba(255,228,190,.82)'; c.lineWidth = pr * 0.16;
      c.beginPath(); c.ellipse(0, 0, pr * 1.85, pr * 0.5, 0, 0, PI); c.stroke();
      c.strokeStyle = 'rgba(200,150,255,.4)'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(0, 0, pr * 2.12, pr * 0.58, 0, 0.15, PI - 0.15); c.stroke();
      c.restore();
      c.fillStyle = '#d9dcff'; circle(c, W_ * 0.17, H_ * 0.22, H_ * 0.018); c.fill();
      c.fillStyle = 'rgba(160,160,210,.45)'; circle(c, W_ * 0.162, H_ * 0.216, H_ * 0.006); c.fill();
      break;
    }
    case 'atlantis': {
      c.save();
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 5; i++) {
        const x0 = W_ * (0.08 + i * 0.21) + Math.sin(t * 0.16 + i * 1.7) * 26;
        const tw = W_ * 0.065;
        const g = c.createLinearGradient(0, 0, 0, gy);
        g.addColorStop(0, 'rgba(165,255,238,.2)'); g.addColorStop(1, 'rgba(165,255,238,0)');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x0, -20); c.lineTo(x0 + tw, -20); c.lineTo(x0 + tw * 3.3, gy); c.lineTo(x0 - tw * 0.3, gy); c.closePath(); c.fill();
      }
      c.restore();
      glow(c, W_ * 0.82, H_ * 0.16, H_ * 0.32, 'rgba(130,255,232,.25)', 'rgba(130,255,232,0)');
      // distant coral fronds
      c.strokeStyle = 'rgba(20,110,120,.5)'; c.lineWidth = 6; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const bx = W_ * (0.12 + i * 0.27) + Math.sin(t * 0.8 + i) * 5;
        const bh = H_ * (0.08 + (i % 2) * 0.04);
        c.beginPath(); c.moveTo(bx, gy + 6); c.quadraticCurveTo(bx - 8, gy - bh * 0.6, bx + 4, gy - bh); c.stroke();
        c.beginPath(); c.moveTo(bx, gy - bh * 0.4); c.quadraticCurveTo(bx + 20, gy - bh * 0.6, bx + 18, gy - bh * 0.9); c.stroke();
      }
      break;
    }
    case 'candy': {
      // pastel rainbow
      const rx = W_ * 0.25, ry = gy + 20;
      const cols = ['#ff8f9c', '#ffb46b', '#ffe66d', '#9fe08f', '#7bc8ff', '#c59bff'];
      c.save();
      c.globalAlpha = 0.26; c.lineWidth = H_ * 0.032; c.lineCap = 'butt';
      for (let i = 0; i < cols.length; i++) {
        c.strokeStyle = cols[i];
        c.beginPath(); c.arc(rx, ry, H_ * (0.78 - i * 0.058), PI, TAU); c.stroke();
      }
      c.restore();
      // swirly lollipop sun
      const sx = W_ * 0.8, sy = H_ * 0.2, sr = H_ * 0.072;
      glow(c, sx, sy, sr * 3, 'rgba(255,244,190,.75)', 'rgba(255,244,190,0)');
      c.fillStyle = '#fff4ad'; circle(c, sx, sy, sr); c.fill();
      c.strokeStyle = '#ffb3d6'; c.lineWidth = sr * 0.22; c.lineCap = 'round';
      c.beginPath();
      for (let a = 0; a < TAU * 1.55; a += 0.14) {
        const rr2 = sr * 0.68 * (1 - a / (TAU * 2.0));
        const px = sx + Math.cos(a) * rr2, py = sy + Math.sin(a) * rr2;
        if (a === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();
      break;
    }
    default: break;
  }
}

function drawSkylineLayer(c, W_, gy, H_, cache, layer, scroll, factor, color, lights, litProb, alpha) {
  const specs = cache[layer];
  const span = cache.span;
  const off = wrap(scroll * factor, span);
  c.fillStyle = color;
  for (const s of specs) {
    let x = s.x - off;
    if (x + s.w < -30) x += span;
    if (x > W_ + 30) continue;
    const h = s.h * H_;
    const y = gy - h;
    c.fillStyle = color;
    c.fillRect(x, y, s.w, h + 2);
    if (s.roof === 1) c.fillRect(x + s.w * 0.24, y - 8, s.w * 0.52, 8);
    else if (s.roof === 2) c.fillRect(x + s.w * 0.46, y - 19, 3, 19);
    else if (s.roof === 3) { c.beginPath(); c.moveTo(x + s.w * 0.14, y + 1); c.lineTo(x + s.w * 0.5, y - s.w * 0.4); c.lineTo(x + s.w * 0.86, y + 1); c.closePath(); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.055)';
    c.fillRect(x, y, 2, h);
    if (lights) {
      const cols = Math.max(1, Math.floor((s.w - 10) / 15));
      const rows = Math.max(1, Math.floor((h - 14) / 22));
      c.fillStyle = lights;
      c.globalAlpha = alpha;
      for (let r = 0; r < rows; r++) {
        for (let cc = 0; cc < cols; cc++) {
          if (hash2(s.seed + r * 131, cc * 17 + 3) < litProb) c.fillRect(x + 7 + cc * 15, y + 11 + r * 22, 5, 6);
        }
      }
      c.globalAlpha = 1;
    }
  }
}

function drawGround(c, W_, H_, gy, theme, scroll, t) {
  const g = theme.ground, gh = H_ - gy, pat = g.pattern;
  const grad = c.createLinearGradient(0, gy, 0, H_ + 30);
  grad.addColorStop(0, g.body); grad.addColorStop(1, g.body2);
  c.fillStyle = grad;
  c.fillRect(-40, gy, W_ + 80, gh + 60);

  if (pat === 'city') {
    // park strip on top
    c.fillStyle = g.top; c.fillRect(-40, gy, W_ + 80, 9);
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-40, gy, W_ + 80, 2);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-40, gy + 9, W_ + 80, 3);
    // lane dashes
    const off = wrap(scroll, 76);
    c.fillStyle = g.lane;
    for (let x = -off - 80; x < W_ + 90; x += 76) {
      rr(c, x, gy + gh * 0.56, 40, 6, 3); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.09)';
    for (let x = -wrap(scroll * 0.7 + 30, 120); x < W_ + 130; x += 120) { rr(c, x, gy + gh * 0.24, 22, 4, 2); c.fill(); }
  } else if (pat === 'neon') {
    // glowing horizon
    const hg = c.createLinearGradient(0, gy - 12, 0, gy + 14);
    hg.addColorStop(0, 'rgba(255,63,164,0)'); hg.addColorStop(0.5, 'rgba(255,63,164,.55)'); hg.addColorStop(1, 'rgba(255,63,164,0)');
    c.fillStyle = hg; c.fillRect(-40, gy - 12, W_ + 80, 28);
    c.fillStyle = g.top; c.fillRect(-40, gy, W_ + 80, 3.5);
    // moving grid
    c.strokeStyle = rgba(g.lane, 0.42); c.lineWidth = 1.6;
    const offV = wrap(scroll, 72);
    for (let x = -offV - 72; x < W_ + 80; x += 72) {
      c.beginPath(); c.moveTo(x, gy + 4); c.lineTo(x - 20, H_ + 10); c.stroke();
    }
    c.strokeStyle = rgba('#ff3fa4', 0.32);
    for (let k = 1; k <= 3; k++) {
      const y = gy + gh * (k / 3.2);
      c.beginPath(); c.moveTo(-20, y); c.lineTo(W_ + 20, y); c.stroke();
    }
    const off = wrap(scroll, 110);
    c.fillStyle = g.lane;
    for (let x = -off - 120; x < W_ + 130; x += 110) { rr(c, x, gy + gh * 0.62, 46, 4, 2); c.fill(); }
  } else if (pat === 'sakura') {
    c.fillStyle = g.top; c.fillRect(-40, gy, W_ + 80, 9);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-40, gy, W_ + 80, 2);
    c.fillStyle = 'rgba(70,30,70,.26)'; c.fillRect(-40, gy + 9, W_ + 80, 3);
    // stepping stones
    const off = wrap(scroll, 96);
    c.fillStyle = 'rgba(255,220,236,.24)';
    for (let x = -off - 100; x < W_ + 110; x += 96) { c.beginPath(); c.ellipse(x + 26, gy + gh * 0.56, 24, 7, 0, 0, TAU); c.fill(); }
    // scattered petals on the ground
    c.fillStyle = 'rgba(255,190,218,.5)';
    for (let i = 0; i < 10; i++) {
      const x = wrap(i * 137.5 - scroll * 0.9, W_ + 80) - 40;
      const y = gy + 18 + ((i * 43) % Math.max(20, gh - 30));
      c.beginPath(); c.ellipse(x, y, 5, 2.3, i, 0, TAU); c.fill();
    }
  } else if (pat === 'ice') {
    c.fillStyle = g.top;
    c.beginPath(); c.moveTo(-40, gy + 9);
    for (let x = -40; x <= W_ + 70; x += 24) c.lineTo(x, gy + 3 + Math.sin(x * 0.05 + 1) * 2);
    c.lineTo(W_ + 70, gy + 12); c.lineTo(-40, gy + 12); c.closePath(); c.fill();
    // snow humps along top
    const off = wrap(scroll, 46);
    c.fillStyle = '#ffffff';
    for (let x = -off - 50; x < W_ + 60; x += 46) { c.beginPath(); c.arc(x, gy + 2, 11, PI, TAU); c.fill(); }
    c.fillStyle = 'rgba(70,135,180,.28)'; c.fillRect(-40, gy + 12, W_ + 80, 3);
    // ice shine lines
    c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 4; c.lineCap = 'round';
    const off2 = wrap(scroll, 150);
    for (let x = -off2 - 160; x < W_ + 170; x += 150) {
      c.beginPath(); c.moveTo(x, gy + gh * 0.5); c.lineTo(x + 26, gy + gh * 0.5); c.stroke();
      c.beginPath(); c.moveTo(x + 64, gy + gh * 0.72); c.lineTo(x + 96, gy + gh * 0.72); c.stroke();
    }
  } else if (pat === 'sand') {
    c.fillStyle = g.top; c.fillRect(-40, gy, W_ + 80, 8);
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-40, gy, W_ + 80, 2);
    c.fillStyle = 'rgba(90,40,30,.28)'; c.fillRect(-40, gy + 8, W_ + 80, 3);
    // dune ripples
    const off = wrap(scroll, 110);
    c.strokeStyle = 'rgba(110,55,40,.34)'; c.lineWidth = 3; c.lineCap = 'round';
    for (let row = 0; row < 2; row++) {
      const yb = gy + gh * (0.42 + row * 0.28);
      for (let x = -off - 120 + row * 50; x < W_ + 130; x += 110) {
        c.beginPath(); c.moveTo(x, yb); c.quadraticCurveTo(x + 26, yb - 7, x + 52, yb); c.stroke();
      }
    }
    // pebbles
    c.fillStyle = 'rgba(255,225,170,.38)';
    for (let i = 0; i < 9; i++) { const x = wrap(i * 173 - scroll * 0.8, W_ + 80) - 40; c.beginPath(); c.ellipse(x, gy + 20 + (i * 37) % Math.max(16, gh - 28), 4, 2.4, 0, 0, TAU); c.fill(); }
  } else if (pat === 'space') {
    c.fillStyle = g.top; c.fillRect(-40, gy, W_ + 80, 3.5);
    c.fillStyle = 'rgba(105,240,255,.2)'; c.fillRect(-40, gy - 4, W_ + 80, 4);
    c.fillStyle = 'rgba(105,240,255,.35)'; c.fillRect(-40, gy + 35, W_ + 80, 1.5);
    // deck seams + rivets
    const off = wrap(scroll, 84);
    c.fillStyle = 'rgba(130,145,255,.16)';
    for (let x = -off - 84; x < W_ + 90; x += 84) c.fillRect(x, gy + 4, 2, gh);
    c.fillStyle = 'rgba(160,240,255,.45)';
    for (let x = -off - 84; x < W_ + 90; x += 84) {
      for (let k = 0; k < 2; k++) { c.beginPath(); c.arc(x + 14, gy + 16 + k * 20, 2, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 76, gy + 16 + k * 20, 2, 0, TAU); c.fill(); }
    }
    c.fillStyle = 'rgba(167,139,250,.24)';
    for (let i = 0; i < 6; i++) { const x = wrap(i * 210 - scroll * 0.9, W_ + 80) - 40; c.beginPath(); c.ellipse(x, gy + gh * 0.6 + (i % 3) * 9, 13, 4, 0, 0, TAU); c.fill(); }
  } else if (pat === 'sea') {
    c.fillStyle = g.top; c.fillRect(-40, gy, W_ + 80, 7);
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-40, gy, W_ + 80, 1.6);
    c.fillStyle = 'rgba(3,38,50,.3)'; c.fillRect(-40, gy + 7, W_ + 80, 3);
    // ripples & shells
    c.strokeStyle = 'rgba(150,245,225,.3)'; c.lineWidth = 2.6; c.lineCap = 'round';
    const off = wrap(scroll, 120);
    for (let row = 0; row < 2; row++) {
      const yb = gy + gh * (0.38 + row * 0.3);
      for (let x = -off - 130 + row * 60; x < W_ + 140; x += 120) {
        c.beginPath(); c.moveTo(x, yb); c.quadraticCurveTo(x + 18, yb - 8, x + 36, yb); c.quadraticCurveTo(x + 54, yb + 8, x + 72, yb); c.stroke();
      }
    }
    c.fillStyle = 'rgba(255,180,150,.5)';
    for (let i = 0; i < 8; i++) { const x = wrap(i * 191 - scroll * 0.85, W_ + 80) - 40; c.beginPath(); c.arc(x, gy + 22 + (i * 41) % Math.max(14, gh - 30), 3.2, 0, TAU); c.fill(); }
  } else if (pat === 'candy') {
    // frosting top with drips
    const off = wrap(scroll, 30);
    c.fillStyle = g.top;
    c.fillRect(-40, gy, W_ + 80, 8);
    for (let x = -off - 40; x < W_ + 50; x += 30) { const rad = 6 + ((Math.round((x + off) / 30) * 7 + 30) % 5) * 1.3; c.beginPath(); c.arc(x, gy + 8, rad, 0, PI); c.fill(); }
    // sprinkle lane
    const cols = ['#fff0a8', '#ff7ab8', '#7cd8ff', '#9be38f', '#ffffff', '#c59bff'];
    c.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = wrap(i * 91 + 30 - scroll * 0.95, W_ + 90) - 45;
      const y = gy + 28 + ((i * 53) % Math.max(16, gh - 34));
      const ang = (i * 47) % 6 - 3;
      c.strokeStyle = cols[i % cols.length]; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x - 7 * Math.cos(ang), y - 7 * Math.sin(ang)); c.lineTo(x + 7 * Math.cos(ang), y + 7 * Math.sin(ang)); c.stroke();
    }
    c.fillStyle = 'rgba(190,80,140,.2)';
    for (let i = 0; i < 6; i++) { const x = wrap(i * 203 - scroll * 0.6, W_ + 80) - 40; c.beginPath(); c.ellipse(x, gy + gh * 0.64, 16, 5, 0, 0, TAU); c.fill(); }
  }
}

function drawBackdrop(c, W_, H_, gy, theme, scroll, t, cache) {
  const sg = c.createLinearGradient(0, -50, 0, H_ + 50);
  theme.sky.forEach((col, i) => sg.addColorStop(i / (theme.sky.length - 1), col));
  c.fillStyle = sg;
  c.fillRect(-50, -50, W_ + 100, H_ + 100);
  drawThemeBg(c, W_, H_, gy, theme, t, cache);
  drawClouds(c, theme, W_, H_, t, scroll);
  drawSkylineLayer(c, W_, gy, H_, cache, 'far', scroll, 0.14, theme.far, null, 0, 0);
  drawSkylineLayer(c, W_, gy, H_, cache, 'mid', scroll, 0.33, theme.mid, theme.farLights, 0.13, 0.62);
  drawGround(c, W_, H_, gy, theme, scroll, t);
}

/* ───────────────────────── Weather / ambient particles ───────────────────────── */
let ambient = [];
let ambientThemeId = '';

function buildAmbient(theme, W_, H_) {
  ambient = [];
  ambientThemeId = theme.id;
  const n = theme.ambient === 'star' ? 26 : 32;
  const cols = {
    motes: ['#fff0c2', '#ffe4a0', '#fff8de'],
    glow: ['#5cf2ff', '#ff5ad8', '#ffe66d'],
    petals: ['#ffb7d5', '#ff8fbd', '#fff0f6', '#f78fb3'],
    snow: ['#ffffff', '#e6f7ff'],
    sand: ['#ffe0aa', '#f5c27a'],
    star: ['#ffffff', '#bfe9ff', '#ffe9b0'],
    bubble: ['#c8fff5'],
    sprinkle: ['#ff7ab8', '#ffd84d', '#7cd8ff', '#9be38f', '#c59bff', '#ffffff'],
  }[theme.ambient] || ['#ffffff'];
  for (let i = 0; i < n; i++) {
    ambient.push({
      x: rand(-20, W_ + 20), y: rand(-20, H_ + 20), z: rand(0.45, 1.25),
      ph: rand(0, TAU), rot: rand(0, TAU), vr: rand(-1.6, 1.6), size: rand(1.6, 3.4),
      color: pick(cols), seed: Math.random() * 1000,
    });
  }
}

function updateAmbient(theme, dt, W_, H_) {
  if (ambientThemeId !== theme.id) buildAmbient(theme, W_, H_);
  const t = gameTime;
  for (const p of ambient) {
    switch (theme.ambient) {
      case 'motes':
        p.x += (7 + p.z * 8) * dt; p.y += Math.sin(t * 0.8 + p.ph) * 9 * dt - 2 * dt;
        if (p.x > W_ + 20) p.x = -20; if (p.y < -20) p.y = H_ + 20; if (p.y > H_ + 20) p.y = -20;
        break;
      case 'glow':
        p.x -= (14 + p.z * 36) * dt; p.y -= (8 + p.z * 20) * dt;
        if (p.x < -20) { p.x = W_ + 20; p.y = rand(0, H_); } if (p.y < -20) p.y = H_ + 20;
        break;
      case 'petals':
        p.x -= (22 + p.z * 38) * dt; p.y += (24 + p.z * 36) * dt; p.x += Math.sin(t * 1.8 + p.ph) * 28 * dt; p.rot += p.vr * dt * 1.6;
        if (p.y > H_ + 20) { p.y = -20; p.x = rand(-20, W_ + 20); } if (p.x < -25) p.x = W_ + 25;
        break;
      case 'snow':
        p.y += (34 + p.z * 58) * dt; p.x += Math.sin(t * 1.2 + p.ph) * 20 * dt - 10 * dt; p.rot += p.vr * 0.5 * dt;
        if (p.y > H_ + 20) { p.y = -20; p.x = rand(-20, W_ + 20); } if (p.x < -20) p.x = W_ + 20; if (p.x > W_ + 20) p.x = -20;
        break;
      case 'sand':
        p.x -= (84 + p.z * 140) * dt; p.y += Math.sin(t * 2 + p.ph) * 14 * dt;
        if (p.x < -30) { p.x = W_ + 30; p.y = rand(0, H_ * 0.9); }
        break;
      case 'star':
        break;
      case 'bubble':
        p.y -= (16 + p.z * 30) * dt; p.x += Math.sin(t * 1.4 + p.ph) * 14 * dt;
        if (p.y < -26) { p.y = H_ + 24; p.x = rand(0, W_); }
        break;
      case 'sprinkle':
        p.y += (46 + p.z * 54) * dt; p.x += Math.sin(t * 1.5 + p.ph) * 18 * dt; p.rot += p.vr * dt * 2.1;
        if (p.y > H_ + 20) { p.y = -20; p.x = rand(-20, W_ + 20); }
        break;
    }
  }
}

function drawAmbient(c, theme, t, W_, H_) {
  for (const p of ambient) {
    const kind = theme.ambient;
    if (kind === 'motes') {
      c.globalAlpha = 0.25 + 0.25 * Math.abs(Math.sin(t * 0.9 + p.ph));
      c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, 1.3 + p.z * 1.6, 0, TAU); c.fill();
    } else if (kind === 'glow') {
      c.globalAlpha = 0.4 + 0.2 * Math.sin(t * 2 + p.ph);
      c.fillStyle = p.color; rr(c, p.x, p.y, 16 + p.z * 14, 2.2, 1.1); c.fill();
    } else if (kind === 'petals') {
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = 0.8;
      c.fillStyle = p.color; const s = p.size * 1.25;
      c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.95, s, 0); c.quadraticCurveTo(0, s * 0.7, -s, 0); c.fill();
      c.restore();
    } else if (kind === 'snow') {
      c.globalAlpha = 0.5 + 0.35 * p.z; c.fillStyle = p.color;
      c.beginPath(); c.arc(p.x, p.y, 1.4 + p.z * 2.1, 0, TAU); c.fill();
    } else if (kind === 'sand') {
      c.globalAlpha = 0.2 + 0.18 * p.z; c.strokeStyle = p.color; c.lineWidth = 1.6 + p.z * 0.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + 14 + p.z * 22, p.y - 1.5); c.stroke();
    } else if (kind === 'star') {
      c.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(t * (0.7 + p.z) + p.ph));
      c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, 0.9 + p.z * 1.25, 0, TAU); c.fill();
    } else if (kind === 'bubble') {
      c.globalAlpha = 0.6; c.strokeStyle = p.color; c.lineWidth = 1.5;
      c.fillStyle = 'rgba(190,255,248,.07)';
      const r = 3.5 + p.z * 6.5;
      c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.stroke();
      c.globalAlpha = 0.85; c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(p.x - r * 0.35, p.y - r * 0.35, Math.max(1, r * 0.18), 0, TAU); c.fill();
    } else if (kind === 'sprinkle') {
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = 0.85; c.fillStyle = p.color;
      const l = 7 + p.z * 5; rr(c, -l / 2, -1.9, l, 3.8, 1.9); c.fill();
      c.restore();
    }
  }
  c.globalAlpha = 1;
}

/* ───────────────────────── Art: gameplay towers ───────────────────────── */
function drawTower(c, theme, pal, b, isTop, top, bottom, gy, t) {
  const x = b.x, w = b.w, style = pal.style;
  if (bottom - top < 4) return;
  const radius = style === 'candy' ? 14 : style === 'ice' ? 9 : 5;
  c.save();
  // body
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, pal.dark); g.addColorStop(0.2, pal.light); g.addColorStop(0.55, pal.body); g.addColorStop(1, pal.dark);
  c.fillStyle = g;
  rr(c, x, top, w, bottom - top, radius); c.fill();

  c.save();
  rr(c, x, top, w, bottom - top, radius); c.clip();
  c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x, top, 4, bottom - top);
  c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(x + w - 8, top, 8, bottom - top);
  if (style === 'sahara' || style === 'atlantis') {
    c.fillStyle = 'rgba(0,0,0,.075)';
    for (let yy = top + 14; yy < bottom; yy += 34) c.fillRect(x, yy, w, 2);
  }
  if (style === 'candy') {
    c.fillStyle = 'rgba(255,255,255,.24)';
    for (let yy = top - w; yy < bottom; yy += 30) {
      c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy - w * 0.62); c.lineTo(x + w, yy - w * 0.62 + 9); c.lineTo(x, yy + 9); c.closePath(); c.fill();
    }
  }
  if (style === 'ice') {
    c.fillStyle = 'rgba(255,255,255,.25)';
    c.beginPath(); c.moveTo(x + w * 0.18, top); c.lineTo(x + w * 0.44, top); c.lineTo(x + w * 0.12, bottom); c.lineTo(x - w * 0.06, bottom); c.closePath(); c.fill();
  }
  if (style === 'neon' || style === 'space') {
    c.fillStyle = rgba(pal.neon, 0.4);
    for (let yy = top + 10; yy < bottom; yy += 44) c.fillRect(x + 3, yy, w - 6, 2);
  }

  // windows grid
  const cols = Math.max(2, Math.floor((w - 10) / 15));
  const gapX = (w - cols * 8) / (cols + 1);
  const winH = 13, rowStep = 23;
  const yStart = isTop ? bottom - 23 - winH : top + 24;
  const limit = isTop ? top + 12 : bottom - 12;
  for (let row = 0; row < 34; row++) {
    const wy = isTop ? yStart - row * rowStep : yStart + row * rowStep;
    if (isTop ? wy < limit - 2 : wy + winH > limit + 2) break;
    for (let col = 0; col < cols; col++) {
      const wx = x + gapX + col * (8 + gapX);
      const lit = hash2(b.seed + row * 131 + (isTop ? 77 : 0), col * 17 + 5) < 0.6;
      const wc = lit ? pal.win : pal.winDark;
      if (style === 'neon' || style === 'space') {
        c.fillStyle = wc; c.globalAlpha = lit ? 0.95 : 0.45; c.fillRect(wx, wy, 8, 11);
        if (lit) { c.globalAlpha = 0.2; c.fillRect(wx - 2.5, wy - 2.5, 13, 16); }
        c.globalAlpha = 1;
      } else if (style === 'atlantis') {
        c.fillStyle = wc; c.beginPath(); c.arc(wx + 4, wy + 6, 4.4, 0, TAU); c.fill();
        if (lit) { c.strokeStyle = rgba(pal.win, 0.42); c.lineWidth = 2; c.beginPath(); c.arc(wx + 4, wy + 6, 6.3, 0, TAU); c.stroke(); }
      } else if (style === 'sakura') {
        c.fillStyle = wc; rr(c, wx, wy, 8, 12, 1.5); c.fill();
        if (lit) {
          c.fillStyle = pal.trim; c.fillRect(wx, wy, 8, 1.5); c.fillRect(wx, wy + 6, 8, 1.3); c.fillRect(wx + 3.5, wy, 1.2, 12);
          if (hash2(b.seed + row * 7, col * 13 + 9) < 0.4) {
            c.fillStyle = '#ff9a5c'; c.beginPath(); c.arc(wx + 4, wy + 16, 3.1, 0, TAU); c.fill();
            c.fillStyle = 'rgba(255,210,130,.3)'; c.beginPath(); c.arc(wx + 4, wy + 16, 6.2, 0, TAU); c.fill();
          }
        }
      } else if (style === 'sahara') {
        c.fillStyle = wc; c.beginPath(); c.moveTo(wx, wy + 12); c.lineTo(wx, wy + 4.5); c.quadraticCurveTo(wx + 4, wy - 2, wx + 8, wy + 4.5); c.lineTo(wx + 8, wy + 12); c.closePath(); c.fill();
      } else if (style === 'candy') {
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(wx + 4, wy + 6, 5.2, 0, TAU); c.fill();
        c.fillStyle = wc; c.beginPath(); c.arc(wx + 4, wy + 6, 3.6, 0, TAU); c.fill();
      } else if (style === 'ice') {
        c.fillStyle = wc; rr(c, wx, wy, 8, 12, 3); c.fill();
        if (lit) { c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(wx + 1.6, wy + 1.6, 2.2, 9); }
      } else {
        c.fillStyle = 'rgba(0,0,0,.16)'; rr(c, wx - 1, wy - 1, 10, 14, 3); c.fill();
        c.fillStyle = wc; rr(c, wx, wy, 8, 12, 2.4); c.fill();
        if (lit) { c.fillStyle = 'rgba(255,255,255,.38)'; rr(c, wx + 1.5, wy + 1.5, 2, 4.5, 1); c.fill(); }
      }
    }
  }
  c.restore(); // clip

  // ── roof cap on the gap-facing edge ──
  if (isTop) {
    const capH = 12, cy = bottom - capH;
    if (style === 'sakura') {
      c.fillStyle = pal.dark; rr(c, x - 7, cy - 5, w + 14, 8, 3); c.fill();
      c.fillStyle = pal.roof; rr(c, x - 7, cy, w + 14, capH, 3); c.fill();
      c.fillStyle = pal.trim; c.fillRect(x - 4, cy + 2.5, w + 8, 2);
    } else if (style === 'candy') {
      c.fillStyle = pal.roof; rr(c, x - 7, cy - 4, w + 14, capH + 4, 8); c.fill();
      for (let dx = 6; dx < w - 2; dx += 13) { const rad = 4 + ((dx * 7) % 4); c.beginPath(); c.arc(x + dx, cy + capH - 1, rad, 0, PI); c.fill(); }
      c.fillStyle = pal.trim; c.fillRect(x - 3, cy + 1, w + 6, 3);
    } else if (style === 'sahara') {
      c.fillStyle = pal.roof; rr(c, x - 8, cy - 3, w + 16, 8, 2); c.fill(); rr(c, x - 3, cy + 4, w + 6, 8, 2); c.fill();
      c.fillStyle = 'rgba(0,0,0,.17)'; c.fillRect(x - 8, cy + 4, w + 16, 2);
    } else if (style === 'ice') {
      c.fillStyle = pal.roof; rr(c, x - 6, cy, w + 12, capH, 6); c.fill();
      c.fillStyle = 'rgba(95,160,205,.5)'; rr(c, x - 6, cy + capH - 4, w + 12, 4.5, 2.5); c.fill();
      c.fillStyle = '#e9fbff';
      for (let dx = 9; dx < w - 4; dx += 13) { const ih = 6 + ((dx * 11) % 7); c.beginPath(); c.moveTo(x + dx - 2.6, cy + capH); c.lineTo(x + dx, cy + capH + ih); c.lineTo(x + dx + 2.6, cy + capH); c.closePath(); c.fill(); }
    } else if (style === 'neon') {
      c.fillStyle = '#0d0824'; rr(c, x - 6, cy, w + 12, capH, 3); c.fill();
      c.strokeStyle = pal.neon; c.lineWidth = 2; rr(c, x - 5, cy + 1, w + 10, capH - 2, 2.5); c.stroke();
      c.fillStyle = pal.trim; c.fillRect(x + 2, cy + capH - 2.4, w - 4, 2.4);
    } else if (style === 'space') {
      c.fillStyle = '#0b0d24'; rr(c, x - 6, cy, w + 12, capH, 3); c.fill();
      c.fillStyle = pal.neon; c.fillRect(x - 4, cy + 2, w + 8, 2.6);
      c.fillStyle = pal.trim; c.fillRect(x + w * 0.22, cy + 7, w * 0.56, 1.8);
    } else if (style === 'atlantis') {
      c.fillStyle = pal.roof;
      for (let dx = 6; dx < w + 4; dx += 14) { c.beginPath(); c.arc(x + dx, cy + 5, 8, 0, TAU); c.fill(); }
      rr(c, x - 6, cy, w + 12, 10, 5); c.fill();
      c.fillStyle = pal.trim; c.fillRect(x - 3, cy + 1.2, w + 6, 2);
    } else {
      c.fillStyle = pal.roof; rr(c, x - 6, cy, w + 12, capH, 3); c.fill();
      c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x - 5, cy + capH - 3, w + 10, 3);
      c.fillStyle = pal.trim; c.fillRect(x + 2, cy + 2, w - 4, 2);
    }
    // blinking warning beacon on the ledge
    const blink = 0.55 + 0.45 * Math.sin(t * 5 + b.seed);
    c.fillStyle = rgba('#ff4d4d', 0.25 * blink); c.beginPath(); c.arc(x + w / 2, bottom - 4, 8, 0, TAU); c.fill();
    c.fillStyle = rgba('#ff6262', 0.55 + 0.45 * blink); c.beginPath(); c.arc(x + w / 2, bottom - 4, 3.2, 0, TAU); c.fill();
  } else {
    const capH = 11;
    if (style === 'sakura') {
      c.fillStyle = pal.dark; rr(c, x - 7, top - 3, w + 14, 7, 3); c.fill();
      c.fillStyle = pal.roof; rr(c, x - 7, top + 1, w + 14, 9, 3); c.fill();
      c.fillStyle = pal.trim; c.fillRect(x - 4, top + 3.5, w + 8, 2);
    } else if (style === 'candy') {
      c.fillStyle = pal.roof; rr(c, x - 7, top - 2, w + 14, 13, 6); c.fill();
      for (let dx = 6; dx < w - 2; dx += 14) { const rad = 4 + ((dx * 5) % 4); c.beginPath(); c.arc(x + dx, top - 1, rad, PI, TAU, true); c.fill(); }
      c.fillStyle = pal.trim; rr(c, x - 2, top + 2, w + 4, 4, 2); c.fill();
    } else if (style === 'sahara') {
      c.fillStyle = pal.roof; rr(c, x - 8, top - 3, w + 16, 9, 2); c.fill();
      c.fillStyle = pal.trim; c.fillRect(x - 8, top + 6, w + 16, 2);
    } else if (style === 'ice') {
      c.fillStyle = pal.roof; rr(c, x - 6, top - 3, w + 12, capH + 3, 6); c.fill();
      c.fillStyle = 'rgba(95,160,205,.45)'; rr(c, x - 5, top + capH - 2, w + 10, 4, 2); c.fill();
    } else if (style === 'neon') {
      c.fillStyle = '#0d0824'; rr(c, x - 6, top - 3, w + 12, capH + 2, 3); c.fill();
      c.strokeStyle = pal.neon; c.lineWidth = 2; rr(c, x - 5, top - 2, w + 10, capH, 2.5); c.stroke();
      c.fillStyle = pal.trim; c.fillRect(x + 2, top - 1.4, w - 4, 2.4);
    } else if (style === 'space') {
      c.fillStyle = '#0b0d24'; rr(c, x - 6, top - 3, w + 12, capH + 2, 3); c.fill();
      c.fillStyle = pal.neon; c.fillRect(x - 4, top - 0.5, w + 8, 2.6);
      c.fillStyle = pal.trim; c.fillRect(x + w * 0.22, top + 5, w * 0.56, 1.8);
    } else if (style === 'atlantis') {
      c.fillStyle = pal.roof;
      for (let dx = 6; dx < w + 4; dx += 14) { c.beginPath(); c.arc(x + dx, top + 2, 8, 0, TAU); c.fill(); }
      rr(c, x - 6, top - 6, w + 12, 10, 5); c.fill();
      c.fillStyle = pal.trim; c.fillRect(x - 3, top - 5, w + 6, 2);
    } else {
      c.fillStyle = pal.roof; rr(c, x - 6, top - 4, w + 12, capH + 3, 3); c.fill();
      c.fillStyle = pal.trim; c.fillRect(x + 2, top - 1.4, w - 4, 2);
      c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x - 5, top + capH - 2, w + 10, 2.4);
    }
    if (w > 66) {
      c.fillStyle = pal.dark; rr(c, x + w * 0.22, top - 12, 12, 8, 2); c.fill();
      c.fillStyle = pal.trim; c.fillRect(x + w * 0.24 + 1, top - 9.6, 7, 2);
    }
  }
  if (style === 'neon' || style === 'space') {
    c.strokeStyle = rgba(pal.neon, 0.2); c.lineWidth = 7; rr(c, x, top, w, bottom - top, radius); c.stroke();
    c.strokeStyle = rgba(pal.neon, 0.85); c.lineWidth = 1.8; rr(c, x, top, w, bottom - top, radius); c.stroke();
  }
  c.restore();
}

function drawBuildings(c, theme, buildings, W_, H_, gy, t) {
  for (const b of buildings) {
    if (b.x > W_ + 30 || b.x + b.w < -30) continue;
    const gapTop = b.gapY - b.gap / 2, gapBot = b.gapY + b.gap / 2;
    const pal = theme.palettes[b.pal % theme.palettes.length];
    drawTower(c, theme, pal, b, true, 0, gapTop, gy, t);
    drawTower(c, theme, pal, b, false, gapBot, gy, t);
  }
}

/* ───────────────────────── Art: coins, power-ups, particles, popups ───────────────────────── */
function starPath(c, x, y, spikes, outer, inner) {
  c.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -PI / 2 + i * PI / spikes;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
}

function drawCoins(c, coins, t) {
  for (const coin of coins) {
    if (coin.taken) continue;
    c.save();
    c.translate(coin.x, coin.y);
    const pulse = 0.3 + 0.12 * Math.sin(t * 5 + coin.phase);
    glow(c, 0, 0, 25, `rgba(255,214,80,${pulse})`, 'rgba(255,214,80,0)');
    const sx = 0.38 + 0.62 * Math.abs(Math.cos(t * 4.6 + coin.phase));
    c.scale(sx, 1);
    c.fillStyle = '#b36a00'; c.beginPath(); c.arc(0, 1.6, 11.4, 0, TAU); c.fill();
    const g = c.createLinearGradient(0, -11, 0, 11);
    g.addColorStop(0, '#fff4ab'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#ff9d1a');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.7; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, 7.4, PI * 1.06, PI * 1.62); c.stroke();
    c.fillStyle = 'rgba(173,96,0,.75)'; starPath(c, 0, 0.5, 5, 4.6, 2.1); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(-4.2, -5, 1.5, 0, TAU); c.fill();
    c.restore();
  }
}

const POWER_META = {
  shield: { color: '#2f9fff', bg: '#eef8ff', glyph: '#1475d6', label: 'SHIELD' },
  magnet: { color: '#ff6b5e', bg: '#fff1ef', glyph: '#dd3f36', label: 'MAGNET' },
  double: { color: '#ffb81f', bg: '#fff9df', glyph: '#c27a00', label: '×2 COINS' },
};

function drawPowerGlyph(c, type) {
  const m = POWER_META[type];
  c.save();
  c.translate(0, -0.5);
  if (type === 'shield') {
    c.fillStyle = m.glyph;
    c.beginPath();
    c.moveTo(0, -11.5); c.lineTo(9.5, -7.5); c.lineTo(9.5, 0.5);
    c.quadraticCurveTo(9.5, 7.5, 0, 11.5); c.quadraticCurveTo(-9.5, 7.5, -9.5, 0.5);
    c.lineTo(-9.5, -7.5); c.closePath(); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-4, 0.5); c.lineTo(-1, 3.8); c.lineTo(4.6, -3); c.stroke();
  } else if (type === 'magnet') {
    c.strokeStyle = m.glyph; c.lineWidth = 5.6; c.lineCap = 'butt';
    c.beginPath();
    c.moveTo(-6.8, -8.5); c.lineTo(-6.8, 0); c.arc(0, 0, 6.8, PI, 0, true); c.lineTo(6.8, -8.5);
    c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.2; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(-6.8, -7.6); c.lineTo(-6.8, -4.8); c.moveTo(6.8, -7.6); c.lineTo(6.8, -4.8); c.stroke();
  } else {
    c.fillStyle = m.glyph;
    c.font = '900 17px Nunito, Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('×2', 0, 1);
  }
  c.restore();
}

function drawPowerups(c, powerups, t) {
  for (const p of powerups) {
    if (p.taken) continue;
    const m = POWER_META[p.type];
    c.save();
    c.translate(p.x, p.y + Math.sin(t * 3 + p.phase) * 4.5);
    const pulse = 0.5 + 0.5 * Math.sin(t * 5 + p.phase);
    glow(c, 0, 0, 34 + pulse * 6, rgba(m.color, 0.42), rgba(m.color, 0));
    c.save();
    c.rotate(t * 0.9 + p.phase);
    c.strokeStyle = rgba(m.color, 0.85); c.lineWidth = 2.2; c.lineCap = 'round';
    c.setLineDash([5, 7]); c.lineDashOffset = -t * 26;
    c.beginPath(); c.arc(0, 0, 25 + pulse * 2, 0, TAU); c.stroke();
    c.restore();
    c.rotate(Math.sin(t * 2.1 + p.phase) * 0.1);
    c.fillStyle = 'rgba(10,14,35,.22)'; rr(c, -17, -15, 38, 38, 12); c.fill();
    c.fillStyle = m.bg; rr(c, -19, -20, 38, 38, 12); c.fill();
    c.strokeStyle = m.color; c.lineWidth = 3; c.stroke();
    drawPowerGlyph(c, p.type);
    c.restore();
  }
}

if (typeof window !== 'undefined') window.__sdNoop = 1;


/* ───────────────────────── Art: the eight pilots ───────────────────────── */
function planeBlink(t, phase) {
  return Math.abs(Math.sin(t * 44 + (phase || 0)));
}

function drawFlame(c, x, y, len, wid, t, phase, cols) {
  const flick = 0.72 + 0.28 * Math.sin(t * 32 + (phase || 0)) + 0.12 * Math.sin(t * 57 + 1.3);
  const L = len * flick;
  c.save();
  c.globalCompositeOperation = 'lighter';
  // outer glow
  glow(c, x - L * 0.45, y, L * 0.9, cols[0], 'rgba(0,0,0,0)');
  // main flame
  const g = c.createLinearGradient(x, y, x - L, y);
  g.addColorStop(0, cols[1]); g.addColorStop(0.45, cols[2]); g.addColorStop(1, 'rgba(255,60,0,0)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x, y - wid);
  c.quadraticCurveTo(x - L * 0.45, y - wid * 0.9, x - L, y);
  c.quadraticCurveTo(x - L * 0.45, y + wid * 0.9, x, y + wid);
  c.closePath(); c.fill();
  // hot core
  c.fillStyle = '#fff7d6';
  c.globalAlpha = 0.85;
  c.beginPath();
  c.moveTo(x, y - wid * 0.45);
  c.quadraticCurveTo(x - L * 0.24, y - wid * 0.35, x - L * 0.52, y);
  c.quadraticCurveTo(x - L * 0.24, y + wid * 0.35, x, y + wid * 0.45);
  c.closePath(); c.fill();
  c.restore();
}

function drawProp(c, x, y, t, phase, len, hubColor) {
  c.save();
  const spin = planeBlink(t, phase);
  // propeller blur disc
  c.globalAlpha = 0.2;
  c.fillStyle = '#ffffff';
  c.beginPath(); c.ellipse(x, y, 4.2, len, 0, 0, TAU); c.fill();
  c.globalAlpha = 0.85;
  c.strokeStyle = 'rgba(30,38,66,.75)';
  c.lineWidth = 3; c.lineCap = 'round';
  const l = len * (0.25 + 0.75 * spin);
  c.beginPath(); c.moveTo(x, y - l); c.lineTo(x, y + l); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(x - 1.4, y - l * 0.94); c.lineTo(x - 1.4, y + l * 0.94); c.stroke();
  c.globalAlpha = 1;
  c.fillStyle = hubColor || '#ffd23f';
  c.beginPath(); c.arc(x, y, 3.6, 0, TAU); c.fill();
  c.fillStyle = 'rgba(0,0,0,.25)';
  c.beginPath(); c.arc(x + 0.7, y + 0.9, 2.1, 0, TAU); c.fill();
  c.restore();
}

function drawPlane(c, id, x, y, angle, t, opts) {
  opts = opts || {};
  const sc = opts.scale || 1;
  c.save();
  c.translate(x, y);
  c.rotate(angle || 0);
  c.scale(sc, sc);
  if (opts.alpha != null) c.globalAlpha = opts.alpha;

  // soft grounding shadow under the plane
  if (!opts.noShadow) {
    c.save();
    c.globalAlpha = (opts.alpha != null ? opts.alpha : 1) * 0.22;
    c.fillStyle = '#061024';
    c.beginPath(); c.ellipse(-2, 15, 25, 6, 0, 0, TAU); c.fill();
    c.restore();
  }

  if (id === 'zephyr') {
    /* ── Zephyr: white sailplane with teal wings ── */
    // long swept wing (lower)
    let g = c.createLinearGradient(-14, 0, 16, 26);
    g.addColorStop(0, '#f7fbff'); g.addColorStop(1, '#a9d9e8');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(2, 1); c.quadraticCurveTo(14, 10, 12, 24); c.quadraticCurveTo(-4, 21, -20, 12); c.quadraticCurveTo(-12, 4, 2, 1);
    c.closePath(); c.fill();
    c.strokeStyle = '#18b9b2'; c.lineWidth = 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(7, 12); c.lineTo(6, 21); c.stroke();
    // tail fin
    c.fillStyle = '#18c8bd';
    c.beginPath(); c.moveTo(-24, -2); c.lineTo(-31, -19); c.lineTo(-19, -9); c.closePath(); c.fill();
    c.fillStyle = '#ffe27a';
    c.beginPath(); c.moveTo(-28.5, -15.5); c.lineTo(-31.2, -19.3); c.lineTo(-27.4, -17.4); c.closePath(); c.fill();
    // upper wing hint
    c.fillStyle = '#e3f6fb';
    c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(7, -12, 3, -22); c.quadraticCurveTo(-7, -17, -12, -6); c.closePath(); c.fill();
    c.strokeStyle = '#18b9b2'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(2, -19); c.stroke();
    // fuselage
    g = c.createLinearGradient(0, -10, 0, 11);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#eef8fb'); g.addColorStop(1, '#8fcfdf');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-32, -1); c.quadraticCurveTo(-24, -7, -8, -8); c.quadraticCurveTo(12, -9, 34, -1);
    c.quadraticCurveTo(24, 9, 2, 10); c.quadraticCurveTo(-18, 9, -32, 2); c.closePath(); c.fill();
    // teal belly stripe
    c.fillStyle = '#18c8bd';
    c.beginPath(); c.moveTo(-30, 2.5); c.quadraticCurveTo(-8, 9, 14, 6); c.quadraticCurveTo(2, 12, -14, 9); c.quadraticCurveTo(-24, 7, -30, 2.5); c.closePath(); c.fill();
    // gold accent
    c.fillStyle = '#ffd45c'; c.beginPath(); c.moveTo(8, 5); c.lineTo(22, 2); c.lineTo(16, 6.2); c.closePath(); c.fill();
    // canopy
    g = c.createLinearGradient(6, -9, 16, -1);
    g.addColorStop(0, '#d7f6ff'); g.addColorStop(0.5, '#3d9be0'); g.addColorStop(1, '#19558f');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(5, -7.6); c.quadraticCurveTo(13, -10, 20, -4.6); c.quadraticCurveTo(13, -1.4, 5, -3.4); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(9, -7.2); c.quadraticCurveTo(13, -7.2, 15.5, -5.2); c.stroke();
    // nose skid
    c.strokeStyle = '#8aa9b8'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 3); c.lineTo(34, 0.8); c.stroke();
  } else if (id === 'cargo') {
    /* ── Cargo: chunky yellow-blue freighter ── */
    // tail
    c.fillStyle = '#2f5fd0';
    c.beginPath(); c.moveTo(-20, -6); c.lineTo(-31, -20); c.lineTo(-16, -17); c.lineTo(-10, -7); c.closePath(); c.fill();
    c.fillStyle = '#ffd23f'; c.fillRect(-27, -16, 5, 4);
    // far wing
    c.fillStyle = '#c98a14';
    c.beginPath(); c.moveTo(-6, -8); c.lineTo(8, -19); c.lineTo(18, -17); c.lineTo(8, -6); c.closePath(); c.fill();
    // fuselage (boxy)
    let g = c.createLinearGradient(0, -12, 0, 13);
    g.addColorStop(0, '#ffe27a'); g.addColorStop(0.42, '#ffc93c'); g.addColorStop(0.8, '#f0a51a'); g.addColorStop(1, '#c97c0c');
    c.fillStyle = g;
    rr(c, -25, -11, 54, 22, 10); c.fill();
    // navy belly
    c.fillStyle = '#24468f';
    c.beginPath(); c.moveTo(-24, 5); c.lineTo(28, 5); c.quadraticCurveTo(27, 12, 19, 11); c.lineTo(-16, 11); c.quadraticCurveTo(-24, 11, -24, 5); c.closePath(); c.fill();
    // cargo door seams + rivets
    c.strokeStyle = 'rgba(120,70,0,.4)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-9, -8); c.lineTo(-9, 5); c.moveTo(-2, -8); c.lineTo(-2, 5); c.stroke();
    c.fillStyle = 'rgba(120,70,0,.34)';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-20 + i * 11, -7.4, 1.1, 0, TAU); c.fill(); }
    // hazard stripe near nose
    c.save();
    c.beginPath(); rr(c, 12, -9.4, 9, 13, 2); c.clip();
    for (let i = -2; i < 4; i++) { c.fillStyle = i % 2 ? '#1c274a' : '#ffe27a'; c.beginPath(); c.moveTo(10 + i * 5, -10); c.lineTo(14.5 + i * 5, -10); c.lineTo(10.5 + i * 5, 5); c.lineTo(6 + i * 5, 5); c.closePath(); c.fill(); }
    c.restore();
    // cockpit windows
    c.fillStyle = '#bfeaff';
    c.beginPath(); c.moveTo(23, -8.5); c.quadraticCurveTo(29, -7.5, 29.4, -2); c.lineTo(23, -2); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(25, -7.4); c.lineTo(27.5, -6.8); c.lineTo(25, -4); c.closePath(); c.fill();
    c.strokeStyle = '#1c274a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(23, -5.2); c.lineTo(29.2, -5.2); c.stroke();
    // near wing (big slab)
    g = c.createLinearGradient(0, 1, 0, 24);
    g.addColorStop(0, '#ffe27a'); g.addColorStop(0.5, '#ffc02e'); g.addColorStop(1, '#d98f10');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-8, 3); c.lineTo(18, 3); c.quadraticCurveTo(16, 15, 10, 23); c.quadraticCurveTo(-8, 22, -21, 15); c.quadraticCurveTo(-17, 7, -8, 3); c.closePath(); c.fill();
    c.strokeStyle = '#24468f'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-17, 13.5); c.lineTo(9, 20); c.stroke();
    // engine pod
    g = c.createLinearGradient(0, 4, 0, 15);
    g.addColorStop(0, '#f5f7fb'); g.addColorStop(1, '#96a6c6');
    c.fillStyle = g; rr(c, -2, 5, 20, 10, 5); c.fill();
    c.fillStyle = '#24468f'; c.fillRect(13, 5.5, 4, 9);
    // engine prop (side view spinning)
    c.save(); c.translate(19, 10);
    c.globalAlpha = 0.35; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, 3, 12, 0, 0, TAU); c.fill();
    c.globalAlpha = 0.9; c.strokeStyle = '#28324f'; c.lineWidth = 3; c.lineCap = 'round';
    const pl = 3 + 9 * planeBlink(t, 1.2); c.beginPath(); c.moveTo(0, -pl); c.lineTo(0, pl); c.stroke();
    c.restore();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(19, 10, 3.2, 0, TAU); c.fill();
    // landing gear nub
    c.fillStyle = '#1c274a'; c.beginPath(); c.arc(4, 14.8, 3.4, 0, TAU); c.fill();
    c.fillStyle = '#cdd6ea'; c.beginPath(); c.arc(4, 14.8, 1.5, 0, TAU); c.fill();
  } else if (id === 'jet') {
    /* ── Jetstream: sleek interceptor with afterburner ── */
    drawFlame(c, -29, 2.5, opts.thrust === false ? 16 : 38, 7.5, t, 0.4, ['rgba(255,170,60,.55)', 'rgba(255,240,190,.95)', '#ffb43c']);
    // tail fins
    c.fillStyle = '#26469a';
    c.beginPath(); c.moveTo(-15, -4); c.lineTo(-29, -21); c.lineTo(-29, -5); c.lineTo(-20, -1); c.closePath(); c.fill();
    c.fillStyle = '#f4f7ff';
    c.beginPath(); c.moveTo(-21, -8); c.lineTo(-27.5, -18.5); c.lineTo(-26.4, -9.5); c.closePath(); c.fill();
    // rear stabilizer
    c.fillStyle = '#2f5fd0';
    c.beginPath(); c.moveTo(-27, 0); c.lineTo(-34, 9); c.lineTo(-22, 8); c.lineTo(-15, 2); c.closePath(); c.fill();
    // main swept wing (lower)
    let g = c.createLinearGradient(-6, 0, 12, 25);
    g.addColorStop(0, '#eef3ff'); g.addColorStop(0.55, '#b9c9ea'); g.addColorStop(1, '#6b82b5');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(3, 1); c.lineTo(19, 2); c.lineTo(10, 24); c.lineTo(-8, 21); c.lineTo(-17, 12); c.closePath(); c.fill();
    c.fillStyle = '#2f6bff';
    c.beginPath(); c.moveTo(10, 6); c.lineTo(15, 6); c.lineTo(10, 17); c.lineTo(6.5, 16); c.closePath(); c.fill();
    c.fillStyle = '#aeb9d6'; c.beginPath(); c.moveTo(-12, 13); c.lineTo(-4, 17); c.lineTo(-9, 16.2); c.closePath(); c.fill();
    // far wing hint
    c.fillStyle = '#8fa3cc';
    c.beginPath(); c.moveTo(0, -5); c.lineTo(-9, -16); c.lineTo(-2, -15); c.lineTo(9, -5); c.closePath(); c.fill();
    // fuselage — needle nose
    g = c.createLinearGradient(0, -10, 0, 10);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#dbe5fa'); g.addColorStop(0.72, '#8fa4cf'); g.addColorStop(1, '#3a4d84');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-30, -3); c.quadraticCurveTo(-14, -10, 6, -9.5); c.quadraticCurveTo(22, -8, 37, 1.5);
    c.quadraticCurveTo(20, 8.5, 4, 9); c.quadraticCurveTo(-15, 9.5, -30, 4); c.closePath(); c.fill();
    // blue spine stripe
    c.strokeStyle = '#2f6bff'; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-27, -1.6); c.quadraticCurveTo(2, -6.5, 28, -0.6); c.stroke();
    c.strokeStyle = '#ffd45c'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-24, 1.6); c.quadraticCurveTo(2, -3, 26, 2.4); c.stroke();
    // canopy
    g = c.createLinearGradient(8, -9, 22, -2);
    g.addColorStop(0, '#d9f5ff'); g.addColorStop(0.42, '#3a8fe6'); g.addColorStop(1, '#112f6b');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(7, -8.6); c.quadraticCurveTo(16, -11.2, 25, -4.2); c.quadraticCurveTo(17, -2.2, 8, -3.6); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(11.5, -8.2); c.quadraticCurveTo(16, -8.6, 20, -5.6); c.stroke();
    // intake
    c.fillStyle = '#1a274c'; rr(c, 2, 1.4, 12, 4.6, 2.2); c.fill();
    c.fillStyle = '#7f95c4'; c.fillRect(12, 2.6, 2, 2.2);
    // nose tip
    c.fillStyle = '#26345c'; c.beginPath(); c.moveTo(34.5, 0.2); c.lineTo(37.2, 1.6); c.lineTo(34, 2.4); c.closePath(); c.fill();
  } else if (id === 'phantom') {
    /* ── Phantom: spectral stealth wing ── */
    c.save();
    // ghostly trail
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const a = 0.16 - i * 0.045;
      c.fillStyle = `rgba(124,92,255,${a})`;
      c.beginPath(); c.moveTo(-20 - i * 9, -3); c.quadraticCurveTo(-42 - i * 12, 2 + Math.sin(t * 3 + i) * 3, -56 - i * 10, 6 + i * 2); c.quadraticCurveTo(-36 - i * 10, 7, -18, 5); c.closePath(); c.fill();
    }
    c.restore();
    // sleek angular silhouette
    let g = c.createLinearGradient(-28, -14, 18, 22);
    g.addColorStop(0, '#2a1c5c'); g.addColorStop(0.45, '#5d3fd1'); g.addColorStop(1, '#171334');
    // tail fins
    c.fillStyle = '#2a1c5c';
    c.beginPath(); c.moveTo(-14, -4); c.lineTo(-30, -17); c.lineTo(-25, -2); c.closePath(); c.fill();
    c.strokeStyle = '#9ff3ff'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-25.5, -13.2); c.lineTo(-27.4, -5); c.stroke();
    // big wing (lower)
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(4, 0); c.lineTo(22, 1); c.lineTo(12, 21); c.lineTo(-2, 25); c.lineTo(-15, 12); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(159,243,255,.6)'; c.lineWidth = 1.4; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(22, 1); c.lineTo(12, 21); c.lineTo(-2, 25); c.stroke();
    // wing core glow
    c.fillStyle = 'rgba(159,243,255,.85)'; rr(c, 2, 8, 8, 2.4, 1.2); c.fill();
    c.fillStyle = '#ff6ad5'; rr(c, -2, 12.5, 6, 2, 1); c.fill();
    // far wing
    c.fillStyle = '#3a2780';
    c.beginPath(); c.moveTo(0, -4); c.lineTo(-14, -15); c.lineTo(2, -12); c.lineTo(11, -4); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(159,243,255,.4)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-12, -14); c.lineTo(2, -11.5); c.stroke();
    // fuselage
    g = c.createLinearGradient(0, -10, 0, 10);
    g.addColorStop(0, '#6d52e6'); g.addColorStop(0.5, '#3a2788'); g.addColorStop(1, '#191338');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-31, -2); c.lineTo(-18, -9); c.lineTo(8, -9); c.lineTo(36, 0.5); c.lineTo(12, 8); c.lineTo(-14, 8); c.lineTo(-31, 3); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(159,243,255,.55)'; c.lineWidth = 1.3; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-28, -2.6); c.lineTo(-18, -8.6); c.lineTo(8, -8.6); c.lineTo(33, 0.3); c.stroke();
    // glowing canopy slit
    c.save();
    c.shadowColor = '#9ff3ff'; c.shadowBlur = 10;
    c.fillStyle = '#c8fbff';
    c.beginPath(); c.moveTo(8, -7.2); c.quadraticCurveTo(16, -8, 23, -3.8); c.quadraticCurveTo(16, -3.2, 8, -4.2); c.closePath(); c.fill();
    c.restore();
    c.fillStyle = '#ff8de0';
    c.beginPath(); c.moveTo(-12, -1.6); c.lineTo(0, -1.6); c.lineTo(-4, 1); c.closePath(); c.fill();
    // drifting ghost wisp
    c.globalAlpha = 0.22 + 0.1 * Math.sin(t * 4);
    c.fillStyle = '#8ff0ff';
    c.beginPath(); c.ellipse(-6 + Math.sin(t * 2.2) * 5, 17 + Math.cos(t * 1.8) * 2, 14, 3, 0, 0, TAU); c.fill();
    c.globalAlpha = 1;
  } else if (id === 'blaze') {
    /* ── Blaze: rocket-powered hot rod ── */
    drawFlame(c, -28, 2.2, 46, 9.5, t, 2.2, ['rgba(255,120,40,.6)', 'rgba(255,246,200,.95)', '#ff7a1f']);
    // tail flame fin
    let g = c.createLinearGradient(-28, -18, -12, -2);
    g.addColorStop(0, '#ffe14d'); g.addColorStop(0.45, '#ff8d1f'); g.addColorStop(1, '#e22a24');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-12, -4); c.lineTo(-31, -20); c.lineTo(-25, -15); c.lineTo(-27, -9); c.lineTo(-18, -2); c.closePath(); c.fill();
    // rear stub
    c.fillStyle = '#8c151c';
    c.beginPath(); c.moveTo(-30, -2); c.lineTo(-36, 4); c.lineTo(-28, 7); c.lineTo(-22, 2); c.closePath(); c.fill();
    // main wing
    g = c.createLinearGradient(0, 0, 14, 25);
    g.addColorStop(0, '#ff9a2e'); g.addColorStop(0.5, '#f0442f'); g.addColorStop(1, '#9c1c28');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(2, 1); c.lineTo(21, 1); c.lineTo(15, 18); c.lineTo(2, 25); c.lineTo(-12, 18); c.lineTo(-11, 8); c.closePath(); c.fill();
    // wing flames
    c.fillStyle = '#ffe45c';
    c.beginPath(); c.moveTo(5, 9); c.quadraticCurveTo(10, 6, 16.5, 7); c.quadraticCurveTo(11, 10.5, 12, 14); c.quadraticCurveTo(8, 12, 5, 9); c.closePath(); c.fill();
    c.fillStyle = '#ffd04a';
    c.beginPath(); c.moveTo(-5, 14); c.quadraticCurveTo(0, 12, 4, 14); c.quadraticCurveTo(0, 17, -1, 20.5); c.quadraticCurveTo(-3, 17, -5, 14); c.closePath(); c.fill();
    // far wing
    c.fillStyle = '#b5272a';
    c.beginPath(); c.moveTo(-1, -5); c.lineTo(-10, -16); c.lineTo(2, -15); c.lineTo(10, -5); c.closePath(); c.fill();
    // fuselage — needlenose coke-bottle
    g = c.createLinearGradient(0, -11, 0, 11);
    g.addColorStop(0, '#ffd05a'); g.addColorStop(0.3, '#ff8f2d'); g.addColorStop(0.65, '#ef3a2c'); g.addColorStop(1, '#8e1622');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-31, -4.5); c.quadraticCurveTo(-18, -11, 4, -10); c.quadraticCurveTo(23, -8, 38, 1.5);
    c.quadraticCurveTo(22, 9, 2, 9.5); c.quadraticCurveTo(-16, 9.5, -31, 4.5); c.closePath(); c.fill();
    // racing stripes
    c.strokeStyle = '#fff3b5'; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-24, -2); c.quadraticCurveTo(2, -6, 30, 0); c.stroke();
    c.strokeStyle = '#7f1420'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-22, 3.6); c.quadraticCurveTo(4, 1, 30, 4); c.stroke();
    // canopy
    g = c.createLinearGradient(9, -10, 21, -1);
    g.addColorStop(0, '#fffbd6'); g.addColorStop(0.45, '#ffd23f'); g.addColorStop(1, '#e0691a');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(7, -8.8); c.quadraticCurveTo(17, -11.5, 26, -4.6); c.quadraticCurveTo(17, -2.6, 8, -4); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(12, -8.4); c.quadraticCurveTo(17, -8.8, 21, -5.8); c.stroke();
    // intake scoop
    c.fillStyle = '#5e0f19'; rr(c, 0, 1.5, 10, 4.2, 2); c.fill();
  } else if (id === 'orbit') {
    /* ── Orbit: friendly UFO with tractor beam ── */
    // glow under saucer
    c.save();
    c.globalCompositeOperation = 'lighter';
    const bg = c.createLinearGradient(0, 6, 0, 34);
    bg.addColorStop(0, 'rgba(120,255,210,.34)'); bg.addColorStop(1, 'rgba(120,255,210,0)');
    c.fillStyle = bg;
    c.beginPath(); c.moveTo(-13, 7); c.lineTo(13, 7); c.lineTo(22 + Math.sin(t * 3) * 2, 33); c.lineTo(-22 + Math.sin(t * 3 + 1) * 2, 33); c.closePath(); c.fill();
    c.restore();
    // lower hull
    let g = c.createLinearGradient(0, -4, 0, 16);
    g.addColorStop(0, '#9fe9ff'); g.addColorStop(0.45, '#45b7e8'); g.addColorStop(1, '#1c4e9c');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(0, 5, 29, 13, 0, 0, TAU); c.fill();
    // upper hull rim
    g = c.createLinearGradient(0, -6, 0, 8);
    g.addColorStop(0, '#f4fbff'); g.addColorStop(0.55, '#b7d9f2'); g.addColorStop(1, '#5d95c9');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(0, 1, 31, 8.2, 0, 0, TAU); c.fill();
    // panel seams
    c.strokeStyle = 'rgba(20,60,120,.3)'; c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(0, 2.5, 21, 5, 0, 0.2, PI - 0.2); c.stroke();
    // dome glass
    g = c.createLinearGradient(0, -20, 0, 2);
    g.addColorStop(0, 'rgba(225,255,255,.95)'); g.addColorStop(0.5, 'rgba(90,224,230,.82)'); g.addColorStop(1, 'rgba(28,92,160,.9)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-15, 1); c.quadraticCurveTo(-14, -17, 0, -19); c.quadraticCurveTo(14, -17, 15, 1); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-9.5, -8); c.quadraticCurveTo(-6, -14.5, 0, -15.5); c.stroke();
    // alien pilot
    c.fillStyle = '#7fe07a';
    c.beginPath(); c.ellipse(1, -6, 7.2, 8, 0, 0, TAU); c.fill();
    c.fillStyle = '#1a1024';
    c.beginPath(); c.ellipse(-1.8, -6.5, 2, 3, 0.35, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(4, -6.5, 2, 3, -0.35, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)';
    c.beginPath(); c.arc(-2.4, -7.6, 0.65, 0, TAU); c.fill(); c.beginPath(); c.arc(3.4, -7.6, 0.65, 0, TAU); c.fill();
    // antenna
    c.strokeStyle = '#c9e8ff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(1, -18); c.lineTo(5, -25); c.stroke();
    c.fillStyle = Math.sin(t * 6) > 0 ? '#ff6ad5' : '#ffe45c'; c.beginPath(); c.arc(5.4, -26, 2.6, 0, TAU); c.fill();
    // blinking rim lights
    const lightCols = ['#ff6ad5', '#ffe45c', '#5cffb0', '#5cd8ff'];
    for (let i = 0; i < 6; i++) {
      const a = PI * (0.12 + i * 0.152);
      const lx = Math.cos(a) * 24, ly = 4 + Math.sin(a) * 6.6;
      const on = 0.45 + 0.55 * Math.abs(Math.sin(t * 5 - i * 1.1));
      c.globalAlpha = on;
      c.fillStyle = lightCols[i % lightCols.length];
      c.beginPath(); c.arc(lx, ly, 2.5, 0, TAU); c.fill();
      c.globalAlpha = on * 0.28;
      c.beginPath(); c.arc(lx, ly, 5.4, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    // bottom hatch
    c.fillStyle = '#163e7c'; rr(c, -6, 7.2, 12, 4.6, 2.2); c.fill();
    c.fillStyle = 'rgba(160,240,255,.75)'; rr(c, -3.4, 8.4, 6.8, 2, 1); c.fill();
  } else if (id === 'quack') {
    /* ── Quack: rubber-duck plane legend ── */
    // tail feather fin
    c.fillStyle = '#ff9a1f';
    c.beginPath(); c.moveTo(-15, -3); c.quadraticCurveTo(-29, -13, -32, -19); c.quadraticCurveTo(-21, -19, -12, -9); c.closePath(); c.fill();
    c.fillStyle = '#ffe14d';
    c.beginPath(); c.moveTo(-17, -5); c.quadraticCurveTo(-25, -13, -27, -16.4); c.quadraticCurveTo(-21, -15, -15, -8.4); c.closePath(); c.fill();
    // rubber body
    let g = c.createLinearGradient(0, -9, 0, 14);
    g.addColorStop(0, '#fff59a'); g.addColorStop(0.42, '#ffd93b'); g.addColorStop(1, '#f09a14');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-27, 2); c.quadraticCurveTo(-22, -8, -8, -8); c.quadraticCurveTo(4, -8, 10, -4);
    c.quadraticCurveTo(14, 4, 22, 3); c.quadraticCurveTo(24, 10, 14, 12); c.quadraticCurveTo(-6, 15, -22, 10); c.quadraticCurveTo(-28, 7, -27, 2); c.closePath(); c.fill();
    // orange belly shade
    c.fillStyle = 'rgba(230,124,10,.42)';
    c.beginPath(); c.moveTo(-23, 8.5); c.quadraticCurveTo(-4, 14, 16, 10.4); c.quadraticCurveTo(2, 15.5, -18, 11.5); c.closePath(); c.fill();
    // small round wing (stubby)
    g = c.createLinearGradient(0, 2, 0, 20);
    g.addColorStop(0, '#fff6a8'); g.addColorStop(1, '#ffb52a');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-8, 3); c.quadraticCurveTo(4, 0, 13, 5); c.quadraticCurveTo(10, 15, 0, 21); c.quadraticCurveTo(-12, 19, -16, 11); c.quadraticCurveTo(-14, 6, -8, 3); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(190,110,0,.42)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-8, 11); c.quadraticCurveTo(0, 14, 6, 10); c.stroke();
    // far wing/tail
    c.fillStyle = '#f5b81f';
    c.beginPath(); c.moveTo(-10, -4); c.quadraticCurveTo(-16, -15, -6, -17); c.quadraticCurveTo(3, -14, 2, -5); c.closePath(); c.fill();
    // little red scarf
    c.fillStyle = '#e63946';
    c.beginPath(); c.moveTo(2, -6); c.quadraticCurveTo(-8, -3 + Math.sin(t * 9) * 1.8, -15, -9 + Math.sin(t * 9 + 1) * 2); c.lineTo(-14, -4 + Math.sin(t * 9 + 1) * 2); c.quadraticCurveTo(-7, 0.5, 3, -2.6); c.closePath(); c.fill();
    // head
    g = c.createRadialGradient(11, -14, 2, 14, -9, 14);
    g.addColorStop(0, '#fff9b8'); g.addColorStop(0.55, '#ffdd3f'); g.addColorStop(1, '#f0a014');
    c.fillStyle = g;
    c.beginPath(); c.arc(14, -9, 11.2, 0, TAU); c.fill();
    // head tuft
    c.strokeStyle = '#f5b81f'; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(12, -19.4); c.quadraticCurveTo(10, -23.6, 13.5, -25); c.moveTo(15, -19.6); c.quadraticCurveTo(16, -23, 19.5, -23.2); c.stroke();
    // beak
    g = c.createLinearGradient(22, -10, 34, -2);
    g.addColorStop(0, '#ffb23e'); g.addColorStop(1, '#f26a1b');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(22, -8.4); c.quadraticCurveTo(32, -8.4, 35, -4.6); c.quadraticCurveTo(31, 0.6, 23, -0.6); c.quadraticCurveTo(21, -4, 22, -8.4); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(160,60,0,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(23.5, -4.2); c.quadraticCurveTo(28.5, -3.8, 33.5, -4.6); c.stroke();
    // eye
    c.fillStyle = '#1b1b2e'; c.beginPath(); c.arc(15.4, -12.2, 2.7, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(16.2, -13.1, 0.95, 0, TAU); c.fill();
    // rosy cheek
    c.fillStyle = 'rgba(255,120,110,.45)'; c.beginPath(); c.ellipse(10.4, -7.4, 3.2, 2.1, -0.3, 0, TAU); c.fill();
    // tiny aviator goggles pushed up on forehead
    c.strokeStyle = '#6b4a1f'; c.lineWidth = 2; c.beginPath(); c.moveTo(6, -17.4); c.quadraticCurveTo(13, -21.6, 20.4, -16.4); c.stroke();
    c.fillStyle = '#8fd6ff'; c.beginPath(); c.arc(9.2, -17.6, 3.1, 0, TAU); c.fill(); c.beginPath(); c.arc(18.2, -17, 3.1, 0, TAU); c.fill();
    c.strokeStyle = '#8a5a24'; c.lineWidth = 1.6; c.beginPath(); c.arc(9.2, -17.6, 3.1, 0, TAU); c.stroke(); c.beginPath(); c.arc(18.2, -17, 3.1, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(8.4, -18.4, 0.9, 0, TAU); c.fill(); c.beginPath(); c.arc(17.4, -17.8, 0.9, 0, TAU); c.fill();
  } else if (id === 'nova') {
    /* ── Nova: cosmic comet ── */
    const fl = 0.7 + 0.3 * Math.sin(t * 17);
    let g = c.createLinearGradient(-34, 0, 10, 0);
    g.addColorStop(0, 'rgba(255,140,60,0)'); g.addColorStop(0.45, 'rgba(255,90,140,.85)'); g.addColorStop(1, '#ffd23f');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-36, -3 * fl); c.quadraticCurveTo(-18, 0, -30, 3 * fl); c.quadraticCurveTo(-14, 1, -8, 0); c.closePath(); c.fill();
    // swept fins
    c.fillStyle = '#7c3ae0';
    c.beginPath(); c.moveTo(-16, -4); c.lineTo(-30, -18); c.lineTo(-20, -20); c.lineTo(-8, -8); c.closePath(); c.fill();
    c.fillStyle = '#ff5fa2';
    c.beginPath(); c.moveTo(-14, 3); c.lineTo(-24, 16); c.lineTo(-15, 17); c.lineTo(-6, 7); c.closePath(); c.fill();
    // comet body
    g = c.createLinearGradient(0, -10, 0, 11);
    g.addColorStop(0, '#e9b8ff'); g.addColorStop(0.45, '#a55eff'); g.addColorStop(1, '#5b21b6');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-24, -1); c.quadraticCurveTo(-14, -8, 2, -8); c.quadraticCurveTo(22, -7, 34, -1);
    c.quadraticCurveTo(24, 8, 2, 9); c.quadraticCurveTo(-16, 9, -24, 2); c.closePath(); c.fill();
    c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.65)';
    c.beginPath(); c.moveTo(-18, -4); c.quadraticCurveTo(0, -7, 20, -3); c.stroke();
    // glowing core stripe
    c.fillStyle = '#ffe27a'; c.beginPath(); c.moveTo(-10, 5); c.lineTo(16, 3); c.lineTo(20, 5); c.lineTo(-6, 7.5); c.closePath(); c.fill();
    // star canopy
    g = c.createRadialGradient(9, -8, 1, 12, -5, 11);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#9be8ff'); g.addColorStop(1, '#1668c9');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(2, -6); c.quadraticCurveTo(10, -11, 19, -5); c.quadraticCurveTo(13, -1, 3, -2); c.closePath(); c.fill();
    c.fillStyle = '#fff';
    starPath(c, 11, -5.5, 4, 3.4, 1.3); c.fill();
    // sparkles
    c.fillStyle = '#ffe27a';
    for (let i = 0; i < 3; i++) { const sx = -14 + i * 13, sy = 8 - (i % 2) * 9 + Math.sin(t * 6 + i * 2) * 1.5; starPath(c, sx, sy, 4, 3, 1.2); c.fill(); }
    // nose glow
    c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(32, -1, 3.2, 0, TAU); c.fill();
  } else {
    /* ── Rusty: classic red prop plane (default) ── */
    // tail fin
    let g = c.createLinearGradient(-26, -20, -12, -2);
    g.addColorStop(0, '#fff1d2'); g.addColorStop(0.35, '#ffd45c'); g.addColorStop(1, '#e0393e');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-13, -4); c.quadraticCurveTo(-22, -11, -29, -20); c.quadraticCurveTo(-19, -21, -10, -9); c.closePath(); c.fill();
    c.fillStyle = '#e0393e'; c.beginPath(); c.moveTo(-25.4, -16.6); c.lineTo(-29, -20); c.lineTo(-23.6, -19.4); c.closePath(); c.fill();
    // far wing
    c.fillStyle = '#f7e3c2';
    c.beginPath(); c.moveTo(-5, -5); c.lineTo(6, -15); c.lineTo(15, -14); c.lineTo(8, -4); c.closePath(); c.fill();
    c.fillStyle = '#e0393e'; c.beginPath(); c.moveTo(9.4, -13.7); c.lineTo(15, -14); c.lineTo(12, -9.8); c.closePath(); c.fill();
    // fuselage
    g = c.createLinearGradient(0, -11, 0, 11);
    g.addColorStop(0, '#ff8a78'); g.addColorStop(0.3, '#f0524f'); g.addColorStop(0.68, '#d73340'); g.addColorStop(1, '#961f33');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-29, -3); c.quadraticCurveTo(-20, -10.5, -2, -10); c.quadraticCurveTo(16, -9.5, 31, -2.6);
    c.quadraticCurveTo(32, 1.4, 28, 4.6); c.quadraticCurveTo(13, 10.5, -4, 10); c.quadraticCurveTo(-20, 9, -29, 4); c.closePath(); c.fill();
    // cream belly stripe
    c.fillStyle = '#fff1d2';
    c.beginPath(); c.moveTo(-27, 3); c.quadraticCurveTo(-8, 8.6, 15, 5.4); c.quadraticCurveTo(4, 11.6, -12, 9.6); c.quadraticCurveTo(-22, 8, -27, 3); c.closePath(); c.fill();
    // gold lightning stripe
    c.strokeStyle = '#ffd45c'; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-18, -3.4); c.quadraticCurveTo(-4, -5.2, 9, -2.6); c.stroke();
    // canopy + pilot
    g = c.createLinearGradient(5, -11, 19, -1);
    g.addColorStop(0, '#e3f6ff'); g.addColorStop(0.45, '#5cb1ec'); g.addColorStop(1, '#1b4f92');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(3, -8.6); c.quadraticCurveTo(12, -12.6, 22, -4.8); c.quadraticCurveTo(13, -2, 4, -3.6); c.closePath(); c.fill();
    // tiny pilot head inside canopy
    c.fillStyle = '#ffd9ad'; c.beginPath(); c.arc(11.4, -7.2, 3.5, 0, TAU); c.fill();
    c.fillStyle = '#7a4b22'; c.beginPath(); c.arc(11.2, -8.4, 3.5, PI, TAU); c.fill();
    c.fillStyle = '#2a3554'; c.beginPath(); c.arc(12.7, -6.9, 1.1, 0, TAU); c.fill();
    c.fillStyle = '#ffd45c'; c.beginPath(); c.arc(11.2, -9.3, 2.9, PI * 1.06, PI * 1.94); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.82)'; c.lineWidth = 1.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(6.4, -8.6); c.quadraticCurveTo(11, -9.6, 15.4, -7); c.stroke();
    // near wing (cream with red tip)
    g = c.createLinearGradient(0, 1, 0, 22);
    g.addColorStop(0, '#fff6e2'); g.addColorStop(0.6, '#ffe8c4'); g.addColorStop(1, '#e8bf8c');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-8, 2); c.quadraticCurveTo(5, 0.5, 14, 3); c.quadraticCurveTo(14, 12, 8, 21); c.quadraticCurveTo(-4, 22, -17, 14); c.quadraticCurveTo(-15, 7, -8, 2); c.closePath(); c.fill();
    c.fillStyle = '#e0393e';
    c.beginPath(); c.moveTo(14, 3); c.quadraticCurveTo(14, 9, 11.6, 15.4); c.quadraticCurveTo(9.8, 18.6, 8, 21); c.quadraticCurveTo(3.4, 21.4, 1, 21.4); c.quadraticCurveTo(6.6, 14, 6.6, 3.8); c.closePath(); c.fill();
    c.fillStyle = '#ffd45c'; c.beginPath(); c.moveTo(6.6, 3.8); c.lineTo(8.8, 4.4); c.quadraticCurveTo(8.6, 13, 4.4, 21.3); c.lineTo(1, 21.4); c.quadraticCurveTo(6.6, 14, 6.6, 3.8); c.closePath(); c.fill();
    // wing strut
    c.strokeStyle = 'rgba(120,30,35,.55)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-3, 8); c.lineTo(2, 3.4); c.stroke();
    // exhaust stub
    c.fillStyle = '#4a2530'; rr(c, -2, 1.5, 8, 3.4, 1.6); c.fill();
    // nose cowling ring
    c.fillStyle = '#fff1d2'; rr(c, 25, -4.8, 5.4, 8.6, 2.2); c.fill();
    // propeller
    drawProp(c, 32, 0, t, opts.phase || 0, 17, '#ffd23f');
  }

  c.restore();
}

/* Small utility used by shop preview thumbnails: draws a plane picked to fit a square. */
function drawPlaneThumb(canvas, charId, size) {
  const c = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const px = Math.round(size * dpr);
  if (canvas.width !== px) { canvas.width = px; canvas.height = px; }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, size, size);
  const g = c.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#dfeaff'); g.addColorStop(1, '#c3d4ff');
  c.fillStyle = g; c.fillRect(0, 0, size, size);
  drawCloud(c, size * 0.25, size * 0.32, size / 260, { fill: '#ffffff', shade: '#dbe7ff', alpha: 0.6 });
  drawCloud(c, size * 0.84, size * 0.78, size / 310, { fill: '#ffffff', shade: '#dbe7ff', alpha: 0.5 });
  drawPlane(c, charId, size * 0.48, size * 0.5, 0, gameTime, { scale: size / 142, noShadow: true });
}


/* ───────────────────────── Engine: state, physics, world, FX ───────────────────────── */
let save = null;
let shopCtx = null;
let gameTime = 0;
let W = 1280, H = 720, DPR = 1, gy = 620;
let autopilotOn = false;
let debugTowers = 0;

const BASE_SPEED = 205;
const GRAVITY = 1900;
const FLAP_V = 565;
const HIT_R = 14.5;
const COMBO_WINDOW = 2.2;

const G = {
  mode: 'menu',
  time: 0,
  scroll: 0,
  speed: BASE_SPEED,
  score: 0,
  run: null,
  buildings: [],
  coins: [],
  powerups: [],
  particles: [],
  popups: [],
  rings: [],
  plane: { x: 240, y: 360, vy: 0, angle: 0, flapT: 0, dead: false },
  shake: 0,
  flash: 0,
  flashColor: '255,70,60',
  deadT: 0,
  goShown: false,
  newBest: false,
  bestBefore: 0,
  planeSquash: 1,
  palIdx: 0,
  lastGapY: 360,
  payouts: [],
};

function curChar() { return CHAR_MAP[save && save.char] || CHARS[0]; }
function curTheme() { return THEME_MAP[save && save.theme] || THEMES[0]; }
function groundHeight() { return clamp(H * 0.115, 64, 92); }
function planeXTarget() { return clamp(W * 0.26, 88, 280); }
function hitRadius() { return HIT_R * curChar().hitbox; }

/* ───────── Canvas size ───────── */
function resizeCanvas() {
  const vw = Math.max(280, window.innerWidth || 1280);
  const vh = Math.max(280, window.innerHeight || 720);
  H = clamp(vh, 560, 860);
  W = Math.round(H * (vw / vh));
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  dom.canvas.width = Math.round(W * DPR);
  dom.canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  gy = H - groundHeight();
  G.plane.x = planeXTarget();
  if (G.mode === 'menu') {
    startAttract();
  } else {
    if (G.plane.y > gy - 30) G.plane.y = gy - 30;
    G.plane.x = planeXTarget();
  }
}

/* ───────── Current run ───────── */
function newRun() {
  const ch = curChar();
  return {
    time: 0,
    comboT: 0,
    streak: 0,
    combo: 1,
    doubleT: 0,
    magnetT: 0,
    shields: (save.upgrades.shield || 0) + (ch.startShield || 0),
    revives: (save.upgrades.revive || 0) + (ch.revives || 0),
    invulnT: 0,
    banked: false,
    coins: 0,
    pickups: 0,
    breakdown: { tower: 0, pick: 0, bonus: 0 },
    nextSpawnIn: 0,
    powerIn: randInt(4, 6),
    closeCalls: 0,
    milestones: 0,
    shieldBreaks: 0,
    revivesUsed: 0,
    startShields: 0,
    nearPower: null,
    fever: 0,
    feverT: 0,
    bonusIn: randInt(22, 36),
    bonus: null,
  };
}

function spawnBurst(x, y, n, colors, smin, smax, opt) {
  opt = opt || {};
  for (let i = 0; i < n; i++) {
    const a = opt.angle != null ? opt.angle + rand(-opt.spread, opt.spread) : rand(0, TAU);
    const sp = rand(smin, smax);
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      gravity: opt.gravity != null ? opt.gravity : 260,
      drag: opt.drag != null ? opt.drag : 1.4,
      life: rand((opt.life || [0.3, 0.65])[0], (opt.life || [0.3, 0.65])[1]),
      max: 1, size: rand((opt.size || [2.2, 4.5])[0], (opt.size || [2.2, 4.5])[1]),
      color: pick(colors), rot: rand(0, TAU), vr: rand(-9, 9),
      kind: opt.kind || 'dot',
    });
    const p = G.particles[G.particles.length - 1];
    p.max = p.life;
  }
  if (G.particles.length > 360) G.particles.splice(0, G.particles.length - 360);
}

function spawnRing(x, y, color, maxR, dur, width) {
  G.rings.push({ x, y, color, maxR, t: 0, dur: dur || 0.45, w: width || 4 });
  if (G.rings.length > 24) G.rings.shift();
}

function addPopup(x, y, text, color, size, life) {
  G.popups.push({ x, y, text, color: color || '#fff', size: size || 20, t: 0, dur: life || 0.95, vy: -46 });
  if (G.popups.length > 26) G.popups.shift();
}

/* ───────── Buildings & pickups ───────── */
function makeBuilding(x, gapY, gap, pal) {
  return {
    x, w: rand(66, 88), gapY, gap, pal,
    seed: randInt(1, 999999), passed: false, touched: false, minClear: 9999, bonusGiven: false,
  };
}

function calcGapY(prev, gap) {
  const top = gap / 2 + 62;
  const bot = gy - gap / 2 - 46;
  if (bot <= top + 4) return top + (bot - top) / 2;
  return clamp(lerp(prev, rand(top, bot), 0.56), top, bot);
}

function addCoinWave(cx, cy, gap, hasPower) {
  const amp = Math.min(gap / 2 - 38, 46);
  const shape = randInt(0, 2);
  const offs = hasPower ? [-46, 46, 74] : [-42, -15, 12, 39];
  offs.forEach((ox, i) => {
    let oy;
    if (hasPower) oy = (i === 1 ? -1 : 1) * Math.min(amp, 22) * (i === 2 ? 0.4 : 1);
    else if (shape === 0) oy = Math.sin((i + 0.5) * 0.82) * amp;
    else if (shape === 1) oy = (i - 1.5) * amp * 0.42;
    else oy = [0.55, -0.35, -0.35, 0.55][i] * amp;
    oy = clamp(oy, -amp, amp);
    G.coins.push({ x: cx + ox, y: clamp(cy + oy, cy - gap / 2 + 36, cy + gap / 2 - 36), phase: rand(0, TAU), taken: false, value: 1 });
  });
}

function choosePower() {
  const run = G.run;
  const noShield = run && run.shields >= 4;
  const r = Math.random();
  if (noShield) return r < 0.52 ? 'magnet' : 'double';
  return r < 0.36 ? 'shield' : r < 0.68 ? 'magnet' : 'double';
}

function spawnTower(x) {
  const run = G.run;
  const gap = Math.max(182, 238 - G.score * 1.25);
  const gapY = calcGapY(G.lastGapY, gap);
  G.lastGapY = gapY;
  const b = makeBuilding(x, gapY, gap, G.palIdx++ % 3);
  G.buildings.push(b);
  let power = null;
  if (run) {
    run.powerIn -= 1;
    if (run.powerIn <= 0) {
      run.powerIn = randInt(6, 9);
      power = choosePower();
      G.powerups.push({ x: x + b.w / 2, y: gapY, type: power, phase: rand(0, TAU), taken: false });
      run.nearPower = power;
    }
  }
  addCoinWave(x + b.w / 2, gapY, gap, !!power);
  return b;
}

function recycleAttractBuilding(b) {
  const spacing = rand(320, 385);
  let rightMost = -Infinity;
  for (const o of G.buildings) if (o !== b && o.x > rightMost) rightMost = o.x;
  const x = Math.max(W + 80, rightMost + spacing);
  const gap = rand(214, 252);
  const gapY = calcGapY(b.gapY, gap);
  const nb = makeBuilding(x, gapY, gap, Math.floor(rand(0, 3)));
  nb.attract = true;
  // swap contents in place
  Object.assign(b, nb);
  addCoinWave(b.x + b.w / 2, b.gapY, b.gap, false);
}

/* ───────── Menu attract scene ───────── */
let attractSpot = null;
function computeAttractSpot() {
  let x = planeXTarget();
  try {
    const cr = dom.canvas.getBoundingClientRect();
    const pr = dom.btnPlay.getBoundingClientRect();
    const sx = W / Math.max(1, cr.width);
    const playLeft = (pr.left - cr.left) * sx;
    // Park the attract plane in the open sky to the left of the PLAY button,
    // or (on narrow phones where the buttons span the screen) low over the street.
    if (playLeft > 150) x = playLeft - 64;
    else x = clamp(W * 0.19, 58, 124);
  } catch (e) { /* keep default */ }
  attractSpot = { x, y: clamp(H * 0.47, 120, gy - 110) };
  return attractSpot;
}

function startAttract() {
  G.mode = 'menu';
  G.scroll = 0;
  G.speed = 68;
  G.score = 0;
  G.run = null;
  G.buildings = [];
  G.coins = [];
  G.powerups = [];
  G.particles = [];
  G.popups = [];
  G.rings = [];
  G.shake = 0;
  G.flash = 0;
  G.plane.dead = false;
  G.plane.vy = 0;
  G.plane.angle = -0.05;
  attractSpot = null;
  const spot0 = computeAttractSpot();
  G.plane.x = spot0.x;
  G.plane.y = spot0.y;
  G.palIdx = 0;
  const first = G.plane.x + clamp(W * 0.36, 300, 520);
  let x = first;
  let gapY = gy * 0.48;
  let guard = 0;
  do {
    const gap = rand(212, 250);
    gapY = calcGapY(gapY, gap);
    const b = makeBuilding(x, gapY, gap, G.palIdx++ % 3);
    b.attract = true;
    G.buildings.push(b);
    addCoinWave(b.x + b.w / 2, b.gapY, b.gap, false);
    x += rand(330, 390);
    guard++;
  } while (x < W + 480 && guard < 12);
  G.lastGapY = gapY;
  buildAmbient(curTheme(), W, H);
  ambientThemeId = curTheme().id;
  hideHud();
  if (dom.home) dom.home.classList.remove('is-out');
  updateHome();
}

/* ───────── Flight lifecycle ───────── */
function startFlight(autoStart) {
  const ch = curChar();
  G.buildings = [];
  G.coins = [];
  G.powerups = [];
  G.particles = [];
  G.popups = [];
  G.rings = [];
  G.score = 0;
  G.scroll = 0;
  G.speed = BASE_SPEED;
  G.palIdx = 0;
  G.shake = 0;
  G.flash = 0;
  G.deadT = 0;
  G.goShown = false;
  G.bestBefore = save.best;
  G.newBest = false;
  G.run = newRun();
  G.run.startShields = G.run.shields;
  const pl = G.plane;
  pl.x = planeXTarget();
  pl.y = H * 0.44;
  pl.vy = 0;
  pl.angle = -0.04;
  pl.flapT = 0;
  pl.dead = false;
  G.lastGapY = clamp(H * 0.46, 150, gy - 150);
  const firstX = Math.min(W + 40, pl.x + clamp(W * 0.42, 330, 560));
  spawnTower(firstX);
  G.run.nextSpawnIn = Math.max(0, 352 - (W + 46 - firstX));
  G.mode = 'ready';
  dom.home.classList.add('is-out');
  hideAllModals();
  showHud();
  dom.readyHint.classList.remove('is-off');
  dom.hudPause.style.visibility = 'hidden';
  syncHud();
  buildAmbient(curTheme(), W, H);
  ambientThemeId = curTheme().id;
  Sound.start();
  if (autoStart) beginPlayNow();
}

function beginPlayNow() {
  if (G.mode !== 'ready') return;
  G.mode = 'playing';
  dom.readyHint.classList.add('is-off');
  dom.hudPause.style.visibility = 'visible';
  G.run.time = 0;
  doFlap();
}

function doFlap() {
  if (G.mode !== 'playing' && G.mode !== 'ready') return;
  const ch = curChar();
  G.plane.vy = -FLAP_V * ch.flap;
  G.plane.flapT = 1;
  G.plane.angle = Math.min(G.plane.angle, -0.32);
  Sound.flap();
  const pl = G.plane;
  for (let i = 0; i < 3; i++) {
    G.particles.push({
      x: pl.x - 24 + rand(-4, 4), y: pl.y + rand(2, 9), vx: rand(-110, -50), vy: rand(-25, 45),
      gravity: -20, drag: 1.8, life: rand(0.25, 0.45), max: 0.45, size: rand(2.5, 5),
      color: 'rgba(255,255,255,.7)', rot: 0, vr: 0, kind: 'puff',
    });
  }
}

function pauseGame() {
  if (G.mode !== 'playing') return;
  G.mode = 'paused';
  fillPause();
  showModal(dom.pauseModal);
  Sound.ui();
}

function resumeGame() {
  if (G.mode !== 'paused') return;
  dom.pauseModal.classList.add('is-hidden');
  G.mode = 'playing';
  dom.readyHint.classList.add('is-off');
  dom.hudPause.style.visibility = 'visible';
  Sound.ui();
}

function quitToHome(bank) {
  if (bank !== false && G.run && !G.run.banked && G.run.coins > 0) {
    const c = G.run.coins;
    bankRun();
    startAttract();
    updateHome();
    toast(`Flight banked · +${fmtNum(c)} coins`, 'i-coin', 'good');
    return;
  }
  if (G.run && !G.run.banked && bank !== false) bankRun();
  startAttract();
  updateHome();
}

function restartFlight() {
  if (G.run && !G.run.banked && G.run.coins > 0) {
    const c = G.run.coins;
    bankRun();
    startFlight(true);
    toast(`Flight banked · +${fmtNum(c)} coins`, 'i-coin', 'good');
  } else {
    if (G.run && !G.run.banked) bankRun();
    startFlight(true);
  }
}

/* ───────── Coin maths ───────── */
function coinMultiplier() {
  const ch = curChar();
  return (ch.coinMult || 1) * (1 + 0.1 * (save.upgrades.mint || 0));
}
function doubleActive() {
  const run = G.run; if (!run) return false;
  const ch = curChar();
  return run.doubleT > 0 || run.feverT > 0 || (ch.afterburner && run.time < ch.afterburner);
}
function doubleRemaining() {
  const run = G.run; if (!run) return 0;
  const ch = curChar();
  const ab = ch.afterburner ? Math.max(0, ch.afterburner - run.time) : 0;
  return Math.max(run.doubleT, ab);
}

function addCoins(base, kind, x, y, popColor, popSize) {
  const run = G.run; if (!run) return 0;
  let mult = coinMultiplier();
  if (kind === 'pick' && doubleActive()) mult *= 2;
  let val = Math.max(1, Math.round(base * mult));
  run.coins += val;
  run.breakdown[kind] = (run.breakdown[kind] || 0) + val;
  if (x != null) addPopup(x, y != null ? y : 0, `+${val}`, popColor || '#fff2a8', popSize || 17, 0.8);
  syncHudCoins();
  return val;
}

function refreshChips() {
  const run = G.run; if (!run) return;
  const set = (el, on, txtEl, txt) => {
    el.classList.toggle('is-off', !on);
    if (on && txtEl) txtEl.textContent = txt;
  };
  set(dom.chipShield, run.shields > 0, dom.shieldText, `SHIELD ×${run.shields}`);
  set(dom.chipRevive, run.revives > 0, dom.reviveText, `REVIVE ×${run.revives}`);
  set(dom.chipCombo, run.combo > 1, dom.comboText, `COMBO ×${run.combo}`);
  dom.chipCombo.classList.toggle('is-hot', run.combo >= 4);
  const fvOn = run.feverT > 0 || run.fever > 0;
  dom.chipFever.classList.toggle('is-off', !fvOn);
  if (fvOn) {
    dom.feverText.textContent = run.feverT > 0 ? 'FEVER ×2' : `FEVER ${Math.floor(run.fever)}%`;
    dom.feverBar.style.width = `${clamp(run.feverT > 0 ? run.feverT / 6 : run.fever / 100, 0, 1) * 100}%`;
  }
  const dbl = run.doubleT > 0 || (curChar().afterburner && run.time < curChar().afterburner);
  dom.chipDouble.classList.toggle('is-off', !dbl);
  if (dbl) {
    const max = run.doubleT > 0 ? 8 : 6;
    dom.doubleBar.style.width = `${clamp((run.doubleT > 0 ? run.doubleT : curChar().afterburner - run.time) / max, 0, 1) * 100}%`;
    dom.chipDoubleText.textContent = run.doubleT > 0 ? '×2 COINS' : 'AFTERBURNER ×2';
  }
  const mag = run.magnetT > 0;
  dom.chipMagnet.classList.toggle('is-off', !mag);
  if (mag) dom.magnetBar.style.width = `${clamp(run.magnetT / 7, 0, 1) * 100}%`;
}

function syncHudCoins() {
  if (!G.run) return;
  const s = String(fmtNum(G.run.coins));
  if (dom.hudCoins.textContent !== s) {
    dom.hudCoins.textContent = s;
    dom.hudCoinPill.classList.remove('bump'); void dom.hudCoinPill.offsetWidth;
    dom.hudCoinPill.classList.add('bump');
  }
}

function syncHud() {
  dom.hudScore.textContent = String(G.score);
  dom.hudCoins.textContent = fmtNum(G.run ? G.run.coins : 0);
  refreshChips();
}

function toastScorePop() {
  dom.hudScore.parentElement.classList.remove('pop');
  void dom.hudScore.offsetWidth;
  dom.hudScore.parentElement.classList.add('pop');
}

/* ───────── Pickups ───────── */
function gainFever(f) {
  const run = G.run; if (!run || run.feverT > 0) return;
  run.fever = clamp(run.fever + f, 0, 100);
  if (run.fever >= 100) {
    run.feverT = 6; run.invulnT = Math.max(run.invulnT, 6);
    G.flash = 0.5; G.flashColor = '255,190,60';
    addPopup(G.plane.x + 10, G.plane.y - 52, 'FEVER TIME!', '#ffb347', 34, 1.25);
    missionAdd('fever', 1);
    spawnRing(G.plane.x, G.plane.y, '#ffb347', 120, 0.6, 8);
    spawnBurst(G.plane.x, G.plane.y, 30, ['#ffb347', '#ff3d77', '#ffe27a', '#ffffff'], 120, 420, { gravity: 80, life: [0.4, 0.9], size: [2, 6] });
    Sound.milestone();
  }
  refreshChips();
}
function collectBonus() {
  const run = G.run, bp = run && run.bonus; if (!bp) return;
  run.bonus = null; run.bonusIn = randInt(30, 48);
  const v = addCoins(50, 'bonus', bp.x, bp.y - 24, '#ffe27a', 30);
  addPopup(bp.x, bp.y - 54, `JACKPOT +${v}!`, '#ffe27a', 28, 1.3);
  spawnRing(bp.x, bp.y, '#ffe27a', 110, 0.55, 8);
  spawnBurst(bp.x, bp.y, 26, ['#ffe27a', '#ffffff', '#ffb81f'], 100, 380, { gravity: 120, life: [0.4, 0.85], size: [2, 6] });
  Sound.milestone();
  missionAdd('bonus', 1);
  gainFever(25);
}
function drawBonusPlane() {
  const run = G.run, bp = run && run.bonus; if (!bp || G.mode !== 'playing') return;
  const flap = Math.sin(bp.t * 14) * 0.5;
  ctx.save(); ctx.translate(bp.x, bp.y);
  glow(ctx, 0, 0, 58, 'rgba(255,210,60,.55)', 'rgba(255,210,60,0)');
  ctx.fillStyle = '#ffd83d';
  for (const s of [-1, 1]) { ctx.save(); ctx.rotate(s * flap); ctx.beginPath(); ctx.ellipse(s * 26, -6, 24, 9, s * -0.35, 0, TAU); ctx.fill(); ctx.restore(); }
  const sq = Math.abs(Math.cos(bp.t * 3)) * 0.75 + 0.25;
  ctx.scale(sq, 1);
  ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#c47f00'; ctx.stroke();
  ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b56c00'; starPath(ctx, 0, 0, 5, 8, 3.4); ctx.fill();
  ctx.restore();
}
function pickupCoin(coin) {
  coin.taken = true;
  const run = G.run;
  run.pickups += 1;
  missionAdd('coins', 1);
  gainFever(4);
  run.streak = run.comboT > 0 ? run.streak + 1 : 1;
  run.comboT = COMBO_WINDOW;
  const raised = Math.min(5, 1 + Math.floor(run.streak / 4));
  const up = raised > run.combo;
  run.combo = raised;
  const ch = curChar();
  let base = 1;
  let phantom = false;
  if (ch.phantomDouble && Math.random() < ch.phantomDouble) { base *= 2; phantom = true; }
  const val = addCoins(base, 'pick', coin.x, coin.y - 12, phantom ? '#f0b6ff' : '#ffe27a', phantom ? 21 : 17);
  Sound.coin(run.combo);
  spawnBurst(coin.x, coin.y, phantom ? 10 : 6, phantom ? ['#e0a6ff', '#ffe27a', '#fff'] : ['#ffe27a', '#fff4b0', '#ffb81f'], 50, 190, { gravity: 140, life: [0.22, 0.5], size: [1.8, 3.8] });
  spawnRing(coin.x, coin.y, phantom ? '#e0a6ff' : '#ffe27a', 24, 0.32, 3);
  if (phantom) addPopup(coin.x, coin.y - 36, 'DOUBLE!', '#f0b6ff', 15, 0.8);
  if (up) {
    addPopup(G.plane.x + 10, G.plane.y - 48, `COMBO ×${run.combo}!`, '#ffb347', run.combo >= 4 ? 30 : 25, 1.05);
    spawnRing(G.plane.x, G.plane.y, '#ffb347', 62, 0.5, 5);
    dom.chipCombo.classList.remove('bump'); void dom.chipCombo.offsetWidth; dom.chipCombo.classList.add('bump');
  }
  void val;
}

function pickupPowerup(p) {
  p.taken = true;
  missionAdd('power', 1);
  const run = G.run;
  const meta = POWER_META[p.type];
  spawnRing(p.x, p.y, meta.color, 74, 0.55, 6);
  spawnBurst(p.x, p.y, 16, [meta.color, '#ffffff', '#ffe27a'], 80, 300, { gravity: 80, life: [0.35, 0.7], size: [2, 5] });
  if (p.type === 'shield') {
    run.shields = Math.min(5, run.shields + 1);
    addPopup(p.x, p.y - 30, 'SHIELD UP', '#8fe8ff', 22, 1.05);
    Sound.shieldGain();
  } else if (p.type === 'magnet') {
    run.magnetT = 7;
    addPopup(p.x, p.y - 30, 'MAGNET 7s', '#ff9a8f', 22, 1.05);
    Sound.powerup();
  } else {
    run.doubleT = 8;
    addPopup(p.x, p.y - 30, '×2 COINS 8s', '#ffe27a', 22, 1.05);
    Sound.powerup();
  }
  dom.hudCoinPill.classList.remove('bump'); void dom.hudCoinPill.offsetWidth; dom.hudCoinPill.classList.add('bump');
  refreshChips();
}

/* ───────── Collisions ───────── */
function circleRect(cx, cy, r, rx, ry, rw, rh) {
  const nx = clamp(cx, rx, rx + rw), ny = clamp(cy, ry, ry + rh);
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function towerHit(b, r) {
  const gapTop = b.gapY - b.gap / 2, gapBot = b.gapY + b.gap / 2;
  if (circleRect(G.plane.x, G.plane.y, r, b.x - 4, -300, b.w + 8, gapTop + 300)) return true;
  if (circleRect(G.plane.x, G.plane.y, r, b.x - 4, gapBot - 4, b.w + 8, gy - gapBot + 400)) return true;
  return false;
}

function escapeTower(b, r) {
  const gapTop = b.gapY - b.gap / 2, gapBot = b.gapY + b.gap / 2;
  const pl = G.plane;
  if (pl.y < b.gapY) {
    pl.y = Math.min(pl.y, gapTop - r - 3);
    if (pl.vy > -70) pl.vy = -120;
  } else {
    pl.y = Math.max(pl.y, gapBot + r + 3);
    if (pl.vy < 70) pl.vy = 110;
  }
  pl.angle = 0;
}

function absorbHit(b) {
  const run = G.run, pl = G.plane, r = hitRadius();
  run.shields = Math.max(0, run.shields - 1);
  run.invulnT = Math.max(run.invulnT, 1.35);
  run.shieldBreaks += 1;
  if (b) { escapeTower(b, r); b.touched = true; b.bonusGiven = true; }
  else { pl.y = gy - r - 5; pl.vy = -430; }
  G.shake = Math.max(G.shake, 15);
  G.flash = 0.42; G.flashColor = '120,220,255';
  Sound.shieldBreak();
  const label = run.shields > 0 ? `SHIELD BROKEN · ${run.shields} LEFT` : 'SHIELD BROKEN';
  addPopup(pl.x + 12, pl.y - 38, label, '#9feaff', 22, 1.15);
  spawnRing(pl.x, pl.y, '#6ad4ff', 90, 0.5, 7);
  spawnBurst(pl.x, pl.y, 24, ['#8fe8ff', '#ffffff', '#2f9fff', '#bfeaff'], 110, 360, { gravity: 120, life: [0.35, 0.8], size: [2, 6] });
  refreshChips();
}

function tryRevive(b) {
  const run = G.run, pl = G.plane, r = hitRadius();
  if (run.revives <= 0) return false;
  run.revives -= 1;
  run.revivesUsed += 1;
  run.invulnT = 2.4;
  if (b) { b.touched = true; b.bonusGiven = true; }
  pl.y = clamp(b ? (b.gapY + 4) : H * 0.46, 80, gy - 110);
  pl.vy = -330;
  pl.angle = -0.2;
  G.shake = Math.max(G.shake, 13);
  G.flash = 0.5; G.flashColor = '255,225,140';
  addPopup(pl.x + 16, pl.y - 46, 'SECOND WIND!', '#ffe27a', 30, 1.3);
  spawnRing(pl.x, pl.y, '#ffe27a', 120, 0.7, 8);
  spawnRing(pl.x, pl.y, '#ffffff', 70, 0.45, 5);
  spawnBurst(pl.x, pl.y, 28, ['#ffe27a', '#ffffff', '#ffb347', '#ff8a5c'], 120, 380, { gravity: 60, life: [0.4, 0.9], size: [2, 6] });
  Sound.revive();
  refreshChips();
  return true;
}

function crashNow() {
  if (G.mode !== 'playing') return;
  const run = G.run, pl = G.plane;
  G.mode = 'dead';
  G.deadT = 0;
  G.shake = 26;
  G.flash = 0.85; G.flashColor = '255,80,60';
  pl.dead = true;
  pl.vy = Math.min(pl.vy, -180);
  Sound.crash();
  showCrashBanner();
  spawnBurst(pl.x, pl.y, 34, ['#ff5e5b', '#ffb347', '#ffe27a', '#ffffff', '#5b6488'], 120, 520, { gravity: 380, life: [0.45, 1.15], size: [2.5, 7], kind: 'spark', drag: 1.1 });
  spawnBurst(pl.x, pl.y, 16, ['#2b3355', '#4a5578', '#ffe27a'], 90, 330, { gravity: 700, life: [0.5, 1.0], size: [3, 6], kind: 'debris', drag: 0.6 });
  spawnRing(pl.x, pl.y, '#ff6b5e', 120, 0.55, 9);
  spawnRing(pl.x, pl.y, '#ffe27a', 70, 0.38, 5);
  addPopup(pl.x, pl.y - 44, 'CRASH!', '#ff8a7a', 34, 1.2);
  if (run) { run.combo = 1; run.comboT = 0; refreshChips(); }
  bankRun();
  dom.readyHint.classList.add('is-off');
}

function bankRun() {
  const run = G.run;
  if (!run || run.banked) return;
  run.banked = true;
  save.coins += run.coins;
  save.totalCoins += run.coins;
  save.runs += 1;
  save.totalTowers += G.score;
  G.newBest = G.score > G.bestBefore;
  if (G.score > save.best) save.best = G.score;
  if (G.score > 0) { save.scores = (Array.isArray(save.scores) ? save.scores : []); save.scores.push(G.score); save.scores.sort((a, b) => b - a); save.scores = save.scores.slice(0, 10); lbSubmit(G.score); }
  writeSave();
  updateHome();
  refreshShopBadges();
}

/* ───────── HUD / banner helpers ───────── */
function showHud() {
  dom.hud.classList.remove('is-hidden', 'is-out');
  dom.hud.setAttribute('aria-hidden', 'false');
}
function hideHud() {
  dom.hud.classList.add('is-hidden');
  dom.hud.setAttribute('aria-hidden', 'true');
}
function showCrashBanner() {
  const el = dom.crashBanner;
  el.classList.remove('is-on');
  void el.offsetWidth;
  el.classList.add('is-on');
}

/* ───────── Death → modal ───────── */
function showGameOver() {
  if (G.goShown) return;
  G.goShown = true;
  G.mode = 'gameover';
  hideHud();
  fillGameOver();
  showModal(dom.gameoverModal);
  if (G.newBest) {
    Sound.best();
    dom.bestBadge.classList.remove('bump'); void dom.bestBadge.offsetWidth; dom.bestBadge.classList.add('bump');
  }
  updateHome();
}

/* ───────── Update ───────── */
function autopilotThink() {
  const pl = G.plane;
  let target = null;
  let bestDx = Infinity;
  for (const b of G.buildings) {
    const dx = (b.x + b.w * 0.5) - pl.x;
    if (dx > -b.w * 0.5 - 12 && dx < bestDx) { bestDx = dx; target = b; }
  }
  // A flap lifts roughly 84px before gravity wins, so we flap when the plane
  // sinks past a per-tower "flap line" chosen so the whole bounce stays inside the gap.
  let flapTy;
  if (target) {
    const half = target.gap / 2;
    const lo = target.gapY - half + 108;
    const hi = target.gapY + half - 28;
    flapTy = clamp(target.gapY + clamp(target.gap * 0.16, 18, 38), lo, hi);
  } else {
    flapTy = clamp(H * 0.46 + 28, 110, gy - 110);
  }
  if (pl.y > flapTy && pl.vy > -30) doFlap();
  // ground rescue
  if (pl.y > gy - 100 && pl.vy > -30) doFlap();
}

function updateAttract(dt) {
  const sp = 66;
  G.scroll += sp * dt;
  const pl = G.plane;
  const spot = attractSpot || computeAttractSpot();
  pl.x = spot.x;
  for (const b of G.buildings) {
    b.x -= sp * dt;
    if (b.x + b.w < -90) recycleAttractBuilding(b);
  }
  // Glide toward the gap of the nearest tower ahead so the menu plane weaves the skyline.
  let target = null;
  for (const b of G.buildings) {
    if (b.x + b.w > pl.x - 24 && (!target || b.x < target.x)) target = b;
  }
  const ty = target ? clamp(target.gapY, 96, gy - 96) : clamp(H * 0.47, 120, gy - 110);
  const prevY = pl.y;
  pl.y += (ty - pl.y) * Math.min(1, dt * 2.6);
  const vy = dt > 0 ? (pl.y - prevY) / dt : 0;
  pl.angle = clamp(vy / 640, -0.34, 0.42) + Math.sin(gameTime * 2.1) * 0.025;
  pl.flapT = 0;
  for (const c of G.coins) c.x -= sp * dt;
  G.coins = G.coins.filter((c) => c.x > -40);
  // ambient trail sparkle
  if (Math.random() < dt * 3) {
    G.particles.push({ x: pl.x - 26, y: pl.y + 2, vx: -60, vy: rand(-8, 8), gravity: 0, drag: 1.2, life: 0.6, max: 0.6, size: rand(1.5, 3), color: 'rgba(255,255,255,.5)', rot: 0, vr: 0, kind: 'puff' });
  }
}

function updateReady(dt) {
  const pl = G.plane;
  const ch = curChar();
  pl.x = planeXTarget();
  pl.y = H * 0.44 + Math.sin(gameTime * 2.1) * 11;
  pl.angle = -0.04 + Math.sin(gameTime * 2.1 + 0.9) * 0.035;
  pl.flapT = 0;
  void ch;
  if (autopilotOn) beginPlayNow();
}

function updatePlaying(dt) {
  const run = G.run, pl = G.plane, ch = curChar();
  if (!run) return;
  if (autopilotOn) autopilotThink();
  run.time += dt;
  G.speed = BASE_SPEED + Math.min(120, G.score * 3.2);
  G.scroll += G.speed * dt;

  // timers
  if (run.doubleT > 0) run.doubleT = Math.max(0, run.doubleT - dt);
  if (run.magnetT > 0) run.magnetT = Math.max(0, run.magnetT - dt);
  if (run.invulnT > 0) run.invulnT = Math.max(0, run.invulnT - dt);
  if (run.feverT > 0) {
    run.feverT = Math.max(0, run.feverT - dt);
    if (run.feverT <= 0) { run.fever = 0; addPopup(pl.x + 8, pl.y - 40, 'FEVER OVER', '#c9d2ff', 17, 0.9); }
    else if (Math.random() < dt * 28) {
      G.particles.push({ x: pl.x - 26, y: pl.y + rand(-6, 6), vx: rand(-190, -90), vy: rand(-40, 40), gravity: 0, drag: 1.2, life: rand(0.3, 0.55), max: 0.55, size: rand(2.5, 5), color: pick(['#ffb347', '#ff3d77', '#ffe27a', '#7cd8ff']), rot: 0, vr: 0, kind: 'puff' });
    }
  }
  if (!run.bonus) {
    run.bonusIn -= dt;
    if (run.bonusIn <= 0) { run.bonus = { x: W + 50, y: clamp(rand(110, gy - 90), 90, gy - 70), t: 0 }; addPopup(Math.max(70, W - 90), 64, 'GOLDEN PLANE! Tap it!', '#ffe27a', 20, 1.4); }
  } else {
    const bp = run.bonus;
    bp.t += dt; bp.x -= (G.speed * 1.3 + 70) * dt; bp.y += Math.sin(bp.t * 3) * 26 * dt;
    if (bp.x < -60) { run.bonus = null; run.bonusIn = randInt(26, 42); }
    else { const dx = bp.x - pl.x, dy = bp.y - pl.y; if (dx * dx + dy * dy < 2704) collectBonus(); }
  }
  if (run.comboT > 0) {
    run.comboT -= dt;
    if (run.comboT <= 0) { run.comboT = 0; run.streak = 0; if (run.combo > 1) { run.combo = 1; addPopup(pl.x + 6, pl.y - 36, 'COMBO ENDED', '#c9d2ff', 15, 0.8); } }
  }

  // plane physics
  pl.vy += GRAVITY * ch.gravity * dt;
  pl.vy = Math.min(pl.vy, 980);
  pl.y += pl.vy * dt;
  pl.x = planeXTarget();
  if (pl.flapT > 0) pl.flapT = Math.max(0, pl.flapT - dt * 7);
  const targetAngle = clamp(Math.atan2(pl.vy, 360), -0.46, 1.12);
  pl.angle += (targetAngle - pl.angle) * Math.min(1, dt * 11);

  // hard limits
  const r = hitRadius();
  if (pl.y < r + 4) { pl.y = r + 4; if (pl.vy < 0) pl.vy = 0; }

  // spawn towers
  const spacing = Math.max(312, 354 - G.score * 0.75);
  run.nextSpawnIn -= G.speed * dt;
  let guard = 0;
  while (run.nextSpawnIn <= 0 && guard < 3) {
    const ahead = Math.max(0, -run.nextSpawnIn);
    spawnTower(W + 46 + ahead);
    run.nextSpawnIn += spacing;
    guard++;
  }

  // move towers + scoring + collisions
  for (const b of G.buildings) {
    b.x -= G.speed * dt;
    const gapTop = b.gapY - b.gap / 2, gapBot = b.gapY + b.gap / 2;
    // track closest clearance
    if (pl.x + r > b.x - 4 && pl.x - r < b.x + b.w + 4) {
      const clear = Math.min(pl.y - gapTop, gapBot - pl.y);
      if (clear < b.minClear) b.minClear = clear;
    }
    if (!b.touched && towerHit(b, r)) {
      if (run.invulnT > 0) {
        // already ghosting through
      } else if (run.shields > 0) {
        absorbHit(b);
        continue;
      } else if (run.revives > 0) {
        tryRevive(b);
        continue;
      } else {
        crashNow();
        return;
      }
    }
    if (!b.passed && b.x + b.w < pl.x - r) {
      b.passed = true;
      onTowerPassed(b);
      if (G.mode !== 'playing') return;
    }
  }

  // ground
  if (pl.y + r > gy - 3) {
    if (run.invulnT > 0) {
      pl.y = gy - r - 4; if (pl.vy > 0) pl.vy = -pl.vy * 0.35;
    } else if (run.shields > 0) {
      absorbHit(null);
    } else if (run.revives > 0) {
      tryRevive(null);
    } else {
      pl.y = gy - r - 2;
      crashNow();
      return;
    }
  }

  // coins
  const baseMag = (save.upgrades.magnet || 0 ? [0, 55, 95, 140][save.upgrades.magnet] : 0) + (ch.magnet || 0);
  const magnetR = baseMag + (run.magnetT > 0 ? 190 : 0);
  const pickR = r + 13;
  for (const c of G.coins) {
    if (c.taken) continue;
    c.x -= G.speed * dt;
    if (magnetR > 0) {
      const dx = pl.x - c.x, dy = pl.y - c.y;
      const d = Math.hypot(dx, dy);
      if (d < magnetR && d > 0.5) {
        const pull = (run.magnetT > 0 ? 760 : 330) * dt;
        const step = Math.min(d, pull * (0.55 + (1 - d / magnetR) * 0.9));
        c.x += (dx / d) * step; c.y += (dy / d) * step;
      }
    }
    if (!c.taken && Math.abs(c.x - pl.x) < pickR && Math.abs(c.y - pl.y) < pickR) {
      const dx = c.x - pl.x, dy = c.y - pl.y;
      if (dx * dx + dy * dy < pickR * pickR) pickupCoin(c);
    }
  }

  // power-ups
  for (const p of G.powerups) {
    if (p.taken) continue;
    p.x -= G.speed * dt;
    const dx = p.x - pl.x, dy = p.y - pl.y;
    const rr2 = r + 21;
    if (dx * dx + dy * dy < rr2 * rr2) pickupPowerup(p);
  }

  // clean up
  if (G.buildings.length && G.buildings[0].x + G.buildings[0].w < -110) G.buildings = G.buildings.filter((b) => b.x + b.w > -110);
  G.coins = G.coins.filter((c) => !c.taken && c.x > -50);
  G.powerups = G.powerups.filter((p) => !p.taken && p.x > -60);

  refreshChips();
}

function onTowerPassed(b) {
  const run = G.run, pl = G.plane, ch = curChar();
  G.score += 1;
  run.towers += 1;
  missionAdd('towers', 1);
  missionAdd('score', G.score);
  if (ch.novaBonus && G.score % 15 === 0) { addPopup(pl.x + 20, pl.y - 64, 'SUPERNOVA!', '#e9b8ff', 26, 1.15); gainFever(100); }
  dom.hudScore.textContent = String(G.score);
  toastScorePop();
  const cx = Math.max(pl.x + 34, b.x + b.w / 2);
  addCoins(1, 'tower', clamp(cx, 40, W - 30), b.gapY - 6, '#fff6d6', 17);

  // close call
  if (!b.touched && b.minClear < 22 && b.minClear > -20) {
    run.closeCalls += 1;
    missionAdd('close', 1);
    gainFever(12);
    const v = addCoins(2, 'bonus', pl.x + 34, pl.y - 34, '#ffb36b', 21);
    addPopup(pl.x + 34, pl.y - 58, `CLOSE CALL +${v}`, '#ffb36b', 18, 1.05);
    Sound.closeCall();
  }

  // milestone every 10
  if (G.score % 10 === 0) {
    run.milestones += 1;
    const v = addCoins(10, 'bonus', null);
    addPopup(W * 0.5, H * 0.3, `${G.score} TOWERS! +${v}`, '#ffe27a', clamp(W * 0.05, 26, 38), 1.35);
    addPopup(W * 0.5, H * 0.3 + 38, 'MILESTONE BONUS', '#ffffff', 15, 1.3);
    Sound.milestone();
    spawnRing(pl.x, pl.y, '#ffe27a', 96, 0.65, 6);
  }

  // Blaze hot streak
  if (ch.blazeBonus && G.score % 10 === 0) {
    const v = addCoins(20, 'bonus', pl.x + 30, pl.y - 6, '#ffb347', 22);
    addPopup(pl.x + 30, pl.y - 76, `HOT STREAK +${v}`, '#ff8a4c', 19, 1.1);
    Sound.powerup();
  }
}

function updateDead(dt) {
  G.deadT += dt;
  const pl = G.plane;
  if (pl.dead) {
    pl.vy += 1500 * dt;
    pl.y += pl.vy * dt;
    pl.angle += dt * 5.2;
    if (pl.y > gy - 10) { pl.y = gy - 10; pl.vy = 0; pl.angle = Math.min(pl.angle, 1.5); }
    if (Math.random() < dt * 26 && Math.abs(pl.vy) > 60) {
      G.particles.push({ x: pl.x + rand(-10, 10), y: pl.y + rand(-8, 8), vx: rand(-40, 20), vy: rand(-60, -10), gravity: -30, drag: 1.5, life: rand(0.3, 0.6), max: 0.6, size: rand(3, 7), color: pick(['rgba(70,76,105,.7)', 'rgba(255,140,90,.6)', 'rgba(40,44,70,.6)']), rot: 0, vr: 0, kind: 'puff' });
    }
  }
  if (G.deadT > 1.35) showGameOver();
}

function updateParticles(dt) {
  for (const p of G.particles) {
    p.life -= dt;
    p.vy += (p.gravity || 0) * dt;
    p.vx *= Math.max(0, 1 - (p.drag || 0) * dt);
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.rot += (p.vr || 0) * dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const r of G.rings) r.t += dt;
  G.rings = G.rings.filter((r) => r.t < r.dur);
  for (const p of G.popups) { p.t += dt; p.y += p.vy * dt; p.vy *= Math.max(0, 1 - 1.9 * dt); }
  G.popups = G.popups.filter((p) => p.t < p.dur);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 46);
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.4);
}

function update(dt) {
  gameTime += dt;
  G.time = gameTime;
  updateAmbient(curTheme(), dt, W, H);
  switch (G.mode) {
    case 'menu': updateAttract(dt); break;
    case 'ready': updateReady(dt); break;
    case 'playing': updatePlaying(dt); break;
    case 'dead': updateDead(dt); break;
    case 'paused': case 'gameover': break;
    default: break;
  }
  if (G.mode !== 'paused') updateParticles(dt);
}

/* ───────── Render helpers ───────── */
function drawSpeedLines(c) {
  if (G.mode !== 'playing' && G.mode !== 'dead') return;
  if (G.speed < 238) return;
  const n = Math.min(16, Math.floor((G.speed - 228) / 5));
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = wrap(i * 211 + 40 - G.scroll * 2.1, W + 260) - 130;
    const y = 30 + hash2(i, 11) * (gy - 60);
    const len = 28 + hash2(i, 5) * 70;
    c.strokeStyle = `rgba(255,255,255,${0.08 + hash2(i, 2) * 0.12})`;
    c.lineWidth = 1.5 + hash2(i, 8) * 1.6;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke();
  }
  c.restore();
}

function drawShieldAura(c, x, y, t, run) {
  const hasShield = run && run.shields > 0;
  const invuln = run && run.invulnT > 0;
  if (!hasShield && !invuln) return;
  c.save();
  c.translate(x, y);
  if (hasShield) {
    const r = 31 + Math.sin(t * 4.2) * 1.6;
    c.save();
    c.globalCompositeOperation = 'lighter';
    glow(c, 0, 0, r + 12, 'rgba(80,190,255,.28)', 'rgba(80,190,255,0)');
    c.restore();
    // bubble
    const g = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r);
    g.addColorStop(0, 'rgba(120,220,255,0.02)');
    g.addColorStop(0.75, 'rgba(120,220,255,0.13)');
    g.addColorStop(1, 'rgba(190,245,255,0.34)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.lineWidth = 2.6; c.strokeStyle = 'rgba(170,238,255,.88)';
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
    // rotating arcs
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = t * 1.6 + i * (TAU / 3);
      c.beginPath(); c.arc(0, 0, r + 3.5, a, a + 0.62); c.stroke();
    }
    // extra ring when 2+ shields
    if (run.shields > 1) {
      c.strokeStyle = 'rgba(255,226,122,.65)'; c.lineWidth = 1.8;
      c.setLineDash([4, 6]); c.lineDashOffset = -t * 20;
      c.beginPath(); c.arc(0, 0, r + 8.5, 0, TAU); c.stroke();
      c.setLineDash([]);
    }
    // little glints
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 2; i++) {
      const a = -0.8 + i * 2.3 + Math.sin(t * 1.3 + i) * 0.3;
      const sx = Math.cos(a) * r, sy = Math.sin(a) * r;
      c.globalAlpha = 0.7 + 0.3 * Math.sin(t * 6 + i);
      starPath(c, sx, sy, 4, 4.6, 1.6); c.fill();
    }
    c.globalAlpha = 1;
  }
  if (invuln && !hasShield) {
    // post-revive halo
    c.strokeStyle = `rgba(255,226,122,${0.35 + 0.25 * Math.sin(t * 14)})`;
    c.lineWidth = 2.2; c.setLineDash([5, 7]); c.lineDashOffset = -t * 40;
    c.beginPath(); c.arc(0, 0, 29 + Math.sin(t * 8) * 2, 0, TAU); c.stroke();
    c.setLineDash([]);
  }
  c.restore();
}

function drawPlaneAndAura(c) {
  const pl = G.plane, ch = curChar();
  const run = G.run;
  if (G.mode === 'gameover') return;
  let alpha = 1;
  if (run && run.invulnT > 0 && G.mode === 'playing') {
    alpha = run.shields > 0 ? 0.86 : 0.56 + 0.4 * Math.abs(Math.sin(gameTime * 24));
  }
  if (G.mode === 'ready') alpha = 1;
  // magnet pull aura / beams
  const baseMag = (save.upgrades.magnet ? [0, 55, 95, 140][save.upgrades.magnet] : 0) + (ch.magnet || 0);
  if (G.mode === 'playing' && run && (run.magnetT > 0 || baseMag > 0)) {
    c.save();
    c.translate(pl.x, pl.y);
    const burst = run.magnetT > 0;
    const maxR = baseMag + (burst ? 190 : 0);
    c.globalAlpha = burst ? 0.5 : 0.2;
    c.strokeStyle = burst ? '#ffb1a8' : 'rgba(180,220,255,.9)';
    c.lineWidth = burst ? 2.4 : 1.4;
    c.setLineDash([6, 12]); c.lineDashOffset = gameTime * 46;
    c.beginPath(); c.arc(0, 0, 34 + Math.sin(gameTime * 5) * 4 + (burst ? 10 : 0), 0, TAU); c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 1;
    c.restore();
    if (burst) {
      // little lines from plane toward magnetised coins
      c.save();
      c.strokeStyle = 'rgba(255,170,150,.35)'; c.lineWidth = 1.5; c.lineCap = 'round';
      for (const coin of G.coins) {
        if (coin.taken) continue;
        const dx = coin.x - pl.x, dy = coin.y - pl.y, d = Math.hypot(dx, dy);
        if (d < maxR && d > 22) {
          const nx = coin.x - (dx / d) * 14, ny = coin.y - (dy / d) * 14;
          c.beginPath(); c.moveTo(pl.x + (dx / d) * 22, pl.y + (dy / d) * 22); c.lineTo(nx, ny); c.stroke();
        }
      }
      c.restore();
    }
  }
  drawShieldAura(c, pl.x, pl.y, gameTime, G.mode === 'playing' ? run : null);
  // thruster sparkles when afterburner
  if (G.mode === 'playing' && ch.id === 'jet') {
    // decorative engine glow
  }
  // draw plane
  const speedFactor = G.mode === 'playing' ? clamp((G.speed - BASE_SPEED) / 120, 0, 1) : 0;
  drawPlane(c, ch.id, pl.x, pl.y, pl.angle, gameTime, {
    alpha,
    scale: 1.0,
    thrust: G.mode === 'playing' || G.mode === 'ready' || G.mode === 'dead',
  });
  // flame boost particles for blaze/jet at high speed
  if (G.mode === 'playing' && speedFactor > 0.55 && Math.random() < 0.3 && (ch.id === 'jet' || ch.id === 'blaze')) {
    G.particles.push({ x: pl.x - 32, y: pl.y + 3 + rand(-4, 4), vx: rand(-160, -80) - G.speed * 0.3, vy: rand(-20, 20), gravity: 0, drag: 1.4, life: 0.32, max: 0.32, size: rand(2, 4), color: ch.id === 'blaze' ? 'rgba(255,160,60,.8)' : 'rgba(255,220,150,.75)', rot: 0, vr: 0, kind: 'puff' });
  }
}

function drawParticles(c) {
  for (const p of G.particles) {
    const k = clamp(p.life / p.max, 0, 1);
    c.save();
    c.globalAlpha = p.kind === 'puff' ? k * 0.85 : Math.min(1, k * 1.5);
    c.fillStyle = p.color;
    if (p.kind === 'spark') {
      c.translate(p.x, p.y); c.rotate(Math.atan2(p.vy, p.vx));
      const len = p.size * (1.3 + k * 2.4);
      rr(c, -len, -p.size * 0.34, len * 2, p.size * 0.68, p.size * 0.34); c.fill();
    } else if (p.kind === 'debris') {
      c.translate(p.x, p.y); c.rotate(p.rot);
      rr(c, -p.size, -p.size * 0.55, p.size * 2, p.size * 1.1, 1.5); c.fill();
    } else if (p.kind === 'puff') {
      c.beginPath(); c.arc(p.x, p.y, p.size * (1.5 - k * 0.5), 0, TAU); c.fill();
    } else {
      c.translate(p.x, p.y); c.rotate(p.rot);
      c.beginPath(); c.arc(0, 0, p.size * (0.4 + k * 0.6), 0, TAU); c.fill();
    }
    c.restore();
  }
}

function drawRings(c) {
  for (const r of G.rings) {
    const k = clamp(r.t / r.dur, 0, 1);
    const ease = 1 - Math.pow(1 - k, 3);
    c.save();
    c.globalAlpha = (1 - k) * 0.9;
    c.strokeStyle = r.color; c.lineWidth = r.w * (1 - k * 0.6);
    c.beginPath(); c.arc(r.x, r.y, Math.max(1, r.maxR * ease), 0, TAU); c.stroke();
    c.restore();
  }
}

function drawPopups(c) {
  for (const p of G.popups) {
    const k = clamp(p.t / p.dur, 0, 1);
    const inK = clamp(p.t / 0.14, 0, 1);
    const pop = 1 + 0.28 * Math.sin(Math.min(1, inK) * PI);
    const alpha = k > 0.72 ? 1 - (k - 0.72) / 0.28 : 1;
    const size = p.size * (0.7 + 0.3 * inK) * pop;
    c.save();
    c.globalAlpha = clamp(alpha, 0, 1);
    c.translate(clamp(p.x, 60, W - 60), clamp(p.y, 30, gy + 20));
    c.scale(size / 20, size / 20);
    c.font = "400 20px 'Lilita One', 'Trebuchet MS', sans-serif";
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 5.5; c.strokeStyle = 'rgba(15,20,45,.9)';
    c.strokeText(p.text, 0, 0);
    c.fillStyle = p.color;
    c.fillText(p.text, 0, 0);
    c.restore();
  }
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const th = curTheme();
  const cache = getSceneCache('main', th, W, H);
  ctx.save();
  if (G.shake > 0.2) {
    ctx.translate((Math.random() * 2 - 1) * G.shake, (Math.random() * 2 - 1) * G.shake);
  }
  drawBackdrop(ctx, W, H, gy, th, G.scroll, gameTime, cache);
  drawAmbient(ctx, th, gameTime, W, H);
  drawSpeedLines(ctx);
  drawBuildings(ctx, th, G.buildings, W, H, gy, gameTime);
  drawCoins(ctx, G.coins, gameTime);
  drawPowerups(ctx, G.powerups, gameTime);
  drawBonusPlane();
  drawParticles(ctx);
  drawPlaneAndAura(ctx);
  ctx.restore();
  drawRings(ctx);
  drawPopups(ctx);
  if (G.flash > 0.005) {
    ctx.fillStyle = `rgba(${G.flashColor},${Math.min(0.6, G.flash * 0.55)})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (dom.shopModal && !dom.shopModal.classList.contains('is-hidden')) drawShopPreview();
}

/* ───────── Main loop ───────── */
let _lastFrame = 0;
function frame(now) {
  if (!_lastFrame) _lastFrame = now;
  let dt = (now - _lastFrame) / 1000;
  _lastFrame = now;
  if (!(dt > 0)) dt = 0.016;
  dt = Math.min(dt, 0.05);
  update(dt);
  render();
  requestAnimationFrame(frame);
}

/* ───────── Keyboard input ───────── */
function onKeyDown(e) {
  const k = e.code || e.key;
  const anyModal = ['shopModal', 'dailyModal', 'helpModal'];
  const modalOpen = anyModal.some((id) => dom[id] && !dom[id].classList.contains('is-hidden'));
  const gameoverOpen = !dom.gameoverModal.classList.contains('is-hidden');
  const pauseOpen = !dom.pauseModal.classList.contains('is-hidden');
  if (k === 'KeyM') { toggleMute(); e.preventDefault(); return; }
  if (k === 'Space' || k === 'ArrowUp' || k === 'Enter') {
    // let focused buttons handle Enter/Space normally? We handle gameplay globally; modal buttons may be focused.
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (modalOpen) {
      if (k === 'Escape') return;
      if (tag === 'BUTTON' && (k === 'Enter' || k === 'Space')) return; // allow button activation
      return;
    }
    if (k === 'Enter' && (tag === 'BUTTON' || tag === 'A') && !gameoverOpen) return;
    e.preventDefault();
    Sound.unlock();
    if (gameoverOpen) {
      if (k !== 'ArrowUp') { closeGameOverAndRetry(); }
      return;
    }
    if (pauseOpen) {
      resumeGame();
      return;
    }
    if (G.mode === 'menu') {
      if (k === 'Enter') startFlight(false);
      return;
    }
    if (G.mode === 'ready') { beginPlayNow(); return; }
    if (G.mode === 'playing') { if (k !== 'Enter') doFlap(); return; }
    return;
  }
  if (k === 'Escape' || k === 'KeyP') {
    e.preventDefault();
    if (modalOpen) {
      if (dom.shopModal.classList.contains('is-hidden') === false) closeShop();
      else closeSimpleModals();
      return;
    }
    if (gameoverOpen) return;
    if (G.mode === 'playing') pauseGame();
    else if (G.mode === 'paused') resumeGame();
    return;
  }
  if (k === 'KeyR') {
    if (modalOpen || gameoverOpen) return;
    if (G.mode === 'playing' || G.mode === 'paused' || G.mode === 'ready') {
      dom.pauseModal.classList.add('is-hidden');
      restartFlight();
    }
    return;
  }
}

function onPointerDown(e) {
  Sound.unlock();
  if (G.mode === 'ready') { e.preventDefault(); beginPlayNow(); return; }
  if (G.mode === 'playing') {
    if (e.target && e.target.closest && e.target.closest('button')) return;
    e.preventDefault();
    if (G.run && G.run.bonus) {
      try {
        const rect = dom.canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left) * W / Math.max(1, rect.width);
        const my = (e.clientY - rect.top) * H / Math.max(1, rect.height);
        const dx = mx - G.run.bonus.x, dy = my - G.run.bonus.y;
        if (dx * dx + dy * dy < 4900) collectBonus();
      } catch (err) { /* ignore */ }
    }
    doFlap();
  }
}

function closeGameOverAndRetry() {
  if (G.mode !== 'gameover') return;
  dom.gameoverModal.classList.add('is-hidden');
  startFlight(true);
}


/* ───────────────────────── Hangar (shop) ───────────────────────── */
const SHOP = {
  tab: 'characters',
  selChar: 'rusty',
  selTheme: 'dawn',
  selUpgrade: 'magnet',
  t: 0,
  lastTs: 0,
  celebrate: 0,
  flash: 0,
  ctx: 'home',
};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
function svgIco(id, cls) {
  return `<svg class="ico${cls ? ' ' + cls : ''}"><use href="#${id}"></use></svg>`;
}
function coins(n) { return fmtNum(n); }
function charOwned(id) { return id === 'rusty' || save.ownedChars.includes(id); }
function themeOwned(id) { return id === 'dawn' || save.ownedThemes.includes(id); }
function upgradeLevel(id) { return save.upgrades[id] || 0; }

/* Which items are affordable right now? (power the little red dot in the menu) */
function hasAffordableItem() {
  for (const c of CHARS) if (!charOwned(c.id) && save.coins >= c.price) return true;
  for (const t of THEMES) if (!themeOwned(t.id) && save.coins >= t.price) return true;
  for (const id of UPGRADE_ORDER) {
    const u = UPGRADES[id], lvl = upgradeLevel(id);
    if (lvl < u.max && save.coins >= u.costs[lvl]) return true;
  }
  return false;
}
function refreshShopBadges() {
  if (dom.shopDot) dom.shopDot.classList.toggle('is-hidden', !hasAffordableItem());
  if (dom.dailyDot) dom.dailyDot.classList.toggle('is-hidden', !canClaimDaily());
}

function openShop(fromCtx, tab) {
  SHOP.ctx = fromCtx || (G.mode === 'menu' ? 'home' : 'home');
  if (fromCtx === 'gameover') dom.gameoverModal.classList.add('is-hidden');
  else if (fromCtx === 'pause') dom.pauseModal.classList.add('is-hidden');
  SHOP.tab = tab || 'characters';
  SHOP.selChar = save.char;
  SHOP.selTheme = save.theme;
  SHOP.selUpgrade = SHOP.selUpgrade && UPGRADES[SHOP.selUpgrade] ? SHOP.selUpgrade : 'magnet';
  selectedUpgradeMemory = SHOP.selUpgrade;
  showModal(dom.shopModal);
  SHOP.lastTs = 0;
  Sound.ui();
  renderShop();
}
let selectedUpgradeMemory = 'magnet';

function closeShop() {
  const wasOpen = !dom.shopModal.classList.contains('is-hidden');
  if (!wasOpen) return;
  dom.shopModal.classList.add('is-hidden');
  Sound.ui();
  if (SHOP.ctx === 'gameover' && G.mode === 'gameover') {
    fillGameOver();
    dom.gameoverModal.classList.remove('is-hidden');
  } else if (SHOP.ctx === 'pause' && G.mode === 'paused') {
    fillPause();
    dom.pauseModal.classList.remove('is-hidden');
  } else {
    if (G.mode === 'menu') startAttract();
  }
  updateHome();
  refreshShopBadges();
}

function setShopTab(tab) {
  if (tab !== 'characters' && tab !== 'themes' && tab !== 'upgrades') return;
  SHOP.tab = tab;
  if (tab === 'characters' && !SHOP.selChar) SHOP.selChar = save.char;
  renderShop();
}

function updateShopTabs() {
  document.querySelectorAll('.shop-tab').forEach((btn) => {
    const on = btn.dataset.tab === SHOP.tab;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  dom.tabCountChars.textContent = `${save.ownedChars.length}/${CHARS.length}`;
  dom.tabCountThemes.textContent = `${save.ownedThemes.length}/${THEMES.length}`;
  const upSum = UPGRADE_ORDER.reduce((a, id) => a + upgradeLevel(id), 0);
  const upMax = UPGRADE_ORDER.reduce((a, id) => a + UPGRADES[id].max, 0);
  dom.tabCountUpgrades.textContent = `${upSum}/${upMax}`;
  dom.shopCoins.textContent = coins(save.coins);
}

function renderShop() {
  updateShopTabs();
  if (SHOP.tab === 'characters') renderCharactersTab();
  else if (SHOP.tab === 'themes') renderThemesTab();
  else renderUpgradesTab();
}

/* ───────── State helpers for cards ───────── */
function itemState(kind, id) {
  // returns { cls, label, icon }
  if (kind === 'char') {
    if (save.char === id) return { cls: 'equipped', label: 'EQUIPPED', icon: 'i-check' };
    if (charOwned(id)) return { cls: 'owned', label: 'OWNED', icon: 'i-check' };
    return { cls: 'locked', label: save.coins >= CHAR_MAP[id].price ? 'UNLOCK' : 'LOCKED', icon: 'i-shop' };
  }
  if (kind === 'theme') {
    if (save.theme === id) return { cls: 'equipped', label: 'EQUIPPED', icon: 'i-check' };
    if (themeOwned(id)) return { cls: 'owned', label: 'OWNED', icon: 'i-check' };
    return { cls: 'locked', label: save.coins >= THEME_MAP[id].price ? 'UNLOCK' : 'LOCKED', icon: 'i-spark' };
  }
  return null;
}

function priceHtml(price, owned) {
  if (owned) return `<span class="card-price is-free">${price === 0 ? 'FREE' : 'OWNED'}</span>`;
  const poor = save.coins < price;
  return `<span class="card-price ${poor ? 'is-poor' : ''}">${svgIco('i-coin')}${price === 0 ? 'FREE' : fmtNum(price)}</span>`;
}

/* ───────── Tab: pilots ───────── */
function renderCharactersTab() {
  if (!CHAR_MAP[SHOP.selChar]) SHOP.selChar = save.char;
  dom.shopList.innerHTML = CHARS.map((c) => {
    const owned = charOwned(c.id), st = itemState('char', c.id);
    const rar = RARITY[c.rarity];
    return `<button type="button" class="item-card ${SHOP.selChar === c.id ? 'is-selected' : ''}" data-char="${c.id}" aria-pressed="${SHOP.selChar === c.id}">
      <div class="card-top">
        <span class="card-thumb"><canvas data-thumb="${c.id}" width="112" height="112"></canvas></span>
        <span class="card-info">
          <span class="card-name">${esc(c.name)}</span>
          <span class="card-sub"><i class="r-dot" style="--r-fg:${rar.color}"></i>${rar.label}</span>
        </span>
      </div>
      <div class="card-bottom">
        ${priceHtml(c.price, owned)}
        <span class="card-state ${st.cls}">${svgIco(st.icon)}${st.label}</span>
      </div>
    </button>`;
  }).join('');
  // paint thumbnails
  dom.shopList.querySelectorAll('canvas[data-thumb]').forEach((cv) => drawPlaneThumb(cv, cv.dataset.thumb, 56));
  renderCharDetail(CHAR_MAP[SHOP.selChar]);
}

function statRow(label, value) {
  let pips = '';
  for (let i = 0; i < 5; i++) pips += `<i class="${i < value ? 'on' + (i >= 3 && value >= 4 ? ' hot' : '') : ''}"></i>`;
  return `<div class="stat-row"><span>${label}</span><span class="stat-pips">${pips}</span></div>`;
}

function renderCharDetail(c) {
  const owned = charOwned(c.id), equipped = save.char === c.id, afford = save.coins >= c.price;
  const rar = RARITY[c.rarity];
  let actionHtml;
  if (equipped) {
    actionHtml = `<button type="button" class="btn btn-buy btn-equipped" disabled>${svgIco('i-check')}<span>EQUIPPED</span></button>`;
  } else if (owned) {
    actionHtml = `<button type="button" class="btn btn-buy btn-equip" data-action="equip-char">${svgIco('i-plane')}<span>EQUIP PILOT</span></button>`;
  } else {
    actionHtml = `<button type="button" class="btn btn-buy ${afford ? 'btn-primary' : 'btn-poor'}" data-action="buy-char">${svgIco('i-coin')}<span>${afford ? 'BUY' : 'NEED'} · ${fmtNum(c.price)}</span></button>`;
  }
  dom.shopDetail.innerHTML = `
    <div class="detail-top">
      <span class="rarity-tag ${rar.cls}">${rar.label}</span>
      ${owned ? `<span class="detail-owned-tag">${svgIco('i-check')} OWNED</span>` : ''}
    </div>
    <h3 class="detail-name">${esc(c.name)}</h3>
    <p class="detail-desc">${esc(c.desc)}</p>
    <div class="detail-ability">${svgIco('i-spark')}<div><b>${esc(c.ability)}.</b> ${esc(c.abilityDesc)}</div></div>
    <div class="stat-bars">
      ${statRow('SPEED', c.bars[0])}
      ${statRow('LIFT', c.bars[1])}
      ${statRow('AGILITY', c.bars[2])}
      ${statRow('LUCK', c.bars[3])}
    </div>
    ${actionHtml}
    ${!owned && !afford ? `<p class="detail-note need">You need ${fmtNum(c.price - save.coins)} more coins.</p>` : ''}
    ${!owned && afford ? `<p class="detail-note">Buying equips ${esc(c.name)} right away.</p>` : ''}
    ${owned && !equipped ? `<p class="detail-note">Owned pilot — equip anytime for free.</p>` : ''}
  `;
}

/* ───────── Tab: skies ───────── */
function renderThemesTab() {
  if (!THEME_MAP[SHOP.selTheme]) SHOP.selTheme = save.theme;
  dom.shopList.innerHTML = THEMES.map((t) => {
    const owned = themeOwned(t.id), st = itemState('theme', t.id);
    return `<button type="button" class="item-card theme-card ${SHOP.selTheme === t.id ? 'is-selected' : ''}" data-theme="${t.id}" aria-pressed="${SHOP.selTheme === t.id}">
      <canvas class="theme-swatch" data-swatch="${t.id}"></canvas>
      <span class="theme-meta">
        <span class="theme-meta-top">
          <span class="card-name">${esc(t.name)}</span>
          <span class="card-state ${st.cls}">${svgIco(st.icon)}${st.label}</span>
        </span>
        <span class="card-bottom">
          ${priceHtml(t.price, owned)}
          <span class="card-sub"><i class="r-dot" style="--r-fg:${RARITY[t.rarity].color}"></i>${RARITY[t.rarity].label}</span>
        </span>
      </span>
    </button>`;
  }).join('');
  dom.shopList.querySelectorAll('canvas[data-swatch]').forEach((cv) => paintThemeSwatch(cv, THEME_MAP[cv.dataset.swatch]));
  renderThemeDetail(THEME_MAP[SHOP.selTheme]);
}

function paintThemeSwatch(cv, theme) {
  const rect = cv.getBoundingClientRect();
  const w = Math.max(120, Math.round(rect.width || 250));
  const h = Math.round(w * 7.6 / 16);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cache = getSceneCache('swatch', theme, w, h);
  const gyS = h * 0.8;
  drawBackdrop(c, w, h, gyS, theme, 80, gameTime, cache);
  // tiny plane
  const sc = clamp(w / 300, 0.42, 0.75);
  const chId = save.char || 'rusty';
  drawPlane(c, chId, w * 0.26, h * 0.43 + Math.sin(gameTime * 1.6 + w) * 3, -0.05, gameTime, { scale: sc, noShadow: true });
  // subtle inner border highlight
  c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, h - 2);
}

function renderThemeDetail(t) {
  const owned = themeOwned(t.id), equipped = save.theme === t.id, afford = save.coins >= t.price;
  const rar = RARITY[t.rarity];
  let actionHtml;
  if (equipped) {
    actionHtml = `<button type="button" class="btn btn-buy btn-equipped" disabled>${svgIco('i-check')}<span>NOW FLYING HERE</span></button>`;
  } else if (owned) {
    actionHtml = `<button type="button" class="btn btn-buy btn-equip" data-action="equip-theme">${svgIco('i-spark')}<span>EQUIP SKY</span></button>`;
  } else {
    actionHtml = `<button type="button" class="btn btn-buy ${afford ? 'btn-primary' : 'btn-poor'}" data-action="buy-theme">${svgIco('i-coin')}<span>${afford ? 'BUY' : 'NEED'} · ${fmtNum(t.price)}</span></button>`;
  }
  const paletteDots = t.palettes.map((p) => `<i style="display:inline-block;width:16px;height:16px;border-radius:5px;background:${p.body};border:1.5px solid rgba(0,0,0,.12);box-shadow:inset 0 -3px 0 rgba(0,0,0,.15)"></i>`).join('');
  dom.shopDetail.innerHTML = `
    <div class="detail-top">
      <span class="rarity-tag ${rar.cls}">${rar.label}</span>
      ${owned ? `<span class="detail-owned-tag">${svgIco('i-check')} OWNED</span>` : ''}
    </div>
    <h3 class="detail-name">${esc(t.name)}</h3>
    <p class="detail-desc">${esc(t.desc)}</p>
    <div class="detail-ability">${svgIco('i-spark')}<div><b>Full sky makeover.</b> New backdrop, skyline, tower designs, street style, weather and particles.</div></div>
    <div class="fx-legend" style="align-items:center">
      <span><b>Tower palette</b></span>
      <span style="display:inline-flex;gap:4px;vertical-align:middle">${paletteDots}</span>
      <span><b>${esc(t.ambient)}</b> weather</span>
    </div>
    ${actionHtml}
    ${!owned && !afford ? `<p class="detail-note need">You need ${fmtNum(t.price - save.coins)} more coins.</p>` : ''}
    ${!owned && afford ? `<p class="detail-note">Buying takes you there right away.</p>` : ''}
    ${owned && !equipped ? `<p class="detail-note">Owned sky — equip it for free.</p>` : ''}
  `;
}

/* ───────── Tab: upgrades ───────── */
function renderUpgradesTab() {
  dom.shopList.innerHTML = UPGRADE_ORDER.map((id) => {
    const u = UPGRADES[id], lvl = upgradeLevel(id), maxed = lvl >= u.max;
    const cost = maxed ? 0 : u.costs[lvl];
    let pips = '';
    for (let i = 0; i < u.max; i++) pips += `<i class="${i < lvl ? 'on' : ''}"></i>`;
    const stCls = maxed ? 'equipped' : lvl > 0 ? 'owned' : 'locked';
    const stLabel = maxed ? 'MAXED' : lvl > 0 ? 'ACTIVE' : 'NEW';
    return `<button type="button" class="item-card upgrade-card ${SHOP.selUpgrade === id ? 'is-selected' : ''}" data-upgrade="${id}" aria-pressed="${SHOP.selUpgrade === id}">
      <div class="upgrade-top">
        <span class="upgrade-icon ${u.iconCls}">${svgIco(u.icon)}</span>
        <span class="card-info">
          <span class="card-name">${esc(u.name)}</span>
          <span class="card-level">LEVEL ${lvl} / ${u.max}</span>
          <span class="pips">${pips}</span>
        </span>
      </div>
      <div class="card-bottom">
        ${maxed ? `<span class="card-price is-free">${svgIco('i-check')}MAXED</span>` : `<span class="card-price ${save.coins < cost ? 'is-poor' : ''}">${svgIco('i-coin')}${fmtNum(cost)}</span>`}
        <span class="card-state ${stCls}">${stLabel}</span>
      </div>
    </button>`;
  }).join('');
  renderUpgradeDetail(UPGRADES[SHOP.selUpgrade] || UPGRADES.magnet);
}

function renderUpgradeDetail(u) {
  if (!u) u = UPGRADES.magnet;
  const lvl = upgradeLevel(u.id), maxed = lvl >= u.max;
  const cost = maxed ? 0 : u.costs[lvl];
  const afford = save.coins >= cost;
  if (!maxed && SHOP.selUpgrade === u.id) selectedUpgradeMemory = u.id;
  let pips = '';
  for (let i = 0; i < u.max; i++) pips += `<i class="${i < lvl ? 'on' : ''}" style="display:inline-block;width:20px;height:7px;border-radius:99px;margin-right:4px;background:${i < lvl ? '#141a33' : '#e5dbc9'}"></i>`;
  dom.shopDetail.innerHTML = `
    <div class="detail-top">
      <span class="rarity-tag ${RARITY[u.rarity].cls}">${RARITY[u.rarity].label} UPGRADE</span>
      <span class="detail-owned-tag" style="color:#7b6f5c">${svgIco('i-bolt')} LEVEL ${lvl} / ${u.max}</span>
    </div>
    <h3 class="detail-name">${esc(u.name)}</h3>
    <p class="detail-desc">${esc(u.desc)}</p>
    <div class="detail-ability">${svgIco('i-spark')}<div><b>Now:</b> ${esc(u.currentLabel(lvl))}${maxed ? '' : `<br><b>Next level:</b> ${esc(u.nextLabel(lvl))}`}</div></div>
    <div class="fx-legend" style="align-items:center">
      <span><b>Level</b></span>
      <span style="display:inline-flex;align-items:center">${pips}</span>
    </div>
    <p class="detail-desc" style="font-size:.79rem;margin-bottom:11px">${esc(u.fx(lvl))}</p>
    ${maxed
      ? `<button type="button" class="btn btn-buy btn-equipped" disabled>${svgIco('i-check')}<span>FULLY UPGRADED</span></button>`
      : `<button type="button" class="btn btn-buy ${afford ? 'btn-primary' : 'btn-poor'}" data-action="buy-upgrade">${svgIco('i-coin')}<span>${afford ? `UPGRADE TO LV ${lvl + 1}` : 'NEED'} · ${fmtNum(cost)}</span></button>`}
    ${!maxed && !afford ? `<p class="detail-note need">You need ${fmtNum(cost - save.coins)} more coins.</p>` : ''}
    ${!maxed && afford ? `<p class="detail-note">Permanent upgrade — applies to every future flight.</p>` : ''}
    ${maxed ? `<p class="detail-note">Nothing left to upgrade here — you are all set!</p>` : ''}
  `;
}

/* ───────── Shop actions ───────── */
function denyBuy(extra) {
  Sound.deny();
  const btn = dom.shopDetail.querySelector('.btn-buy');
  if (btn) { btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake'); }
  toast(extra || 'Not enough coins for that one yet.', 'i-coin', 'bad');
}

function handleShopAction(action) {
  if (action === 'buy-char') {
    const c = CHAR_MAP[SHOP.selChar];
    if (!c || charOwned(c.id)) return;
    if (save.coins < c.price) { denyBuy(`Need ${fmtNum(c.price - save.coins)} more coins for ${c.name}.`); return; }
    save.coins -= c.price;
    save.ownedChars.push(c.id);
    save.char = c.id;
    Sound.buy();
    SHOP.celebrate = 1.0; SHOP.flash = 1;
    writeSave(); updateHome(); refreshShopBadges();
    toast(`${c.name} joined your hangar and is ready to fly!`, 'i-plane', 'good');
    renderShop();
  } else if (action === 'equip-char') {
    const c = CHAR_MAP[SHOP.selChar];
    if (!c || !charOwned(c.id)) return;
    save.char = c.id;
    Sound.equip(); SHOP.flash = 0.5;
    writeSave(); updateHome(); renderShop();
    toast(`${c.name} is cleared for takeoff.`, 'i-plane', '');
  } else if (action === 'buy-theme') {
    const t = THEME_MAP[SHOP.selTheme];
    if (!t || themeOwned(t.id)) return;
    if (save.coins < t.price) { denyBuy(`Need ${fmtNum(t.price - save.coins)} more coins for ${t.name}.`); return; }
    save.coins -= t.price;
    save.ownedThemes.push(t.id);
    save.theme = t.id;
    Sound.buy();
    SHOP.celebrate = 1.0; SHOP.flash = 1;
    writeSave(); updateHome(); refreshShopBadges();
    toast(`${t.name} unlocked — enjoy the view!`, 'i-spark', 'good');
    renderShop();
  } else if (action === 'equip-theme') {
    const t = THEME_MAP[SHOP.selTheme];
    if (!t || !themeOwned(t.id)) return;
    save.theme = t.id;
    Sound.equip(); SHOP.flash = 0.5;
    writeSave(); updateHome(); renderShop();
    toast(`Now flying in ${t.name}.`, 'i-spark', '');
  } else if (action === 'buy-upgrade') {
    const u = UPGRADES[SHOP.selUpgrade];
    if (!u) return;
    const lvl = upgradeLevel(u.id);
    if (lvl >= u.max) return;
    const cost = u.costs[lvl];
    if (save.coins < cost) { denyBuy(`Need ${fmtNum(cost - save.coins)} more coins for ${u.name}.`); return; }
    save.coins -= cost;
    save.upgrades[u.id] = lvl + 1;
    Sound.buy();
    SHOP.celebrate = 1.0; SHOP.flash = 1;
    writeSave(); updateHome(); refreshShopBadges();
    toast(`${u.name} upgraded to level ${lvl + 1}!`, 'i-bolt', 'good');
    renderShop();
  }
}

function scrollShopTop() {
  // On stacked (phone / narrow) layouts the cards sit below the preview + detail,
  // so after picking something scroll back up to show what was selected.
  try {
    if (window.matchMedia('(max-width: 820px)').matches && dom.shopBody) {
      dom.shopBody.scrollTo({ top: 0, behavior: 'smooth' });
    }
  } catch (e) { if (dom.shopBody) dom.shopBody.scrollTop = 0; }
}

function initShopEvents() {
  document.querySelectorAll('.shop-tab').forEach((btn) => {
    btn.addEventListener('click', () => { Sound.ui(); setShopTab(btn.dataset.tab); scrollShopTop(); });
  });
  dom.shopList.addEventListener('click', (e) => {
    const card = e.target.closest('.item-card');
    if (!card) return;
    Sound.ui();
    if (card.dataset.char) SHOP.selChar = card.dataset.char;
    if (card.dataset.theme) SHOP.selTheme = card.dataset.theme;
    if (card.dataset.upgrade) SHOP.selUpgrade = card.dataset.upgrade;
    renderShop();
    scrollShopTop();
  });
  dom.shopDetail.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    handleShopAction(btn.dataset.action);
  });
  dom.shopClose.addEventListener('click', closeShop);
  dom.shopModal.addEventListener('click', (e) => { if (e.target === dom.shopModal) closeShop(); });
}

/* ───────── Live shop preview (drawn on its own canvas, every frame while open) ───────── */
function previewConfig() {
  if (SHOP.tab === 'characters') {
    return { theme: curTheme(), charId: SHOP.selChar || save.char, fx: null, upgrade: null };
  }
  if (SHOP.tab === 'themes') {
    return { theme: THEME_MAP[SHOP.selTheme] || curTheme(), charId: save.char, fx: null, upgrade: null };
  }
  return { theme: curTheme(), charId: save.char, fx: SHOP.selUpgrade, upgrade: UPGRADES[SHOP.selUpgrade] };
}

function drawShopPreview() {
  const cvs = dom.shopCanvas;
  if (!cvs) return;
  const now = performance.now();
  const dt = SHOP.lastTs ? Math.min(0.05, (now - SHOP.lastTs) / 1000) : 0.016;
  SHOP.lastTs = now;
  SHOP.t += dt;
  if (SHOP.celebrate > 0) SHOP.celebrate = Math.max(0, SHOP.celebrate - dt * 1.15);
  if (SHOP.flash > 0) SHOP.flash = Math.max(0, SHOP.flash - dt * 2.6);
  const rect = cvs.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 20) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.round(rect.width * dpr), ph = Math.round(rect.height * dpr);
  if (cvs.width !== pw || cvs.height !== ph) { cvs.width = pw; cvs.height = ph; }
  const c = cvs.getContext('2d');
  const w = rect.width, h = rect.height;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const cfg = previewConfig();
  const th = cfg.theme;
  const gyP = h * 0.83;
  const sc = clamp(w / 310, 0.62, 1.22);
  const cache = getSceneCache('pv', th, w, h);
  drawBackdrop(c, w, h, gyP, th, SHOP.t * 64, gameTime, cache);
  // mini weather
  if (th.ambient === 'petals' || th.ambient === 'snow' || th.ambient === 'sprinkle' || th.ambient === 'sand') {
    c.save();
    for (let i = 0; i < 16; i++) {
      const sp = th.ambient === 'sand' ? 3.2 : 1.0;
      const x = wrap(i * 73 + (th.ambient === 'sand' ? -SHOP.t * 150 : Math.sin(SHOP.t * 1.3 + i) * 22) + SHOP.t * (sp - 1) * (i % 3) * 9, w + 40) - 20;
      const y = wrap(i * 47 + SHOP.t * (th.ambient === 'sand' ? 8 : 42 + (i % 3) * 22), h + 30) - 15;
      if (th.ambient === 'sand') { c.globalAlpha = 0.3; c.strokeStyle = '#ffe0aa'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18, y - 1.5); c.stroke(); }
      else if (th.ambient === 'sprinkle') { c.save(); c.translate(x, y); c.rotate(i + SHOP.t * 2); c.globalAlpha = 0.85; c.fillStyle = ['#ff7ab8', '#ffd84d', '#7cd8ff', '#9be38f', '#c59bff'][i % 5]; rr(c, -5, -1.8, 10, 3.6, 1.8); c.fill(); c.restore(); }
      else if (th.ambient === 'snow') { c.globalAlpha = 0.7; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 1.4 + (i % 3), 0, TAU); c.fill(); }
      else { c.save(); c.translate(x, y); c.rotate(i * 1.7 + SHOP.t); c.globalAlpha = 0.8; c.fillStyle = ['#ffb7d5', '#ff8fbd', '#fff0f6'][i % 3]; c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(0, -5, 5, 0); c.quadraticCurveTo(0, 4, -5, 0); c.fill(); c.restore(); }
    }
    c.restore();
  }
  // sample towers
  const tw = clamp(w * 0.115, 34, 62);
  const gapP = clamp(h * 0.44, 64, 200);
  const gapYP = gyP * 0.5;
  const towers = [
    { x: w * 0.68, w: tw, gapY: gapYP, gap: gapP, pal: 0, seed: 4242 },
    { x: w * 1.06, w: tw * 0.9, gapY: gyP * 0.43, gap: gapP, pal: 1, seed: 9173 },
  ];
  for (const t of towers) {
    const pal = th.palettes[t.pal % th.palettes.length];
    drawTower(c, th, pal, t, true, 0, t.gapY - t.gap / 2, gyP, gameTime);
    drawTower(c, th, pal, t, false, t.gapY + t.gap / 2, gyP, gameTime);
  }
  const px = w * 0.3, py = h * 0.44 + Math.sin(SHOP.t * 2.1) * 5;
  const charId = cfg.charId;
  // coins
  const coinsP = [];
  if (cfg.fx === 'magnet') {
    for (let i = 0; i < 6; i++) {
      const ang = SHOP.t * 1.15 + i * (TAU / 6);
      const rad = 38 + ((i * 17 + SHOP.t * 34) % 58);
      coinsP.push({ x: px + Math.cos(ang) * rad * 1.35, y: py + Math.sin(ang) * rad * 0.78, phase: i * 1.3, taken: false });
    }
  } else if (cfg.fx === 'mint') {
    for (let i = 0; i < 4; i++) {
      const a = SHOP.t * 0.8 + i * (TAU / 4);
      coinsP.push({ x: px + Math.cos(a) * 78 * 1.1, y: py + Math.sin(a) * 46, phase: i, taken: false });
    }
  } else {
    coinsP.push({ x: w * 0.5, y: py - 6 + Math.sin(SHOP.t * 2.4) * 6, phase: 0.3, taken: false });
    coinsP.push({ x: w * 0.56, y: py + 10 + Math.sin(SHOP.t * 2.4 + 1) * 6, phase: 1.5, taken: false });
    coinsP.push({ x: w * 0.62, y: py - 8 + Math.sin(SHOP.t * 2.4 + 2) * 6, phase: 2.7, taken: false });
  }
  drawCoins(c, coinsP, gameTime);
  // upgrade visuals
  if (cfg.fx === 'shield') {
    drawShieldAura(c, px, py, gameTime, { shields: 1, invulnT: 0 });
  } else if (cfg.fx === 'revive') {
    c.save(); c.translate(px, py);
    c.globalAlpha = 0.75; c.strokeStyle = '#ffe27a'; c.lineWidth = 2.6; c.setLineDash([7, 9]); c.lineDashOffset = -SHOP.t * 30;
    c.beginPath(); c.arc(0, 0, 34 * sc, 0, TAU); c.stroke(); c.setLineDash([]);
    c.globalCompositeOperation = 'lighter';
    glow(c, 0, 0, 62 * sc, 'rgba(255,210,90,.35)', 'rgba(255,210,90,0)');
    for (let i = 0; i < 5; i++) {
      const a = SHOP.t * 1.1 + i * 1.256;
      c.globalAlpha = 0.7 + 0.3 * Math.sin(SHOP.t * 5 + i);
      c.fillStyle = '#ffe27a';
      const sx = Math.cos(a) * 42 * sc, sy = Math.sin(a) * 32 * sc;
      starPath(c, sx, sy, 4, 5.4, 2); c.fill();
    }
    c.restore();
  } else if (cfg.fx === 'mint') {
    c.save(); c.translate(px, py);
    for (let i = 0; i < 6; i++) {
      const a = SHOP.t * 0.6 + i * 1.047;
      c.globalAlpha = 0.5 + 0.5 * Math.sin(SHOP.t * 5 + i * 2);
      c.fillStyle = i % 2 ? '#ffe27a' : '#ffffff';
      starPath(c, Math.cos(a) * 60 * sc, Math.sin(a) * 40 * sc, 4, 5, 1.8); c.fill();
    }
    c.restore();
  }
  // little speed puffs behind plane
  c.save();
  for (let i = 0; i < 3; i++) {
    const k = wrap(SHOP.t * 0.9 + i * 0.33, 1);
    c.globalAlpha = (1 - k) * 0.35;
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(px - 30 * sc - k * 42, py + 5 + Math.sin(i * 2.3) * 7, 3 + k * 5, 0, TAU); c.fill();
  }
  c.restore();
  // pilot (or UFO etc.)
  drawPlane(c, charId, px, py, -0.05 + Math.sin(SHOP.t * 2.1 + 0.7) * 0.04, gameTime, { scale: sc * 1.08, thrust: true, phase: SHOP.t });
  // celebration sparkles after buying
  if (SHOP.celebrate > 0) {
    const k = 1 - SHOP.celebrate;
    c.save();
    for (let i = 0; i < 18; i++) {
      const a = i * 0.8 + k * 1.4;
      const rad = 26 + k * (60 + (i % 4) * 16);
      const x = w * 0.5 + Math.cos(a + i * 1.7) * rad * 1.5;
      const y = h * 0.42 + Math.sin(a) * rad * 0.7;
      c.globalAlpha = Math.max(0, 1 - k) * 0.95;
      c.fillStyle = ['#ffe27a', '#ff8fb8', '#7cd8ff', '#9be38f', '#ffffff', '#c59bff'][i % 6];
      c.save(); c.translate(x, y); c.rotate(i + k * 4); rr(c, -4, -1.8, 8, 3.6, 1.8); c.fill(); c.restore();
    }
    c.restore();
  }
  if (SHOP.flash > 0) {
    c.fillStyle = `rgba(255,255,255,${SHOP.flash * 0.35})`;
    c.fillRect(0, 0, w, h);
  }
}


/* ───────────────────────── Save data ───────────────────────── */
const DEFAULT_SAVE = {
  coins: 0,
  best: 0,
  ownedChars: ['rusty'],
  ownedThemes: ['dawn'],
  char: 'rusty',
  theme: 'dawn',
  upgrades: { magnet: 0, mint: 0, shield: 0, revive: 0 },
  muted: false,
  daily: { last: '', streak: 0 },
  runs: 0,
  totalCoins: 0,
  totalTowers: 0,
  scores: [],
  missions: null,
};

function loadSave() {
  let parsed = null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) parsed = JSON.parse(raw);
  } catch (e) { parsed = null; }
  const s = Object.assign({}, DEFAULT_SAVE, parsed && typeof parsed === 'object' ? parsed : {});
  s.upgrades = Object.assign({}, DEFAULT_SAVE.upgrades, parsed && parsed.upgrades && typeof parsed.upgrades === 'object' ? parsed.upgrades : {});
  s.daily = Object.assign({}, DEFAULT_SAVE.daily, parsed && parsed.daily && typeof parsed.daily === 'object' ? parsed.daily : {});
  s.coins = Math.max(0, Number(s.coins) || 0);
  s.best = Math.max(0, Number(s.best) || 0);
  s.runs = Math.max(0, Number(s.runs) || 0);
  s.totalCoins = Math.max(0, Number(s.totalCoins) || 0);
  s.totalTowers = Math.max(0, Number(s.totalTowers) || 0);
  s.scores = (Array.isArray(s.scores) ? s.scores : []).map((n) => Math.max(0, Math.floor(Number(n) || 0))).filter((n) => n > 0).sort((a, b) => b - a).slice(0, 10);
  if (!s.scores.length && s.best > 0) s.scores = [s.best];
  if (!s.missions || s.missions.date !== localDateKey() || !Array.isArray(s.missions.items)) s.missions = makeMissions();
  s.ownedChars = Array.isArray(s.ownedChars) ? s.ownedChars.filter((id) => !!CHAR_MAP[id]) : [];
  s.ownedThemes = Array.isArray(s.ownedThemes) ? s.ownedThemes.filter((id) => !!THEME_MAP[id]) : [];
  if (!s.ownedChars.includes('rusty')) s.ownedChars.unshift('rusty');
  if (!s.ownedThemes.includes('dawn')) s.ownedThemes.unshift('dawn');
  if (!CHAR_MAP[s.char] || !s.ownedChars.includes(s.char)) s.char = 'rusty';
  if (!THEME_MAP[s.theme] || !s.ownedThemes.includes(s.theme)) s.theme = 'dawn';
  for (const id of UPGRADE_ORDER) {
    const lvl = Number(s.upgrades[id]) || 0;
    s.upgrades[id] = clamp(Math.floor(lvl), 0, UPGRADES[id].max);
  }
  s.muted = !!s.muted;
  return s;
}

function writeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode / file:// */ }
}

/* ───────────────────────── Modal helpers ───────────────────────── */
function showModal(el) { if (el) el.classList.remove('is-hidden'); }
function hideModal(el) { if (el) el.classList.add('is-hidden'); }
function hideAllModals() {
  [dom.gameoverModal, dom.pauseModal, dom.shopModal, dom.dailyModal, dom.helpModal].forEach(hideModal);
}
function closeSimpleModals() {
  hideModal(dom.dailyModal); hideModal(dom.helpModal);
}

/* ───────────────────────── Home screen ───────────────────────── */
function drawLoadoutAvatar() {
  const cv = dom.loadoutAvatar;
  if (!cv) return;
  const c = cv.getContext('2d');
  const s = cv.width;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, s, s);
  const th = curTheme();
  const g = c.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0, th.sky[0]); g.addColorStop(0.58, th.sky[2]); g.addColorStop(1, th.far);
  c.fillStyle = g; c.fillRect(0, 0, s, s);
  c.fillStyle = 'rgba(255,255,255,.2)';
  c.beginPath(); c.arc(s * 0.76, s * 0.25, s * 0.2, 0, TAU); c.fill();
  c.fillStyle = th.far;
  c.fillRect(0, s * 0.76, s, s * 0.24);
  drawPlane(c, save.char, s * 0.5, s * 0.5, -0.08, 1.2, { scale: s / 116, noShadow: true });
}

function updateSoundButton() {
  if (!dom.btnSound) return;
  const use = dom.btnSound.querySelector('use');
  if (use) use.setAttribute('href', save.muted ? '#i-mute' : '#i-sound');
  dom.btnSound.setAttribute('aria-label', save.muted ? 'Unmute sound' : 'Mute sound');
  dom.btnSound.title = save.muted ? 'Unmute sound (M)' : 'Mute sound (M)';
}

function updateHome() {
  if (!save) return;
  dom.homeCoins.textContent = fmtNum(save.coins);
  dom.homeBest.textContent = fmtNum(save.best);
  dom.loadoutText.textContent = `${curChar().name} · ${curTheme().name}`;
  drawLoadoutAvatar();
  dom.dailyDot.classList.toggle('is-hidden', !canClaimDaily());
  dom.shopDot.classList.toggle('is-hidden', !hasAffordableItem());
  updateSoundButton();
  renderLeaderboard();
  renderMissions();
}

function renderLeaderboard() {
  const el = dom.leaderboard; if (!el) return;
  const g = window.lbTop ? lbTop() : [];
  const rows = (g.length ? g : (save.scores || [])).slice(0, 5);
  el.innerHTML = `<h2>LEADERBOARD</h2>` + (rows.length
    ? rows.map((s, i) => `<span class="lb-row${i === 0 ? ' lb-top' : ''}">#${i + 1} <b>${fmtNum(s)}</b></span>`).join('')
    : `<p class="lb-empty">No flights yet — set the first score!</p>`)
    + `<p class="lb-note">${g.length ? 'Top flights worldwide' : 'Top flights on this device'}</p>`;
}

/* ───────────────────────── Daily missions ───────────────────────── */
const MISSION_SETS = [
  [{ type: 'towers', label: 'Clear 25 towers', goal: 25, reward: 75 }, { type: 'coins', label: 'Grab 40 coins', goal: 40, reward: 100 }, { type: 'close', label: '3 close calls', goal: 3, reward: 125 }],
  [{ type: 'fever', label: 'Trigger FEVER once', goal: 1, reward: 150 }, { type: 'power', label: 'Grab 3 power-ups', goal: 3, reward: 125 }, { type: 'coins', label: 'Grab 50 coins', goal: 50, reward: 100 }],
  [{ type: 'score', label: 'Score 30 in one flight', goal: 30, reward: 150 }, { type: 'bonus', label: 'Catch the golden plane', goal: 1, reward: 200 }, { type: 'close', label: '4 close calls', goal: 4, reward: 125 }],
];
function makeMissions() {
  const today = localDateKey();
  const set = MISSION_SETS[Math.abs(dayNumber(today)) % 3];
  return { date: today, items: set.map((m) => ({ type: m.type, label: m.label, goal: m.goal, reward: m.reward, prog: 0, claimed: false })) };
}
function missionAdd(type, n) {
  if (!save) return;
  if (!save.missions || save.missions.date !== localDateKey()) save.missions = makeMissions();
  for (const it of save.missions.items) if (it.type === type && !it.claimed) it.prog = Math.min(it.goal, it.type === 'score' ? Math.max(it.prog, n || 0) : it.prog + (n || 1));
  if (dom.home && !dom.home.classList.contains('is-out')) renderMissions();
}
function renderMissions() {
  const el = dom.missions; if (!el || !save) return;
  if (!save.missions || save.missions.date !== localDateKey()) save.missions = makeMissions();
  el.innerHTML = `<h2>DAILY MISSIONS</h2>` + save.missions.items.map((it, i) => {
    const done = it.prog >= it.goal;
    const btn = it.claimed ? `<span class="mission-done">DONE</span>`
      : done ? `<button type="button" class="mission-claim" data-mission="${i}">CLAIM ${fmtNum(it.reward)}</button>`
      : `<span class="mission-count">${it.prog}/${it.goal} · ${fmtNum(it.reward)}</span>`;
    return `<div class="mission-row"><span class="m-label">${esc(it.label)}</span><span class="mission-bar"><b style="width:${clamp(it.prog / it.goal, 0, 1) * 100}%"></b></span>${btn}</div>`;
  }).join('');
}
function claimMission(i) {
  const it = save && save.missions && save.missions.items[i]; if (!it || it.claimed || it.prog < it.goal) return;
  it.claimed = true;
  save.coins += it.reward;
  writeSave(); Sound.daily(); refreshShopBadges();
  toast(`Mission complete · +${fmtNum(it.reward)} coins!`, 'i-gift', 'good');
  updateHome();
}

/* ───────────────────────── Pause sheet ───────────────────────── */
function fillPause() {
  const run = G.run;
  dom.pauseDesc.textContent = 'Your flight is frozen in time. The coins will wait. Hangar purchases apply right away.';
  dom.pauseScore.textContent = String(G.score);
  dom.pauseCoins.textContent = fmtNum(run ? run.coins : 0);
  dom.pauseShields.textContent = String(run ? run.shields : 0);
}

/* ───────────────────────── Game over sheet ───────────────────────── */
function fillGameOver() {
  const run = G.run || { coins: 0, breakdown: { tower: 0, pick: 0, bonus: 0 }, pickups: 0 };
  const score = G.score;
  const isRecord = !!G.newBest && score > 0;
  const b = run.breakdown || { tower: 0, pick: 0, bonus: 0 };
  dom.goKicker.textContent = isRecord ? 'FLIGHT REPORT · NEW RECORD' : 'FLIGHT REPORT';
  if (isRecord) {
    dom.goTitle.textContent = 'New Record!';
    dom.goSub.textContent = 'You just topped your best flight. The skyline is officially rattled.';
  } else if (score <= 1) {
    dom.goTitle.textContent = 'Skyline Crash!';
    dom.goSub.textContent = 'The market took a dive. Shake it off, pilot — the sky is waiting.';
  } else if (score < 10) {
    dom.goTitle.textContent = 'Tower Trouble!';
    dom.goSub.textContent = 'Those buildings came out of nowhere. One more run?';
  } else if (score < 25) {
    dom.goTitle.textContent = 'Market Meltdown!';
    dom.goSub.textContent = 'A rough trading day — but every coin you earned is safely banked.';
  } else {
    dom.goTitle.textContent = 'Blue-Chip Wipeout!';
    dom.goSub.textContent = 'An epic flight. The skyline will remember that one.';
  }
  dom.goScore.textContent = fmtNum(score);
  dom.goScoreSub.textContent = score === 1 ? '1 tower cleared' : `${score} towers cleared`;
  dom.goBest.textContent = fmtNum(save.best);
  dom.goBestSub.textContent = isRecord ? 'fresh off the runway' : save.best > 0 ? `you scored ${fmtNum(score)} this run` : 'keep climbing';
  dom.goNewBest.classList.toggle('is-hidden', !isRecord);
  dom.goCoinsTotal.textContent = `+${fmtNum(run.coins)}`;
  dom.goBreakCount.textContent = score > 0 ? `· ${score} tower${score === 1 ? '' : 's'}` : '· none this run';
  dom.goBreakBuild.textContent = `+${fmtNum(b.tower || 0)}`;
  dom.goPickCount.textContent = run.pickups > 0 ? `· ${run.pickups} grabbed` : '· none';
  dom.goBreakPick.textContent = `+${fmtNum(b.pick || 0)}`;
  dom.goBreakBonus.textContent = `+${fmtNum(b.bonus || 0)}`;
  dom.goBalance.textContent = fmtNum(save.coins);
}

/* ───────────────────────── Daily gift ───────────────────────── */
function localDateKey(d) {
  d = d || new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function dayNumber(key) {
  const p = String(key).split('-').map(Number);
  if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return 0;
  return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);
}
function dailyInfo() {
  const today = localDateKey();
  const d = save.daily || { last: '', streak: 0 };
  const diff = d.last ? dayNumber(today) - dayNumber(d.last) : null;
  const claimedToday = d.last === today;
  let nextDay;
  if (claimedToday) nextDay = clamp(Number(d.streak) || 1, 1, 7);
  else if (diff === 1) nextDay = (Number(d.streak) || 0) >= 7 ? 1 : (Number(d.streak) || 0) + 1;
  else nextDay = 1;
  return {
    today, diff, claimedToday, canClaim: !claimedToday, nextDay,
    reward: DAILY_REWARDS[nextDay - 1],
    streak: Number(d.streak) || 0,
    doneThrough: claimedToday ? nextDay : nextDay - 1,
    reset: diff != null && diff > 1,
  };
}
function canClaimDaily() { return dailyInfo().canClaim; }

function renderDaily(info) {
  info = info || dailyInfo();
  const tomorrowReward = DAILY_REWARDS[info.nextDay % 7];
  const showReward = info.claimedToday ? tomorrowReward : info.reward;
  const heroTitle = info.claimedToday ? 'Come back tomorrow!' : (info.streak >= 6 && info.nextDay === 7 ? 'The big one!' : 'Your daily drop');
  const heroCopy = info.claimedToday
    ? `Today's gift is banked. Tomorrow brings ${tomorrowReward} more coins — keep that streak alive.`
    : (info.reset ? 'A fresh week starts today. Claim all 7 days for a 300-coin finale.' : 'One tap, free coins. Claim every day to grow your streak all the way to 300.');
  let cells = '';
  for (let i = 1; i <= 7; i++) {
    let cls = 'day-cell';
    if (info.canClaim) {
      if (i < info.nextDay) cls += ' is-done';
      else if (i === info.nextDay) cls += ' is-today';
      else cls += ' is-future';
    } else {
      if (i <= info.doneThrough) cls += ' is-done';
      else if (i === 7) cls += ' is-future';
      else cls += ' is-future';
    }
    cells += `<div class="${cls}"><small>DAY ${i}</small><b>${svgIco('i-coin')}${DAILY_REWARDS[i - 1]}</b></div>`;
  }
  dom.dailyContent.innerHTML = `
    <h2 id="dailyTitle" class="sheet-title" style="margin-top:2px">Daily Gift</h2>
    <p class="sheet-desc" style="margin-bottom:4px">A little thank-you for showing up. Miss a day and the week starts over.</p>
    <div class="daily-hero">
      <span class="daily-gift-ico">${svgIco('i-gift')}</span>
      <div class="daily-hero-copy">
        <small>${info.claimedToday ? 'CLAIMED TODAY' : `DAY ${info.nextDay} OF 7`}</small>
        <h3>${heroTitle}</h3>
        <p>${heroCopy}</p>
      </div>
      <div class="daily-hero-coin">
        <b>${svgIco('i-coin')}${fmtNum(showReward)}</b>
        <small>${info.claimedToday ? 'TOMORROW' : 'TODAY'}</small>
      </div>
    </div>
    <div class="daily-days">${cells}</div>
    ${info.canClaim
      ? `<button type="button" id="claimDailyBtn" class="btn btn-primary btn-wide">${svgIco('i-gift')}<span>CLAIM ${fmtNum(info.reward)} COINS</span></button>`
      : `<div class="daily-claimed">${svgIco('i-check')}<span>Claimed! See you tomorrow</span></div>`}
    <p class="daily-note">7-day cycle · resets if a day is missed · uses your device's local date</p>
  `;
  const btn = byId('claimDailyBtn');
  if (btn) btn.addEventListener('click', claimDaily);
}

function openDaily() {
  renderDaily();
  showModal(dom.dailyModal);
  Sound.ui();
}

function claimDaily() {
  const info = dailyInfo();
  if (!info.canClaim) return;
  const reward = info.reward;
  save.coins += reward;
  save.daily = { last: info.today, streak: info.nextDay };
  writeSave();
  Sound.daily();
  renderDaily();
  updateHome();
  refreshShopBadges();
  dom.coinPillHome.classList.remove('bump'); void dom.coinPillHome.offsetWidth; dom.coinPillHome.classList.add('bump');
  toast(`Daily gift claimed · +${fmtNum(reward)} coins!`, 'i-gift', 'good');
}

/* ───────────────────────── Help sheet ───────────────────────── */
function renderHelp() {
  dom.pilotStats.innerHTML = `
    <div><small>PERSONAL BEST</small><b>${fmtNum(save.best)}</b></div>
    <div><small>FLIGHTS</small><b>${fmtNum(save.runs)}</b></div>
    <div><small>TOWERS CLEARED</small><b>${fmtNum(save.totalTowers)}</b></div>
    <div><small>COINS EARNED</small><b>${fmtNum(save.totalCoins)}</b></div>
  `;
}
function openHelp() {
  renderHelp();
  showModal(dom.helpModal);
  Sound.ui();
}

/* ───────────────────────── Toasts ───────────────────────── */
function toast(msg, icon, kind) {
  if (!dom.toasts) return;
  while (dom.toasts.children.length >= 3) dom.toasts.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.innerHTML = svgIco(icon || 'i-spark') + `<span>${esc(msg)}</span>`;
  dom.toasts.appendChild(el);
  setTimeout(() => {
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 280);
  }, 2700);
}

/* ───────────────────────── Sound toggle ───────────────────────── */
function toggleMute() {
  save.muted = !save.muted;
  Sound.setMuted(save.muted);
  writeSave();
  updateSoundButton();
  if (!save.muted) Sound.ui();
  toast(save.muted ? 'Sound muted. Tap the speaker or press M to unmute.' : 'Sound is back on!', save.muted ? 'i-mute' : 'i-sound', '');
}

/* ───────────────────────── Share ───────────────────────── */
function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => legacyCopy(text));
    }
  } catch (e) { /* fall through */ }
  return Promise.resolve(legacyCopy(text));
}
function legacyCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select(); ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return !!ok;
  } catch (e) { return false; }
}
async function shareGame(score) {
  const url = location.href.split('#')[0];
  const title = 'Skyline Dash — Deluxe';
  const text = score > 0
    ? `I scored ${score} in Skyline Dash — Deluxe! Can you beat my skyline run?`
    : 'Dodge the skyline. Chase the coins. Play Skyline Dash — Deluxe!';
  if (navigator.share && /^https?:$/i.test(location.protocol)) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  const ok = await copyText(`${text} ${url}`);
  if (ok) toast('Copied! Share the link with a friend and compare scores.', 'i-share', 'good');
  else toast('Could not copy automatically — copy the link from your address bar!', 'i-share', 'bad');
}

/* ───────────────────────── Event wiring (UI side) ───────────────────────── */
function initUIEvents() {
  // Home
  dom.btnPlay.addEventListener('click', () => { Sound.unlock(); startFlight(false); });
  dom.btnShop.addEventListener('click', () => openShop('home', 'characters'));
  dom.btnDaily.addEventListener('click', openDaily);
  if (dom.missions) dom.missions.addEventListener('click', (e) => { const b = e.target.closest('[data-mission]'); if (b) claimMission(+b.dataset.mission); });
  dom.btnHelp.addEventListener('click', openHelp);
  dom.btnSound.addEventListener('click', toggleMute);
  dom.btnShare.addEventListener('click', () => shareGame(save.best));
  dom.coinPillHome.addEventListener('click', () => openShop('home', 'characters'));
  dom.loadout.addEventListener('click', () => openShop('home', 'characters'));

  // HUD
  dom.hudPause.addEventListener('click', () => { Sound.unlock(); pauseGame(); });

  // Game over
  dom.goRetry.addEventListener('click', () => { Sound.ui(); closeGameOverAndRetry(); });
  dom.goShop.addEventListener('click', () => openShop('gameover', 'characters'));
  dom.goShare.addEventListener('click', () => shareGame(G.score));
  dom.goHome.addEventListener('click', () => {
    dom.gameoverModal.classList.add('is-hidden');
    Sound.ui();
    startAttract();
    updateHome();
  });

  // Pause
  dom.pauseResume.addEventListener('click', resumeGame);
  dom.pauseRestart.addEventListener('click', () => { Sound.ui(); dom.pauseModal.classList.add('is-hidden'); restartFlight(); });
  dom.pauseShop.addEventListener('click', () => openShop('pause', 'characters'));
  dom.pauseHome.addEventListener('click', () => { dom.pauseModal.classList.add('is-hidden'); Sound.ui(); quitToHome(true); });

  // Close buttons (daily, help)
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const which = btn.dataset.close;
      if (which === 'pause') { resumeGame(); return; }
      hideModal(byId(which + 'Modal'));
      Sound.ui();
    });
  });
  // Backdrop click closes daily/help
  [dom.dailyModal, dom.helpModal].forEach((m) => {
    m.addEventListener('click', (e) => {
      if (e.target === m) { hideModal(m); Sound.ui(); }
    });
  });
}


/* Global leaderboard via Gun.js relay (no account needed) */
window.lbGlobal = [];
let lbNode = null, lbTimer = 0;
function lbInit() {
  try {
    if (!window.Gun) return;
    const gun = Gun(['https://relay.peer.ooo/gun']);
    lbNode = gun.get('skyline-dash-deluxe-v1').get('scores');
    lbNode.map().on((d, id) => {
      const s = d ? Math.floor(Number(d.s) || 0) : 0;
      if (s > 0 && s < 100000) { if (!window.lbGlobal.find((e) => e.id === id)) window.lbGlobal.push({ id, s }); }
      else { window.lbGlobal = window.lbGlobal.filter((e) => e.id !== id); }
      clearTimeout(lbTimer);
      lbTimer = setTimeout(() => { window.lbGlobal.sort((a, b) => b.s - a.s); renderLeaderboard(); }, 250);
    });
  } catch (e) { /* offline / relay down: local board still works */ }
}
function lbSubmit(score) {
  if (!lbNode || !(score > 0) || score >= 100000) return;
  try { lbNode.get('p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)).put({ s: score, t: Date.now() }); } catch (e) { /* ignore */ }
}
function lbTop() { return (window.lbGlobal || []).map((e) => e.s).sort((a, b) => b - a).slice(0, 10); }


/* ───────────────────────── Boot & wiring ───────────────────────── */
let _resizeTimer = 0;

function bootGame() {
  save = loadSave();
  Sound.setMuted(!!save.muted);
  initShopEvents();
  initUIEvents();
  lbInit();
  resizeCanvas();
  updateHome();

  // Input
  dom.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('pointerdown', () => Sound.unlock(), { capture: true, passive: true });
  window.addEventListener('keydown', () => Sound.unlock(), { capture: true });

  // Layout changes
  window.addEventListener('resize', () => {
    clearTimeout(_resizeTimer);
    _resizeTimer = setTimeout(resizeCanvas, 70);
  });
  window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 180));

  // Pause when the page is hidden or loses focus mid-flight
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (G.mode === 'playing') pauseGame();
    } else {
      _lastFrame = 0;
    }
  });
  window.addEventListener('blur', () => {
    if (G.mode === 'playing' && !autopilotOn) pauseGame();
  });

  requestAnimationFrame(frame);
}

/* ───────────────────────── Debug / test API ───────────────────────── */
window.SD = {
  info() {
    return {
      mode: G.mode, score: G.score, coins: save.coins, best: save.best,
      runCoins: G.run ? G.run.coins : 0, runBreak: G.run ? G.run.breakdown : null,
      pickups: G.run ? G.run.pickups : 0, combo: G.run ? G.run.combo : 1, streak: G.run ? G.run.streak : 0,
      shields: G.run ? G.run.shields : 0, revives: G.run ? G.run.revives : 0,
      doubleT: G.run ? G.run.doubleT : 0, magnetT: G.run ? G.run.magnetT : 0,
      char: save.char, theme: save.theme, autopilot: autopilotOn,
      buildings: G.buildings.length, towers: G.buildings.map((b) => ({ x: Math.round(b.x), w: Math.round(b.w), gapY: Math.round(b.gapY), gap: Math.round(b.gap), passed: !!b.passed })),
      coinsOnScreen: G.coins.length, powerups: G.powerups.length,
      plane: { x: Math.round(G.plane.x), y: Math.round(G.plane.y), vy: Math.round(G.plane.vy) },
      W, H, gy, ownedChars: save.ownedChars.slice(), ownedThemes: save.ownedThemes.slice(),
      upgrades: Object.assign({}, save.upgrades), daily: dailyInfo(), shopTab: SHOP.tab,
    };
  },
  grant(n) {
    save.coins = Math.max(0, save.coins + Math.round(n || 0));
    writeSave(); updateHome(); refreshShopBadges();
    if (!dom.shopModal.classList.contains('is-hidden')) renderShop();
    return save.coins;
  },
  setCoins(n) {
    save.coins = Math.max(0, Math.round(n || 0));
    writeSave(); updateHome(); refreshShopBadges();
    if (!dom.shopModal.classList.contains('is-hidden')) renderShop();
    return save.coins;
  },
  start(auto) { hideAllModals(); startFlight(auto !== false); return G.mode; },
  flap() { doFlap(); },
  autopilot(on) { autopilotOn = on !== false; return autopilotOn; },
  pause() { pauseGame(); },
  resume() { resumeGame(); },
  crash() { if (G.mode === 'playing') crashNow(); },
  fever() { if (G.run) { G.run.fever = 99; gainFever(1); } return G.run ? G.run.feverT : 0; },
  bonus() { if (G.run && !G.run.bonus) G.run.bonus = { x: G.plane.x + 240, y: G.plane.y, t: 0 }; return !!(G.run && G.run.bonus); },
  step(seconds, h) {
    const dt = h || 1 / 60;
    const n = Math.max(1, Math.round((seconds || 1) / dt));
    for (let i = 0; i < n; i++) { update(dt); if (i % 2 === 0) render(); }
    render();
    return this.info();
  },
  openShop(tab, ctx) { openShop(ctx || (G.mode === 'menu' ? 'home' : 'home'), tab || 'characters'); },
  closeShop() { closeShop(); },
  shopTab(tab) { setShopTab(tab); },
  select(kind, id) {
    if (kind === 'char') SHOP.selChar = id; else if (kind === 'theme') SHOP.selTheme = id; else SHOP.selUpgrade = id;
    renderShop();
  },
  action(a) { handleShopAction(a); },
  equipChar(id) { if (charOwned(id)) { save.char = id; writeSave(); updateHome(); if (!dom.shopModal.classList.contains('is-hidden')) renderShop(); } return save.char; },
  equipTheme(id) { if (themeOwned(id)) { save.theme = id; writeSave(); updateHome(); if (!dom.shopModal.classList.contains('is-hidden')) renderShop(); } return save.theme; },
  ownAll() {
    save.ownedChars = CHARS.map((c) => c.id);
    save.ownedThemes = THEMES.map((t) => t.id);
    for (const id of UPGRADE_ORDER) save.upgrades[id] = UPGRADES[id].max;
    writeSave(); updateHome(); refreshShopBadges();
    if (!dom.shopModal.classList.contains('is-hidden')) renderShop();
    return true;
  },
  resetSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    save = loadSave();
    Sound.setMuted(!!save.muted);
    autopilotOn = false;
    hideAllModals();
    startAttract();
    updateHome();
    return save;
  },
  openDaily() { openDaily(); },
  claimDaily() { claimDaily(); },
  openHelp() { openHelp(); },
  mute(on) { if (!!on !== save.muted) toggleMute(); return save.muted; },
  themeId: () => curTheme().id,
  charId: () => curChar().id,
};

bootGame();
