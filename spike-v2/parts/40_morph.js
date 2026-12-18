/* ===================================================================
   MORPHOLOGY  -  procedurally generated layer-5 thick-tufted pyramidal cell
   (seeded, in micrometres, soma at the origin, y up, pia at y ~ +950).
   Compartment: {i,p,x0,y0,x1,y1,r,len,d,type}   d = path distance from soma (end of compartment)
   types: soma trunk oblique tuft basal ais axon axonc
   An SWC string can replace the generator: set EMBEDDED_SWC (see parseSWC / toSWC).
   =================================================================== */
const EMBEDDED_SWC = null;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const APICAL = { trunk: 1, oblique: 1, tuft: 1 };
function generateL5(seed) {
  const R = mulberry32(seed * 9973 + 17), gs = () => gauss(R), comps = [];
  comps.push({ i: 0, p: -1, x0: 0, y0: 0, x1: 0, y1: 0, r: 11, len: 0, d: 0, type: 'soma' });
  function grow(parent, x, y, hdg, len, r0, r1, type, o) {
    o = o || {}; const step = o.step || 7, n = Math.max(2, Math.round(len / step)); let p = parent;
    for (let k = 0; k < n; k++) {
      const r = lerp(r0, r1, (k + 0.5) / n);
      hdg += gs() * (o.jit || 0.08);
      if (o.to !== undefined) hdg += angDiff(o.to, hdg) * (o.k || 0.03);
      if (o.ymax !== undefined && y > o.ymax) hdg += angDiff(Math.cos(hdg) >= 0 ? 0.08 : Math.PI - 0.08, hdg) * 0.3;
      const l = step * (0.9 + 0.2 * R()), nx = x + Math.cos(hdg) * l, ny = y + Math.sin(hdg) * l, i = comps.length;
      comps.push({ i, p, x0: x, y0: y, x1: nx, y1: ny, r, len: l, d: comps[p].d + l, type });
      p = i; x = nx; y = ny;
    }
    return { last: p, x, y, hdg, r: r1 };
  }
  const nearY = (list, y) => { let b = list[0], bd = 1e9; for (const i of list) { const dd = Math.abs(comps[i].y1 - y); if (dd < bd) { bd = dd; b = i; } } return b; };
  /* apical trunk */
  const tr = grow(0, 0, 11, Math.PI / 2, 785, 3.4, 1.9, 'trunk', { jit: 0.05, to: Math.PI / 2, k: 0.06, step: 8 });
  const trunkIdx = []; for (let i = 1; i < comps.length; i++) trunkIdx.push(i);
  /* obliques (index 2 is the long, unbranched one used by level 3) */
  const OY = [105, 165, 245, 335, 425, 520, 625], longIdx = 2; let side = R() < 0.5 ? -1 : 1;
  const obl = [];
  OY.forEach((oy, k) => {
    side = k === longIdx ? 1 : -side;
    const a = (k === longIdx ? 58 : 35 + R() * 35) * Math.PI / 180, att = comps[nearY(trunkIdx, oy)];
    const hd = Math.PI / 2 - side * a, to = side > 0 ? 0.55 : Math.PI - 0.55, len = k === longIdx ? 340 : 120 + R() * 100;
    const start = comps.length;
    if (k !== longIdx && R() < 0.6) {
      const f = grow(att.i, att.x1, att.y1, hd, len * 0.55, 1.25, 0.9, 'oblique', { jit: 0.1, to, k: 0.02 });
      grow(f.last, f.x, f.y, f.hdg + 0.45, len * 0.45, 0.8, 0.4, 'oblique', { jit: 0.1, to, k: 0.02 });
      grow(f.last, f.x, f.y, f.hdg - 0.45, len * 0.45, 0.8, 0.4, 'oblique', { jit: 0.1, to, k: 0.02 });
    } else grow(att.i, att.x1, att.y1, hd, len, k === longIdx ? 1.15 : 1.25, 0.5, 'oblique', { jit: 0.09, to, k: 0.02 });
    obl.push({ first: start, long: k === longIdx });
  });
  /* apical tuft: 2 -> 4 -> 8 -> 16 tips */
  const LENS = [95, 80, 68, 58];
  function tuft(parent, x, y, hdg, depth, r0) {
    const dir = Math.cos(hdg) >= 0 ? 1 : -1, r1 = Math.max(0.4, r0 * 0.78);
    const f = grow(parent, x, y, hdg, LENS[depth] * (0.85 + R() * 0.3), r0, r1, 'tuft', { jit: 0.1, to: Math.PI / 2 - dir * 0.72, k: 0.03, ymax: 950 });
    if (depth < 3) { const rd = Math.max(0.35, f.r * 0.7); tuft(f.last, f.x, f.y, f.hdg - 0.3 - R() * 0.25, depth + 1, rd); tuft(f.last, f.x, f.y, f.hdg + 0.3 + R() * 0.25, depth + 1, rd); }
  }
  tuft(tr.last, tr.x, tr.y, Math.PI / 2 - 0.3, 0, 1.45);
  tuft(tr.last, tr.x, tr.y, Math.PI / 2 + 0.3, 0, 1.45);
  /* basal dendrites */
  const BA = [188, 214, 248, 292, 326, 352];
  BA.forEach((deg) => {
    const hd = (deg + (R() - 0.5) * 22) * Math.PI / 180, sx = Math.cos(hd) * 10, sy = Math.sin(hd) * 10 - 2;
    const f = grow(0, sx, sy, hd, 65 + R() * 40, 1.8, 1.2, 'basal', { jit: 0.12, to: hd, k: 0.01 });
    [-1, 1].forEach((sg) => {
      const f2 = grow(f.last, f.x, f.y, f.hdg + sg * (0.35 + R() * 0.3), 55 + R() * 45, 1.2, 0.8, 'basal', { jit: 0.13 });
      if (R() < 0.55) [-1, 1].forEach((sg2) => grow(f2.last, f2.x, f2.y, f2.hdg + sg2 * (0.3 + R() * 0.3), 35 + R() * 35, 0.8, 0.45, 'basal', { jit: 0.14 }));
    });
  });
  /* axon: initial segment, descending main axon, collaterals */
  const ais = grow(0, 0, -11, -Math.PI / 2, 38, 0.85, 0.75, 'ais', { jit: 0.02, step: 6 });
  const ax0 = comps.length;
  const axm = grow(ais.last, ais.x, ais.y, -Math.PI / 2, 275, 0.65, 0.5, 'axon', { jit: 0.04, to: -Math.PI / 2, k: 0.04, step: 9 });
  const axIdx = []; for (let i = ax0; i < comps.length; i++) axIdx.push(i);
  [[-95, -1, 105], [-170, 1, 115], [-235, -1, 90]].forEach(([ay, sd, ln]) => {
    const at = comps[nearY(axIdx, ay)];
    grow(at.i, at.x1, at.y1, -Math.PI / 2 + sd * 1.15, ln, 0.45, 0.35, 'axonc', { jit: 0.12, to: -Math.PI / 2 + sd * 1.45, k: 0.03, step: 8 });
  });
  /* decorations */
  const spines = [];
  for (const c of comps) {
    if (!(c.type === 'basal' || c.type === 'oblique' || c.type === 'tuft') || c.r > 1.35 || R() > 0.5) continue;
    const mx = (c.x0 + c.x1) / 2, my = (c.y0 + c.y1) / 2, ang = Math.atan2(c.y1 - c.y0, c.x1 - c.x0) + (R() < 0.5 ? 1 : -1) * (1.2 + R() * 0.5), L = 3 + R() * 3.5;
    spines.push([mx, my, mx + Math.cos(ang) * L, my + Math.sin(ang) * L]);
  }
  const boutons = []; for (const c of comps) if (c.type === 'axonc' && (c.i % 4) === 0) boutons.push([c.x1, c.y1]);
  const soma = [[0, 15], [6, 9], [10, 0], [9, -8], [5, -12], [0, -13], [-5, -12], [-9, -8], [-10, 0], [-6, 9]];
  const m = { comps, soma, spines, boutons, seed, source: 'generated', longObl: obl.find(o => o.long).first };
  finishMorph(m);
  const tf = comps.filter(c => c.type === 'tuft'), xs = tf.map(c => c.x1), tuftW = Math.max.apply(null, xs) - Math.min.apply(null, xs);
  m.ok = tuftW >= 300 && tuftW <= 400 && m.stats.height >= 900 && m.stats.height <= 1060;
  return m;
}
/* bounds, branches, stats; works for generated and SWC morphologies */
function finishMorph(m) {
  const cs = m.comps; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const kids = cs.map(() => 0); for (const c of cs) if (c.p >= 0) kids[c.p]++;
  for (const c of cs) { x0 = Math.min(x0, c.x1); x1 = Math.max(x1, c.x1); y0 = Math.min(y0, c.y1); y1 = Math.max(y1, c.y1); }
  m.bounds = { x0, x1, y0, y1 }; m.kids = kids;
  const br = []; const brOf = new Array(cs.length).fill(-1);
  for (const c of cs) {
    if (c.i === 0) continue;
    const pb = c.p > 0 ? brOf[c.p] : -1;
    if (pb >= 0 && kids[c.p] === 1 && br[pb].type === c.type) { brOf[c.i] = pb; br[pb].comps.push(c.i); }
    else { brOf[c.i] = br.length; br.push({ id: br.length, type: c.type, comps: [c.i], parent: c.p }); }
  }
  m.branches = br; m.brOf = brOf;
  const dend = cs.filter(c => APICAL[c.type] || c.type === 'basal');
  const tf = cs.filter(c => c.type === 'tuft');
  m.stats = {
    n: cs.length, height: Math.max.apply(null, dend.map(c => c.y1)) - 0,
    tuftW: tf.length ? Math.max.apply(null, tf.map(c => c.x1)) - Math.min.apply(null, tf.map(c => c.x1)) : 0,
    basalN: br.filter(b => b.type === 'basal' && b.parent === 0).length,
    obliqueN: br.filter(b => b.type === 'oblique' && cs[b.parent].type === 'trunk').length,
    bifY: (() => { const t = cs.filter(c => c.type === 'trunk'); return t.length ? t[t.length - 1].y1 : 0; })(),
    collaterals: br.filter(b => b.type === 'axonc').length,
    basalReach: Math.max.apply(null, cs.filter(c => c.type === 'basal').map(c => Math.hypot(c.x1, c.y1))),
  };
}
function buildMorphology(seed) {
  if (typeof EMBEDDED_SWC === 'string' && EMBEDDED_SWC) return morphFromSWC(EMBEDDED_SWC);
  let m = null;
  for (let s = seed || 1; s < (seed || 1) + 400; s++) { m = generateL5(s); if (m.ok) return m; }
  return m;
}
/* ---- SWC: n type x y z r parent (type 1 soma 2 axon 3 basal 4 apical) ---- */
function toSWC(m) {
  const L = ['# SPIKE VECTOR generated L5 pyramid  seed ' + m.seed, '1 1 0 0 0 11 -1'];
  for (const c of m.comps) if (c.i > 0) { const t = c.type === 'ais' || c.type === 'axon' || c.type === 'axonc' ? 2 : c.type === 'basal' ? 3 : 4; L.push((c.i + 1) + ' ' + t + ' ' + c.x1.toFixed(2) + ' ' + c.y1.toFixed(2) + ' 0 ' + c.r.toFixed(2) + ' ' + (c.p + 1)); }
  return L.join('\n');
}
function morphFromSWC(text) {
  const pts = {}, order = [];
  for (const line of text.split('\n')) {
    const s = line.trim(); if (!s || s[0] === '#') continue; const f = s.split(/\s+/).map(Number); if (f.length < 7) continue;
    pts[f[0]] = { id: f[0], t: f[1], x: f[2], y: f[3], r: f[5], par: f[6] }; order.push(f[0]);
  }
  const root = pts[order.find(id => pts[id].t === 1) || order[0]], ox = root.x, oy = root.y, idx = {}, comps = [{ i: 0, p: -1, x0: 0, y0: 0, x1: 0, y1: 0, r: root.r || 10, len: 0, d: 0, type: 'soma' }];
  idx[root.id] = 0;
  for (const id of order) {
    const q = pts[id]; if (q.id === root.id) continue;
    if (q.t === 1) { idx[id] = 0; continue; }
    const par = pts[q.par], pi = idx[q.par] === undefined ? 0 : idx[q.par], pc = comps[pi];
    const x1 = q.x - ox, y1 = q.y - oy, x0 = pc.x1, y0 = pc.y1, len = Math.hypot(x1 - x0, y1 - y0) || 0.01;
    const c = { i: comps.length, p: pi, x0, y0, x1, y1, r: q.r, len, d: pc.d + len, type: q.t === 2 ? 'axon' : q.t === 3 ? 'basal' : 'apical' };
    idx[id] = c.i; comps.push(c);
  }
  /* classify apical: trunk = path to the highest tip; side branches below 75% of the height are obliques, others tuft */
  let top = null; for (const c of comps) if (c.type === 'apical' && (!top || c.y1 > top.y1)) top = c;
  const trunk = new Set(); for (let c = top; c && c.i > 0; c = comps[c.p]) trunk.add(c.i);
  const maxY = top ? top.y1 : 1;
  for (const c of comps) if (c.type === 'apical') {
    if (trunk.has(c.i)) c.type = c.y1 > 0.82 * maxY ? 'tuft' : 'trunk';
    else { let a = c; while (a.p > 0 && !trunk.has(a.p)) a = comps[a.p]; c.type = comps[a.p].y1 < 0.75 * maxY ? 'oblique' : 'tuft'; }
  }
  const m = { comps, soma: [[0, 15], [8, 5], [8, -8], [0, -13], [-8, -8], [-8, 5]], spines: [], boutons: [], seed: 0, source: 'swc', longObl: -1 };
  finishMorph(m); m.ok = true; return m;
}
/* ---- geometry helpers used by the levels ---- */
const compMidD = (m, ci) => m.comps[ci].d - m.comps[ci].len / 2;
function chainOf(m, ci) { const a = []; for (let c = ci; c > 0; c = m.comps[c].p) a.push(c); return a; }
/* comp of given type(s) whose mid path-distance is closest to dist, not on a branch in `avoid` */
function findSite(m, types, dist, avoid) {
  let best = -1, bd = 1e9;
  for (const c of m.comps) {
    if (c.i === 0 || !types.includes(c.type)) continue;
    const b = m.brOf[c.i]; if (avoid && avoid.has(rootBranchKey(m, c.i))) continue;
    const dd = Math.abs(compMidD(m, c.i) - dist); if (dd < bd) { bd = dd; best = c.i; }
  }
  return best;
}
/* identifies the primary dendrite a compartment belongs to (basal: child of soma; oblique: its own origin) */
function rootBranchKey(m, ci) {
  let c = ci; const cs = m.comps;
  while (cs[c].p > 0 && cs[cs[c].p].type === cs[c].type) c = cs[c].p;
  return cs[c].type + ':' + c;
}
/* polyline from a synapse on comp ci back to the soma: [{x,y}], with cumulative lengths */
function synPath(m, ci) {
  const c = m.comps[ci], pts = [{ x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 }];
  for (const k of chainOf(m, ci)) pts.push({ x: m.comps[k].x0, y: m.comps[k].y0 });
  let cum = 0; pts[0].c = 0; for (let i = 1; i < pts.length; i++) { cum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); pts[i].c = cum; }
  return { pts, len: cum, chain: chainOf(m, ci) };
}
function pathAt(path, u) {
  u = clamp(u, 0, 1); const L = path.len * u, p = path.pts;
  for (let i = 1; i < p.length; i++) if (p[i].c >= L) { const f = (L - p[i - 1].c) / Math.max(1e-6, p[i].c - p[i - 1].c); return { x: lerp(p[i - 1].x, p[i].x, f), y: lerp(p[i - 1].y, p[i].y, f) }; }
  return p[p.length - 1];
}
