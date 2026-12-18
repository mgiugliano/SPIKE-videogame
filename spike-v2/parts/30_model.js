/* ===================================================================
   MODEL  -  leaky integrate-and-fire neuron with synaptic currents,
   short-term depression (Tsodyks-Markram), delays derived from the
   dendritic path length, and shunting inhibition.  Units: ms, mV.
   Forward Euler, dt = 1 ms.  (adapted from v1)
   =================================================================== */
const MODEL_DEFAULT = { EL: -70, theta: -50, Vreset: -75, tauM: 400, tref: 250, Einh: -80, tauInh: 150 };
/* The game runs ~20x slower than a real cortical cell so that effects are visible: tau_m = 400 ms instead of ~20 ms.
   Dendritic conduction is slowed in proportion (and exaggerated): DEND_V um per ms along the path. */
const DEND_V = 1.5;
const _etaCache = {};
/* eta(tauM,tauS): a unit input gives an EPSP of peak 1 mV */
function computeEta(tauM, tauS) {
  const key = tauM + '|' + tauS;
  if (_etaCache[key]) return _etaCache[key];
  let V = 0, s = 1, peak = 1e-9;
  for (let i = 0; i < 6000; i++) { V += (-V + s) / tauM; s -= s / tauS; if (V > peak) peak = V; }
  return (_etaCache[key] = 1 / peak);
}
class Neuron {
  constructor(params) {
    this.p = Object.assign({}, MODEL_DEFAULT, params || {});
    this.syn = []; this.onSpike = null; this.reset();
  }
  /* list of {w,tauS,U,tauRec,delay,comp} */
  setSynapses(list) {
    this.syn = list.map(o => Object.assign({ w: 6, tauS: 100, U: 0.3, tauRec: 1000, delay: 0, comp: 0, s: 0, r: 1, lastPress: -1e9, lastArrive: -1e9, eta: 1 }, o));
    this.refreshEta(); this.reset();
  }
  refreshEta() { for (const s of this.syn) s.eta = computeEta(this.p.tauM, s.tauS); }
  reset() {
    this.V = this.p.EL; this.t = 0; this.g = 0; this.bg = 0; this.refr = 0; this.queue = [];
    this.spikeCount = 0; this.lastSpikeT = -1e9;
    for (const s of this.syn) { s.s = 0; s.r = 1; s.lastPress = -1e9; s.lastArrive = -1e9; }
  }
  /* a press on synapse i: returns {eff, boost, delay, amp}; the EPSC arrives after the dendritic delay.
     ds_i += eta * w * r * boost * mult  on arrival;  r -= U r  (depression). nb = optional cooperativity with the distal neighbour */
  press(i, mult, nb) {
    const s = this.syn[i], eff = s.r; let boost = 1;
    const j = s.nbOf === undefined ? i - 1 : s.nbOf;
    if (nb && j >= 0) { const dn = this.t - this.syn[j].lastPress; if (dn >= 15 && dn <= nb.window) boost = nb.beta; }
    const amp = s.eta * s.w * eff * boost * (mult || 1);
    s.r -= s.U * s.r; s.lastPress = this.t;
    const d = Math.round(s.delay);
    this.queue.push({ at: this.t + d, i, amp });
    return { eff, boost, delay: d, amp };
  }
  inhibit(winh) { this.g += winh; }
  step() {
    const p = this.p; this.t++;
    if (this.queue.length) for (let k = this.queue.length - 1; k >= 0; k--) { const q = this.queue[k]; if (q.at <= this.t) { const s = this.syn[q.i]; s.s += q.amp; s.lastArrive = this.t; this.queue.splice(k, 1); } }
    let I = 0;
    for (const s of this.syn) { I += s.s; s.s -= s.s / s.tauS; s.r += (1 - s.r) / s.tauRec; }
    if (this.refr > 0) { this.refr--; this.V = p.Vreset; this.g -= this.g / p.tauInh; return false; }
    this.V += (-(this.V - p.EL) + I - this.g * (this.V - p.Einh)) / p.tauM;
    if (p.bgAmp > 0) {   /* tiny irregular background synaptic activity: Poisson excitatory and inhibitory events, mean zero */
      const pr = (p.bgRate || 60) / 1000; let j = 0;
      if (Math.random() < pr) j += p.bgAmp; if (Math.random() < pr) j -= p.bgAmp;
      this.bg += -this.bg / p.tauM + j; this.V += j;
    }
    this.g -= this.g / p.tauInh;
    if (this.V >= p.theta) {
      this.V = p.Vreset; this.refr = p.tref; this.g = 0; this.bg = 0;
      for (const s of this.syn) s.s = 0;
      this.spikeCount++; this.lastSpikeT = this.t;
      if (this.onSpike) this.onSpike(this.t);
      return true;
    }
    return false;
  }
}
/* ===================================================================
   TEMPOTRON  (Gutig & Sompolinsky 2006) - used in the finale.
   Normalised units: threshold = 1, rest = 0 (mapped to -50 / -70 mV).
     V(t)  = sum_{b,k} w[b][k] * sum_{taps t_b of button b} K(t - t_b - D_k)
     K(t)  = V0 (exp(-t/tau) - exp(-t/tauS)),  tau = 100 ms, tauS = 25 ms
     learning on error only:  dw[b][k] = +-lambda * sum_{t_b + D_k < tmax} K(tmax - t_b - D_k)
   =================================================================== */
const TT = { D: RC.levels.finale.delays.slice(), tau: 100, tauS: 25, lambda: RC.levels.finale.lambda, W: RC.levels.finale.window || 3000, T: (RC.levels.finale.window || 3000) + 500, mFire: RC.levels.finale.marginFire || 1, mSilent: RC.levels.finale.marginSilent || 1, wmin: -1, wmax: 1.5, w0: 0.03 };
TT.K = (function () {
  const n = 8000, k = new Float32Array(n); let pk = 0;
  for (let i = 0; i < n; i++) { k[i] = Math.exp(-i / TT.tau) - Math.exp(-i / TT.tauS); if (k[i] > pk) pk = k[i]; }
  for (let i = 0; i < n; i++) k[i] /= pk;
  return k;
})();
const vToMv = (vn) => MODEL_DEFAULT.EL + vn * (MODEL_DEFAULT.theta - MODEL_DEFAULT.EL);
class Tempotron {
  constructor(r, nb) { this.rnd = r || Math.random; this.nb = nb || NB; this.w = rangeN(this.nb).map(() => TT.D.map(() => this.rnd() * TT.w0)); }
  /* pattern: [{b:0..nb-1, t:ms}] -> {V, fire, tmax, vmax, tcross} */
  evaluate(pat, upTo) {
    const T = TT.T, V = new Float32Array(T), K = TT.K;
    for (const p of pat) for (let k = 0; k < TT.D.length; k++) {
      const w = this.w[p.b][k], t0 = Math.round(p.t + TT.D[k]); if (!w) continue;
      for (let i = Math.max(0, t0); i < T && i - t0 < K.length; i++) V[i] += w * K[i - t0];
    }
    let vmax = -1e9, imax = 0, cross = -1;
    for (let i = 0; i < T; i++) { if (V[i] > vmax) { vmax = V[i]; imax = i; } if (cross < 0 && V[i] >= 1) cross = i; }
    return { V, fire: cross >= 0, tmax: cross >= 0 ? cross : imax, vmax, tcross: cross, imax };
  }
  learn(pat, tmax, sign, lambda) {
    const lam = lambda || TT.lambda, dw = rangeN(this.nb).map(() => TT.D.map(() => 0));
    for (const p of pat) for (let k = 0; k < TT.D.length; k++) { const d = Math.round(tmax - p.t - TT.D[k]); if (d > 0 && d < TT.K.length) dw[p.b][k] += sign * lam * TT.K[d]; }
    for (let b = 0; b < this.nb; b++) for (let k = 0; k < TT.D.length; k++) this.w[b][k] = Math.max(TT.wmin, Math.min(TT.wmax, this.w[b][k] + dw[b][k]));
    return dw;
  }
}
/* live positive training: attempts until CONFIG streak consecutive firings (max maxAttempts); lambda adapts upward if progress stalls */
class PosTrainer {
  constructor(r, nb) { this.tt = new Tempotron(r, nb); this.n = 0; this.streak = 0; this.hist = []; this.lambda = TT.lambda; this.done = false; this.gaveUp = false; this.maxN = RC.levels.finale.maxAttempts; this.streakN = RC.levels.finale.streak; }
  trial(pat) {
    const r = this.tt.evaluate(pat); this.n++; let dw = null;
    if (r.fire) { this.streak++; if (r.vmax < TT.mFire) dw = this.tt.learn(pat, r.imax, +1, this.lambda * 0.5); } else { this.streak = 0; dw = this.tt.learn(pat, r.tmax, +1, this.lambda); }
    this.hist.push({ vmax: r.vmax, fire: r.fire });
    const h = this.hist, k = h.length;
    if (!r.fire && k >= 4 && !h.slice(-4).some(x => x.fire) && h[k - 1].vmax < h[k - 4].vmax * 1.15) this.lambda = Math.min(this.lambda * 1.5, 0.4);
    if (this.streak >= this.streakN) this.done = true; else if (this.n >= this.maxN) this.gaveUp = true;
    return { r, dw };
  }
}
const rangeN = (n) => Array.from({ length: n }, (_, i) => i);
function jitterPattern(pat, sigma, r) { return pat.map(p => ({ b: p.b, t: Math.max(0, Math.min(TT.W, Math.round(p.t + gauss(r) * sigma))) })).sort((a, b) => a.t - b.t); }
function patKey(p) { return p.map(x => x.b + ':' + Math.round(x.t / 40)).join(','); }
function reversePattern(pat) { const T = Math.max.apply(null, pat.map(p => p.t)); return pat.map(p => ({ b: p.b, t: T - p.t })).sort((a, b) => a.t - b.t); }
function shufflePattern(pat, r, nb) {
  nb = nb || NB;
  for (let tries = 0; tries < 30; tries++) {
    const perm = rangeN(nb).sort(() => r() - 0.5), out = pat.map(p => ({ b: perm[p.b], t: p.t }));
    if (patKey(out) !== patKey(pat)) return out;
  }
  return pat.map(p => ({ b: (p.b + 1) % nb, t: p.t }));
}
function randomPattern(n, T, r, nb) { nb = nb || NB; const a = []; for (let i = 0; i < n; i++) a.push({ b: Math.floor(r() * nb), t: Math.round(r() * T) }); return a.sort((x, y) => x.t - y.t); }
/* Irregular background synaptic activity: independent Poisson input on each of the nb buttons,
   total expected count = n * factor taps in a window of T ms, with a 40 ms dead time per synapse. */
function backgroundPattern(n, T, r, factor, nb) {
  nb = nb || NB; const rate = (n * (factor || 1)) / (nb * T), out = [];
  for (let b = 0; b < nb; b++) { let t = 0; for (;;) { t += -Math.log(1 - r()) / rate; if (t > T) break; out.push({ b, t: Math.round(t) }); t += 40; } }
  if (out.length < 2) out.push({ b: Math.floor(r() * nb), t: Math.round(r() * T) });
  return out.sort((x, y) => x.t - y.t);
}
function seededRnd(s) { return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
