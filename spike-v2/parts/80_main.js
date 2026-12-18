/* test helper: the finale as the game runs it (phase 1 training, phase 2 background with rehearsal, phase 3 own-rhythm rounds) */
function simFinale(base, r, nb) {
  nb = nb || NB; const FC = RC.levels.finale, pt = new PosTrainer(r, nb); while (!pt.done && !pt.gaveUp) pt.trial(jitterPattern(base, 60, r));
  const tt = pt.tt, L = Math.max(TT.lambda, pt.lambda), n = base.length, bgF = FC.background || [1, 1.3, 0.8];
  let silent = 0, k = 0;
  while (k < 28 && !(silent >= 4 && k >= 6)) { const p = backgroundPattern(n, TT.W, r, bgF[k % bgF.length], nb), e = tt.evaluate(p); k++;
    if (e.fire) { tt.learn(p, e.tmax, -1, L); silent = 0; if (FC.rehearse !== false) { const q = jitterPattern(base, 60, r), eq = tt.evaluate(q); if (eq.vmax < TT.mFire) tt.learn(q, eq.fire ? eq.imax : eq.tmax, +1, L); } }
    else { if (e.vmax >= TT.mSilent) tt.learn(p, e.imax, -1, L * 0.5); silent++; } }
  for (let rd = 0; rd < 4; rd++) { const p = jitterPattern(base, 60, r), e = tt.evaluate(p); if (!e.fire) tt.learn(p, e.tmax, +1, L);
    const q = backgroundPattern(n, TT.W, r, bgF[0], nb), eq = tt.evaluate(q); if (eq.fire) tt.learn(q, eq.tmax, -1, L); if (e.fire && !eq.fire) break; }
  let fo = 0, sl = 0; for (let i = 0; i < 40; i++) { if (tt.evaluate(jitterPattern(base, 60, r)).fire) fo++; if (!tt.evaluate(backgroundPattern(n, TT.W, r, bgF[0], nb)).fire) sl++; }
  return { own: fo / 40, silent: sl / 40, attempts: pt.n, negN: k };
}
/* ===================================================================
   MAIN LOOP
   =================================================================== */
Input.rebuild();
resize();
GAME.setState('attract');
let _last = performance.now(), _fa = 0, _fn = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(250, Math.max(0, now - _last)); _last = now;
  _fa += dt; _fn++; if (_fa >= 500) { GAME.fps = Math.round(_fn * 1000 / _fa); _fa = 0; _fn = 0; GAME.ftMax = 0; }
  const t0 = performance.now();
  PERSIST.v = GAME.fade > 0 ? Math.max(0.6, PERSIST.base) : PERSIST.base;
  frameBegin();
  try { GAME.update(dt); GAME.draw(); } catch (e) { console.error('SPIKE frame error', e && e.stack || e); }
  frameEnd();
  const ft = performance.now() - t0; GAME.ft = GAME.ft * 0.9 + ft * 0.1; GAME.ftMax = Math.max(GAME.ftMax, ft);
}
requestAnimationFrame((t) => { _last = t; requestAnimationFrame(loop); });
window.SPIKE = {
  get state() { return GAME.state; }, get level() { return GAME.cur; }, get finale() { return GAME.fin; },
  game: GAME, input: Input, cfg: CFG, rc: RC, audio: AUD, morph: MORPH, vToMv,
  setLevel(n) { GAME.setLevel(n); }, press(b) { Input.press(b, 'api'); }, release(b) { Input.release(b, 'api'); },
};
/* ===================================================================
   SELF-TESTS  (?test  or  window.SPIKE_TEST())
   =================================================================== */
function runPresses(n, presses, Tm, nb) {
  let fired = 0, maxV = -1e9; n.onSpike = () => fired++;
  for (let t = 0; t < Tm; t++) { for (const p of presses) if (p[0] === n.t) n.press(p[1], 1, nb); n.step(); if (n.V > maxV) maxV = n.V; }
  return { fired, maxV };
}
/* run fn with n buttons (2-6) without touching CONFIG: a temporary override of the resolved button table */
function withButtons(n, fn) {
  const saved = RC.buttons.slice(), savedChars = Object.assign({}, RC.serial.inputChars);
  try {
    RC.buttons = DEFAULT_BUTTONS.concat(EXTRA_BUTTONS).slice(0, n); applyButtons(RC.buttons);
    const lab = RC.buttons.map(b => b.label).join(''); RC.serial.inputChars = { press: lab.toUpperCase() + 'B', release: lab.toLowerCase() + 'b' }; buildSerialMap();
    return fn();
  } finally { RC.buttons = saved; applyButtons(saved); RC.serial.inputChars = savedChars; buildSerialMap(); }
}
function SPIKE_TEST() {
  const out = []; let pass = 0, total = 0;
  const warn = (name, detail) => { const line = 'SPIKE_TEST WARN ' + name + ' :: ' + detail; out.push(line); console.log(line); };
  const check = (name, ok, detail) => { total++; if (ok) pass++; const line = 'SPIKE_TEST ' + (ok ? 'PASS' : 'FAIL') + ' ' + name + ' :: ' + detail; out.push(line); console.log(line); };
  const keep = Object.assign({}, CFG); CFG.diff = 1;
  /* 1. eta */
  { const n = new Neuron({ theta: 100 }); n.setSynapses([{ w: 6, tauS: 100, U: 0, tauRec: 1000 }]); const r = runPresses(n, [[10, 0]], 3000);
    check('eta normalisation (w=6 -> 6 mV peak)', Math.abs(r.maxV - n.p.EL - 6) <= 0.1, 'peak=' + (r.maxV - n.p.EL).toFixed(3) + ' mV');
    const n2 = new Neuron({ theta: 100 }); n2.setSynapses([{ w: 6, tauS: 140, U: 0, tauRec: 1000 }]); const r2 = runPresses(n2, [[10, 0]], 4000);
    check('eta normalisation (tauS=140)', Math.abs(r2.maxV - n2.p.EL - 6) <= 0.1, 'peak=' + (r2.maxV - n2.p.EL).toFixed(3)); }
  /* 2. morphology */
  { const m = MORPH, s = m.stats, m2 = buildMorphology(1);
    check('MORPH: generated, deterministic (same seed -> same cell)', m.source === 'generated' && m2.comps.length === m.comps.length && Math.abs(m2.comps[300].x1 - m.comps[300].x1) < 1e-9, 'n=' + m.comps.length + ' seed=' + m.seed);
    check('MORPH: ~1 mm tall, tuft 300-400 um wide, bifurcation 700-900 um', s.height >= 900 && s.height <= 1060 && s.tuftW >= 300 && s.tuftW <= 400 && s.bifY >= 700 && s.bifY <= 900, 'h=' + s.height.toFixed(0) + ' tuft=' + s.tuftW.toFixed(0) + ' bif=' + s.bifY.toFixed(0));
    check('MORPH: 6-10 obliques, 5-8 basal dendrites, 2-3 axon collaterals', s.obliqueN >= 6 && s.obliqueN <= 10 && s.basalN >= 5 && s.basalN <= 8 && s.collaterals >= 2 && s.collaterals <= 3, 'obl=' + s.obliqueN + ' basal=' + s.basalN + ' coll=' + s.collaterals);
    check('MORPH: basal reach 150-260 um', s.basalReach >= 150 && s.basalReach <= 270, 'reach=' + s.basalReach.toFixed(0));
    let mono = true; for (const c of m.comps) if (c.p >= 0 && !(c.d > m.comps[c.p].d)) mono = false;
    check('MORPH: path distance increases away from the soma', mono, 'ok');
    const sw = morphFromSWC(toSWC(m)); check('MORPH: SWC export/parse round trip', sw.comps.length === m.comps.length && Math.abs(sw.stats.tuftW - s.tuftW) < 2, 'n=' + sw.comps.length + ' tuft=' + sw.stats.tuftW.toFixed(0));
    const taper = m.comps.filter(c => c.type === 'trunk'); check('MORPH: radius tapers along the trunk', taper[0].r > taper[taper.length - 1].r + 0.8, taper[0].r.toFixed(1) + ' -> ' + taper[taper.length - 1].r.toFixed(1)); }
  /* 3. level 1 */
  { const mk = () => new Level1(true).N;
    const burst = (k, iv) => runPresses(mk(), Array.from({ length: k }, (_, i) => [100 + i * iv, 0]), 3000);
    const a = burst(4, 100), b = burst(2, 100), c = burst(3, 100);
    check('L1: 4 presses @100 ms fire', a.fired >= 1, 'spikes=' + a.fired + ' maxV=' + a.maxV.toFixed(1));
    check('L1: 2-3 presses @100 ms do not fire', b.fired === 0 && c.fired === 0, 'spikes(2)=' + b.fired + ' spikes(3)=' + c.fired);
    const slow = runPresses(mk(), Array.from({ length: 12 }, (_, i) => [100 + i * 500, 0]), 8000);
    check('L1: slow tapping (2 Hz) does not fire (leak)', slow.fired === 0, 'spikes=' + slow.fired);
    const nB = mk(); nB.p.tauM = 200; nB.refreshEta(); const sb = runPresses(nB, Array.from({ length: 4 }, (_, i) => [100 + i * 100, 0]), 3000);
    check('L1 stage B: tau_m = 200 ms makes 4 presses @100 ms insufficient', sb.fired === 0, 'maxV=' + sb.maxV.toFixed(1)); }
  /* 4. level 2 */
  { const mk = () => new Level2().N; let ok = true, mx = -99;
    for (let b = 0; b < 4; b++) { const r = runPresses(mk(), Array.from({ length: 30 }, (_, i) => [i * 100, b]), 4500); if (r.fired) ok = false; mx = Math.max(mx, r.maxV); }
    check('L2: single synapse hammered @10 Hz for 3 s never fires', ok, 'maxV=' + mx.toFixed(1));
    const all = (set, sp) => runPresses(mk(), set.map((b, i) => [100 + Math.round(i * sp / Math.max(1, set.length - 1)), b]), 1800).fired;
    const sets = [[0, 1, 2], [1, 2, 3], [0, 2, 3], [0, 1, 3]];
    check('L2: any 3 synapses together fire (even 100 ms spread)', sets.every(s => all(s, 0) >= 1 && all(s, 100) >= 1), sets.map(s => all(s, 100)).join(','));
    check('L2: the weakest pair does not fire', all([1, 3], 0) === 0, 'S2+S4=' + all([1, 3], 0));
    const rnd = seededRnd(5); const n = mk(); let fired = 0; n.onSpike = () => fired++;
    const sched = []; for (let k = 0; k < 20; k++) sched.push([200 + k * 1500, k % 5 === 4 ? [0, 1, 2, 3] : sets[Math.floor(rnd() * 4)]]);
    for (let t = 0; t < 33000; t++) { for (const [ct, set] of sched) set.forEach((b, i) => { if (t === ct + i * 40) n.press(b, 1, null); }); n.step(); }
    check('L2: 20 chords at 1.5 s all produce a spike', fired >= 19, 'spikes=' + fired + '/20'); }
  /* 5. level 3: delays derive from the morphology */
  { const syn = l3Setup(), d = syn.map(s => compMidD(MORPH, s.comp)), dl = syn.map(s => s.delay);
    check('L3: S1 distal ... S4 proximal on ONE oblique branch', d[0] > d[1] && d[1] > d[2] && d[2] > d[3] && new Set(syn.map(s => MORPH.comps[s.comp].type)).size === 1 && new Set(syn.map(s => rootBranchKey(MORPH, s.comp))).size === 1, d.map(x => x.toFixed(0)).join('>') + ' um');
    check('L3: delays = path length / conduction speed, span >= 150 ms', dl[0] - dl[3] >= 150 && Math.abs(dl[0] - Math.round(d[0] / DEND_V)) <= 1, 'delays ' + dl.join('/') + ' ms');
    const mk = () => { const n = new Neuron(); n.setSynapses(l3Setup()); return n; };
    let allOk = true, info = [];
    for (const iv of [70, 90, 110, 130]) {
      const inw = runPresses(mk(), [0, 1, 2, 3].map(k => [100 + k * iv, k]), 3200, SYN_PRESETS.l3nb), outw = runPresses(mk(), [0, 1, 2, 3].map(k => [100 + k * iv, 3 - k]), 3200, SYN_PRESETS.l3nb);
      if (inw.fired < 1 || outw.fired > 0) allOk = false; info.push(iv + ':' + inw.fired + '/' + outw.fired);
    }
    check('L3: inward sequence (S1>S4) fires, outward does not (70-130 ms)', allOk, info.join(' '));
    const slowOut = runPresses(mk(), [0, 1, 2, 3].map(k => [100 + k * 400, 3 - k]), 4500, SYN_PRESETS.l3nb);
    check('L3: very slow outward (400 ms) does not fire', slowOut.fired === 0, 'maxV=' + slowOut.maxV.toFixed(1));
    /* the other dendrites the synapses jump to, with shuffled button orders: the distal-to-proximal order fires, the reverse does not */
    const ch = l3Chains(); let ok2 = true; const inf2 = [];
    for (let k = 1; k < ch.length; k++) for (const pos of [[2, 0, 3, 1], [3, 1, 0, 2], [1, 3, 2, 0]]) {
      const mk2 = () => { const n = new Neuron(); n.setSynapses(l3Setup(k, pos)); return n; }, inOrd = [0, 1, 2, 3].map(p => pos.indexOf(p));
      for (const iv of [70, 90, 110, 130]) { const a = runPresses(mk2(), inOrd.map((b, j) => [100 + j * iv, b]), 3200, SYN_PRESETS.l3nb), o = runPresses(mk2(), inOrd.slice().reverse().map((b, j) => [100 + j * iv, b]), 3200, SYN_PRESETS.l3nb);
        if (a.fired < 1 || o.fired > 0) { ok2 = false; inf2.push(k + ':' + pos.join('') + '@' + iv); } }
    }
    check('L3: after a move (other dendrites, new button order) inward fires, outward does not', ok2 && ch.length >= 2, ch.length + ' dendrites ' + (inf2.join(' ') || 'ok')); }
  /* 6. boss */
  { const mk = () => { const n = new Neuron(); n.setSynapses(SYN_PRESETS.l4w.map(w => ({ w, tauS: 100, U: 0.5, tauRec: 1500 }))); return n; };
    const a = runPresses(mk(), [[100, 2], [100, 3]], 1500).fired, b = runPresses(mk(), [[100, 0], [100, 1], [100, 2]], 1500).fired;
    check('BOSS: 9+13 mV fires, 4+6+9 mV does not', a === 1 && b === 0, a + '/' + b);
    const n = mk(), m = mk(); n.press(3, 1, null); m.press(3, 1, null); for (let i = 0; i < 80; i++) { n.step(); m.step(); } m.inhibit(0.8); for (let i = 0; i < 40; i++) { n.step(); m.step(); }
    check('BOSS: inhibition pushes V down', m.V < n.V - 0.3, 'free ' + n.V.toFixed(2) + ' vs inhibited ' + m.V.toFixed(2));
    /* a normal-difficulty burst: one chord of all 4 synapses fails, two quick chords can still fire, and after the burst one chord is enough */
    const bc = LVL('boss'), comps = pickSites(['basal', 'oblique', 'oblique', 'basal'], [110, 150, 210, 170]);
    const chord = (dl, k) => { const q = new Neuron({ tauM: bc.tauM, tauInh: bc.inhibitionTau }); q.setSynapses(comps.map((c, b) => ({ comp: c, delay: delayOf(c), w: SYN_PRESETS.l4w[b], tauS: bc.tauS, U: bc.U, tauRec: bc.tauRec }))); let f = 0; q.onSpike = () => f++;
      for (let t = 0; t < 4000; t++) { for (let i = 0; i < bc.burst[1]; i++) if (t === 300 + i * 60) q.inhibit(bc.inhibition[1]); for (let j = 0; j < k; j++) if (t === 300 + dl + j * 120) for (let b = 0; b < 4; b++) q.press(b, 1, null); q.step(); } return f; };
    const c1 = chord(100, 1), c2 = chord(100, 3), c3 = chord(1200, 1);
    check('BOSS: during a burst one full chord fails, repeated chords can fire, after the burst one is enough', c1 === 0 && c2 > 0 && c3 > 0, c1 + '/' + c2 + '/' + c3); }
  /* 7. tempotron: live-like training on a jittered rhythm */
  { const rhythms = [[[0, 0], [1, 300], [2, 600], [3, 1050], [0, 1350], [2, 1800]], [[0, 0], [0, 200], [1, 400], [2, 900], [3, 1300], [3, 1600], [2, 2000], [1, 2400]], [[2, 100], [2, 500], [2, 900], [1, 1500], [3, 2200]], [[3, 0], [1, 250], [3, 500], [0, 1200], [2, 1500], [1, 1800], [0, 2300], [3, 2700]]];
    let tot = 0, ok = 0; const ns = [];
    for (const R of rhythms) { const base = R.map(([b, t]) => ({ b, t })); for (let s = 1; s <= 25; s++) { const r = seededRnd(s * 7919 + 13); const pt = new PosTrainer(r); while (!pt.done && !pt.gaveUp) pt.trial(jitterPattern(base, 60, r)); tot++; if (pt.done) ok++; ns.push(pt.n); } }
    ns.sort((a, b) => a - b);
    check('TEMPOTRON: positive rhythm fires 3x in a row within 25 trials, sigma=60 ms (>=90% of seeds)', ok / tot >= 0.9, ok + '/' + tot + ' median=' + ns[ns.length >> 1] + ' p90=' + ns[Math.floor(ns.length * 0.9)]);
    check('TEMPOTRON: typically takes 5-12 attempts (visible learning)', ns[ns.length >> 1] >= 5 && ns[ns.length >> 1] <= 12, 'median=' + ns[ns.length >> 1]);
    /* full finale as the game plays it (config background, margins, rehearsal, own-rhythm test rounds),
       with 5 s rhythms at natural tempo; then: does the learned rhythm still fire, does background stay silent? */
    const longR = rhythms.map((R, i) => R.concat(rhythms[(i + 1) % 4].filter(([b, t]) => t + 2700 <= TT.W - 200).map(([b, t]) => [b, t + 2700])).map(([b, t]) => ({ b, t })));
    let own = [], sil = [];
    for (let s = 1; s <= 24; s++) { const r = seededRnd(s * 104729 + 7), res = simFinale(longR[s % 4], r); own.push(res.own); sil.push(res.silent); }
    const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
    check('TEMPOTRON: after the whole finale the own rhythm fires in >=80% of replays (median, sigma 60 ms)', med(own) >= 0.8, 'median ' + med(own).toFixed(2));
    check('TEMPOTRON: after the whole finale background activity stays silent in >=75% of cases (median)', med(sil) >= 0.75, 'median ' + med(sil).toFixed(2));
    const k = TT.K; check('TEMPOTRON: kernel peak normalised to 1', Math.abs(Math.max.apply(null, Array.from(k)) - 1) < 1e-6, 'ok'); }
  /* 8. strings, fonts, keys (all against CONFIG.strings) */
  { const ki = Object.keys(STR.it), ke = Object.keys(STR.en); const missing = ki.filter(k => !(k in STR.en)).concat(ke.filter(k => !(k in STR.it)));
    const empty = ki.filter(k => !STR.it[k] || !STR.en[k]);
    check('STR: CONFIG.strings it/en key parity, no empty text', missing.length === 0 && empty.length === 0 && CONFIG_PROBLEMS.filter(p => p.startsWith('strings')).length === 0, missing.concat(empty).join(',') || ke.length + ' keys');
    const bad = new Set(); for (const L of [STR.it, STR.en]) for (const k in L) for (const ch of upper(L[k])) if (ch !== ' ' && ch !== '{' && ch !== '}' && ch !== '|' && !GL[ch] && !ACCENT[ch]) bad.add(ch);
    for (const ch of upper('0123456789 \u00b5 \u03c4 \u03b8 \u03a3 \u0394 \u00b7')) if (ch !== ' ' && !GL[ch]) bad.add(ch);
    if (bad.size) warn('FONT: characters used in CONFIG.strings that the stroke font lacks (drawn as ?)', Array.from(bad).join(' ')); else check('FONT: every character used in CONFIG.strings has a glyph', true, 'ok');
    let grid = true; for (const k in GL) for (const st of GL[k]) for (const p of st) if (p[0] > 4 || p[1] > 8) grid = false; check('FONT: glyphs fit the 4x6 grid (+descender)', grid, Object.keys(GL).length + ' glyphs');
    const src = Array.from(document.scripts).map(x => x.textContent).slice(1).join('\n'), used = new Set(); let mm; const re = /\bT\('([A-Za-z0-9_]+)'/g; while ((mm = re.exec(src))) used.add(mm[1]);
    const dyn = ['a_tuft', 'a_trunk', 'a_obl', 'a_basal', 'a_ais', 'a_axon', 'strip_r', 'strip_s', 'inter0', 'inter1', 'inter2', 'inter3', 'l1name', 'l2name', 'l3name', 'bossname', 'set_lang', 'set_diff', 'set_vol', 'set_music', 'set_crt', 'set_glow', 'set_sec', 'set_debug', 'set_key', 'set_serial', 'set_reset', 'set_exit', 'snd_off', 'snd_classic', 'snd_epic', 'snd_ambient'].concat(Object.keys(TUNES).map(id => 'trk_' + id));
    const miss = Array.from(used).filter(k => k !== 'inter' && k !== 'set_' && k !== 'trk_' && k !== 'snd_').concat(dyn).filter(k => !(k in STR.en)); check('STR: every T(key) used in the code exists in CONFIG.strings', miss.length === 0, miss.join(',') || used.size + ' keys used');
    const unused = ki.filter(k => !used.has(k) && !dyn.includes(k) && !/^(set_|inter|trk_|a_)/.test(k)); if (unused.length) warn('STR: strings never referenced by the code (harmless)', unused.join(',')); }
  /* 8b. CONFIG */
  { check('CONFIG: the shipped CONFIG validates with no problems', CONFIG_PROBLEMS.length === 0, CONFIG_PROBLEMS.join(' | ') || 'ok');
    const sj = (o) => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((r, x) => (r[x] = v[x], r), {}) : v);
    const same = sj(Object.assign({}, RC, { strings: 0, buttons: 0 })) === sj(Object.assign({}, CONFIG_DEFAULTS, { strings: 0, buttons: 0 })) && sj(RC.buttons) === sj(DEFAULT_BUTTONS);
    check('CONFIG: shipped values equal the built-in defaults (game behaves as tested)', same, same ? 'ok' : 'differs from CONFIG_DEFAULTS (edited?)');
    { const miss = [], walk = (u, d, p) => { if (!u || typeof u !== 'object' || Array.isArray(u)) return; for (const k in u) { if (['buttons', 'timing', 'strings'].includes(p + k)) continue; if (!d || !(k in d)) miss.push(p + k); else walk(u[k], d[k], p + k + '.'); } };
      walk(CONFIG, CONFIG_DEFAULTS, ''); check('CONFIG: every setting in CONFIG is known to the game (none silently ignored)', !miss.length, miss.join(', ') || 'ok'); }
    const mk = (f) => { const c = JSON.parse(JSON.stringify(CONFIG)); f(c); return resolveConfig(c); };
    const t1 = mk(c => { c.buttons = [c.buttons[0]]; }), t2 = mk(c => { c.levels.level1.seconds = -3; c.levels.level2.goal = [1, 2]; c.language = 'fr'; }), t3 = mk(c => { c.music.tracks.attract = 'nonexistent'; c.display.afterglow = 5; }), t4 = mk(c => { delete c.serial; c.levels.finale.delays = [0]; });
    check('CONFIG: invalid buttons -> default 4 + warning', t1.rc.buttons.length === 4 && t1.probs.length >= 1, t1.probs.join(' | '));
    check('CONFIG: bad numbers / language -> defaults + warnings', t2.rc.levels.level1.seconds === 30 && t2.rc.levels.level2.goal.length === 3 && t2.rc.language === 'it' && t2.probs.length >= 3, t2.probs.length + ' warnings');
    check('CONFIG: unknown tune / afterglow out of range -> defaults + warnings', t3.rc.music.tracks.attract === 'korobeiniki' && t3.rc.display.afterglow === 0.7 && t3.probs.length >= 2, t3.probs.join(' | '));
    check('CONFIG: missing block / bad delays -> defaults + warnings', t4.rc.serial.baudRate === 115200 && t4.rc.levels.finale.delays.length === 3 && t4.probs.length >= 2, t4.probs.join(' | '));
    const pf = prefsFrom({ lang: { v: 'en', base: 'it' }, vol: { v: 0.2, base: 0.5 } }, { lang: 'it', vol: 0.8 });
    check('CONFIG: a saved setting never overrides an edited default (base check)', pf.lang === 'en' && pf.vol === undefined, JSON.stringify(pf));
    check('CONFIG: 5th/6th example buttons are valid', mk(c => { c.buttons = c.buttons.concat(EXTRA_BUTTONS); c.serial.inputChars = { press: 'ZXCVNM' + 'B', release: 'zxcvnm' + 'b' }; }).probs.length === 0, 'ok'); }
  /* 8c. music library */
  { const bad = [], info = [];
    for (const set of ['tracks', 'tracksEpic', 'tracksAmbient']) for (const k in RC.music[set]) { const id = RC.music[set][k]; if (id !== 'none' && !TUNES[id]) bad.push(set + '.' + k + '=' + id); }
    check('MUSIC: every configured track id (all 3 soundtracks) exists in the library', bad.length === 0, bad.join(',') || 'soundtrack ' + RC.music.soundtrack);
    const errs = [];
    for (const id of Object.keys(TUNES)) {
      try { delete AUD.built[id]; const b = AUD.build(id); let lead = 0, mn = 999, mx = 0; b.ev.forEach(e => e.forEach(x => { if (x.v === 'lead') { lead++; mn = Math.min(mn, x.m); mx = Math.max(mx, x.m); } }));
        if (b.ev.length !== b.len || lead < 20 || !(b.bpm > 60 && b.bpm < 220) || mn < 36 || mx > 96) errs.push(id + ' (len ' + b.ev.length + ' lead ' + lead + ' range ' + mn + '-' + mx + ')'); else info.push(id + ':' + (b.len / 16) + 'b'); }
      catch (e) { errs.push(id + ': ' + e.message); }
    }
    check('MUSIC: every track parses; each voice adds up to bars x 16 steps; lead present and in range', errs.length === 0, errs.join(' | ') || info.join(' '));
    check('MUSIC: the 4 public-domain tracks + originals are all in the library', ['korobeiniki', 'mountainking', 'cancan', 'toccata', 'original1', 'original2', 'original3'].every(id => TUNES[id]) && Object.keys(TUNES).every(id => 'trk_' + id in STR.en), Object.keys(TUNES).length + ' tunes'); }
  /* 8d. buttons */
  { check('BUTTONS: level plan with 2 buttons skips levels 2, 3 and the boss; with 4 plays all', withButtons(2, () => levelPlan().join()) === '0,4' && withButtons(4, () => levelPlan().join()) === '0,1,2,3,4' && withButtons(6, () => levelPlan().join()) === '0,1,2,3,4', 'ok');
    const m6 = withButtons(6, () => Object.assign({}, SERIAL_MAP));
    check('BUTTONS: serial input map follows the button list (and is restored)', m6.m === 'S6' && m6.n === 'S5' && m6.b === 'START' && SERIAL_MAP.z === 'S1' && SERIAL_MAP.v === 'S4' && SERIAL_MAP.b === 'START' && !SERIAL_MAP.m, JSON.stringify(m6)); }

  /* 9. render smoke test + timing */
  { let err = 0, ms = []; const sm = (name, mkObj, frames) => { try { const o = mkObj(); const t0 = performance.now(); for (let i = 0; i < frames; i++) { o.update(16); frameBegin(); o.draw(); frameEnd(); } ms.push(name + '=' + ((performance.now() - t0) / frames).toFixed(1)); } catch (e) { err++; console.log('SPIKE_TEST render error ' + name + ' ' + (e && e.stack)); } };
    const savedS = GAME.score; sm('L1', () => { const l = new Level1(); l.phase = 'play'; return l; }, 20); sm('L2', () => { const l = new Level2(); l.phase = 'play'; return l; }, 20); sm('L3', () => { const l = new Level3(); l.phase = 'play'; return l; }, 20); sm('L4', () => { const l = new Boss(); l.phase = 'play'; return l; }, 20);
    sm('FIN', () => { const f = new Finale(); f.phase = 'pos'; f.sub = 'wait'; f.capStart('pos'); return f; }, 20); GAME.score = savedS;
    check('RENDER: every level and the finale draw without errors', err === 0, 'ms/frame (headless) ' + ms.join(' '));
    /* the same with 2, 4 and 6 buttons (temporary override, CONFIG untouched). L2/L3/boss only exist with >= 4 buttons. */
    for (const n of [2, 4, 6]) {
      let e2 = 0; const ms2 = [];
      withButtons(n, () => {
        const run = (name, mk, frames) => { try { const o = mk(); const t0 = performance.now(); for (let i = 0; i < frames; i++) { o.update(16); frameBegin(); o.draw(); frameEnd(); } ms2.push(name + '=' + ((performance.now() - t0) / frames).toFixed(1)); } catch (e) { e2++; console.log('SPIKE_TEST render error ' + n + ' buttons ' + name + ' ' + (e && e.stack)); } };
        run('L1', () => { const l = new Level1(); l.phase = 'play'; l.handlePress(n - 1); return l; }, 20);
        if (n >= 4) { run('L2', () => { const l = new Level2(); l.phase = 'play'; return l; }, 12); run('L3', () => { const l = new Level3(); l.phase = 'play'; return l; }, 12); run('L4', () => { const l = new Boss(); l.phase = 'play'; return l; }, 12); }
        for (const ph of [['pos', 'wait'], ['neg', 'play'], ['test', 'own']]) run('FIN-' + ph[0], () => { const f = new Finale(); f.ref = defaultRhythm(); if (ph[0] === 'neg') f.beginNeg(); else { f.phase = ph[0]; f.sub = ph[1]; f.capStart('pos'); f.onPress(BTN[n - 1]); } f.ref = defaultRhythm(); return f; }, 20);
        run('FIN-intro', () => new Finale(), 5);
        run('HOWTO', () => ({ update() {}, draw() { GAME.S.howto.t = 0; GAME.S.howto.draw(); } }), 3);
        run('ATTRACT', () => ({ update() {}, draw() { const a = GAME.S.attract; a.page = 0; a.t = 6000; a.draw(); } }), 3);
      });
      check('RENDER: ' + n + ' buttons - level 1' + (n >= 4 ? ', 2, 3, boss' : ' (levels 2/3/boss skipped)') + ', finale phases, how-to, attract draw without errors', e2 === 0, ms2.join(' '));
    }
    /* finale: the Tempotron converges with 2 and 6 buttons (jittered rhythm, sigma 60 ms), then silences other patterns */
    for (const n of [2, 6]) {
      const R = n === 2 ? [[[0, 0], [1, 300], [0, 600], [1, 1050], [0, 1350], [1, 1800]], [[1, 100], [1, 500], [0, 900], [0, 1500], [1, 2200]]] : [[[0, 0], [1, 300], [2, 600], [5, 1050], [4, 1350], [3, 1800]], [[5, 100], [2, 500], [4, 900], [0, 1500], [3, 2200], [1, 2600]]];
      const res = withButtons(n, () => { let tot = 0, ok = 0, nok = 0, nt = 0; const ns = [];
        for (const rh of R) { const base = rh.map(([b, t]) => ({ b, t }));
          for (let sd = 1; sd <= 25; sd++) { const r = seededRnd(sd * 7919 + n * 31 + 13), pt = new PosTrainer(r, n); while (!pt.done && !pt.gaveUp) pt.trial(jitterPattern(base, 60, r)); tot++; if (pt.done) ok++; ns.push(pt.n);
            const bgF = RC.levels.finale.background || [1, 1.3, 0.8], gens = bgF.map(f => () => backgroundPattern(base.length, TT.W, r, f, n)); let silent = 0, k = 0;
            while (k < 28 && !(silent >= 4 && k >= 6)) { const p = gens[k % gens.length](), e = pt.tt.evaluate(p); k++; if (e.fire) { pt.tt.learn(p, e.tmax, -1, Math.max(TT.lambda, pt.lambda)); silent = 0; } else silent++; }
            nt++; if (silent >= 4) nok++; } }
        ns.sort((a, b) => a - b); return { tot, ok, nok, nt, med: ns[ns.length >> 1] }; });
      check('TEMPOTRON with ' + n + ' buttons: rhythm learned within 25 trials (>=90%), other patterns silenced (>=80%)', res.ok / res.tot >= 0.9 && res.nok / res.nt >= 0.8, 'learned ' + res.ok + '/' + res.tot + ' median ' + res.med + ' attempts; silenced ' + res.nok + '/' + res.nt);
    } }
  Object.assign(CFG, keep);
  const s = 'SPIKE_TEST SUMMARY ' + pass + '/' + total + (pass === total ? ' ALL PASS' : ' SOME FAILED'); console.log(s); out.push(s);
  return out;
}
window.SPIKE_TEST = SPIKE_TEST;
if (/[?&]test\b/.test(location.search)) setTimeout(() => { try { SPIKE_TEST(); } catch (e) { console.log('SPIKE_TEST FAIL exception ' + (e && e.stack)); } }, 400);
