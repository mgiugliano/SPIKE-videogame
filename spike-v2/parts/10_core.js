'use strict';
/* ===================================================================
   SPIKE! VECTOR  -  config, palette, stroke font, vector renderer
   Logical space 1280x720, everything is stroked lines with additive glow
   and phosphor persistence (the frame is faded, not cleared).
   =================================================================== */
const W = 1280, H = 720;
const STORE = 'spike2.';
/* palette: structure / signal colours. The PHYSICAL BUTTON colours come from CONFIG.buttons (see applyButtons). */
const C = { phos: '#39ff8a', cyan: '#3ef2ff', amber: '#ffb83e', white: '#ffffff', mag: '#ff4dd8', dim: '#1d6b45', grey: '#6a8f7e', red: '#ff3d4f' };

/* ===================================================================
   CONFIG validation.  CONFIG (first <script>) is what people edit; RC is the validated, resolved copy
   the game really reads.  Anything invalid falls back to the default below with a console warning.
   =================================================================== */
const DEFAULT_BUTTONS = [
  { key: 'KeyZ', label: 'Z', color: '#3d8bff', name: { it: 'BLU', en: 'BLUE' } },
  { key: 'KeyX', label: 'X', color: '#ffe03d', name: { it: 'GIALLO', en: 'YELLOW' } },
  { key: 'KeyC', label: 'C', color: '#ff3d4f', name: { it: 'ROSSO', en: 'RED' } },
  { key: 'KeyV', label: 'V', color: '#3dff7a', name: { it: 'VERDE', en: 'GREEN' } },
];
const EXTRA_BUTTONS = [   /* 5th and 6th button (used by the self-tests; documented as commented lines in CONFIG) */
  { key: 'KeyN', label: 'N', color: '#ffffff', name: { it: 'BIANCO', en: 'WHITE' } },
  { key: 'KeyM', label: 'M', color: '#ff9a3d', name: { it: 'ARANCIO', en: 'ORANGE' } },
];
const CONFIG_DEFAULTS = {
  language: 'it', ignoreSavedSettings: false,
  startKeys: ['KeyB', 'Space', 'Enter'], startColor: '#ffffff', gamepad: { buttons: [0, 1, 2, 3], start: [9, 8] },
  levels: {
    level1: { enabled: true, seconds: 30, secondsLeaky: 15, goal: [4, 5, 7], goalLeaky: 3, weight: 8, tauM: 400, tauMLeaky: 200, tauS: 100, U: 0.2, tauRec: 1000, backgroundLeaky: 0.15 },
    level2: { enabled: true, seconds: 45, goal: [5, 6, 8], weights: [9.6, 8.4, 10.8, 9.0], tauM: 400, tauS: 100, U: 0.5, tauRec: 1500 },
    level3: { enabled: true, seconds: 60, goal: [4, 5, 6], moves: 2, moveBonusSeconds: 20, weights: [7, 6.5, 6, 5.5], tauM: 400, U: 0.3, tauRec: 800 },
    boss: { enabled: true, seconds: 45, goal: [6, 8, 10], weights: [4, 6, 9, 13], inhibition: [0.9, 1.2, 1.5], burst: [3, 4, 5], inhibitionTau: 300, tauM: 400, tauS: 100, U: 0.5, tauRec: 1500 },
    finale: { enabled: true, delays: [0, 150, 300], maxAttempts: 25, lambda: 0.14, streak: 3, window: 5000, background: [0.5, 0.6, 0.4], scrambled: false, marginFire: 1.3, marginSilent: 0.9, rehearse: true },
  },
  serial: { enabled: true, baudRate: 115200, autoReconnect: true, lights: true, inputChars: { press: 'ZXCVB', release: 'zxcvb' } },
  music: { enabled: true, volume: 0.6, soundtrack: 'epic',
    tracks: { attract: 'korobeiniki', level1: 'original1', level2: 'mountainking', level3: 'original2', boss: 'toccata', finale: 'cancan', gameover: 'original3' },
    tracksEpic: { attract: 'ep_title', level1: 'ep_pulse', level2: 'ep_climb', level3: 'ep_circuit', boss: 'ep_boss', finale: 'ep_finale', gameover: 'ep_end' },
    tracksAmbient: { attract: 'am_drift', level1: 'am_glow', level2: 'am_deep', level3: 'am_glow', boss: 'am_deep', finale: 'am_dawn', gameover: 'am_drift' } },
  display: { glow: true, afterglow: 0.7, anatomyLabels: true, crt: true },
};
const cloneJ = (o) => JSON.parse(JSON.stringify(o));
function getp(o, p) { return p.split('.').reduce((a, k) => a == null ? a : a[k], o); }
function setp(o, p, v) { const ks = p.split('.'), l = ks.pop(); let t = o; for (const k of ks) t = t[k]; t[l] = v; }
function mergeCfg(def, val, path, probs) {
  const bad = (why) => { probs.push(path + ': ' + why + ' - using the default'); return cloneJ(def); };
  if (val === undefined) return bad('missing');
  if (Array.isArray(def)) {
    if (!Array.isArray(val) || !val.length) return bad('must be a list [ ... ]');
    if (!val.every(v => typeof v === typeof def[0] && (typeof v !== 'number' || isFinite(v)))) return bad('list items have the wrong type');
    return val.slice();
  }
  if (def && typeof def === 'object') {
    if (!val || typeof val !== 'object' || Array.isArray(val)) return bad('must be a { ... } block');
    const o = {}; for (const k in def) o[k] = mergeCfg(def[k], val[k], path + '.' + k, probs); return o;
  }
  if (typeof val !== typeof def || (typeof def === 'number' && !isFinite(val))) return bad('wrong type (expected ' + typeof def + ')');
  return val;
}
const TRACK_IDS = [];   /* filled by 25_audio.js (ids of the music library) */
const SOUNDTRACKS = ['classic', 'epic', 'ambient'];
const soundtrackTracks = () => RC.music[{ classic: 'tracks', epic: 'tracksEpic', ambient: 'tracksAmbient' }[CFG.sound] || 'tracks'];
function resolveConfig(cfg) {
  const probs = [], D = CONFIG_DEFAULTS;
  if (!cfg || typeof cfg !== 'object') { probs.push('CONFIG is missing or not a block - using all defaults'); cfg = {}; }
  const rc = {};
  for (const k in D) rc[k] = mergeCfg(D[k], cfg[k], k, probs);
  /* buttons */
  let btns = cfg.buttons, okB = Array.isArray(btns) && btns.length >= 2 && btns.length <= 6;
  if (okB) btns.forEach((b, i) => { if (!b || typeof b.key !== 'string' || !b.key || typeof b.label !== 'string' || b.label.length < 1 || b.label.length > 3 || typeof b.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(b.color) || !b.name || typeof b.name.it !== 'string' || typeof b.name.en !== 'string') { okB = false; probs.push('buttons[' + i + ']: needs key, label (1-3 chars), color (#rrggbb) and name {it,en}'); } });
  if (okB && new Set(btns.map(b => b.key).concat(rc.startKeys.slice(0, 0))).size !== btns.length) { okB = false; probs.push('buttons: two buttons use the same key'); }
  if (!okB) { if (!(Array.isArray(btns) && btns.length >= 2 && btns.length <= 6)) probs.push('buttons: need a list of 2 to 6 buttons - using the default 4'); rc.buttons = cloneJ(DEFAULT_BUTTONS); } else rc.buttons = btns.map(b => ({ key: b.key, label: b.label, color: b.color, name: { it: b.name.it, en: b.name.en } }));
  const NBt = rc.buttons.length;
  const fix = (p, pred, msg) => { const v = getp(rc, p); if (!pred(v)) { probs.push(p + ': ' + (msg || 'invalid value') + ' - using the default'); setp(rc, p, cloneJ(getp(D, p))); } };
  const num = (lo, hi) => (v) => typeof v === 'number' && v >= lo && v <= hi;
  const numList = (len, lo, hi) => (v) => Array.isArray(v) && v.length === len && v.every(num(lo, hi));
  fix('language', v => v === 'it' || v === 'en', "must be 'it' or 'en'");
  fix('startKeys', v => v.every(s => typeof s === 'string' && s) , 'must be a list of key names');
  fix('startColor', v => /^#[0-9a-fA-F]{6}$/.test(v), 'must be a #rrggbb colour');
  if (rc.buttons.some(b => rc.startKeys.includes(b.key))) { probs.push('startKeys: a START key is also a synapse button - using the default START keys'); rc.startKeys = cloneJ(D.startKeys); }
  const LV = rc.levels;
  for (const id of ['level1', 'level2', 'level3', 'boss']) {
    const p = 'levels.' + id + '.';
    for (const k of Object.keys(LV[id])) {
      if (k === 'enabled') continue;
      const v = LV[id][k];
      if (k === 'goal') fix(p + k, v => Array.isArray(v) && v.length === 3 && v.every(x => Number.isInteger(x) && x >= 1 && x <= 99), 'needs 3 whole numbers [easy, normal, hard]');
      else if (k === 'weights') fix(p + k, numList(4, 0.5, 40), 'needs 4 numbers between 0.5 and 40');
      else if (k === 'inhibition') fix(p + k, numList(3, 0, 5), 'needs 3 numbers [easy, normal, hard]');
      else if (k === 'burst') fix(p + k, v => Array.isArray(v) && v.length === 3 && v.every(x => Number.isInteger(x) && x >= 1 && x <= 10), 'needs 3 whole numbers 1-10 [easy, normal, hard]');
      else if (k === 'moves') fix(p + k, v => Number.isInteger(v) && v >= 0 && v <= 10, 'must be a whole number 0-10');
      else if (k === 'moveBonusSeconds' || k === 'backgroundLeaky') fix(p + k, num(0, 600), 'must be a number >= 0');
      else if (k === 'goalLeaky') fix(p + k, v => Number.isInteger(v) && v >= 1 && v <= 99, 'must be a whole number >= 1');
      else if (k === 'U') fix(p + k, num(0, 0.95), 'must be between 0 and 0.95');
      else fix(p + k, num(0.01, 100000), 'must be a positive number');
    }
  }
  fix('levels.level1.weight', num(0.5, 40), 'must be between 0.5 and 40');
  const F = 'levels.finale.';
  fix(F + 'delays', v => Array.isArray(v) && v.length >= 2 && v.length <= 4 && v.every(num(0, 1000)), 'needs 2 to 4 delays in ms');
  fix(F + 'maxAttempts', v => Number.isInteger(v) && v >= 3 && v <= 200, 'whole number 3-200');
  fix(F + 'lambda', num(0.001, 1), 'between 0.001 and 1'); fix(F + 'streak', v => Number.isInteger(v) && v >= 1 && v <= 10, 'whole number 1-10');
  fix('serial.baudRate', v => Number.isInteger(v) && v >= 300 && v <= 4000000, 'must be a whole baud rate');
  const ic = rc.serial.inputChars;
  if (ic.press.length !== NBt + 1 || ic.release.length !== NBt + 1 || ic.press.toUpperCase() !== ic.press || ic.release.toLowerCase() !== ic.release || ic.press.toLowerCase() !== ic.release) {
    if (cfg.serial && cfg.serial.inputChars && (cfg.serial.inputChars.press || '').length !== NBt + 1) probs.push('serial.inputChars: needs ' + (NBt + 1) + ' characters (one per button plus START last) - derived from the button labels');
    const up = rc.buttons.map(b => b.label.slice(0, 1).toUpperCase()).join('') + 'B'; ic.press = up.toUpperCase(); ic.release = up.toLowerCase();
  }
  fix('music.volume', num(0, 1), 'must be between 0 and 1');
  for (const set of ['tracks', 'tracksEpic', 'tracksAmbient']) for (const k in D.music[set]) { const v = rc.music[set][k]; if (TRACK_IDS.length && v !== 'none' && !TRACK_IDS.includes(v)) { probs.push('music.' + set + '.' + k + ": unknown tune '" + v + "' - using the default"); rc.music[set][k] = D.music[set][k]; } }
  if (!SOUNDTRACKS.includes(rc.music.soundtrack)) { probs.push("music.soundtrack: must be 'classic', 'epic' or 'ambient' - using the default"); rc.music.soundtrack = D.music.soundtrack; }
  fix('display.afterglow', num(0, 0.9), 'must be between 0 and 0.9');
  /* strings: { key: {it,en} } */
  rc.strings = {}; const S = cfg.strings;
  if (!S || typeof S !== 'object') probs.push('strings: missing');
  else for (const k in S) { const e = S[k]; if (e && typeof e.it === 'string' && typeof e.en === 'string') rc.strings[k] = { it: e.it, en: e.en }; else probs.push('strings.' + k + ": needs { it: '...', en: '...' } - entry ignored"); }
  return { rc, probs };
}
/* a CONFIG value only counts if it is the same as what was saved; see prefs below */
let RC, CONFIG_PROBLEMS;
const TIMING = (function () { const t = (typeof CONFIG !== 'undefined' && CONFIG && CONFIG.timing) || {}, f = (v, d) => (typeof v === 'number' && v > 0 && v < 20) ? v : d;
  return { level: f(t.levelLength, 2), goal: f(t.goals, 1.5), read: f(t.reading, 2), wait: t.waitForButton !== false, menu: t.levelMenu !== false,
    idle: (typeof t.idleReturn === 'number' && t.idleReturn >= 20) ? t.idleReturn * 1000 : 120000 }; })();
const TREAD = ms => ms * TIMING.read;                                   // text / teaching durations
const GOALX = g => Math.max(1, Math.round(g * TIMING.goal));          // spike goals
(function () { const r = resolveConfig(typeof CONFIG !== 'undefined' ? CONFIG : null); RC = r.rc; CONFIG_PROBLEMS = r.probs; if (r.probs.length && typeof console !== 'undefined') r.probs.forEach(p => console.warn('SPIKE CONFIG: ' + p)); })();

/* ---- buttons: everything that renders or reads a synapse button uses these tables ---- */
let INPUT_READY = false;
let BTN = [], BCOL = [], BLAB = [], BNAME = [], NB = 0, HW = {}, DEFAULT_KEYS = {};
const CFG = { lang: 'it', diff: 1, vol: 0.8, music: true, sound: 'epic', crt: true, glow: 1, sec: 'r', debug: false, keys: {} };
const CFG_DEFAULTS = {};
function applyButtons(list) {
  BTN = list.map((_, i) => 'S' + (i + 1)); BCOL = list.map(b => b.color); BLAB = list.map(b => b.label); BNAME = list.map(b => b.name); NB = list.length;
  HW = { START: RC.startColor }; BTN.forEach((id, i) => { HW[id] = BCOL[i]; });
  DEFAULT_KEYS = { START: RC.startKeys.slice() }; BTN.forEach((id, i) => { DEFAULT_KEYS[id] = [list[i].key]; });
  const saved = RC.ignoreSavedSettings ? {} : lsGet('keys2', {});
  CFG.keys = {};
  for (const id in DEFAULT_KEYS) { const s = saved[id]; CFG.keys[id] = s && JSON.stringify(s.base) === JSON.stringify(DEFAULT_KEYS[id]) && Array.isArray(s.v) ? s.v.slice() : DEFAULT_KEYS[id].slice(); }
  if (INPUT_READY) Input.rebuild();
}
/* saved preferences: only values that differ from the CONFIG default are stored, together with the default
   they were chosen against, so editing a default in CONFIG is never silently overridden by an old choice. */
Object.assign(CFG_DEFAULTS, { lang: RC.language, diff: 1, vol: 0.8, music: RC.music.enabled, sound: RC.music.soundtrack, crt: RC.display.crt, glow: RC.display.glow ? 1 : 0, sec: 'r' });
function lsGet(k, def) { try { const v = localStorage.getItem(STORE + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
function lsSet(k, v) { try { localStorage.setItem(STORE + k, JSON.stringify(v)); } catch (e) {} }
function prefsFrom(saved, defaults) {      /* a saved value only counts if the CONFIG default it was chosen against is unchanged */
  const o = {}; for (const k in defaults) if (saved && saved[k] && saved[k].base === defaults[k] && typeof saved[k].v === typeof defaults[k]) o[k] = saved[k].v; return o;
}
Object.assign(CFG, CFG_DEFAULTS);
if (!RC.ignoreSavedSettings) Object.assign(CFG, prefsFrom(lsGet('prefs', {}), CFG_DEFAULTS));
/* language from the address: index.html?lang=it or ?lang=en (used by the online landing page); not saved */
(function () { const m = /[?&]lang=(it|en)\b/.exec(typeof location !== 'undefined' ? location.search : ''); if (m) CFG.lang = m[1]; })();
function saveCfg() {
  if (RC.ignoreSavedSettings) return;
  const o = {}; for (const k in CFG_DEFAULTS) if (CFG[k] !== CFG_DEFAULTS[k]) o[k] = { v: CFG[k], base: CFG_DEFAULTS[k] };
  lsSet('prefs', o);
  const kk = {}; for (const id in DEFAULT_KEYS) if (JSON.stringify(CFG.keys[id]) !== JSON.stringify(DEFAULT_KEYS[id])) kk[id] = { v: CFG.keys[id], base: DEFAULT_KEYS[id] };
  lsSet('keys2', kk);
}
/* test override (screenshots / bots): index.html?buttons=2..6 uses that many buttons without editing CONFIG */
(function () {
  const m = /[?&]buttons=([2-6])\b/.exec(typeof location !== 'undefined' ? location.search : ''); if (!m) return;
  RC.buttons = DEFAULT_BUTTONS.concat(EXTRA_BUTTONS).slice(0, +m[1]);
  const lab = RC.buttons.map(b => b.label).join(''); RC.serial.inputChars = { press: lab.toUpperCase() + 'B', release: lab.toLowerCase() + 'b' };
})();
applyButtons(RC.buttons);
const rnd = Math.random;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const lerp = (a, b, f) => a + (b - a) * f;
const _rgb = {};
function hexRGB(h) { let c = _rgb[h]; if (!c) c = _rgb[h] = [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; return c; }
function mixCol(a, b, f) { const x = hexRGB(a), y = hexRGB(b); return '#' + [0, 1, 2].map(i => ('0' + Math.round(lerp(x[i], y[i], f)).toString(16)).slice(-2)).join(''); }
function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function blink(period) { return ((performance.now() / (period || 500)) | 0) % 2 === 0; }
function pad6(n) { n = Math.max(0, Math.floor(n)); return ('000000' + n).slice(-6); }
function codeLabel(k) { return String(k).replace('Key', '').replace('Digit', '').replace('Numpad', 'N').replace('Arrow', '').replace('Space', 'SP').replace('Enter', 'EN').slice(0, 3); }
function keyLabel(b) { if (b < 0) return codeLabel((CFG.keys.START || ['?'])[0]).slice(0, 1); const id = BTN[b], k = (CFG.keys[id] || ['?'])[0]; return k === DEFAULT_KEYS[id][0] ? BLAB[b] : codeLabel(k); }

/* ---------------- stroke font: 4 wide x 6 high grid (y down), digit pairs "xy", strokes separated by spaces ---------------- */
const GSRC = {
  'A': '0602204246 0343', 'B': '06003041423303 3344453606', 'C': '4130100105163645', 'D': '06002042442606',
  'E': '40000646 0333', 'F': '400006 0333', 'G': '41301001051636454323', 'H': '0006 4046 0343', 'I': '1030 2026 1636',
  'J': '404536160504', 'K': '0006 400346', 'L': '000646', 'M': '0600224046', 'N': '06004640', 'O': '103041453616050110',
  'P': '06003041423303', 'Q': '103041453616050110 2446', 'R': '06003041423303 3346', 'S': '413010010213334445361605',
  'T': '0040 2026', 'U': '000516364540', 'V': '002640', 'W': '0016233640', 'X': '0046 4006', 'Y': '002240 2226', 'Z': '00400646',
  '0': '103041453616050110 1531', '1': '112026 1636', '2': '01103041420646', '3': '01103041423323 334445361605',
  '4': '300444 3036', '5': '400003334445361605', '6': '4130100105163645443303', '7': '004026',
  '8': '103041423313020110 3344453616050413', '9': '0516364541301001021343',
  '.': '2526', ',': '252617', '!': '2024 2526', '?': '01103041422324 2526', ':': '2122 2526', ';': '2122 252617',
  '-': '0343', '+': '0343 2125', '/': '4006', '%': '0010110100 3545463635 4006', "'": '2012', '(': '30121436', ')': '10323416',
  '"': '1012 3032', '=': '0242 0444', '*': '1135 3115 0343', '<': '410345', '>': '014305', '_': '0646', '\u00b7': '2223',
  '#': '1016 3036 0242 0444', '&': '46131120313205163644', '\u00b0': '1020211110',
  '\u039c': '0208 0516364542',              /* micro / mu */
  '\ue06d': '0206 03122326 23324346',        /* lowercase m (for \u00b5m), has no case mapping */
  '\u03a4': '0242 222536',                  /* tau */
  '\u0398': '103041453616050110 0343',      /* theta */
  '\u0394': '06204606',                     /* delta */
  '\u03a3': '4000230646',                   /* sigma */
};
const GL = {};
for (const k in GSRC) GL[k] = GSRC[k].split(' ').map(s => s.match(/../g).map(p => [+p[0], +p[1]]));
const ACCENT = { '\u00c0': ['A', 'g'], '\u00c8': ['E', 'g'], '\u00c9': ['E', 'a'], '\u00cc': ['I', 'g'], '\u00d2': ['O', 'g'], '\u00d9': ['U', 'g'], '\u00dc': ['U', 'd'] };
const ACC_STROKES = { g: [[[1.1, -2.3], [2.5, -0.9]]], a: [[[1.5, -0.9], [2.9, -2.3]]], d: [[[0.8, -1.6], [1.0, -1.6]], [[3.0, -1.6], [3.2, -1.6]]] };
const _tp = new Map();
function txtPath(str, size) {
  const key = size + '|' + str; let r = _tp.get(key); if (r) return r;
  if (_tp.size > 900) _tp.clear();
  const u = size / 6, P = new Path2D();
  for (let i = 0; i < str.length; i++) {
    let ch = str[i]; const ox = i * 6 * u;
    const ac = ACCENT[ch]; if (ac) { ch = ac[0]; for (const s of ACC_STROKES[ac[1]]) { P.moveTo(ox + s[0][0] * u, s[0][1] * u); P.lineTo(ox + s[1][0] * u, s[1][1] * u); } }
    if (ch === ' ') continue;
    const strokes = GL[ch] || GL['?'];
    for (const st of strokes) { P.moveTo(ox + st[0][0] * u, st[0][1] * u); for (let k = 1; k < st.length; k++) P.lineTo(ox + st[k][0] * u, st[k][1] * u); }
  }
  r = { P, w: str.length ? (str.length * 6 - 2) * u : 0 }; _tp.set(key, r); return r;
}
const UM = '\u00b5\ue06d';   /* micrometre unit: upper() keeps the small m */
const upper = (s) => String(s).toUpperCase();
function txtW(str, size) { str = String(str); return str.length ? (str.length * 6 - 2) * size / 6 : 0; }

/* ---------------- canvas / view ---------------- */
const cv = document.getElementById('screen');
let ctx = cv.getContext("2d");
const MAINCTX = ctx;
const VIEW = { s: 1, ox: 0, oy: 0, cw: 1280, ch: 720, dpr: 1, ver: 0 };
const TR = { s: 1, ox: 0, oy: 0 };   /* current logical->pixel transform (the cache layers swap it) */
const _vig = { c: null, key: '' };
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let cw = Math.round(window.innerWidth * dpr), ch = Math.round(window.innerHeight * dpr);
  if (cw > 2560) { ch = Math.round(ch * 2560 / cw); cw = 2560; }
  cw = Math.max(320, cw); ch = Math.max(180, ch);
  cv.width = cw; cv.height = ch;
  VIEW.cw = cw; VIEW.ch = ch; VIEW.dpr = dpr;
  VIEW.s = Math.min(cw / W, ch / H); VIEW.ox = (cw - W * VIEW.s) / 2; VIEW.oy = (ch - H * VIEW.s) / 2; VIEW.ver++;
  TR.s = VIEW.s; TR.ox = VIEW.ox; TR.oy = VIEW.oy;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch);
  _vig.c = null;
}
window.addEventListener('resize', resize);
function baseT() { ctx.setTransform(TR.s, 0, 0, TR.s, TR.ox, TR.oy); }
const PERSIST = { v: 1 - RC.display.afterglow, base: 1 - RC.display.afterglow };
function frameBegin() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,' + PERSIST.v + ')'; ctx.fillRect(0, 0, VIEW.cw, VIEW.ch);
  baseT(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
}
function frameEnd() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  if (CFG.crt) {
    if (!_vig.c) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 144; const x = c.getContext('2d');
      const gr = x.createRadialGradient(128, 72, 40, 128, 72, 160); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.65, 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.42)');
      x.fillStyle = gr; x.fillRect(0, 0, 256, 144); _vig.c = c;
    }
    ctx.drawImage(_vig.c, 0, 0, VIEW.cw, VIEW.ch);
    if (Math.random() < 0.5) { ctx.fillStyle = 'rgba(0,0,0,' + (0.03 * Math.random()).toFixed(3) + ')'; ctx.fillRect(0, 0, VIEW.cw, VIEW.ch); }
  }
}
/* ---------------- stroking with glow ---------------- */
function strokeCur(col, lw, a, P, gw) {
  if (a <= 0.004) return;
  ctx.strokeStyle = col;
  if (CFG.glow === 0) { ctx.globalAlpha = Math.min(1, a); ctx.lineWidth = lw * 1.2; P ? ctx.stroke(P) : ctx.stroke(); return; }
  if (CFG.glow === 2) {
    ctx.shadowColor = col; ctx.shadowBlur = 9 * VIEW.s; ctx.globalAlpha = Math.min(1, a); ctx.lineWidth = lw; P ? ctx.stroke(P) : ctx.stroke(); ctx.shadowBlur = 0; return;
  }
  ctx.globalAlpha = Math.min(1, a * 0.2); ctx.lineWidth = lw + (gw === undefined ? 5.2 : gw); P ? ctx.stroke(P) : ctx.stroke();
  ctx.globalAlpha = Math.min(1, a); ctx.lineWidth = lw; P ? ctx.stroke(P) : ctx.stroke();
}
function poly(pts, col, lw, a, closed) {
  if (pts.length < 2) return;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); if (closed) ctx.closePath();
  strokeCur(col, lw || 1.6, a === undefined ? 1 : a);
}
function seg(x0, y0, x1, y1, col, lw, a) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); strokeCur(col, lw || 1.6, a === undefined ? 1 : a); }
function circ(x, y, r, col, lw, a) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); strokeCur(col, lw || 1.6, a === undefined ? 1 : a); }
function rectS(x, y, w, h, col, lw, a) { ctx.beginPath(); ctx.rect(x, y, w, h); strokeCur(col, lw || 1.4, a === undefined ? 1 : a); }
function dashS(x0, y0, x1, y1, col, lw, a, on, off) { ctx.setLineDash([on || 6, off || 5]); seg(x0, y0, x1, y1, col, lw, a); ctx.setLineDash([]); }
function diamond(x, y, r, col, lw, a) { poly([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], col, lw, a, true); }
function fillBlack(x, y, w, h, a) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a === undefined ? 0.92 : a; ctx.fillStyle = '#000'; ctx.fillRect(x, y, w, h); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; }
function glowFill(x, y, r, col, a) { // soft radial bloom (cheap, cached gradient not needed at this count)
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); const c = hexRGB(col);
  g.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'); g.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)');
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
/* text: (x,y) = top-left of cap height; align 'l' | 'c' | 'r' */
function txt(str, x, y, size, col, a, align) {
  str = upper(str); if (!str.length) return;
  const t = txtPath(str, size);
  if (align === 'c') x -= t.w / 2; else if (align === 'r') x -= t.w;
  ctx.setTransform(TR.s, 0, 0, TR.s, TR.ox + x * TR.s, TR.oy + y * TR.s);
  strokeCur(col, clamp(size * 0.085, 1.05, 4.2), a === undefined ? 1 : a, t.P, size < 20 ? 2.4 : 5.2);
  baseT();
}
const txtC = (s, cx, y, size, col, a) => txt(s, cx, y, size, col, a, 'c');
const txtR = (s, rx, y, size, col, a) => txt(s, rx, y, size, col, a, 'r');
function wrapPx(str, size, maxW) {
  const out = []; str = upper(str);
  for (const para of str.split('|')) {
    let cur = '';
    for (const w of para.split(' ')) { const t = cur ? cur + ' ' + w : w; if (txtW(t, size) > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
    out.push(cur);
  }
  return out;
}
function para(str, x, y, size, col, maxW, a, align, lh) {
  const ls = wrapPx(str, size, maxW); lh = lh || size * 1.55;
  ls.forEach((l, i) => txt(l, align === 'c' ? x : x, y + i * lh, size, col, a, align || 'l'));
  return ls.length * lh;
}
/* ---------------- FX: radial bursts, floating text ---------------- */
const FX = { rays: [], floats: [], flash: 0, shake: 0 };
function fxBurst(x, y, n, col, r0, r1, life, jit) { FX.rays.push({ x, y, n, col, r0, r1, life, age: 0, ph: Math.random() * 6.28, jit: jit || 0.25 }); }
function floatText(str, x, y, col, size) { FX.floats.push({ t: str, x, y, c: col, s: size || 15, age: 0, life: 1300 }); }
function fxUpdate(dt) {
  for (let i = FX.rays.length - 1; i >= 0; i--) { FX.rays[i].age += dt; if (FX.rays[i].age > FX.rays[i].life) FX.rays.splice(i, 1); }
  for (let i = FX.floats.length - 1; i >= 0; i--) { const f = FX.floats[i]; f.age += dt; f.y -= dt * 0.03; if (f.age > f.life) FX.floats.splice(i, 1); }
  FX.flash = Math.max(0, FX.flash - dt); FX.shake = Math.max(0, FX.shake - dt * 0.02);
}
function fxDraw() {
  for (const r of FX.rays) {
    const u = r.age / r.life, e = 1 - (1 - u) * (1 - u);
    ctx.beginPath();
    for (let k = 0; k < r.n; k++) {
      const a = r.ph + k / r.n * 6.2832 + Math.sin(k * 12.9 + r.ph) * r.jit, i0 = lerp(r.r0, r.r1, e) , i1 = i0 + (r.r1 - r.r0) * 0.35 * (1 - u) + 2;
      ctx.moveTo(r.x + Math.cos(a) * i0, r.y + Math.sin(a) * i0); ctx.lineTo(r.x + Math.cos(a) * i1, r.y + Math.sin(a) * i1);
    }
    strokeCur(r.col, 1.5, 1 - u);
  }
  for (const f of FX.floats) txtC(f.t, f.x, f.y, f.s, f.c, Math.min(1, (1 - f.age / f.life) * 1.6));
}
function fxReset() { FX.rays.length = 0; FX.floats.length = 0; FX.flash = 0; FX.shake = 0; }
