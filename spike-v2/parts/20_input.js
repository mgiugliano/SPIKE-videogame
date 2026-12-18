/* ===================================================================
   INPUT  -  keyboard (event.code), Gamepad API, optional Web Serial.
   Emits press(btn)/release(btn) for the configured buttons S1..Sn and START.
   =================================================================== */
const Input = {
  down: {},
  lastSrc: '-', lastT: 0, lastActivity: performance.now(),
  codeMap: {}, capture: null, rawKey: null, fsTried: false,
  serialStatus: '', gpPrev: {}, holdMs: 0, holdFired: false,
  rebuild() {
    this.down = {}; for (const b of BTN) this.down[b] = false; this.down.START = false; this.gpPrev = {};
    this.codeMap = {};
    for (const b in CFG.keys) for (const c of CFG.keys[b]) this.codeMap[c] = b;
  },
  press(btn, src) {
    if (this.down[btn] && src === 'key') return;
    this.down[btn] = true;
    this.lastSrc = src || 'api'; this.lastT = Math.round(performance.now()); this.lastActivity = performance.now();
    AUD.wake();
    if (btn === 'START' && !this.fsTried && !document.fullscreenElement) {
      this.fsTried = true;
      try { const p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    }
    if (window.GAME) GAME.onPress(btn);
  },
  release(btn, src) {
    if (!this.down[btn]) return;
    this.down[btn] = false;
    this.lastSrc = src || 'api'; this.lastT = Math.round(performance.now());
    if (window.GAME) GAME.onRelease(btn);
  },
  /* hold START + the last button for 3 s opens settings (called each frame) */
  pollHold(dt) {
    if (this.down.START && this.down[BTN[BTN.length - 1]]) {
      this.holdMs += dt;
      if (this.holdMs >= 3000 && !this.holdFired) { this.holdFired = true; GAME.openSettings(); }
    } else { this.holdMs = 0; this.holdFired = false; }
  },
  pollGamepads() {
    if (!navigator.getGamepads) return;
    let pads; try { pads = navigator.getGamepads(); } catch (e) { return; }
    const now = {};
    for (const p of pads) {
      if (!p) continue;
      const bs = p.buttons;
      const st = (i) => i !== undefined && bs[i] && (bs[i].pressed || bs[i].value > 0.5);
      BTN.forEach((id, n) => { now[id] = now[id] || st(RC.gamepad.buttons[n]); });
      now.START = now.START || RC.gamepad.start.some(st);
    }
    for (const b of BTN.concat(['START'])) {
      const was = !!this.gpPrev[b], is = !!now[b];
      if (is && !was) this.press(b, 'pad'); else if (!is && was) this.release(b, 'pad');
      this.gpPrev[b] = is;
    }
  },
};
function onKeyDown(e) {
  if (e.code === 'F1') { e.preventDefault(); if (!e.repeat) GAME.openSettings(); return; }
  if (e.code === 'F2') { e.preventDefault(); if (!e.repeat) { CFG.debug = !CFG.debug; } return; }
  if (e.repeat) { if (Input.codeMap[e.code] || e.code === 'Space') e.preventDefault(); return; }
  if (Input.capture) { e.preventDefault(); const cb = Input.capture; Input.capture = null; cb(e.code); return; }
  if (CFG.debug && /^Digit[1-8]$/.test(e.code)) { GAME.setLevel(+e.code.slice(5)); return; }
  const b = Input.codeMap[e.code];
  if (b) { e.preventDefault(); Input.press(b, 'key'); return; }
  if (Input.rawKey && Input.rawKey(e)) { e.preventDefault(); return; }
  if (e.code === 'Space' || e.code === 'Enter') e.preventDefault();
}
function onKeyUp(e) { const b = Input.codeMap[e.code]; if (b) { e.preventDefault(); Input.release(b, 'key'); } }
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
INPUT_READY = true;
window.addEventListener('blur', () => { for (const b in Input.down) Input.release(b, 'blur'); });
window.addEventListener('pointerdown', () => { Input.press('START', 'pointer'); setTimeout(() => Input.release('START', 'pointer'), 80); });

/* ---- Web Serial: one port, two directions (Chrome/Edge only; everything else works without it).  All settings: CONFIG.serial.
   IN  (boards without native USB, e.g. Uno / classic ESP32): CONFIG.serial.inputChars  (uppercase = press, lowercase = release).
   OUT (button lamps, e.g. Raspberry Pi Pico running as USB keyboard + serial): one ASCII command per line:
     A       attract chase animation          O     game mode: lamps follow presses + mask only
     F       spike flash (all lamps ~120 ms)  B     blink all lamps 3x (boss warning, access granted)
     W       inward wave S1->S4 (Level 3)     M<h>  steady mask, hex, bit i = button i+1, bit N = START (N buttons; 4 buttons: M5 = S1+S3)
   A board that sends keys over HID must NOT also echo them on serial, or presses would count twice. */
let SERIAL_MAP = {};
function buildSerialMap() {
  SERIAL_MAP = {}; const ids = BTN.concat(['START']), p = RC.serial.inputChars.press;
  ids.forEach((id, i) => { SERIAL_MAP[p[i].toLowerCase()] = id; });
}
buildSerialMap();
const LIGHTS = {
  writer: null, mask: -1, mode: '',
  send(cmd) {
    if (!this.writer || !RC.serial.lights) return;
    this.writer.write(new TextEncoder().encode(cmd + '\n')).catch(() => { this.writer = null; Input.serialStatus = 'DISCONNECTED'; });
  },
  setMask(m) { if (m !== this.mask) { this.mask = m; this.send('M' + m.toString(16).toUpperCase()); } },
  setMode(md) { if (md !== this.mode) { this.mode = md; this.mask = -1; this.send(md); } },
  flash() { this.send('F'); }, blink() { this.send('B'); }, wave() { this.send('W'); },
  onState(name) { this.setMode(name === 'attract' ? 'A' : 'O'); this.setMask(0); },
};
async function serialOpen(port) {
  await port.open({ baudRate: RC.serial.baudRate });
  Input.serialStatus = 'CONNECTED';
  try { LIGHTS.writer = port.writable.getWriter(); LIGHTS.mode = ''; LIGHTS.onState(typeof GAME !== 'undefined' ? GAME.state : 'attract'); } catch (e) { LIGHTS.writer = null; }
  const dec = new TextDecoder();
  const reader = port.readable.getReader();
  (async () => {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        for (const ch of dec.decode(value)) {
          const btn = SERIAL_MAP[ch.toLowerCase()];
          if (!btn) continue;
          if (ch === ch.toUpperCase()) Input.press(btn, 'serial'); else Input.release(btn, 'serial');
        }
      }
    } catch (e) { Input.serialStatus = 'ERROR'; }
    Input.serialStatus = 'DISCONNECTED'; LIGHTS.writer = null;
  })();
}
async function serialConnect() {
  if (!RC.serial.enabled) { Input.serialStatus = 'DISABLED'; return; }
  if (!('serial' in navigator)) { Input.serialStatus = 'NOT SUPPORTED'; return; }
  try { await serialOpen(await navigator.serial.requestPort()); } catch (e) { Input.serialStatus = 'FAILED'; }
}
// Reconnect silently to a port the user already granted (no prompt), e.g. after a reload in kiosk mode.
async function serialAuto() {
  if (!RC.serial.enabled || !RC.serial.autoReconnect || !('serial' in navigator) || location.search.includes('test')) return;
  try { const ports = await navigator.serial.getPorts(); if (ports.length) await serialOpen(ports[0]); } catch (e) { /* no lights: fine */ }
}
if (RC.serial.enabled && 'serial' in navigator) {
  if (RC.serial.autoReconnect) navigator.serial.addEventListener('connect', e => { if (!LIGHTS.writer) serialOpen(e.target || e.port).catch(() => {}); });
  setTimeout(serialAuto, 500);
}
