/* ===================================================================
   STATES  -  attract, how-to, level, intermission, finale, game over,
   initials, settings + continue overlays. GAME is the state machine.
   =================================================================== */
const DEFAULT_SCORES = [['ZAP', 5000], ['NEU', 4200], ['SYN', 3600], ['AXO', 3000], ['DEN', 2500], ['MYE', 2000], ['ION', 1500], ['GLI', 1100], ['CAL', 800], ['NAV', 500]].map(([n, s]) => ({ n, s }));
function loadScores() { const s = lsGet('scores', null); return Array.isArray(s) && s.length ? s : DEFAULT_SCORES.map(x => Object.assign({}, x)); }
const LEVEL_CLASSES = [Level1, Level2, Level3, Boss];
const LEVEL_IDS = ['level1', 'level2', 'level3', 'boss'];
/* the playlist for a game: level indexes 0..3 and 4 = finale, from CONFIG.levels.*.enabled.
   Levels 2, 3 and the boss need 4 synapses, so they are skipped when fewer than 4 buttons are configured. */
function levelPlan() {
  const p = [];
  for (let i = 0; i < 4; i++) if (RC.levels[LEVEL_IDS[i]].enabled && (i === 0 || NB >= FOUR)) p.push(i);
  if (RC.levels.finale.enabled) p.push(4);
  if (!p.length) { console.warn('SPIKE CONFIG: no level is enabled - playing level 1'); p.push(0); }
  return p;
}
const GAME = {
  state: 'attract', S: {}, score: 0, levelIdx: 0, cur: null, fin: null, overlay: null, fade: 0, scores: loadScores(), rhythmPending: false, fps: 0, ft: 0, ftMax: 0,
  plan: [0, 1, 2, 3, 4],
  hi() { return Math.max(this.score, this.scores[0] ? this.scores[0].s : 0); },
  addScore(n) { this.score += n; },
  setState(name, arg) {
    this.state = name; this.fade = 350; fxReset(); Input.rawKey = null;
    LIGHTS.onState(name);
    const s = this.S[name]; if (s.enter) s.enter(arg);
  },
  onPress(btn) {
    if (this.overlay) { this.overlay.press(btn); return; }
    const s = this.S[this.state]; if (s && s.press) s.press(btn);
  },
  onRelease(btn) { const s = this.S[this.state]; if (s && s.release && !this.overlay) s.release(btn); },
  openSettings() { if (this.overlay && this.overlay.kind === 'settings') return; this.overlay = Settings.open(); },
  startGame() { this.score = 0; this.plan = (this.chosenPlan && this.chosenPlan.length) ? this.chosenPlan.slice() : levelPlan(); this.goPlan(this.plan[0]); },
  goPlan(i) { if (i === 4) this.setState('finale'); else { this.levelIdx = i; this.setState('level', i); } },
  levelFinished() { this.setState('intermission', this.levelIdx); },
  finaleDone() { this.setState('gameover'); },
  setLevel(n) {
    Input.lastActivity = performance.now(); this.overlay = null;
    if (n >= 1 && n <= 4) { if (this.state === 'attract' || this.state === 'gameover') this.score = 0; this.levelIdx = n - 1; this.setState('level', n - 1); }
    else if (n === 5) this.setState('finale');
    else if (n === 6) { if (!this.score) this.score = 12345; this.setState('gameover'); }
    else if (n === 7) { if (!this.score) this.score = 9999; this.setState('initials'); }
    else if (n === 8) this.setState('attract');
    else if (n === 9) this.setState('howto');
    else if (n >= 10 && n <= 13) this.setState('intermission', n - 10);
  },
  update(dt) {
    this.fade = Math.max(0, this.fade - dt);
    if (AUD.card) AUD.card.t += dt;
    fxUpdate(dt); Input.pollHold(dt); Input.pollGamepads();
    if (this.overlay) { this.overlay.update(dt); return; }
    const s = this.S[this.state];
    if (s.canIdle && s.canIdle() && performance.now() - Input.lastActivity > 20000) { this.overlay = Continue.open(); return; }
    /* nobody has touched a button for a long time (screens now wait for a press): back to the title */
    if (this.state !== 'attract' && this.state !== 'initials' && performance.now() - Input.lastActivity > TIMING.idle) { this.setState('attract'); return; }
    s.update(dt);
  },
  draw() {
    const s = this.S[this.state];
    s.draw();
    this.drawMusicCard();
    if (this.overlay) this.overlay.draw();
    if (this.fade > 0) { fillBlack(0, 0, W, H, this.fade / 350); }
    if (CFG.debug) this.drawDebug();
  },
  drawMusicCard() {
    const c = AUD.card; if (!c || !CFG.music) return;
    if (c.t > 7500) { AUD.card = null; return; }
    const a = c.t < 500 ? c.t / 500 : c.t > 6500 ? (7500 - c.t) / 1000 : 1;
    txt(T('music_card', T('trk_' + c.id)), 14, 706, 9, C.grey, 0.95 * a);
  },
  drawDebug() {
    fillBlack(0, H - 34, 480, 34, 0.8);
    txt('FPS ' + GAME.fps + '  FT ' + GAME.ft.toFixed(1) + '/' + GAME.ftMax.toFixed(0) + ' MS  ' + this.state.toUpperCase() + (this.cur && this.state === 'level' ? ' L' + this.cur.id + ':' + this.cur.phase : ''), 6, H - 30, 11, C.phos, 1);
    txt('SRC ' + Input.lastSrc.toUpperCase() + ' T ' + Input.lastT + ' ' + Object.keys(Input.down).filter(k => Input.down[k]).join('+'), 6, H - 15, 11, C.cyan, 1);
  },
};
window.GAME = GAME;
const rankOf = (score) => GAME.scores.findIndex(x => score > x.s);

/* ---------------- ATTRACT ---------------- */
function drawGrow(p) {
  const m = MORPH, maxD = 1300, lim = p * maxD; ctx.beginPath();
  for (const c of m.comps) if (c.i > 0 && c.d - c.len <= lim) { const f = clamp((lim - (c.d - c.len)) / c.len, 0, 1); ctx.moveTo(nx(c.x0), ny(c.y0)); ctx.lineTo(nx(lerp(c.x0, c.x1, f)), ny(lerp(c.y0, c.y1, f))); }
  strokeCur(C.phos, 1.5, 0.85);
  ctx.beginPath(); for (const c of m.comps) if (c.i > 0 && c.d - c.len <= lim && c.d >= lim - 12) { ctx.moveTo(nx(c.x1) + 3, ny(c.y1)); ctx.arc(nx(c.x1), ny(c.y1), 3, 0, 6.3); } strokeCur('#ffffff', 1.2, 0.9);
}
function drawLogo(cx, y, size, t) {
  const str = 'SPIKE!', w = txtW(str, size), x0 = cx - w / 2;
  txt(str, x0, y, size, C.phos, 1);
  /* a traveling spike across the logo line */
  const u = (t / 2600) % 1.4, sx = x0 + w * u; if (u < 1) { seg(sx, y + size + 18, sx, y - 22, '#ffffff', 2.6, 1); }
  poly([[x0, y + size + 18], [x0 + w * 0.2, y + size + 18], [x0 + w * 0.24, y + size + 10], [x0 + w * 0.28, y + size + 18], [x0 + w, y + size + 18]], C.cyan, 1.5, 0.8);
}
function drawCredits(y) {
  txtC('Experimenta \u00b7 Festa di Scienza e Filosofia', 990, y, 13, C.grey, 0.95);
  txtC('Foligno 2027', 990, y + 22, 13, C.grey, 0.95);
}
GAME.S.attract = {
  enter() { this.page = 0; this.pageT = 0; this.demo = null; this.t = 0; AUD.playRole('attract'); this.armed = 0; },
  update(dt) {
    this.pageT += dt; this.armed += dt; this.t += dt;
    const lens = [9000, 12000, 7000];
    if (this.pageT > lens[this.page]) { this.page = (this.page + 1) % 3; this.pageT = 0; if (this.page === 1) this.demo = new Level1(true); if (this.page === 0) this.t = 0; }
    if (this.page === 1 && this.demo) this.demo.update(dt);
  },
  draw() {
    const t = performance.now();
    if (this.page === 1 && this.demo) { this.demo.draw(); txtR(T('pressstart'), W - 16, 15, 15, C.amber, blink(500) ? 1 : 0.25); return; }
    if (this.page === 0) {
      if (this.t < 5200) { drawGrow(this.t / 4600); const p = this.t / 4600; if (p < 1) { /* tips */ } } else drawNeuronLayer();
      if (this.t >= 4600) this.fxs = this.fxs || new NeuronFX(MORPH, []);
      drawLogo(990, 150, 92, t);
      txtC(T('subtitle'), 990, 290, 17, C.cyan, 1);
      para(T('subtitle2'), 990, 322, 13, C.grey, 520, 0.95, 'c', 20);
      for (let b = 0; b < NB; b++) btnIcon(b, 990 - (NB - 1) * (NB <= 4 ? 66 : 48) / 2 + b * (NB <= 4 ? 66 : 48), 440, 20, 0.5 + 0.5 * Math.sin(t * 0.004 + b * 1.4) > 0.8 ? 0.8 : 0);
      txtC(T('pressstart'), 990, 520, 28, C.amber, blink(450) ? 1 : 0.15);
      txtC(T('hi') + ' ' + pad6(GAME.hi()), 990, 20, 16, C.mag, 1);
      drawCredits(640);
    } else {
      txtC(T('hiscores'), 640, 60, 40, C.amber, 1); seg(380, 120, 900, 120, C.phos, 1, 0.5);
      GAME.scores.slice(0, 10).forEach((e, i) => {
        const y = 150 + i * 46, col = i === 0 ? C.amber : i < 3 ? C.cyan : C.phos;
        txtR(String(i + 1) + '.', 470, y, 26, C.grey, 1); txt(e.n, 510, y, 26, col, 1); txtR(pad6(e.s), 810, y, 26, col, 1);
      });
      txtC(T('pressstart'), 640, 640, 18, C.amber, blink(450) ? 1 : 0.15);
      txtC('Experimenta \u00b7 Festa di Scienza e Filosofia \u00b7 Foligno 2027', 640, 690, 12, C.grey, 0.9);
    }
  },
  press(btn) { if (this.armed > 250) { GAME.chosenPlan = null; GAME.setState(TIMING.menu && levelPlan().length > 1 ? 'menu' : 'howto'); } },
};
/* ---------------- LEVEL MENU: all levels in order, or a single one ---------------- */
GAME.S.menu = {
  enter() {
    const plan = levelPlan(), nm = ['l1name', 'l2name', 'l3name', 'bossname', 'l5name'];
    this.items = [{ label: T('menu_all'), plan }].concat(plan.map(i => ({ label: T('level') + ' ' + (i + 1) + '   ' + T(nm[i]), plan: [i] })));
    this.sel = 0; this.t = 0; AUD.sfx('select');
  },
  update(dt) { this.t += dt; },
  draw() {
    txtC(T('menu_title'), 640, 60, 34, C.amber, 1); seg(300, 114, 980, 114, C.phos, 1, 0.5);
    const n = this.items.length, gap = Math.min(70, 420 / n), y0 = 360 - gap * (n - 1) / 2 - 12;
    this.items.forEach((it, i) => {
      const y = y0 + i * gap, on = i === this.sel, col = on ? C.white : (i === 0 ? C.cyan : C.phos);
      if (on) rectS(240, y - 12, 800, 46, C.amber, 2, blink(500) ? 0.95 : 0.55);
      txtC(it.label, 640, y, i === 0 ? 24 : 22, col, on ? 1 : 0.85);
    });
    txtC(T('menu_hint'), 640, 640, 16, C.grey, 1);
    if (NB >= 3) txtC(T('menu_music', soundName()), 640, 672, 16, CFG.music ? C.cyan : C.grey, 1);
  },
  press(btn) {
    if (this.t < 300) return;
    const n = this.items.length;
    if (btn === 'S1') { this.sel = (this.sel + n - 1) % n; AUD.sfx('move'); }
    else if (btn === 'S2') { this.sel = (this.sel + 1) % n; AUD.sfx('move'); }
    else if (NB >= 3 && (btn === 'S3' || btn === 'S4')) { cycleSound(btn === 'S4' ? 1 : -1); AUD.sfx('select'); }
    else if (btn === 'START' || (NB < 3 && btn === BTN[NB - 1])) { GAME.chosenPlan = this.items[this.sel].plan; AUD.sfx('ok'); GAME.setState('howto'); }
  },
};
/* ---------------- HOW TO PLAY ---------------- */
GAME.S.howto = {
  enter() { this.t = 0; AUD.playRole('attract'); AUD.sfx('select'); },
  update(dt) { this.t += dt; if (!TIMING.wait && this.t > 16000) GAME.startGame(); },
  draw() {
    const t = performance.now();
    txtC(T('how_title'), 640, 30, 34, C.amber, 1); seg(300, 84, 980, 84, C.phos, 1, 0.5);
    const hs = Math.min(150, 700 / NB), hx0 = 130 + (700 - hs * NB) / 2;
    for (let b = 0; b < NB; b++) {
      const x = hx0 + hs * (b + 0.5), bob = Math.sin(t * 0.005 + b) * 3;
      btnIcon(b, x, 160 + bob, NB > 5 ? 34 : 38, 0.2 + 0.2 * Math.sin(t * 0.006 + b * 1.6));
      txtC('S' + (b + 1), x, 214, 16, BCOL[b], 1); txtC(btnName(b), x, 238, 11, C.grey, 1);
    }
    btnIcon(-1, 1050, 160, 38, 0.2); txtC('START', 1050, 214, 16, C.white, 1); txtC(T('how_start', startKeysText()), 1050, 240, 11, C.grey, 1);
    para(T('how_text'), 640, 278, 16, C.white, 1120, 1, 'c', 25);
    /* legend: what to look at */
    const lx = 150, ly = 425;
    txt(T('how_look'), 640, ly - 28, 14, C.cyan, 1, 'c');
    poly([[lx, ly + 22], [lx + 30, ly + 22], [lx + 42, ly + 4], [lx + 64, ly + 16], [lx + 90, ly + 22]], C.cyan, 2.2, 1); txt(T('lg_v'), lx + 110, ly + 8, 14, C.cyan, 1);
    dashS(lx, ly + 68, lx + 90, ly + 68, C.amber, 1.8, 1, 9, 6); txt(T('lg_thr'), lx + 110, ly + 60, 14, C.amber, 1);
    seg(lx + 45, ly + 98, lx + 45, ly + 130, '#ffffff', 2.6, 1); txt(T('lg_spike'), lx + 110, ly + 106, 14, '#ffffff', 1);
    diamond(lx + 45, ly + 160, 7, BCOL[0], 2, 1); txt(T('lg_syn'), lx + 110, ly + 152, 14, C.white, 1);
    const rx = 790;
    para(T('how_goal'), rx, ly - 4, 16, C.phos, 440, 1, 'l', 26);
    txtC(T('how_go'), 640, 640, 20, blink(400) ? C.amber : C.white, 1);
    if (!TIMING.wait) seg(300, 690, 300 + 680 * this.t / 16000, 690, C.cyan, 2, 0.8);
  },
  press(btn) { if ((btn === 'START' || TIMING.wait) && this.t > 600) GAME.startGame(); },
};
/* ---------------- LEVEL ---------------- */
GAME.S.level = {
  canIdle() { return GAME.cur && GAME.cur.phase === 'play' && !GAME.cur.demo && GAME.cur.timed(); },
  enter(i) {
    GAME.levelIdx = i; const L = new LEVEL_CLASSES[i](); GAME.cur = L; L.start();
    if (i === 3) { AUD.stop(); AUD.jingle('boss'); setTimeout(() => { if (GAME.cur === L && GAME.state === 'level') AUD.playRole('boss'); }, 3300); }
  },
  update(dt) { GAME.cur.update(dt); },
  draw() { GAME.cur.draw(); },
  press(btn) { GAME.cur.onPress(btn); },
};
/* ---------------- INTERMISSION ---------------- */
function withScale(cx, cy, k, fn) {
  const sv = [TR.s, TR.ox, TR.oy]; TR.s = sv[0] * k; TR.ox = sv[1] + sv[0] * cx * (1 - k); TR.oy = sv[2] + sv[0] * cy * (1 - k); baseT();
  try { fn(); } finally { TR.s = sv[0]; TR.ox = sv[1]; TR.oy = sv[2]; baseT(); }
}
function drawIllus(i, cx, cy, t) {
  const col = C.cyan;
  if (i === 0) {                         /* close inputs add up, far apart ones leak away */
    const bx = cx - 330, by = cy + 40;
    for (const [ox, close] of [[0, true], [370, false]]) {
      const x0 = bx + ox, pts = [], ts = close ? [30, 60, 90, 120] : [20, 130, 240, 350];
      for (let k = 0; k <= 300; k += 3) { let v = 0; for (const tp of ts) if (k >= tp) v += 10 * Math.exp(-(k - tp) / 70) * (1 - Math.exp(-(k - tp) / 6)); const vv = v; pts.push([x0 + k * 0.75, by - Math.min(vv, 58)]); }
      rectS(x0 - 6, by - 80, 240, 100, C.phos, 1, 0.4); poly(pts, close ? C.cyan : C.grey, 2, 1); dashS(x0 - 6, by - 50, x0 + 234, by - 50, C.amber, 1.3, 0.9, 6, 5);
      if (close) seg(x0 + 120 * 0.75 - 30, by - 50, x0 + 120 * 0.75 - 30, by - 78, '#ffffff', 2.4, 1);
      const lab = (close ? T('il0a') : T('il0b')).split(': ');   /* two lines, split at the colon */
      lab.forEach((l, k) => txt(k < lab.length - 1 ? l + ':' : l, x0 + 114, by + 28 + k * 18, 12, close ? C.cyan : C.grey, 1, 'c'));
    }
  } else if (i === 1) {                  /* four inputs converge on one soma */
    for (let b = 0; b < 4; b++) {
      const y = cy - 60 + b * 40, u = ((t * 0.0006 + b * 0.22) % 1);
      poly([[cx - 260, y], [cx - 120, y], [cx - 30, cy]], BCOL[b % NB], 1.8, 0.8); diamond(cx - 260, y, 7, BCOL[b % NB], 1.8, 1);
      const px = cx - 260 + 230 * u, py = u < 0.6 ? y : lerp(y, cy, (u - 0.6) / 0.4); circ(px, py, 4, '#ffffff', 1.6, 1);
    }
    circ(cx, cy, 30, C.phos, 2, 1); txtC('\u03a3', cx, cy - 11, 22, C.phos, 1); txt('\u03a3 > ' + T('lg_thr'), cx + 70, cy - 10, 20, C.amber, 1);
    seg(cx + 30, cy, cx + 66, cy, C.phos, 1.5, 0.8);
  } else if (i === 2) {                  /* sweep direction on a branch */
    poly([[cx - 280, cy - 60], [cx - 120, cy - 20], [cx + 40, cy + 20]], C.phos, 2, 1); circ(cx + 70, cy + 30, 26, C.phos, 2, 1);
    const pts = [[cx - 260, cy - 56], [cx - 190, cy - 40], [cx - 120, cy - 20], [cx - 50, cy - 2]];
    pts.forEach((p, k) => { diamond(p[0], p[1], 6, BCOL[k % NB], 1.8, 1); txt('S' + (k + 1), p[0], p[1] - 30, 12, BCOL[k % NB], 1, 'c'); });
    const u = (t * 0.0005) % 1; for (let k = 0; k < 3; k++) { const a = (u + k * 0.3) % 1; txt('>', cx - 260 + a * 300, cy - 70 + a * 90, 24, C.amber, 1, 'c'); }
    txt(T('il2a'), cx - 140, cy + 80, 13, C.cyan, 1, 'c');
  } else {                               /* excitation vs inhibition */
    seg(cx - 220, cy + 60, cx + 220, cy + 60, C.phos, 1, 0.5);
    const e = 90 + 30 * Math.sin(t * 0.003), n = 60 + 30 * Math.sin(t * 0.0021 + 1);
    seg(cx - 120, cy + 60, cx - 120, cy + 60 - e, C.cyan, 22, 0.9); seg(cx + 40, cy + 60, cx + 40, cy + 60 - n, C.mag, 22, 0.9);
    txt('EPSP', cx - 120, cy + 72, 14, C.cyan, 1, 'c'); txt('IPSP', cx + 40, cy + 72, 14, C.mag, 1, 'c');
    const net = e - n; seg(cx + 140, cy + 60, cx + 140, cy + 60 - Math.max(0, net), net > 70 ? C.amber : C.grey, 22, 0.9); txt('=', cx + 90, cy + 20, 26, C.white, 1, 'c');
    dashS(cx - 220, cy + 60 - 70, cx + 220, cy + 60 - 70, C.amber, 1.4, 0.9, 7, 5); txt(T('lg_thr'), cx + 226, cy + 60 - 78, 14, C.amber, 1);
  }
}
GAME.S.intermission = {
  enter(i) { this.i = i; this.t = 0; AUD.stop(); AUD.jingle('intermission'); },
  update(dt) { this.t += dt; if (!TIMING.wait && this.t > TREAD(10000)) this.next(); },
  next() { const n = GAME.plan.find(x => x > this.i); if (n === undefined) GAME.finaleDone(); else GAME.goPlan(n); },
  draw() {
    const i = this.i;
    txtC(T('level') + ' ' + (i + 1) + ' ' + T('done'), 640, 40, 20, C.cyan, 1);
    txtC(T(['l1name', 'l2name', 'l3name', 'bossname'][i]), 640, 80, 42, C.white, 1); seg(300, 150, 980, 150, C.phos, 1, 0.5);
    withScale(640, 300, 1.45, () => drawIllus(i, 640, 300, performance.now()));
    para(T('inter' + i), 640, 480, 20, C.phos, 960, 1, 'c', 32);
    if (this.t > 800) txtC(T(TIMING.wait ? 'cont' : 'pressstart'), 640, 650, 16, blink(450) ? C.amber : C.white, 1);
    txtC(T('score') + ' ' + pad6(GAME.score), 640, 690, 14, C.grey, 1);
  },
  press(btn) { if (this.t > 800) this.next(); },
};
/* ---------------- FINALE state ---------------- */
GAME.S.finale = {
  canIdle() { return GAME.fin && GAME.fin.canIdle(); },
  enter() { GAME.fin = new Finale(); GAME.fin.start(); },
  update(dt) { GAME.fin.update(dt); },
  draw() { GAME.fin.draw(); },
  press(btn) { GAME.fin.onPress(btn); },
};
/* ---------------- GAME OVER ---------------- */
GAME.S.gameover = {
  enter() {
    this.t = 0; this.rank = rankOf(GAME.score); if (this.rank < 0 && GAME.scores.length < 10) this.rank = GAME.scores.length;
    AUD.stop(); const jl = AUD.jingle(this.rank >= 0 ? 'hiscore' : 'over'); const me = this;
    setTimeout(() => { if (GAME.state === 'gameover' && GAME.S.gameover === me) AUD.playRole('gameover'); }, Math.max(1500, (jl || 0) * 1000 + 300));
  },
  update(dt) { this.t += dt; if (this.t > TREAD(11000)) this.leave(); },
  leave() { if (this.rank >= 0) GAME.setState('initials'); else GAME.setState('attract'); },
  draw() {
    txtC(T('gameover'), 640, 110, 96, C.red, 1);
    txtC(T('finalscore'), 640, 270, 18, C.cyan, 1); txtC(pad6(GAME.score), 640, 304, 72, C.amber, 1);
    if (this.rank >= 0) { txtC(T('newrecord'), 640, 440, 36, blink(250) ? C.mag : C.amber, 1); txtC(T('rank') + ' ' + (this.rank + 1), 640, 500, 20, C.white, 1); }
    else txtC(T('tryagain'), 640, 450, 34, C.white, 1);
    txtC(T('thanks'), 640, 580, 16, C.grey, 1);
    if (blink(450)) txtC(T('pressstart'), 640, 640, 18, C.amber, 1);
  },
  press(btn) { if (btn === 'START' && this.t > 1200) this.leave(); },
};
/* ---------------- ENTER INITIALS ---------------- */
GAME.S.initials = {
  enter() {
    this.t = 0; this.letters = [0, 0, 0]; this.pos = 0; this.rank = Math.max(0, rankOf(GAME.score)); if (rankOf(GAME.score) < 0) this.rank = Math.min(9, GAME.scores.length);
    AUD.stop(); AUD.playRole('attract');
    Input.rawKey = (e) => {
      const m = /^Key([A-Z])$/.exec(e.code);
      if (m && this.pos < 3) { this.letters[this.pos] = m[1].charCodeAt(0) - 65; this.pos = Math.min(3, this.pos + 1); AUD.sfx('select'); if (this.pos >= 3) this.pos = 2; return true; }
      return false;
    };
  },
  name() { return this.letters.map(i => String.fromCharCode(65 + i)).join(''); },
  confirm() {
    const name = this.name(); const list = GAME.scores.slice(); list.push({ n: name, s: GAME.score }); list.sort((a, b) => b.s - a.s);
    GAME.scores = list.slice(0, 10); lsSet('scores', GAME.scores);
    if (GAME.rhythmPending) { const r = lsGet('rhythm', null); if (r) { r.name = name; lsSet('rhythm', r); } GAME.rhythmPending = false; }
    AUD.sfx('ok'); GAME.setState('attract');
  },
  update(dt) { this.t += dt; if (this.t > 45000) this.confirm(); },
  draw() {
    txtC(T('newrecord'), 640, 50, 40, blink(250) ? C.mag : C.amber, 1);
    txtC(T('score') + ' ' + pad6(GAME.score), 640, 118, 22, C.white, 1);
    txtC(T('entername'), 640, 178, 18, C.cyan, 1);
    for (let i = 0; i < 3; i++) {
      const x = 410 + i * 170, sel = i === this.pos;
      rectS(x, 230, 130, 170, sel ? C.amber : C.phos, 1.8, sel ? 1 : 0.5);
      txtC(String.fromCharCode(65 + this.letters[i]), x + 65, 270, 90, sel ? C.amber : C.white, 1);
      if (sel) { txtC('<', x + 18, 410, 20, C.phos, 1); txtC('>', x + 112, 410, 20, C.phos, 1); }
    }
    btnIcon(0, 330, 500, 18, 0); txt(T('prevl'), 360, 493, 14, BCOL[0], 1);
    btnIcon(1, 560, 500, 18, 0); txt(T('nextl'), 590, 493, 14, BCOL[1], 1);
    btnIcon(NB > 2 ? 2 : -1, 800, 500, 18, 0); txt(T('nextpos'), 830, 493, 14, NB > 2 ? BCOL[2] : HW.START, 1);
    txtC(T('init_ok'), 640, 600, 18, blink(450) ? C.amber : C.white, 1);
  },
  press(btn) {
    if (btn === 'S1') { this.letters[this.pos] = (this.letters[this.pos] + 25) % 26; AUD.sfx('move'); }
    else if (btn === 'S2') { this.letters[this.pos] = (this.letters[this.pos] + 1) % 26; AUD.sfx('move'); }
    else if (btn === 'S3') { this.pos = (this.pos + 1) % 3; AUD.sfx('select'); }
    else if (btn === 'S4') { this.pos = (this.pos + 2) % 3; AUD.sfx('select'); }
    else if (btn === 'START' && this.t > 500) { if (NB < 3 && this.pos < 2) { this.pos++; AUD.sfx('select'); } else this.confirm(); }
  },
};
/* ---------------- OVERLAY: CONTINUE? ---------------- */
const Continue = {
  open() { return { kind: 'continue', t: 10000, update(dt) { this.t -= dt; if (this.t <= 0) { GAME.overlay = null; GAME.setState('attract'); } }, press(btn) { GAME.overlay = null; Input.lastActivity = performance.now(); AUD.sfx('select'); }, draw() {
    fillBlack(0, 0, W, H, 0.85); txtC(T('continue') + ' ' + Math.ceil(this.t / 1000), 640, 270, 64, C.amber, 1); txtC(T('pressstart'), 640, 400, 26, blink(300) ? C.white : C.cyan, 1);
  } }; },
};
/* ---------------- soundtrack choice: OFF / CLASSIC / EPIC / AMBIENT (level menu and settings) ---------------- */
function soundName() { return T('snd_' + (CFG.music ? CFG.sound : 'off')); }
function cycleSound(d) {
  const opts = ['off'].concat(SOUNDTRACKS), cur = CFG.music ? CFG.sound : 'off', nx = opts[(opts.indexOf(cur) + d + opts.length) % opts.length];
  if (nx === 'off') CFG.music = false; else { CFG.music = true; CFG.sound = nx; }
  AUD.applySettings(); saveCfg(); AUD.refreshRole();
}
/* ---------------- OVERLAY: SETTINGS (hidden: hold START+S4 for 3 s, or F1) ---------------- */
const Settings = {
  open() {
    const o = { kind: 'settings', sel: 0, capturing: null, confirmReset: false, msg: '', items: [] };
    const cur = GAME.state === 'level' && GAME.cur && GAME.cur.phase !== 'ready' ? GAME.cur : null;
    const L = (k) => T('set_' + k);
    const keyItem = (b) => ({ label: () => L('key') + ' ' + b + (b === 'START' ? '' : ' ' + btnName(BTN.indexOf(b))), val: () => o.capturing === b ? T('set_press') : (CFG.keys[b] || []).map(c => c.replace('Key', '').replace('Space', 'SPACE').replace('Enter', 'ENTER')).join(' / '), act: () => { o.capturing = b; Input.capture = (code) => { if (code !== 'Escape') { CFG.keys[b] = b === 'START' ? [code].concat(RC.startKeys.filter(c => c !== code && !BTN.some(x => (CFG.keys[x] || []).includes(c)))) : [code]; saveCfg(); Input.rebuild(); } o.capturing = null; }; } });
    o.items = [
      { label: () => L('lang'), val: () => CFG.lang === 'it' ? 'ITALIANO' : 'ENGLISH', chg: () => { CFG.lang = CFG.lang === 'it' ? 'en' : 'it'; saveCfg(); } },
      { label: () => L('diff'), val: () => [T('easy'), T('normal'), T('hard')][CFG.diff], chg: (d) => { CFG.diff = clamp(CFG.diff + d, 0, 2); saveCfg(); } },
      { label: () => L('vol'), val: () => Math.round(CFG.vol * 100) + '%', chg: (d) => { CFG.vol = clamp(Math.round((CFG.vol + d * 0.1) * 10) / 10, 0, 1); AUD.applySettings(); saveCfg(); } },
      { label: () => L('music'), val: () => soundName(), chg: (d) => cycleSound(d || 1) },
      { label: () => L('crt'), val: () => CFG.crt ? 'ON' : 'OFF', chg: () => { CFG.crt = !CFG.crt; saveCfg(); } },
      { label: () => L('glow'), val: () => ['OFF', 'LINES', 'BLUR'][CFG.glow], chg: (d) => { CFG.glow = clamp(CFG.glow + d, 0, 2); saveCfg(); } },
      { label: () => L('sec'), val: () => CFG.sec === 'r' ? 'R (RESOURCE)' : 'S (CURRENT)', chg: () => { CFG.sec = CFG.sec === 'r' ? 's' : 'r'; saveCfg(); } },
      { label: () => L('debug'), val: () => CFG.debug ? 'ON' : 'OFF', chg: () => { CFG.debug = !CFG.debug; } },
      ...BTN.map(keyItem), keyItem('START'),
      { label: () => L('serial'), val: () => !RC.serial.enabled ? 'OFF' : ('serial' in navigator) ? (Input.serialStatus || '') : 'N/A', act: () => serialConnect() },
    ];
    if (cur && cur.N && cur.N.syn.length) {
      const N = cur.N, ap = (fn) => { fn(); N.refreshEta(); };
      o.items.push(
        { label: () => 'THETA (MV)', val: () => N.p.theta.toFixed(0), chg: (d) => { N.p.theta = clamp(N.p.theta + d, -60, -40); } },
        { label: () => 'TAU M (MS)', val: () => N.p.tauM.toFixed(0), chg: (d) => ap(() => { N.p.tauM = clamp(N.p.tauM + d * 25, 50, 1000); }) },
        { label: () => 'W (MV)', val: () => N.syn.map(s => s.w.toFixed(1)).join(' '), chg: (d) => { N.syn.forEach(s => { s.w = clamp(+(s.w + d * 0.5).toFixed(1), 1, 30); }); } },
        { label: () => 'U', val: () => N.syn[0].U.toFixed(2), chg: (d) => { N.syn.forEach(s => { s.U = clamp(+(s.U + d * 0.05).toFixed(2), 0, 0.95); }); } },
        { label: () => 'TAU REC (MS)', val: () => N.syn[0].tauRec.toFixed(0), chg: (d) => { N.syn.forEach(s => { s.tauRec = clamp(s.tauRec + d * 100, 100, 5000); }); } },
      );
    }
    o.items.push({ label: () => L('reset'), val: () => o.confirmReset ? T('set_sure') : '', act: () => { if (o.confirmReset) { try { localStorage.removeItem(STORE + 'scores'); } catch (e) {} GAME.scores = DEFAULT_SCORES.map(x => Object.assign({}, x)); o.confirmReset = false; o.msg = T('set_done'); } else o.confirmReset = true; } });
    o.items.push({ label: () => L('exit'), val: () => '', act: () => { GAME.overlay = null; Input.lastActivity = performance.now(); } });
    o.update = function (dt) { };
    o.press = function (btn) {
      if (this.capturing) return;
      const it = this.items[this.sel]; AUD.sfx('move'); this.msg = '';
      if (btn === 'S1') { this.sel = (this.sel + this.items.length - 1) % this.items.length; this.confirmReset = false; }
      else if (btn === 'S2') { this.sel = (this.sel + 1) % this.items.length; this.confirmReset = false; }
      else if (btn === 'S3') { if (it.chg) it.chg(-1); }
      else if (btn === 'S4') { if (it.chg) it.chg(1); }
      else if (btn === 'START') { if (it.act) it.act(); else if (it.chg) it.chg(1); }
    };
    o.draw = function () {
      fillBlack(0, 0, W, H, 0.95); rectS(60, 20, W - 120, H - 40, C.phos, 1.4, 0.8);
      txtC(T('set_title'), 640, 36, 28, C.amber, 1); seg(100, 84, W - 100, 84, C.phos, 1, 0.5);
      const vis = 13, top = clamp(this.sel - 6, 0, Math.max(0, this.items.length - vis));
      for (let i = 0; i < vis && top + i < this.items.length; i++) {
        const it = this.items[top + i], y = 100 + i * 38, sel = top + i === this.sel;
        if (sel) { rectS(90, y - 7, W - 180, 32, C.amber, 1.2, 0.8); txt('>', 104, y, 16, C.amber, 1); }
        txt(it.label(), 140, y, 16, sel ? C.white : C.grey, 1); txtR(it.val(), W - 120, y, 16, sel ? C.amber : C.cyan, 1);
      }
      if (this.msg) txtC(this.msg, 640, 604, 16, C.phos, 1);
      txtC(T('set_hint'), 640, 660, 14, C.grey, 1);
    };
    return o;
  },
};
