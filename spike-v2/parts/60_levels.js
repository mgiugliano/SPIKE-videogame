/* ===================================================================
   LEVELS  -  base class + L1 temporal summation, L2 spatial summation,
   L3 sequence / direction, L4 balance (excitation vs hidden inhibition)
   =================================================================== */
const DIFFN = () => CFG.diff;
const delayOf = (comp) => Math.round(compMidD(MORPH, comp) / DEND_V);
/* neuron parameters come from CONFIG.levels (read through getters so the self-tests can change RC) */
const LVL = (id) => RC.levels[id];
const SYN_PRESETS = {
  get l1() { const c = LVL('level1'); return { w: c.weight, tauS: c.tauS, U: c.U, tauRec: c.tauRec }; },
  get l2() { const c = LVL('level2'); return c.weights.map(w => ({ w, tauS: c.tauS, U: c.U, tauRec: c.tauRec })); },
  get l3w() { return LVL('level3').weights; }, l3nb: { window: 250, beta: 1.6 },
  get l4w() { return LVL('boss').weights; },
};
/* Levels 2, 3 and the boss are designed for 4 synapses (they use the first 4 buttons). With fewer than 4 buttons
   they cannot be played and are skipped (see levelPlan in 70_states.js). Level 1 and the finale work with 2-6. */
const FOUR = 4;
class Level {
  constructor(id, nameKey, song) {
    this.id = id; this.nBtn = Math.min(FOUR, NB); this.nameKey = nameKey; this.song = song;
    this.N = new Neuron(); this.hist = new Float32Array(HN).fill(-70);
    this.shr = rangeN(Math.max(4, NB)).map(() => new Float32Array(HN)); this.shs = rangeN(Math.max(4, NB)).map(() => new Float32Array(HN));
    this.spikeLog = []; this.marks = []; this.clock = 0; this.phase = 'ready'; this.phaseT = 0; this.readyDur = TREAD(2800); this.elapsed = 0; this.timeLeft = 30000;
    this.goT = 0; this.hurryT = 0; this.hurried = false; this.beeped = 0; this.simAcc = 0; this.demo = false; this.quiet = false; this.pauseT = 0; this.pauseMsg = '';
    this.nb = null; this.finished = false; this.endMsg = ''; this.endCol = C.phos; this.mult = 1; this.sites = []; this.btnFlash = rangeN(NB).map(() => 0);
    this.pv = -70; this.rising = false; this.low = -70; this.sinceSpike = 0; this.lastPressT = -1e9; this.recent = [];
    this.N.onSpike = () => this.handleSpike();
    this.setup();
    this.fx = new NeuronFX(MORPH, this.sites);
  }
  sfx(n, a) { if (!this.quiet) AUD.sfx(n, a); }
  start() { if (!this.quiet) AUD.playRole(this.song, true); }
  award(n, label) { GAME.addScore(n); if (!this.demo) { const k = (this.clock - (this.awT || -1e9)) < 900 ? (this.awK = (this.awK || 0) + 1) : (this.awK = 0); this.awT = this.clock; floatText('+' + n + (label ? ' ' + label : ''), nx(0) + 60, ny(0) - 56 - k * 22, C.amber, 16); } }
  setup() {}
  vFrac() { return clamp((this.N.V - this.N.p.EL) / (this.N.p.theta - this.N.p.EL), 0, 1); }
  /* 4 buttons -> synapse index mapping */
  synOf(b) { return b; }
  sim(dt) {
    this.simAcc += dt; const n = Math.min(250, Math.floor(this.simAcc)); this.simAcc -= Math.floor(this.simAcc);
    const N = this.N;
    for (let i = 0; i < n; i++) {
      N.step(); const t = N.t & HM; this.hist[t] = N.V;
      for (let k = 0; k < N.syn.length; k++) { const s = N.syn[k]; this.shr[k][t] = s.r; this.shs[k][t] = s.s / Math.max(0.5, s.eta * s.w); }
      this.track();
    }
  }
  track() {
    const N = this.N, v = N.V - (N.bg || 0), dv = v - this.pv;   /* peaks are tracked on the noise-free part of V */
    if (N.refr > 0) { this.rising = false; this.low = Math.max(v, N.p.EL - 1); this.pv = v; return; }
    if (dv > 0.0004) { this.rising = true; }
    else if (dv < -0.0004) {
      if (this.rising) { this.rising = false; const amp = this.pv - this.low; if (amp >= 0.8) { this.marks.push({ t: N.t - 1, v: this.pv, amp, k: 'e' }); if (this.marks.length > 60) this.marks.shift(); this.onPeak(amp); } }
      this.low = v;
    }
    this.pv = v;
  }
  onPeak(amp) {}
  fireInput(b, si) {
    si = si === undefined ? this.synOf(b) : si;
    const info = this.N.press(si, this.mult, this.nb);
    this.btnFlash[b] = 1; this.lastPressT = this.clock; this.recent.push({ t: this.clock, e: info.eff, si }); if (this.recent.length > 16) this.recent.shift();
    if (info.eff < 0.4) this.sfx('tired'); else this.sfx('epsp', this.N.V);
    this.fx.sendPacket(si, info.delay, BCOL[b]);
    return info;
  }
  handleSpike() {
    this.spikeLog.push(this.N.t); while (this.spikeLog.length > 40) this.spikeLog.shift();
    this.fx.spike(); FX.shake = 3; this.sinceSpike = 0;
    fxBurst(nx(0), ny(0), 14, '#ffffff', 20, 80, 600); fxBurst(nx(0), ny(0), 10, C.cyan, 26, 110, 800);
    this.sfx('spike'); LIGHTS.flash();
    if (this.phase === 'play' && !this.demo) this.spiked();
  }
  spiked() {}
  onPress(btn) {
    /* instruction screens: any button dismisses them (after a short guard against a press carried over) */
    if (this.phase === 'ready') { if (this.phaseT > 900 && this.phaseT < this.readyDur - 700) { this.phaseT = this.readyDur - 700; this.readyOK = true; AUD.sfx('select'); } return; }
    if (this.phase === 'end') { if (this.phaseT > 900 && !this.quiet) GAME.levelFinished(); return; }
    if (this.phase === 'play' && this.pauseHold && this.pauseT > 0) { if (this.pauseAge > 900) { this.pauseHold = false; this.pauseT = 0.01; AUD.sfx('select'); } return; }
    if (btn === 'START') { if (this.phase === 'play') { CFG.sec = CFG.sec === 'r' ? 's' : 'r'; saveCfg(); AUD.sfx('move'); } return; }
    if (this.phase !== 'play' || this.pauseT > 0) return;
    const b = BTN.indexOf(btn); if (b >= 0 && b < this.nBtn) this.handlePress(b);
  }
  handlePress(b) { this.fireInput(b); }
  endLevel(msg, col) {
    if (this.phase === 'end') return;
    this.phase = 'end'; this.phaseT = 0; this.endMsg = msg; this.endCol = col || C.phos;
    if (!this.quiet) { AUD.stop(); AUD.jingle('clear'); }
  }
  update(dt) {
    this.clock += dt; this.phaseT += dt; this.sinceSpike += dt;
    this.hurryT = Math.max(0, this.hurryT - dt); this.goT = Math.max(0, this.goT - dt);
    for (let i = 0; i < this.btnFlash.length; i++) this.btnFlash[i] = Math.max(0, this.btnFlash[i] - dt / 240);
    this.fx.update(dt, this.N, this.clock);
    if (this.phase === 'ready') {
      if (TIMING.wait && !this.demo && !this.readyOK && this.phaseT >= this.readyDur - 701) this.phaseT = this.readyDur - 701;
      if (this.phaseT >= this.readyDur) { this.phase = 'play'; this.phaseT = 0; this.goT = 800; if (!this.demo) Input.lastActivity = performance.now(); this.sfx('go'); this.onStart(); }
      else if (this.demo) { this.phase = 'play'; }
    } else if (this.phase === 'play') {
      if (this.pauseT > 0) { this.pauseAge = (this.pauseAge || 0) + dt; this.pauseT -= dt; if (this.pauseHold && this.pauseT < 1) this.pauseT = 1; this.sim(dt); if (this.pauseT <= 0) { this.pauseAge = 0; this.afterPause(); } return; }
      this.sim(dt); this.elapsed += dt;
      if (this.timed()) this.timeLeft -= dt;
      if (!this.demo && this.timed() && this.timeLeft <= 10000 && !this.hurried && this.timeLeft > 0) { this.hurried = true; this.hurryT = 1800; this.sfx('siren'); }
      const sec = Math.ceil(this.timeLeft / 1000);
      if (!this.demo && this.timed() && sec <= 3 && sec > 0 && sec !== this.beeped) { this.beeped = sec; this.sfx('beep'); }
      this.playUpdate(dt);
      if (!this.demo && this.timed() && (this.timeLeft <= 0 || this.finished)) this.timeUp();
    } else if (this.phase === 'end') {
      this.sim(dt);
      if (!TIMING.wait && this.phaseT > TREAD(3000) && !this.quiet) GAME.levelFinished();
    }
  }
  timed() { return true; }
  onStart() {}
  playUpdate(dt) {}
  afterPause() {}
  timeUp() { this.endLevel(T('timeup'), C.red); }
  /* ---------- drawing ---------- */
  scopeTitleKey() { return this.nameKey; }
  hudTime() { if (this.demo || !this.timed()) return null; return this.phase === 'ready' ? Math.ceil(this.timeLeft / 1000) + '' : Math.max(0, this.timeLeft / 1000).toFixed(1); }
  hudColor() { return this.timeLeft < 10000 && this.phase === 'play' ? (blink(250) ? C.red : C.amber) : C.amber; }
  goalText() { return ''; }
  progress() { return null; }
  hintText() { return ''; }
  drawScene() {}
  drawGoal() {
    const x = SC.x, y = 424, w = SC.w, h = 124;
    rectS(x, y, w, h, C.phos, 1.2, 0.4);
    txt(T('goal'), x + 12, y + 9, 11, C.grey, 0.95);
    const pr = this.progress(), tw = pr ? w - 190 : w - 24;
    para(this.goalText(), x + 12, y + 26, 15, C.white, tw, 1, 'l', 21);
    if (pr) {
      txtC(pr.n + '/' + pr.of, x + w - 84, y + 12, 34, pr.n >= pr.of ? C.amber : C.white, 1);
      drawPips(pr.of, pr.n, x + w - 84, y + 66, C.cyan, Math.min(24, 150 / Math.max(1, pr.of)));
    }
    const hint = this.hintText(); if (hint && this.phase === 'play') para(hint, x + 12, y + 88, 10, C.cyan, w - 24, 0.95, 'l', 18);
  }
  drawButtonsRow(y) {
    const n = this.nBtn, step = n <= 4 ? 66 : 50;
    for (let b = 0; b < n; b++) { btnIcon(b, SC.x + 22 + b * step, y, 15, this.btnFlash[b]); }
    txt(T('keys_hint'), SC.x + 22 + (n - 1) * step + 28, y - 5, 11, C.grey, 0.9);
    txtR(keyLabel(-1) + ' = START', SC.x + SC.w, y - 5, 11, C.grey, 0.9);
  }
  draw() {
    drawNeuronLayer(this.id === 1);
    this.drawSceneBack();
    this.fx.draw({ f: this.vFrac(), syn: this.N.syn });
    this.drawScene();
    drawScopeFrame('run'); drawScopeTrace(this);
    this.drawGoal();
    drawStrip(this, 584, 78);
    this.drawButtonsRow(694);
    fxDraw();
    this.drawOverlay();
    if (!this.demo) drawHUD(GAME.score, T('level') + ' ' + this.id + '  ' + T(this.nameKey), this.hudTime(), this.hudColor());
    else { txtC(T('demo'), 640, 15, 15, C.cyan, blink(600) ? 1 : 0.2); seg(14, 44, W - 14, 44, C.phos, 1, 0.3); }
  }
  drawSceneBack() {}
  drawOverlay() {
    const ph = this.phase;
    if (ph === 'ready' && !this.demo) {
      if (this.phaseT < this.readyDur - 700) {
        panelBox(180, 140, 920, TIMING.wait ? 430 : 400, C.cyan);
        txtC(T('level') + ' ' + this.id, 640, 176, 18, C.cyan, 1);
        { const nm = T(this.nameKey); let sz = 44; while (sz > 24 && txtW(nm, sz) > 860) sz -= 2; txtC(nm, 640, 214 + (44 - sz) * 0.5, sz, C.white, 1); }
        seg(320, 280, 960, 280, C.phos, 1, 0.5);
        para(this.goalText(), 640, 302, 20, C.phos, 780, 1, 'c', 30);
        const sub = this.readySub(); if (sub) para(sub, 640, 430, 14, C.grey, 780, 0.95, 'c', 21);
        if (TIMING.wait && this.phaseT > 900) txtC(T('cont'), 640, 528, 16, blink(450) ? C.amber : C.white, 1);
      } else bandBanner(T('ready'), C.cyan, 330, 54);
    }
    if (ph === 'play' && !this.demo) {
      if (this.goT > 0) bandBanner(T('go'), C.phos, 330, 60, Math.min(1, this.goT / 400));
      if (this.hurryT > 0) bandBanner(T('hurry'), C.red, 120, 30, blink(200) ? 1 : 0.4);
      if (this.pauseT > 0 && this.pauseMsg) bandBanner(this.pauseMsg, C.amber, 300, 36);
      if (this.pauseHold && this.pauseT > 0 && this.pauseAge > 900) txtC(T('cont'), 640, 372, 14, blink(450) ? C.amber : C.white, 1);
    }
    if (ph === 'end') { if (TIMING.wait && !this.quiet) panelBox(250, 236, 780, 220, this.endCol); bandBanner(this.endMsg, this.endCol, 290, 46); txtC(T('score') + ' ' + pad6(GAME.score), 640, 380, 22, C.white, 1);
      if (TIMING.wait && !this.quiet && this.phaseT > 900) txtC(T('cont'), 640, 420, 16, blink(450) ? C.amber : C.white, 1); }
  }
  readySub() { return ''; }
}
/* synapse sites helpers */
function pickSites(types, dists, keys) {
  const used = new Set(), out = [];
  dists.forEach((d, i) => { const tp = types[i]; const c = findSite(MORPH, [tp], d, used); used.add(rootBranchKey(MORPH, c)); out.push(c); });
  return out;
}
/* n distinct proximal sites: one basal compartment near dist (um) on each of n primary basal dendrites,
   chosen spread out by angle around the soma so that the synapses are visibly separate */
function proximalSites(n, dist) {
  const best = new Map();
  for (const q of MORPH.comps) {
    if (q.i === 0 || q.type !== 'basal') continue;
    const key = rootBranchKey(MORPH, q.i), dd = Math.abs(compMidD(MORPH, q.i) - dist), cur = best.get(key);
    if (!cur || dd < cur.dd) best.set(key, { c: q.i, dd, a: Math.atan2((q.y0 + q.y1) / 2, (q.x0 + q.x1) / 2) });
  }
  const cand = Array.from(best.values()).sort((x, y) => x.a - y.a), out = [];
  if (cand.length >= n) { for (let i = 0; i < n; i++) out.push(cand[Math.floor((i + 0.5) * cand.length / n)].c); }
  else {   // fewer basal dendrites than buttons: add more compartments, as far from the ones taken as possible
    cand.forEach(o => out.push(o.c));
    const pts = (c) => { const q = MORPH.comps[c]; return [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2]; };
    while (out.length < n) {
      let bc = -1, bs = -1;
      for (const q of MORPH.comps) { if (q.i === 0 || q.type !== 'basal' || out.includes(q.i) || Math.abs(compMidD(MORPH, q.i) - dist) > 40) continue;
        const [x, y] = pts(q.i), sep = Math.min.apply(null, out.map(o => { const [u, v] = pts(o); return Math.hypot(x - u, y - v); })); if (sep > bs) { bs = sep; bc = q.i; } }
      out.push(bc);
    }
  }
  return out.sort((x, y) => pts0(x) - pts0(y));
}
const pts0 = (c) => { const q = MORPH.comps[c]; return (q.x0 + q.x1) / 2; };   // order S1..Sn left to right
const SITE_TXT = (b) => ({ label: 'S' + (b + 1) + '  ' + keyLabel(b), col: BCOL[b], tag: 'S' + (b + 1) });

/* ---------------- Level 1: temporal summation ---------------- */
class Level1 extends Level {
  constructor(demo) { super(1, 'l1name', 'level1'); this.nBtn = NB; this.btnFlash = rangeN(NB).map(() => 0); if (demo) { this.demo = true; this.quiet = true; this.phase = 'play'; this.timeLeft = 1e9; } }
  setup() {
    const c = LVL('level1'); this.cfg = c;
    this.goal = GOALX(c.goal[DIFFN()]); this.stage = 'A'; this.stageSpikes = 0; this.timeLeft = c.seconds * 1000 * TIMING.level; this.N.p.tauM = c.tauM; this.N.p.bgAmp = 0;
    /* one proximal synapse per button, each on its own basal dendrite close to the soma (own depression) */
    const comps = proximalSites(NB, c.siteDistance || 60);
    this.sites = comps.map((cp, b) => Object.assign(SITE_TXT(b), { comp: cp, sub: Math.round(compMidD(MORPH, cp)) + ' \u00b5M' }));
    this.N.setSynapses(comps.map(cp => Object.assign({ comp: cp, delay: delayOf(cp) }, SYN_PRESETS.l1)));
    this.demoT = 0; this.demoLeft = 0; this.nextDemo = 0; this.tauAnn = null;
  }
  goalText() { return this.stage[0] === 'B' ? T('l1_goalB', this.goal) : T('l1_goal', this.goal, Math.round((this.stage === 'A' ? this.cfg.seconds : this.cfg.secondsLeaky) * TIMING.level)); }
  readySub() { return T('l1_sub'); }
  progress() { return { n: this.stageSpikes, of: this.goal }; }
  hintText() { return this.elapsed < 14000 && this.stage === 'A' ? T('l1_hint') : (this.stage[0] === 'B' ? T('l1_hintB') : ''); }
  onPeak() { this.tauAnn = { t: this.N.t - 1, V: this.pv }; }
  playUpdate(dt) {
    if (this.demo) {
      this.demoT += dt;
      if (this.demoLeft <= 0 && this.demoT > 2300) { this.demoT = 0; this.demoLeft = 5; this.nextDemo = 0; }
      if (this.demoLeft > 0) { this.nextDemo -= dt; if (this.nextDemo <= 0) { this.fireInput((Math.random() * NB) | 0, 0); this.demoLeft--; this.nextDemo = 95; } }
    }
    if (this.tauAnn && this.N.syn.some(q => q.lastArrive > this.tauAnn.t)) this.tauAnn = null;
    if (!this.demo && this.timeLeft <= 0) this.stageEnd(false);
  }
  timeUp() {}
  spiked() {
    this.stageSpikes++; this.tauAnn = null;
    this.award(100);
    const rec = this.recent.filter(r => this.clock - r.t < 700);
    if (rec.length >= 3 && rec.reduce((a, r) => a + r.e, 0) / rec.length > 0.6) { this.award(50, ''); floatText(T('nicerhythm'), nx(0) + 60, ny(0) - 20, C.cyan, 14); }
    this.recent.length = 0;
    if (this.stageSpikes >= this.goal) this.stageEnd(true);
  }
  stageEnd(ok) {
    if (this.pauseT > 0 || this.phase !== 'play') return;
    if (ok) { this.award(Math.floor(this.timeLeft / 1000) * 10, T('timebonus')); this.pauseMsg = T('stageclear'); this.sfx('bonus'); }
    else this.pauseMsg = T('timeup');
    this.pauseT = 1800; this.stageOK = ok;
  }
  afterPause() {
    this.pauseMsg = '';
    if (this.stage === 'A') {
      this.stage = 'B2'; this.goal = GOALX(this.cfg.goalLeaky); this.stageSpikes = 0; this.timeLeft = this.cfg.secondsLeaky * 1000 * TIMING.level; this.hurried = false; this.hurryT = 0; this.beeped = 0;
      this.N.p.tauM = this.cfg.tauMLeaky; this.N.p.bgAmp = this.cfg.backgroundLeaky || 0; this.N.refreshEta(); this.N.reset(); this.spikeLog.length = 0; this.marks.length = 0; this.tauAnn = null;
      this.pauseMsg = T('leaky'); this.pauseT = 2000; this.pauseAge = 0; this.pauseHold = TIMING.wait; this.sfx('shuffle');
    } else if (this.stage === 'B2') { this.stage = 'B'; }
    else this.endLevel(this.stageOK ? T('levelclear') : T('timeup'), this.stageOK ? C.phos : C.red);
  }
  scopeUnder(X, Y) {
    const a = this.tauAnn, N = this.N; if (!a || this.phase !== 'play') return;
    const tau = N.p.tauM, EL = N.p.EL; if (N.t - a.t > 4200) return;
    ctx.beginPath(); let first = true;
    for (let t = a.t; t <= N.t; t += 25) { const v = EL + (a.V - EL) * Math.exp(-(t - a.t) / tau), x = X(t), y = Y(v); if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y); }
    ctx.setLineDash([5, 5]); strokeCur(C.amber, 1.5, 0.9); ctx.setLineDash([]);
    const te = a.t + tau; const lx = X(Math.min(te, N.t)), vv = EL + (a.V - EL) * Math.exp(-Math.min(tau, N.t - a.t) / tau);
    /* no time-constant label on screen (too technical): only the dashed exponential decay and its name */
    const e2 = T('l1_e'), ly = Y(-71.2), wmax = txtW(e2, 12), lx0 = clamp(lx - wmax / 2, SC.px + 6, SC.px + SC.pw - wmax - 6);
    txt(e2, lx0, ly, 12, C.amber, 0.9);
  }
  drawSceneBack() {
    if (this.phase === 'play' && !this.demo) {
      const f = this.vFrac(), x = 40, y = 150;
      // stage B label
      if (this.stage[0] === 'B') txt(T('leakyTag'), 24, 150, 14, C.red, blink(500) ? 1 : 0.6);
    }
  }
}
/* ---------------- Level 2: spatial summation ---------------- */
class Level2 extends Level {
  constructor() { super(2, 'l2name', 'level2'); }
  setup() {
    const c = LVL('level2'); this.goal = GOALX(c.goal[DIFFN()]); this.spikes = 0; this.timeLeft = c.seconds * 1000 * TIMING.level; this.noSpike = 0; this.N.p.tauM = c.tauM;
    const comps = pickSites(['basal', 'oblique', 'basal', 'oblique'], [130, 190, 160, 230]);
    this.sites = comps.map((c, b) => Object.assign(SITE_TXT(b), { comp: c, sub: T(MORPH.comps[c].type === 'basal' ? 'basal' : 'oblique') }));
    this.N.setSynapses(comps.map((c, b) => Object.assign({ comp: c, delay: delayOf(c) }, SYN_PRESETS.l2[b])));
  }
  goalText() { return T('l2_goal', this.goal); }
  readySub() { return T('l2_sub'); }
  progress() { return { n: this.spikes, of: this.goal }; }
  hintText() { return this.noSpike > 8000 ? T('l2_hint') : T('l2_bonus'); }
  playUpdate(dt) { this.noSpike += dt; }
  spiked() {
    this.spikes++; this.noSpike = 0;
    const N = this.N, t = N.t, used = N.syn.filter(s => t - s.lastArrive <= 400).length;
    this.award(100);
    if (used === 3) { this.award(250, T('l2_min')); this.sfx('bonus'); }
    else if (used === 2) { this.award(400, T('l2_min')); this.sfx('bonus'); }
    floatText(T('syn_used', used), nx(0) + 60, ny(0) - 20, C.cyan, 14);
    if (this.spikes >= this.goal) { this.award(Math.floor(this.timeLeft / 1000) * 10, T('timebonus')); this.endLevel(T('levelclear'), C.phos); }
  }
  timeUp() { this.endLevel(T('timeup'), C.red); }
}
/* ---------------- Level 3: sequence / direction ---------------- */
/* the dendrites on which the 4 synapses can sit: 0 = the long oblique branch (first layout), then the longest
   tuft branch and the longest basal dendrite. Each chain is listed from its origin to its tip. */
function l3Chains() {
  const m = MORPH, chains = [];
  const ch0 = []; for (let c = m.longObl; ;) { ch0.push(c); const nx_ = m.comps.find(q => q.p === c && q.type === 'oblique'); if (!nx_) break; c = nx_.i; }
  chains.push(ch0);
  /* other long dendrites (>= 250 um of one branch type, so that the delays differ enough), each on a different primary branch */
  const hasChild = new Set(m.comps.map(c => c.p)), best = new Map();
  for (const c of m.comps) {
    if (c.i === 0 || !['tuft', 'oblique', 'basal'].includes(c.type) || hasChild.has(c.i)) continue;
    const key = rootBranchKey(m, c.i); if (key === rootBranchKey(m, ch0[0])) continue;
    const ch = [c.i]; let k = c.i; while (m.comps[k].p > 0 && m.comps[m.comps[k].p].type === c.type) { k = m.comps[k].p; ch.push(k); }
    const span = compMidD(m, c.i) - compMidD(m, k), cur = best.get(key);
    if (span >= 250 && (!cur || span > cur.span)) best.set(key, { span, ch: ch.reverse() });
  }
  Array.from(best.values()).sort((x, y) => y.span - x.span).slice(0, 2).forEach(o => chains.push(o.ch));
  return chains;
}
/* synapses of layout k. pos[b] = position of button b along the branch (0 = most distal ... 3 = most proximal).
   Each synapse gets a boost if its more distal neighbour was activated just before (nbOf). */
function l3Setup(k, pos) {
  const m = MORPH, chains = l3Chains(), ch = chains[(k || 0) % chains.length], n = ch.length;
  pos = pos || [0, 1, 2, 3];
  const at = [0.93, 0.68, 0.43, 0.12].map(f => ch[Math.round(f * (n - 1))]);
  const d = at.map(c => compMidD(m, c)), dmin = Math.min.apply(null, d), dmax = Math.max.apply(null, d);
  return pos.map((p, b) => ({ comp: at[p], delay: delayOf(at[p]), w: SYN_PRESETS.l3w[p], tauS: Math.round(60 + 80 * (d[p] - dmin) / Math.max(1, dmax - dmin)),
    U: LVL('level3').U, tauRec: LVL('level3').tauRec, nbOf: p === 0 ? -1 : pos.indexOf(p - 1) }));
}
class Level3 extends Level {
  constructor() { super(3, 'l3name', 'level3'); this.readyDur = TREAD(3000); }
  setup() {
    const c = LVL('level3'); this.cfg = c; this.N.p.tauM = c.tauM; this.timeLeft = c.seconds * 1000 * TIMING.level; this.goal = GOALX(c.goal[DIFFN()]); this.spikes = 0; this.noSpike = 0;
    this.nb = SYN_PRESETS.l3nb; this.layout = 0; this.pos = [0, 1, 2, 3];
    const nm = Math.max(0, Math.min(c.moves === undefined ? 2 : c.moves, this.goal - 1));
    this.moveAt = rangeN(nm).map(i => Math.round(this.goal * (i + 1) / (nm + 1)));
    this.place();
  }
  place() {
    const syn = l3Setup(this.layout, this.pos);
    this.sites = syn.map((s, b) => Object.assign(SITE_TXT(b), { comp: s.comp, sub: Math.round(compMidD(MORPH, s.comp)) + ' \u00b5M' }));
    const N = this.N, t = N.t, V = N.V; N.setSynapses(syn); N.t = t; N.V = V; this.fx = new NeuronFX(MORPH, this.sites);   /* keep the clock: the traces continue */
  }
  /* move the synapses to another dendrite, with a new button order */
  relocate() {
    this.layout++; const old = this.pos.join(); let p;
    do { p = [0, 1, 2, 3].sort(() => Math.random() - 0.5); } while (p.join() === old);
    this.pos = p; this.place(); this.noSpike = 0; this.marks.length = 0;
    this.timeLeft += (this.cfg.moveBonusSeconds || 0) * 1000 * TIMING.level;
  }
  goalText() { return T('l3_goal', this.goal); }
  readySub() { return T('l3_sub'); }
  progress() { return { n: this.spikes, of: this.goal }; }
  hintText() { return this.noSpike > 28000 ? T('l3_hint2') : this.noSpike > 12000 ? T('l3_hint1') : T('l3_hint0'); }
  playUpdate(dt) { this.noSpike += dt; }
  spiked() {
    this.spikes++; this.noSpike = 0; this.award(150);
    if (this.spikes >= this.goal) { this.pauseMsg = T('levelclear'); this.pauseT = 2200; this.sfx('bonus'); }
    else if (this.moveAt.includes(this.spikes)) { this.pauseMsg = T('l3_moved'); this.pauseT = 2200; this.pauseAge = 0; this.pauseHold = TIMING.wait; this.moving = true; this.sfx('bonus'); }
  }
  afterPause() {
    this.pauseMsg = '';
    if (this.spikes >= this.goal) this.endLevel(T('levelclear'), C.phos);
    else if (this.moving) { this.moving = false; this.relocate(); this.sfx('shuffle'); }
  }
  timeUp() { this.endLevel(T('timeup'), C.red); }
}
/* ---------------- Level 4: balance (boss) ---------------- */
class Boss extends Level {
  constructor() { super(4, 'bossname', 'boss'); this.readyDur = TREAD(3600); }
  setup() {
    const d = DIFFN(), bc = LVL('boss'); this.cfg = bc; this.N.p.tauM = bc.tauM; this.N.p.tauInh = bc.inhibitionTau || 300; this.burst = (bc.burst || [3, 4, 5])[d]; this.goal = GOALX(bc.goal[d]); this.spikes = 0; this.winh = bc.inhibition[d]; this.warnMs = d === 0 ? 350 : 0; this.timeLeft = bc.seconds * 1000;
    const comps = pickSites(['basal', 'oblique', 'oblique', 'basal'], [110, 150, 210, 170]);
    this.sites = comps.map((c, b) => Object.assign(SITE_TXT(b), { comp: c, sub: '?' }));
    this.N.setSynapses(comps.map((c, b) => Object.assign({ comp: c, delay: delayOf(c), w: 6, tauS: bc.tauS, U: bc.U, tauRec: bc.tauRec })));
    this.shuffleW(); this.nextInh = 3500; this.inhQ = []; this.lit = 0; this.warn = 0; this.noSpike = 0; this.inhTrack = null;
  }
  goalText() { return T('l4_goal', this.goal); }
  readySub() { return T('l4_sub'); }
  progress() { return { n: this.spikes, of: this.goal }; }
  hintText() { return this.noSpike > 14000 ? T('l4_hint') : T('l4_hint0'); }
  /* the weights are given to the synapses in a random order once, at the start of the level (they do not change) */
  shuffleW() { const w = SYN_PRESETS.l4w.slice().sort(() => Math.random() - 0.5); this.N.syn.forEach((s, i) => { s.w = w[i]; }); }
  playUpdate(dt) {
    this.noSpike += dt; this.lit = Math.max(0, this.lit - dt / 900); this.warn = Math.max(0, this.warn - dt / 300);
    this.nextInh -= dt;
    /* the interneuron fires a short burst: `burst` IPSPs, 60 ms apart */
    if (this.nextInh <= 0) { this.nextInh = [2200, 1800, 1400][DIFFN()] + Math.random() * [4200, 3800, 3200][DIFFN()]; for (let k = 0; k < this.burst; k++) this.inhQ.push({ t: this.warnMs + 60 + k * 60, first: k === 0 }); if (this.warnMs) this.warn = 1; }
    for (let i = this.inhQ.length - 1; i >= 0; i--) { const q = this.inhQ[i]; q.t -= dt; if (q.t <= 0) { this.inhQ.splice(i, 1); this.landIPSP(q.first); } }
    const it = this.inhTrack; if (it) { it.min = Math.min(it.min, this.N.V); if (this.N.t - it.t0 > 220 + 60 * this.burst) { const amp = it.v0 - it.min; if (amp > 0.25) { this.marks.push({ t: it.t0 + 60, v: it.min, amp, k: 'i' }); } this.inhTrack = null; } }
  }
  landIPSP(first) { this.N.inhibit(this.winh); this.lit = 1; if (first) { this.sfx('inhib'); this.inhTrack = { t0: this.N.t, v0: this.N.V, min: this.N.V }; } fxBurst(nx(0) - 24, ny(0) - 6, 10, C.mag, 4, 26, 500); }
  spiked() {
    this.spikes++; this.noSpike = 0; this.award(200);
    if (this.spikes >= this.goal) { this.award(Math.floor(this.timeLeft / 1000) * 20, T('timebonus')); this.sfx('explosion'); this.endLevel(T('l4_won'), C.phos); }
  }
  drawSceneBack() { drawBasket(this.lit, this.warn); }
}
