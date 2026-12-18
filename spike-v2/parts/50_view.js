/* ===================================================================
   VIEW  -  cached layers, neuron wireframe (static cache + live activity),
   oscilloscope, HUD, panels.
   =================================================================== */
const _cc = {};
/* render fn() once into an offscreen canvas (keyed), then blit it each frame with the phosphor persistence alpha */
function cacheLayer(name, key, x, y, w, h, fn) {
  let c = _cc[name]; const s = VIEW.s;
  if (!c || c.key !== key || c.ver !== VIEW.ver) {
    const cvs = document.createElement('canvas'); cvs.width = Math.ceil(w * s); cvs.height = Math.ceil(h * s);
    const g = cvs.getContext('2d'), saved = ctx, sv = [TR.s, TR.ox, TR.oy]; ctx = g; TR.s = s; TR.ox = -x * s; TR.oy = -y * s;
    g.setTransform(s, 0, 0, s, -x * s, -y * s); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    try { fn(); } finally { ctx = saved; TR.s = sv[0]; TR.ox = sv[1]; TR.oy = sv[2]; }
    c = _cc[name] = { key, ver: VIEW.ver, cvs, x, y, w, h };
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, PERSIST.v * 1.02);
  ctx.drawImage(c.cvs, Math.round(VIEW.ox + c.x * s), Math.round(VIEW.oy + c.y * s)); baseT(); ctx.globalAlpha = 1;
}
/* ---------------- neuron geometry on screen ---------------- */
const PIA_Y = 1010, RB = 1.7;
const LAYERS = [['L1', 1010, 880], ['L2/3', 880, 560], ['L4', 560, 410], ['L5', 410, -90], ['L6', -90, -330]];
const NV = { x0: 372, ys: 0, s: 1, rect: { x: 14, y: 52, w: 700, h: 664 } };
NV.s = NV.rect.h / 1375; NV.ys = NV.rect.y + 1032 * NV.s;
const nx = (x) => NV.x0 + x * NV.s, ny = (y) => NV.ys - y * NV.s;
let MORPH = buildMorphology(1);
(function () { // helper chains
  const m = MORPH; let best = -1;
  for (const c of m.comps) if (c.type === 'axon' && (best < 0 || c.y1 < m.comps[best].y1)) best = c.i;
  m.axonTip = best; m.axonChain = chainOf(m, best).reverse();
  for (const c of m.comps) if (c.type === 'ais' ) m.aisEnd = c.i;
})();
function branchPts(m, b) {
  const cs = m.comps, P = [], R_ = []; const c0 = cs[b.comps[0]];
  P.push([c0.x0, c0.y0]); R_.push(c0.r);
  for (const i of b.comps) { P.push([cs[i].x1, cs[i].y1]); R_.push(cs[i].r); }
  return { P, R: R_ };
}
const TYPE_COL = { trunk: C.phos, oblique: C.phos, tuft: C.phos, basal: C.phos, ais: C.amber, axon: '#37d6b0', axonc: '#37d6b0' };
function drawMorphStatic(m, opts) {
  opts = opts || {};
  const nodes = (opts.labels !== false);
  /* cortical layers */
  if (nodes) {
    for (const [nm, y0, y1] of LAYERS) {
      const yy = ny(y0);
      if (nm !== 'L1') dashS(NV.rect.x, yy, NV.rect.x + NV.rect.w, yy, C.phos, 1, 0.16, 7, 7);
      if (RC.display.anatomyLabels) txt(nm, NV.rect.x + 8, ny((y0 + y1) / 2) - 6, 12, C.phos, 0.5);
    }
    seg(NV.rect.x, ny(PIA_Y), NV.rect.x + NV.rect.w, ny(PIA_Y), C.phos, 1.2, 0.4);
    if (RC.display.anatomyLabels) txt(T('pia'), NV.rect.x + 8, ny(PIA_Y) + 5, 10, C.phos, 0.55);
  }
  /* branches */
  for (const b of m.branches) {
    const { P, R: Rr } = branchPts(m, b), col = TYPE_COL[b.type] || C.phos, thick = Math.max.apply(null, Rr) * NV.s * RB;
    if (thick >= 0.95) {
      const L = [], Rt = [];
      for (let j = 0; j < P.length; j++) {
        const a = P[Math.max(0, j - 1)], c = P[Math.min(P.length - 1, j + 1)];
        let dx = c[0] - a[0], dy = c[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        const hw = Rr[Math.min(j, Rr.length - 1)] * NV.s * RB;
        const px = nx(P[j][0]), py = ny(P[j][1]);
        L.push([px - dy * hw, py - dx * hw]); Rt.push([px + dy * hw, py + dx * hw]);
      }
      poly(L, col, 1.3, 0.78); poly(Rt, col, 1.3, 0.78);
    } else poly(P.map(p => [nx(p[0]), ny(p[1])]), col, b.type === 'axon' || b.type === 'axonc' ? 1.1 : 1.25, b.type === 'ais' ? 1 : 0.7);
  }
  /* spines and boutons */
  if (m.spines.length) { ctx.beginPath(); for (const s of m.spines) { ctx.moveTo(nx(s[0]), ny(s[1])); ctx.lineTo(nx(s[2]), ny(s[3])); } strokeCur(C.phos, 1, 0.4); }
  for (const b of m.boutons) circ(nx(b[0]), ny(b[1]), 1.9, '#37d6b0', 1, 0.7);
  /* soma outline (the live brightness is drawn on top) */
  const sk = NV.s * 2.3; poly(m.soma.map(p => [nx(0) + p[0] * sk, ny(0) - p[1] * sk]), C.phos, 1.5, 0.55, true);
  if (nodes) {
    /* scale bar */
    const sx = NV.rect.x + 96, sy0 = ny(-300), sy1 = ny(-200);
    seg(sx, sy0, sx, sy1, C.phos, 1.4, 0.8); seg(sx - 4, sy0, sx + 4, sy0, C.phos, 1.4, 0.8); seg(sx - 4, sy1, sx + 4, sy1, C.phos, 1.4, 0.8);
    txt('100 \u00b5M', sx + 10, (sy0 + sy1) / 2 - 5, 11, C.phos, 0.8);
  }
}
/* anatomical labels with leader lines (static) */
function drawAnatomyLabels(m) {
  const cs = m.comps; const L = [];
  const on = (type, f) => { const a = cs.filter(c => c.type === type); return f(a); };
  const tuftTop = on('tuft', a => a.reduce((b, c) => c.y1 > b.y1 ? c : b, a[0]));
  const trunkMid = cs.find(c => c.type === 'trunk' && c.y1 > 560);
  const basal = on('basal', a => a.reduce((b, c) => c.x1 > b.x1 && c.y1 < -100 ? c : b, a[0]));
  const ais = cs.find(c => c.type === 'ais' && c.y1 < -30);
  const axm = cs.find(c => c.type === 'axon' && c.y1 < -190);
  const ob = cs.find(c => c.type === 'oblique' && c.i > m.longObl + 5 && c.x1 < -60) || cs.find(c => c.type === 'oblique' && c.x1 < -50);
  const items = [
    [tuftTop, 'a_tuft', 1, -26], [trunkMid, 'a_trunk', -1, -30], [ob, 'a_obl', -1, -20], [basal, 'a_basal', 1, 24], [ais, 'a_ais', -1, 24], [axm, 'a_axon', 1, 6],
  ];
  for (const [c, key, side, dy] of items) {
    if (!c) continue;
    const px = nx(c.x1), py = ny(c.y1), lx = px + side * (key === 'a_ais' ? 120 : 46), ly = py + dy, s = T(key);
    seg(px, py, lx, ly, C.grey, 1, 0.55);
    if (side > 0) txt(s, lx + 4, ly - 5, 11, C.grey, 0.8); else txt(s, lx - 4, ly - 5, 11, C.grey, 0.8, 'r');
  }
  txt(T('a_soma'), nx(0) - 36, ny(0) - 34, 11, C.grey, 0.8, 'r'); seg(nx(0) - 8, ny(0) - 8, nx(0) - 32, ny(0) - 28, C.grey, 1, 0.55);
}
function drawNeuronLayer(labels) {
  cacheLayer(labels ? 'neuronL' : 'neuron', CFG.lang + CFG.glow, NV.rect.x, NV.rect.y, NV.rect.w, NV.rect.h, () => { drawMorphStatic(MORPH); if (labels && RC.display.anatomyLabels) drawAnatomyLabels(MORPH); });
}
/* ---------------- live neuron activity ---------------- */
class NeuronFX {
  constructor(m, sites) {
    this.m = m; this.sites = sites || []; const n = m.comps.length;
    this.gE = new Float32Array(n); this.gB = new Float32Array(n); this.bolt = -1; this.somaPulse = 0; this.lit = new Float32Array(n);
    this.paths = this.sites.map(s => synPath(m, s.comp));
    this.chains = this.sites.map(s => { const d0 = compMidD(m, s.comp); return chainOf(m, s.comp).map(k => ({ c: k, dd: Math.max(0, d0 - compMidD(m, k)) })); });
    this.packets = []; this.flash = this.sites.map(() => 0); this.wpulse = this.sites.map(() => 0);
    this.layoutLabels();
  }
  layoutLabels() {
    const L = [];
    this.sites.forEach((s, i) => { if (s.label === false) return; const c = this.m.comps[s.comp], x = nx((c.x0 + c.x1) / 2), y = ny((c.y0 + c.y1) / 2), side = s.side || (((c.x0 + c.x1) / 2) < 0 ? -1 : 1); L.push({ i, x, y, side, ly: y - 4 }); });
    for (const side of [-1, 1]) {
      const g = L.filter(l => l.side === side).sort((a, b) => a.ly - b.ly); if (!g.length) continue;
      const cx = side > 0 ? Math.max.apply(null, g.map(l => l.x)) + 40 : Math.min.apply(null, g.map(l => l.x)) - 40;
      for (let k = 0; k < g.length; k++) { g[k].cx = cx; if (k && g[k].ly < g[k - 1].ly + 34) g[k].ly = g[k - 1].ly + 34; }
    }
    this.labels = L;
  }
  update(dt, N, now) {
    this.gE.fill(0);
    for (let i = 0; i < this.sites.length; i++) {
      const s = N.syn[i]; if (!s) continue; const a = clamp(s.s / Math.max(0.5, s.eta * s.w * 0.85), 0, 1.3);
      if (a < 0.03) continue;
      for (const q of this.chains[i]) { const g = a * Math.exp(-q.dd / 170); if (g > this.gE[q.c]) this.gE[q.c] = g; }
    }
    if (this.bolt >= 0) { this.bolt += dt; if (this.bolt > 900) this.bolt = -1; }
    this.somaPulse = Math.max(0, this.somaPulse - dt / 260);
    for (let i = 0; i < this.flash.length; i++) { this.flash[i] = Math.max(0, this.flash[i] - dt / 240); this.wpulse[i] = Math.max(0, this.wpulse[i] - dt / 700); }
    for (let i = this.packets.length - 1; i >= 0; i--) { const p = this.packets[i]; p.age += dt; if (p.age >= p.dur) { this.somaPulse = Math.max(this.somaPulse, 0.35); this.packets.splice(i, 1); } }
  }
  spike() { this.bolt = 0; this.somaPulse = 1.4; }
  sendPacket(i, dur, col, kind) { this.packets.push({ i, age: 0, dur: Math.max(60, dur), col, kind }); this.flash[i] = 1; }
  draw(opts) {
    opts = opts || {}; const m = this.m, cs = m.comps, f = opts.f || 0;
    /* dendritic depolarisation (cyan) */
    const bk = [[], [], [], []];
    for (let i = 1; i < cs.length; i++) { const g = this.gE[i]; if (g > 0.05) bk[Math.min(3, (g * 4) | 0)].push(i); }
    for (let k = 0; k < 4; k++) {
      if (!bk[k].length) continue; ctx.beginPath();
      for (const i of bk[k]) { const c = cs[i]; ctx.moveTo(nx(c.x0), ny(c.y0)); ctx.lineTo(nx(c.x1), ny(c.y1)); }
      strokeCur(opts.glowCol || C.cyan, 2.8, 0.25 + 0.2 * k + 0.1);
    }
    /* spike: axon bolt + back-propagating action potential */
    if (this.bolt >= 0) {
      const head = this.bolt * 1.25, fade = 1 - this.bolt / 900;
      ctx.beginPath(); const hot = [];
      for (const i of m.axonChain) { const c = cs[i]; if (c.d <= head + 5) { ctx.moveTo(nx(c.x0), ny(c.y0)); ctx.lineTo(nx(c.x1), ny(c.y1)); if (head - c.d < 60) hot.push(i); } }
      for (const c of cs) if (c.type === 'axonc' && c.d <= head + 5) { ctx.moveTo(nx(c.x0), ny(c.y0)); ctx.lineTo(nx(c.x1), ny(c.y1)); if (head - c.d < 60) hot.push(c.i); }
      strokeCur('#8dffe0', 2.4, 0.75 * fade);
      if (hot.length) { ctx.beginPath(); for (const i of hot) { const c = cs[i]; ctx.moveTo(nx(c.x0), ny(c.y0)); ctx.lineTo(nx(c.x1), ny(c.y1)); } strokeCur('#ffffff', 3, 1); }
      const bap = Math.max(0, 1 - this.bolt / 300); if (bap > 0.02) {
        ctx.beginPath(); for (const c of cs) { if (c.i === 0 || c.type === 'axon' || c.type === 'axonc' || c.type === 'ais') continue; const g = bap * Math.exp(-c.d / 330) * (c.d < this.bolt * 3.2 ? 1 : 0); if (g > 0.12) { ctx.moveTo(nx(c.x0), ny(c.y0)); ctx.lineTo(nx(c.x1), ny(c.y1)); } }
        strokeCur('#b8ffd8', 2.2, 0.6 * bap);
      }
    }
    /* soma */
    const sk = NV.s * 2.3, a = 0.45 + 0.55 * clamp(f, 0, 1), col = mixCol(C.phos, '#ffffff', clamp(f * f, 0, 1));
    poly(m.soma.map(p => [nx(0) + p[0] * sk, ny(0) - p[1] * sk]), col, 1.6 + 1.6 * f, a, true);
    const pulse = this.somaPulse; if (f > 0.35 || pulse > 0.05) glowFill(nx(0), ny(0), 24 + 20 * pulse, pulse > 0.5 ? '#d8fff0' : C.phos, 0.08 + 0.16 * f * f + 0.12 * Math.min(1, pulse));
    circ(nx(0), ny(0) - 1, 2.5 + 2 * f, col, 1, 0.3 + 0.5 * f);
    /* packets */
    for (const p of this.packets) {
      const path = this.paths[p.i]; if (!path) continue; const u = p.age / p.dur;
      const pts = []; for (let k = 5; k >= 0; k--) { const q = pathAt(path, u - k * 0.025); pts.push([nx(q.x), ny(q.y)]); }
      poly(pts, p.col, 2.4, 0.8); const h = pts[pts.length - 1]; circ(h[0], h[1], 3.4, '#ffffff', 1.4, 1);
    }
    /* synapse markers + labels */
    for (let i = 0; i < this.sites.length; i++) {
      const s = this.sites[i], c = cs[s.comp], x = nx((c.x0 + c.x1) / 2), y = ny((c.y0 + c.y1) / 2), sy = opts.syn ? opts.syn[i] : null, r = sy ? sy.r : 1, fl = this.flash[i], wp = this.wpulse[i];
      const sz = (opts.sizes ? opts.sizes[i] : (3.6 + 3.4 * r)) + 2 * fl + 3 * wp, col = s.col;
      diamond(x, y, sz, col, 1.8, 0.7 + 0.3 * fl);
      if (fl > 0.3) glowFill(x, y, 16, col, 0.35 * fl);
    }
    for (const l of this.labels) {
      const s = this.sites[l.i], col = s.col, cx = l.cx, ly = l.ly;
      poly([[l.x + l.side * 6, l.y], [cx - l.side * 6, ly], [cx, ly]], col, 1, 0.5);
      const tx = cx + l.side * 3;
      txt(s.label, tx, ly - 13, 12, col, 0.95, l.side > 0 ? 'l' : 'r');
      if (s.sub) txt(s.sub, tx, ly + 3, 10, C.grey, 0.9, l.side > 0 ? 'l' : 'r');
    }
  }
}
/* basket cell (inhibitory interneuron wireframe whose axon wraps the pyramidal soma) */
function drawBasket(lit, warn) {
  const cx = nx(0) - 205, cy = ny(0) + 58, sx = nx(0), sy = ny(0), col = C.mag, a = 0.14 + 0.86 * lit + (warn || 0) * 0.3;
  poly([[cx - 8, cy], [cx - 3, cy - 7], [cx + 4, cy - 7], [cx + 8, cy], [cx + 3, cy + 7], [cx - 4, cy + 7]], col, 1.6, a, true);
  const dd = [[-40, -26], [-34, 30], [-14, -44], [-6, 40], [-52, 2]];
  for (const [dx, dy] of dd) { poly([[cx + Math.sign(dx) * 7, cy + Math.sign(dy) * 4], [cx + dx * 0.6, cy + dy * 0.7], [cx + dx, cy + dy]], col, 1.1, a * 0.7); }
  const ax = [[cx + 8, cy], [cx + 50, cy - 20], [sx - 80, sy - 6], [sx - 40, sy - 18], [sx - 28, sy - 20]];
  poly(ax, col, 1.3, a * 0.9);
  ctx.beginPath(); ctx.arc(sx, sy, 22, 3.2, 6.1); strokeCur(col, 1.2, a);
  ctx.beginPath(); ctx.arc(sx, sy, 28, 3.6, 5.9); strokeCur(col, 1, a * 0.7);
  for (let k = 0; k < 9; k++) { const an = 3.2 + k * 0.33; circ(sx + Math.cos(an) * 23, sy + Math.sin(an) * 23, 1.9, col, 1.2, a); }
  seg(sx - 28, sy - 20, sx - 16, sy - 10, col, 1, a);
  txt(T('basket'), cx, cy + 44, 11, col, 0.3 + 0.7 * lit, 'c');
  if (lit > 0.05) glowFill(cx, cy, 36, col, 0.22 * lit);
}
/* ---------------- oscilloscope ---------------- */
const SC = { x: 716, y: 58, w: 546, h: 358, px: 772, py: 92, pw: 478, ph: 298, span: 5000 };
const mvY = (v) => SC.py + SC.ph * (1 - (clamp(v, -80, -40) + 80) / 40);
function scopeStatic(mode) {
  rectS(SC.x, SC.y, SC.w, SC.h, C.phos, 1.4, 0.55);
  /* corner ticks */
  for (const [x, y, dx, dy] of [[SC.x, SC.y, 1, 1], [SC.x + SC.w, SC.y, -1, 1], [SC.x, SC.y + SC.h, 1, -1], [SC.x + SC.w, SC.y + SC.h, -1, -1]]) { seg(x, y, x + dx * 14, y, C.phos, 2.2, 0.95); seg(x, y, x, y + dy * 14, C.phos, 2.2, 0.95); }
  for (let v = -80; v <= -40; v += 5) { const y = mvY(v), major = v % 10 === 0; seg(SC.px, y, SC.px + SC.pw, y, C.phos, 1, major ? 0.24 : 0.09); if (major) txtR(String(v), SC.px - 8, y - 5, 12, C.phos, 0.85); }
  txt('MV', SC.x + 8, SC.y + 8, 11, C.grey, 0.9);
  const n = mode === 'fin' ? Math.round(TT.T / 500) : 5;   /* finale: one grid line every 0.5 s of the trial */
  for (let k = 0; k <= n; k++) {
    const x = SC.px + SC.pw * k / n; seg(x, SC.py, x, SC.py + SC.ph, C.phos, 1, k === 0 || k === n ? 0.3 : 0.17);
    const al = k === n ? 'r' : k === 0 ? 'l' : 'c';
    if (mode === 'fin') { if (k % 2 === 0) txt((k / 2) + 'S', x, SC.py + SC.ph + 8, 11, C.phos, 0.7, k === 0 ? 'l' : 'c'); }
    else txt(k === n ? T('now') : '-' + (n - k) + 'S', x, SC.py + SC.ph + 8, 11, C.phos, 0.7, al);
  }
  for (let k = 0; k < n; k++) for (let j = 1; j < 5; j++) { const x = SC.px + SC.pw * (k + j / 5) / n; seg(x, SC.py + SC.ph - 4, x, SC.py + SC.ph, C.phos, 1, 0.25); }
  rectS(SC.px, SC.py, SC.pw, SC.ph, C.phos, 1.3, 0.5);
  dashS(SC.px, mvY(-50), SC.px + SC.pw, mvY(-50), C.amber, 1.7, 0.95, 9, 6);
  dashS(SC.px, mvY(-70), SC.px + SC.pw, mvY(-70), C.grey, 1.2, 0.55, 3, 7);
  txtR(T('thr_lab') + ' -50 MV', SC.px + SC.pw - 6, mvY(-50) - 15, 12, C.amber, 1);
  txtR(T('rest') + ' -70 MV', SC.px + SC.pw - 6, mvY(-70) - 15, 11, C.grey, 0.9);
  txt(T('scope_title'), SC.x + 44, SC.y + 8, 12, C.phos, 1);
}
function drawScopeFrame(mode) { cacheLayer('scope', CFG.lang + CFG.glow + mode, SC.x - 2, SC.y - 2, SC.w + 4, SC.h + 24, () => scopeStatic(mode)); }
const HN = 8192, HM = 8191;
function drawScopeTrace(L) {
  const N = L.N, now = N.t, t0 = Math.max(0, now - SC.span), k = SC.pw / SC.span;
  const X = (t) => SC.px + SC.pw - (now - t) * k;
  /* decay annotation etc. drawn behind the trace */
  if (L.scopeUnder) L.scopeUnder(X, mvY);
  ctx.beginPath(); let first = true; const sp = L.spikeLog; let si = 0; while (si < sp.length && sp[si] < t0) si++;
  for (let t = t0; t <= now; t += 3) {
    const v = L.hist[t & HM], x = X(t), y = mvY(v);
    while (si < sp.length && sp[si] <= t) { const xs = X(sp[si]); ctx.lineTo(xs, mvY(N.p.theta)); ctx.lineTo(xs, SC.py + 2); ctx.lineTo(xs, mvY(N.p.Vreset)); si++; }
    if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
  }
  if (!first) ctx.lineTo(X(now), mvY(N.V));
  strokeCur(C.cyan, 2.2, 1);
  /* spikes in white */
  ctx.beginPath(); for (const ts of sp) if (ts >= t0) { const xs = X(ts); ctx.moveTo(xs, mvY(N.p.theta)); ctx.lineTo(xs, SC.py + 2); }
  strokeCur('#ffffff', 2.4, 1);
  /* amplitude tags */
  let lastX = 1e9; const ms = L.marks;
  for (let i = ms.length - 1; i >= 0; i--) {
    const m = ms[i]; if (m.t < t0 + 150) break; const x = X(m.t); if (lastX - x < 34) continue;
    const e = m.k === 'e', y = e ? mvY(m.v) - 17 : mvY(m.v) + 7;
    txt((e ? '+' : '-') + Math.abs(m.amp).toFixed(1), x, y, 11, e ? C.cyan : C.mag, 0.95, 'c'); lastX = x;
  }
  /* live cursor */
  const cy = mvY(N.V); circ(X(now), cy, 3.6, '#ffffff', 1.5, 1); glowFill(X(now), cy, 20, C.cyan, 0.25);
  if (L.scopeOver) L.scopeOver(X, mvY);
  /* readout */
  txtR('V = ' + N.V.toFixed(1) + ' MV', SC.x + SC.w - 10, SC.y + 8, 13, N.V > N.p.theta - 3 ? C.amber : C.cyan, 1);
}
/* ---------------- HUD + panels ---------------- */
function drawHUD(score, title, timeStr, timeCol) {
  txt(T('score') + ' ' + pad6(score), 18, 15, 15, C.phos, 1);
  txt(T('hi') + ' ' + pad6(GAME.hi()), 222, 17, 13, C.grey, 0.95);
  txtC(title, 640, 15, 15, C.white, 1);
  if (timeStr) { txtR(timeStr, W - 16, 15, 15, timeCol || C.amber, 1); }
  seg(14, 44, W - 14, 44, C.phos, 1, 0.3);
}
function bandBanner(msg, col, y, size, a) {
  const w = txtW(upper(msg), size) + 60; fillBlack(640 - w / 2, y - 14, w, size + 28, 0.78);
  seg(640 - w / 2, y - 14, 640 + w / 2, y - 14, col, 1.2, 0.8 * (a === undefined ? 1 : a)); seg(640 - w / 2, y + size + 14, 640 + w / 2, y + size + 14, col, 1.2, 0.8 * (a === undefined ? 1 : a));
  txtC(msg, 640, y, size, col, a === undefined ? 1 : a);
}
function panelBox(x, y, w, h, col) {
  fillBlack(x, y, w, h, 1); rectS(x, y, w, h, col || C.phos, 1.4, 0.8);
  for (const [px, py, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { seg(px, py, px + dx * 12, py, col || C.phos, 2.4, 1); seg(px, py, px, py + dy * 12, col || C.phos, 2.4, 1); }
}
function drawPips(n, done, x, y, col, gap) {
  gap = gap || 24; const x0 = x - (n - 1) * gap / 2;
  for (let i = 0; i < n; i++) { const on = i < done; diamond(x0 + i * gap, y, Math.min(8, gap * 0.42), on ? '#ffffff' : col, on ? 2 : 1.2, on ? 1 : 0.4); if (on) glowFill(x0 + i * gap, y, 16, col, 0.3); }
}
/* button icon: coloured ring with the key letter (b = -1: START button) */
function btnIcon(b, x, y, r, lit) {
  const col = b < 0 ? HW.START : BCOL[b];
  circ(x, y, r, col, 1.8, 0.9); if (lit > 0.02) { glowFill(x, y, r * 2.4, col, 0.4 * lit); circ(x, y, r * 0.6, '#ffffff', 2.2, lit); }
  const lab = keyLabel(b); txtC(lab, x, y - r * 0.38, Math.round(r * 0.9), col, 0.95);
}
/* secondary traces strip: r_i (resources) or s_i (synaptic current) per synapse */
function drawStrip(L, y0, h) {
  const n = L.N.syn.length, gap = 10, w = (SC.w - gap * (n - 1)) / n, mode = CFG.sec, now = L.N.t, span = 5000;
  txt(T(mode === 'r' ? 'strip_r' : 'strip_s'), SC.x, y0 - 18, 11, C.grey, 0.95);
  txtR(T('strip_tog'), SC.x + SC.w, y0 - 18, 11, C.grey, 0.7);
  for (let i = 0; i < n; i++) {
    const x = SC.x + i * (w + gap), site = L.sites[i], col = site ? site.col : C.cyan, data = mode === 'r' ? L.shr[i] : L.shs[i];
    rectS(x, y0, w, h, col, 1, 0.38);
    if (mode === 'r') { dashS(x, y0 + h * 0.5, x + w, y0 + h * 0.5, col, 1, 0.15, 3, 5); }
    ctx.beginPath(); let first = true;
    for (let t = Math.max(0, now - span); t <= now; t += 20) { const v = clamp(data[t & HM], 0, 1.1) / 1.1, xx = x + w * (1 - (now - t) / span), yy = y0 + h - 3 - v * (h - 8); if (first) { ctx.moveTo(xx, yy); first = false; } else ctx.lineTo(xx, yy); }
    strokeCur(col, 1.6, 0.95);
    const s = L.N.syn[i], val = mode === 'r' ? s.r : clamp(s.s / Math.max(0.5, s.eta * s.w), 0, 9.99);
    txt((site && site.tag ? site.tag : 'S' + (i + 1)) + '  ' + val.toFixed(2), x + 5, y0 + 4, 11, col, 0.95);
  }
}
