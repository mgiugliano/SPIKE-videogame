/* ===================================================================
   FINALE  -  "Teach the cell": Tempotron trained live on the player's rhythm.
   Phases: intro -> pos (train until it fires 3x in a row) -> neg (other rhythms,
   the cell must stay silent) -> test (own rhythm / another person) -> closing.
   =================================================================== */
const DEFAULT_RHYTHM_SRC = [[0, 0], [1, 300], [2, 600], [3, 1050], [0, 1350], [2, 1800]];
const defaultRhythm = () => DEFAULT_RHYTHM_SRC.map(([b, t]) => ({ b: b % NB, t }));   /* fits any number of buttons */
const CONTACT_FR = { 1: [0.5], 2: [0.18, 0.97], 3: [0.18, 0.58, 0.97], 4: [0.18, 0.45, 0.72, 0.97] };   /* where the contacts of one button sit along its dendrite */
const FIN_SC = { y: 440, h: 112 };
class Finale {
  constructor() {
    this.clock = 0; this.phase = 'intro'; this.phaseT = 0; this.sub = '';
    this.pt = new PosTrainer(null, NB); this.tt = this.pt.tt; this.cap = null; this.ref = null; this.taps = [];
    this.disp = null; this.curve = []; this.attempts = 0; this.msg = ''; this.msgCol = C.phos; this.msgT = 0; this.retries = 0;
    this.prev = lsGet('rhythm', null); this.negList = []; this.negIdx = 0; this.negSilent = 0; this.negN = 0; this.rounds = 0; this.ownOK = false; this.cur = null;
    this.nK = TT.D.length; this.dwFlash = rangeN(NB).map(() => TT.D.map(() => 0)); this.dwVal = rangeN(NB).map(() => TT.D.map(() => 0)); this.cg = new Float32Array(NB * this.nK); this.btnFlash = rangeN(NB).map(() => 0);
    this.liveFired = false; this.vNow = 0; this.score0 = GAME.score; this.fails = 0; this.firstFire = -1; this.neg = null; this.negCat = ''; this.granted = null; this.rejected = null;
    /* NB x K contacts: button b, delay k  ->  compartment on that button's dendrite, near (k=0) to far (k=K-1).
       Extra synapse sites for 5-6 buttons are placed automatically on further basal / oblique dendrites. */
    const m = MORPH, roots = pickSites(['basal', 'oblique', 'basal', 'oblique', 'basal', 'oblique'].slice(0, NB), [130, 190, 160, 230, 105, 265].slice(0, NB)), sites = [];
    for (let b = 0; b < NB; b++) {
      const c0 = roots[b], br = m.branches[m.brOf[c0]], list = br.comps.length >= 6 ? br.comps : chainOf(m, c0).reverse();
      for (let k = 0; k < this.nK; k++) { const comp = list[Math.round(CONTACT_FR[this.nK][k] * (list.length - 1))]; sites.push({ comp, col: BCOL[b], label: k === 0 ? 'S' + (b + 1) + '  ' + keyLabel(b) : false, tag: 'S' + (b + 1) }); }
    }
    this.sites = sites; this.fx = new NeuronFX(m, sites);
    this.N = { syn: [] };
  }
  start() { AUD.playRole('finale', true); }
  setPhase(p, sub) { this.phase = p; this.sub = sub || ''; this.phaseT = 0; Input.lastActivity = performance.now(); }
  say(msg, col, ms) { this.msg = msg; this.msgCol = col || C.phos; this.msgT = TREAD(ms || 2500); }
  /* ---------- tap capture ---------- */
  capStart(kind, waitMax) { this.cap = { kind, taps: [], t0: null, wait: 0, waitMax: waitMax || 15000, lastT: 0, over: false }; this.disp = null; this.liveFired = false; }
  tapFx(b, w) {
    for (let k = 0; k < this.nK; k++) { const i = b * this.nK + k; this.fx.sendPacket(i, 120 + TT.D[k], BCOL[b]); this.cg[i] = 1; }
    this.btnFlash[b] = 1; AUD.sfx('tap', 380 + b * 140);
  }
  onPress(btn) {
    /* explanation screens: any button continues */
    if (this.phase === 'closing') { if (this.phaseT > 1500) GAME.finaleDone(); return; }
    if (this.phase === 'bridge1') { if (this.phaseT > 1000) this.beginNeg(); return; }
    if (this.phase === 'bridge2') { if (this.phaseT > 1000) this.beginTest(); return; }
    if (this.phase === 'bridge3') { if (this.phaseT > 1000) this.nextRound(); return; }
    if (btn === 'START') {
      if (this.phase === 'intro' && this.phaseT > 800) this.beginPos();
      return;
    }
    const b = BTN.indexOf(btn); if (b < 0) return;
    if (this.phase === 'intro') { if (this.phaseT > 800) this.beginPos(); return; }
    const c = this.cap; if (!c || c.over) return;
    if (c.t0 === null) c.t0 = this.clock;
    const t = this.clock - c.t0; if (t > TT.W + 50) return;
    c.taps.push({ b, t: Math.round(t) }); c.lastT = this.clock; this.tapFx(b);
  }
  capUpdate(dt) {
    const c = this.cap; if (!c || c.over) return;
    if (c.t0 === null) { c.wait += dt; if (c.wait > c.waitMax) { c.over = true; c.timeout = true; this.capDone(c); } return; }
    const el = this.clock - c.t0, n = c.taps.length;
    /* live V while tapping */
    const r = this.tt.evaluate(c.taps); this.disp = { V: r.V, upTo: Math.min(TT.T, el + 20), fire: r.fire, tcross: r.tcross, vmax: r.vmax, tmax: r.tmax, taps: c.taps, live: true };
    if (r.fire && !this.liveFired && r.tcross <= el) { this.liveFired = true; this.cellSpike(); }
    if (el >= TT.W || (n >= 24 && this.clock - c.lastT > 400) || (n >= 4 && this.clock - c.lastT > 2000)) { c.over = true; this.capDone(c); }
  }
  cellSpike() { this.fx.spike(); FX.shake = 3; fxBurst(nx(0), ny(0), 14, '#ffffff', 20, 85, 650); fxBurst(nx(0), ny(0), 10, C.cyan, 26, 115, 850); AUD.sfx('spike'); LIGHTS.flash(); }
  capDone(c) {
    const taps = c.taps.slice();
    if (c.kind === 'pos') {
      if (taps.length < 4) {
        if (c.timeout) { this.ref = this.ref || defaultRhythm(); this.runPos(this.ref.map(p => ({ b: p.b, t: p.t })), true); }
        else { this.say(T('fin_few'), C.red, 1800); AUD.sfx('bad'); this.setPhase('pos', 'retry'); }
      } else this.runPos(taps, false);
    } else if (c.kind === 'own') this.judgeTest(taps, 'own');
  }
  /* ---------- phase 1: train on the player's own rhythm ---------- */
  beginPos() { this.setPhase('pos', 'wait'); this.capStart('pos'); AUD.sfx('select'); }
  runPos(taps, dflt) {
    if (!this.ref) this.ref = taps.slice();
    this.lastTaps = taps; const pt = this.pt; this.attempts++;
    const out = pt.trial(taps), r = out.r; this.curve.push({ v: vToMv(r.vmax), fire: r.fire });
    this.disp = { V: r.V, upTo: TT.T, fire: r.fire, tcross: r.tcross, vmax: r.vmax, tmax: r.tmax, taps, live: false };
    this.lastDw = out.dw;
    if (r.fire) {
      if (!this.liveFired) this.cellSpike();
      GAME.addScore(150); floatText('+150', nx(0) + 10, ny(0) - 46, C.amber, 16);
      this.say(pt.streak >= 3 ? T('fin_learned') : T('fin_fires', pt.streak), C.phos, 2300); if (this.firstFire < 0) this.firstFire = this.attempts;
      AUD.sfx('ok');
    } else {
      this.applyFlash(out.dw, +1);
      this.say(T('fin_silent', vToMv(r.vmax).toFixed(1)), C.amber, 2300); AUD.sfx('bad');
    }
    this.setPhase('pos', 'show'); this.showT = TREAD(2300);
  }
  applyFlash(dw, sign) {
    for (let b = 0; b < NB; b++) for (let k = 0; k < this.nK; k++) { const v = dw[b][k]; this.dwVal[b][k] = v; this.dwFlash[b][k] = Math.abs(v) > 0.003 ? 1 : 0; if (Math.abs(v) > 0.003) this.fx.wpulse[b * this.nK + k] = 1; }
  }
  posNext() {
    const pt = this.pt;
    if (pt.done || pt.gaveUp) { this.say(pt.done ? T('fin_p1done') : T('fin_p1giveup'), C.cyan, 2600); this.setPhase('bridge1'); AUD.jingle('granted'); return; }
    this.setPhase('pos', 'wait'); this.capStart('pos');
  }
  /* ---------- phase 2: other rhythms, the cell must stay silent ---------- */
  beginNeg() {
    this.setPhase('neg', 'play'); const r = Math.random;
    const base = this.ref, n = base.length, list = [];
    // The "should stay silent" patterns are irregular background synaptic activity (Poisson input on all
    // synapses), at the rhythm's own rate and a bit above, plus two harder backgrounds built from the
    // player's own taps (scrambled in time order or across synapses).
    const FC = RC.levels.finale, bgF = FC.background || [1.0, 1.3, 0.8], hi = Math.max.apply(null, bgF);
    const bgGen = (f) => () => ({ pat: backgroundPattern(n, TT.W, r, f), cat: T(f === hi && bgF.length > 1 ? 'cat_bghi' : 'cat_bg') });
    const gens = bgF.map(bgGen);
    if (FC.scrambled) {   // optional, harder: the player's own taps scrambled across synapses or reversed in time
      gens.splice(2, 0, () => ({ pat: jitterPattern(shufflePattern(base, r), 40, r), cat: T('cat_shuf') }));
      gens.push(() => ({ pat: jitterPattern(reversePattern(base), 40, r), cat: T('cat_rev') }));
    }
    this.negGens = gens; this.negIdx = 0; this.negSilent = 0; this.negN = 0; this.negTrials = []; this.startNegTrial();
  }
  startNegTrial() {
    const g = this.negGens[this.negIdx % this.negGens.length], o = g(); this.negIdx++;
    const tt = this.tt; const r = tt.evaluate(o.pat);
    this.neg = { pat: o.pat, cat: o.cat, r, t: 0, rate: this.negN < 3 ? 1.5 : 3.5, k: 0, spiked: false, done: false, pauseT: 0 };
    this.negCat = o.cat; this.disp = { V: r.V, upTo: 0, fire: r.fire, tcross: r.tcross, vmax: r.vmax, tmax: r.tmax, taps: o.pat, live: true, neg: true };
    this.setPhase('neg', 'play');
  }
  negUpdate(dt) {
    const n = this.neg; if (!n) return;
    if (!n.done) {
      n.t += dt * n.rate; this.disp.upTo = Math.min(TT.T, n.t);
      while (n.k < n.pat.length && n.pat[n.k].t <= n.t) { this.tapFx(n.pat[n.k].b); n.k++; }
      if (n.r.fire && !n.spiked && n.r.tcross <= n.t) { n.spiked = true; this.cellSpike(); }
      const last = n.pat[n.pat.length - 1].t + 900;
      if (n.t >= Math.max(last, n.r.fire ? n.r.tcross + 400 : 0)) {
        n.done = true; this.negN++; this.disp.upTo = TT.T; this.disp.live = false;
        const L = Math.max(TT.lambda, this.pt.lambda);
        if (n.r.fire) {
          const dw = this.tt.learn(n.pat, n.r.tmax, -1, L); this.negSilent = 0; this.say(T('fin_false'), C.red, 1500); AUD.sfx('bad');
          if (RC.levels.finale.rehearse !== false && this.ref) {   // replay the player's rhythm silently and keep it alive
            const q = jitterPattern(this.ref, 60, Math.random), e = this.tt.evaluate(q);
            if (e.vmax < TT.mFire) { const d2 = this.tt.learn(q, e.fire ? e.imax : e.tmax, +1, L); for (let b = 0; b < NB; b++) for (let k = 0; k < this.nK; k++) dw[b][k] += d2[b][k]; }
          }
          this.applyFlash(dw, -1);
        }
        else { if (n.r.vmax >= TT.mSilent) this.tt.learn(n.pat, n.r.imax, -1, L * 0.5); this.negSilent++; GAME.addScore(50); this.say(T('fin_quiet'), C.phos, 1200); AUD.sfx('ok'); }
        this.negTrials.push(!n.r.fire); n.pauseT = TREAD(1300);
      }
    } else {
      n.pauseT -= dt;
      if (n.pauseT <= 0) {
        if ((this.negSilent >= 4 && this.negN >= 6) || this.negN >= 28) { this.setPhase('bridge2'); this.say(T('fin_p2done'), C.cyan, 2600); AUD.jingle('granted'); }
        else this.startNegTrial();
      }
    }
  }
  /* ---------- phase 3: test own rhythm, then another person ---------- */
  beginTest() { this.rounds = 0; this.nextRound(); }
  nextRound() { this.rounds++; this.ownOK = false; this.granted = null; this.setPhase('test', 'own'); this.capStart('own'); }
  judgeTest(taps, who) {
    const r = this.tt.evaluate(taps); this.disp = { V: r.V, upTo: TT.T, fire: r.fire, tcross: r.tcross, vmax: r.vmax, tmax: r.tmax, taps, live: false };
    this.lastTaps = taps;
    if (who === 'own') {
      this.ownOK = r.fire;
      if (r.fire) { if (!this.liveFired) this.cellSpike(); this.granted = true; AUD.jingle('granted'); GAME.addScore(1000); floatText('+1000', nx(0) + 10, ny(0) - 46, C.amber, 18); }
      else { this.granted = false; const dw = this.tt.learn(taps, r.tmax, +1, Math.max(TT.lambda, this.pt.lambda)); this.applyFlash(dw, +1); AUD.sfx('bad'); }
      this.setPhase('test', 'ownShow'); this.showT = TREAD(2800);
    }
  }
  endRound() {
    const ok = this.ownOK;
    if (ok || this.rounds >= 4) { this.setPhase('closing'); AUD.stop(); AUD.jingle('intermission'); lsSet('rhythm', { taps: (this.ref || defaultRhythm()).map(p => ({ b: p.b, t: p.t })), name: '' }); GAME.rhythmPending = true; }
    else { this.say(T('fin_again'), C.amber, 2200); this.setPhase('bridge3'); }
  }
  /* ---------- main update ---------- */
  update(dt) {
    this.clock += dt; this.phaseT += dt; this.msgT = Math.max(0, this.msgT - dt);
    for (let b = 0; b < NB; b++) { this.btnFlash[b] = Math.max(0, this.btnFlash[b] - dt / 240); for (let k = 0; k < this.nK; k++) this.dwFlash[b][k] = Math.max(0, this.dwFlash[b][k] - dt / 1400); }
    this.fx.update(dt, this.N, this.clock);
    for (let i = 0; i < this.cg.length; i++) {
      this.cg[i] = Math.max(0, this.cg[i] - dt / 450);
      if (this.cg[i] > 0.03) for (const q of this.fx.chains[i]) { const g = this.cg[i] * Math.exp(-q.dd / 150); if (g > this.fx.gE[q.c]) this.fx.gE[q.c] = g; }
    }
    const ph = this.phase;
    if (ph === 'pos') {
      if (this.sub === 'retry') { if (this.phaseT > TREAD(1800)) { this.setPhase('pos', 'wait'); this.capStart('pos'); } }
      else if (this.sub === 'wait') this.capUpdate(dt);
      else if (this.sub === 'show') { this.showT -= dt; if (this.showT <= 0) this.posNext(); }
    } else if (ph === 'bridge1') { if (!TIMING.wait && this.phaseT > TREAD(3200)) this.beginNeg(); }
    else if (ph === 'neg') this.negUpdate(dt);
    else if (ph === 'bridge2') { if (!TIMING.wait && this.phaseT > TREAD(3200)) this.beginTest(); }
    else if (ph === 'bridge3') { if (!TIMING.wait && this.phaseT > TREAD(2400)) this.nextRound(); }
    else if (ph === 'test') {
      if (this.sub === 'own') this.capUpdate(dt);
      else if (this.sub === 'ownShow') { this.showT -= dt; if (this.showT <= 0) this.endRound(); }
    } else if (ph === 'closing') { if (!TIMING.wait && this.phaseT > TREAD(16000)) GAME.finaleDone(); }
    /* soma brightness follows the displayed V */
    const d = this.disp; this.vNow = 0;
    if (d) { const t = Math.min((TT.T - 1), Math.max(0, Math.round(d.upTo))); this.vNow = clamp(d.V[t], 0, 1.3); if (d.fire && d.tcross >= 0 && t > d.tcross + 300) this.vNow = 0.2; }
    this.fx.somaPulse = Math.max(this.fx.somaPulse, 0);
  }
  canIdle() { return (this.phase === 'pos' && this.sub === 'wait' || this.phase === 'test' && (this.sub === 'own')) && this.cap && this.cap.t0 === null; }
  /* ---------- drawing ---------- */
  drawScopeTrace() {
    const d = this.disp, k = SC.pw / TT.T, X = (t) => SC.px + t * k;
    if (d) {
      const upTo = Math.min((TT.T - 1), Math.round(d.upTo)); ctx.beginPath(); let first = true, stop = d.fire ? d.tcross : 1e9;
      for (let t = 0; t <= upTo && t <= stop; t += 5) { const y = mvY(vToMv(d.V[t])), x = X(t); if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y); }
      if (d.fire && upTo >= stop) { ctx.lineTo(X(stop), mvY(-50)); }
      strokeCur(C.cyan, 2.4, 1);
      if (d.fire && upTo >= d.tcross) {
        const xs = X(d.tcross); seg(xs, mvY(-50), xs, SC.py + 2, '#ffffff', 2.8, 1);
        ctx.beginPath(); first = true; for (let t = d.tcross; t <= upTo; t += 10) { const y = mvY(vToMv(d.V[t])), x = X(t); if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y); } ctx.setLineDash([3, 6]); strokeCur(C.cyan, 1.4, 0.4); ctx.setLineDash([]);
      } else if (!d.fire && !d.live && d.tmax > 0) {
        const px = X(d.tmax), py = mvY(vToMv(d.vmax)); circ(px, py, 5, C.amber, 1.8, 1); seg(px, py, px, mvY(-50), C.amber, 1.2, 0.7);
        txt(T('peak') + ' ' + vToMv(d.vmax).toFixed(1), px, py - 22, 12, C.amber, 1, 'c');
      }
      /* taps */
      for (const p of d.taps) { if (p.t <= d.upTo) { const x = X(p.t); seg(x, SC.py + SC.ph - 14, x, SC.py + SC.ph - 2, BCOL[p.b], 2.4, 1); } }
      if (d.live && upTo < (TT.T - 1)) seg(X(upTo), SC.py, X(upTo), SC.py + SC.ph, C.phos, 1, 0.25);
      txtR('V = ' + vToMv(this.vNow).toFixed(1) + ' MV', SC.x + SC.w - 10, SC.y + 8, 13, this.vNow > 0.85 ? C.amber : C.cyan, 1);
    } else txtC(T('fin_scope_idle'), SC.px + SC.pw / 2, SC.py + SC.ph / 2 - 8, 16, C.grey, blink(700) ? 0.9 : 0.4);
  }
  drawCurve() {
    const x = SC.x, y = FIN_SC.y, w = SC.w, h = FIN_SC.h, px = x + 52, pw = w - 70, py = y + 22, ph = h - 40;
    rectS(x, y, w, h, C.phos, 1.2, 0.4); txt(T('curve'), x + 10, y + 7, 11, C.grey, 0.95);
    const yv = (v) => py + ph * (1 - (clamp(v, -74, -34) + 74) / 40);
    rectS(px, py, pw, ph, C.phos, 1, 0.3);
    for (const v of [-70, -60, -50, -40]) { seg(px, yv(v), px + pw, yv(v), C.phos, 1, 0.1); txtR(String(v), px - 6, yv(v) - 5, 10, C.grey, 0.85); }
    dashS(px, yv(-50), px + pw, yv(-50), C.amber, 1.5, 0.95, 8, 5); txtR(T('thr_lab'), px + pw - 4, yv(-50) - 14, 11, C.amber, 1);
    const n = 25, xs = (i) => px + pw * (i + 0.5) / n;
    for (let i = 4; i < n; i += 5) txt(String(i + 1), xs(i), py + ph + 4, 10, C.grey, 0.8, 'c');
    ctx.beginPath(); this.curve.forEach((c, i) => { const xx = xs(i), yy = yv(c.v); if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }); strokeCur(C.cyan, 1.6, 0.8);
    this.curve.forEach((c, i) => { const xx = xs(i), yy = yv(c.v); if (c.fire) { diamond(xx, yy, 5, '#ffffff', 1.8, 1); } else circ(xx, yy, 3, C.cyan, 1.6, 1); });
    txtR(T('trial') + ' ' + this.curve.length + ' / 25', x + w - 10, y + 7, 11, C.cyan, 1);
  }
  drawMatrix() {
    const K = this.nK, x0 = 524, y0 = 592, cw = Math.min(52, Math.floor(156 / K)), ch = Math.min(21, Math.floor(100 / NB) - 3), rs = ch + 3;
    txt(T('wmat'), x0, y0 - 36, 10, C.grey, 0.95);
    const by = Math.min(6, ch / 3);
    for (let b = 0; b < NB; b++) for (let k = 0; k < K; k++) {
      const w = this.tt.w[b][k], cx = x0 + 28 + k * cw, cy = y0 + 3 + b * rs, fl = this.dwFlash[b][k], zx = cx + (cw - 4) * 0.4;
      rectS(cx, cy, cw - 4, ch, BCOL[b], 1, 0.3 + 0.7 * fl);
      const v = clamp(w, -1, 1.5), bx = cx + (cw - 4) * (v + 1) / 2.5;
      if (Math.abs(v) > 0.004) { seg(zx, cy + ch - by, bx, cy + ch - by, w < 0 ? C.mag : BCOL[b], Math.min(5, ch / 3 + 1), 0.9); }
      seg(cx + (cw - 4) * 0.4, cy + 2, cx + (cw - 4) * 0.4, cy + ch - 2, C.grey, 1, 0.5);
      if (fl > 0.1) { const dv = this.dwVal[b][k]; txt((dv > 0 ? '+' : '') + dv.toFixed(2), cx + (cw - 4) / 2, cy + 2, 8, dv > 0 ? '#ffffff' : C.mag, fl, 'c'); }
    }
    for (let b = 0; b < NB; b++) btnIcon(b, x0 + 10, y0 + 3 + b * rs + ch / 2, Math.min(9, ch / 2 + 1), this.btnFlash[b]);
  }
  drawPrompt() {
    const x = SC.x, y = 560, w = SC.w, h = 84, ph = this.phase, sub = this.sub;
    rectS(x, y, w, h, C.phos, 1.2, 0.4);
    let l1 = '', l2 = '', c1 = C.white;
    if (ph === 'pos') {
      if (sub === 'wait' || sub === 'retry') { l1 = this.attempts === 0 ? T('fin_tap1') : T('fin_tapn', this.attempts + 1); l2 = T('fin_taphint'); c1 = this.cap && this.cap.t0 !== null ? C.phos : C.white; }
      else l1 = this.msg;
    } else if (ph === 'neg') { l1 = T('fin_others'); l2 = this.negCat + '   ' + T('fin_silentn', this.negSilent, 4); c1 = C.mag; }
    else if (ph === 'test') {
      if (sub === 'own') { l1 = T('fin_test1'); l2 = T('fin_taphint'); }
      else l1 = '';
    } else if (ph.startsWith('bridge')) l1 = this.msg;
    if (this.msgT > 0 && (sub === 'show' || sub === 'ownShow' || ph.startsWith('bridge') || ph === 'neg')) { l1 = this.msg; c1 = this.msgCol; }
    const used = l1 ? para(l1, x + 12, y + 10, 17, c1, w - 24, 1, 'l', 23) : 0;
    if (l2) para(l2, x + 12, y + Math.max(44, 8 + used + 2), 10, C.cyan, w - 24, 0.95, 'l', 18);
  }
  drawTimeline() {
    const x = SC.x, y = 652, w = SC.w, h = 52, px = x + 8, pw = w - 16;
    rectS(x, y, w, h, C.phos, 1, 0.3); seg(px, y + h - 8, px + pw, y + h - 8, C.phos, 1, 0.4);
    for (let t = 0; t <= TT.W; t += 500) seg(px + pw * t / TT.W, y + h - 12, px + pw * t / TT.W, y + h - 4, C.phos, 1, 0.5);
    const ghost = this.ref && (this.phase === 'pos' || this.phase === 'test') ? this.ref : null;
    if (ghost) for (const p of ghost) seg(px + pw * p.t / TT.W, y + 10, px + pw * p.t / TT.W, y + h - 14, BCOL[p.b], 2, 0.28);
    const c = this.cap; const taps = c ? c.taps : (this.disp ? this.disp.taps : []);
    for (const p of taps) { if (!c && this.disp && this.disp.upTo < p.t) continue; seg(px + pw * p.t / TT.W, y + 8, px + pw * p.t / TT.W, y + h - 12, BCOL[p.b], 3, 1); }
    if (c && c.t0 !== null && !c.over) { const e = clamp((this.clock - c.t0) / TT.W, 0, 1); seg(px + pw * e, y + 4, px + pw * e, y + h - 6, C.white, 1.4, 0.8); }
    if (ghost && this.phase === 'pos') txt(T('ghost'), x + w - 10, y + 4, 9, C.grey, 0.8, 'r');
  }
  draw() {
    drawNeuronLayer(false);
    const sizes = this.sites.map((s, i) => { const w = this.tt.w[(i / this.nK) | 0][i % this.nK]; s.col = w < -0.004 ? C.mag : BCOL[(i / this.nK) | 0]; return 3.2 + 7 * clamp(Math.abs(w), 0, 1.4); });
    this.fx.draw({ f: this.vNow, sizes, glowCol: C.cyan });
    drawScopeFrame('fin'); this.drawScopeTrace();
    this.drawCurve(); this.drawPrompt(); this.drawTimeline(); this.drawMatrix();
    fxDraw();
    drawHUD(GAME.score, T('level') + ' 5  ' + T('l5name'), null);
    const ph = this.phase;
    if (ph === 'intro') {
      panelBox(150, 110, 980, 470, C.cyan);
      txtC(T('level') + ' 5', 640, 134, 18, C.cyan, 1); txtC(T('l5name'), 640, 168, 44, C.white, 1);
      seg(300, 236, 980, 236, C.phos, 1, 0.5);
      para(T('fin_intro'), 640, 268, 21, C.phos, 860, 1, 'c', 32);
      para(T('fin_intro2'), 640, 430, 17, C.grey, 860, 0.95, 'c', 26);
      txtC(T('fin_press'), 640, 540, 16, blink(450) ? C.amber : C.white, 1);
    }
    if (ph === 'bridge1' || ph === 'bridge2' || ph === 'bridge3') panelBox(170, 236, 940, 284, C.cyan);
    if (ph === 'bridge3') bandBanner(this.msg, C.amber, 330, 30);
    if (ph === 'bridge1' || ph === 'bridge2') {
      bandBanner(this.msg, C.cyan, 270, 30);
      if (ph === 'bridge1') para(T('fin_p2intro'), 640, 340, 16, C.white, 760, 1, 'c', 24);
      if (ph === 'bridge2') para(T('fin_p3intro'), 640, 340, 16, C.white, 760, 1, 'c', 24);
    }
    if (ph === 'test' && (this.sub === 'ownShow')) bandBanner(this.granted ? T('granted') : T('almost'), this.granted ? C.phos : C.amber, 270, 48);
    if ((ph === 'bridge1' || ph === 'bridge2' || ph === 'bridge3') && TIMING.wait && this.phaseT > 1000) txtC(T('cont'), 640, 480, 16, blink(450) ? C.amber : C.white, 1);
    if (ph === 'closing') this.drawClosing();
  }
  drawClosing() {
    fillBlack(0, 50, W, 670, 1);
    txtC(T('fin_done'), 640, 80, 38, C.phos, 1);
    seg(200, 140, 1080, 140, C.phos, 1, 0.5);
    /* equation */
    txtC(T('fin_eq'), 640, 168, 24, C.cyan, 1);
    para(T('fin_closing'), 640, 224, 19, C.white, 900, 1, 'c', 30);
    /* learning curve recap */
    const x = 230, y = 400, w = 820, h = 170, n = Math.max(10, this.curve.length), yv = (v) => y + h * (1 - (clamp(v, -74, -34) + 74) / 40);
    rectS(x, y, w, h, C.phos, 1.2, 0.5); dashS(x, yv(-50), x + w, yv(-50), C.amber, 1.6, 0.95, 8, 5); txt(T('thr_lab') + ' -50 MV', x + w - 6, yv(-50) - 15, 12, C.amber, 1, 'r');
    txt(T('curve'), x + 8, y - 20, 12, C.grey, 1);
    ctx.beginPath(); this.curve.forEach((c, i) => { const xx = x + w * (i + 0.5) / n, yy = yv(c.v); if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }); strokeCur(C.cyan, 2, 0.9);
    this.curve.forEach((c, i) => { const xx = x + w * (i + 0.5) / n, yy = yv(c.v); if (c.fire) diamond(xx, yy, 6, '#ffffff', 2, 1); else circ(xx, yy, 3.5, C.cyan, 1.8, 1); });
    txtC(T('fin_stats', this.attempts, this.firstFire > 0 ? this.firstFire : '-'), 640, 592, 16, C.white, 1);
    txtC(T(TIMING.wait ? 'cont' : 'pressstart'), 640, 676, 14, blink(450) ? C.amber : C.white, this.phaseT > 1500 ? 1 : 0.2);
  }
}
