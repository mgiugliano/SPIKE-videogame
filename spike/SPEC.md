# SPIKE! — build specification (for the implementer)

Full design rationale: https://claude.ai/artifact/TEdT7i5S5taBVdLypeu9RG (you do not need it; this spec is complete).

## Deliverable
ONE file `index.html`: inline JS + CSS, zero dependencies, zero external assets/fonts/network. Must run by double-clicking (file://) in Chrome, Edge, Firefox, Safari. Target 2,500–3,500 lines of clean, commented, modular JS (use clearly delimited sections / IIFE modules or ES classes in one <script>). Original art and music only: no characters, sprites, tunes or layouts copied from existing commercial games.

Audience: children 6–12 at a science festival in Foligno (Italy), plus adults. Fast, loud, colourful 1980s arcade feel. Text in Italian (default) and English, switchable in settings. Keep all strings in one `STR = {it:{...}, en:{...}}` table.

## Inputs (critical)
Five logical buttons: S1, S2, S3, S4 (synapses) and START. Input layer emits `press(btn)` / `release(btn)` events from:
1. Keyboard: defaults S1=Z, S2=X, S3=C, S4=V, START=B or Space or Enter. Use `event.code` (KeyZ...) so layouts don't matter. Ignore `event.repeat`. Remappable in settings ("press the key for S1..."), persisted in localStorage.
2. Gamepad API: buttons 0–3 → S1–S4, button 9 (or 8) → START. Poll each frame.
3. Optional Web Serial (only if `navigator.serial` exists): settings item "Connect serial controller" → requestPort, 115200 baud, read characters: uppercase Z/X/C/V/B = press, lowercase = release.
Debug overlay (toggle with key F2 or in settings) shows FPS, last input source and timestamp.
Hidden settings: hold START + S4 for 3 s (also key F1). Settings: language, difficulty (easy/normal/hard), master volume, music on/off, CRT effect on/off, key remap, serial connect, reset high scores, model parameter tweaks for the current level (θ, τm, w, U, τrec) via simple up/down editing, exit.
Fullscreen: request on first START press when not already fullscreen (ignore failure). Audio context created/resumed on first press.
Idle: 20 s without input during a game → back to attract mode (show "CONTINUE? 10" countdown first, START continues).

## Rendering
Offscreen canvas 320×180, drawn each frame, copied to a visible canvas scaled by the largest integer factor that fits the window (centre, black letterbox), `imageSmoothingEnabled=false`, CSS `image-rendering: pixelated`. Optional CRT overlay (scanlines every other screen-pixel row at low alpha + vignette) drawn on the visible canvas.
Own 16-colour palette (define constants): bg deep navy #0b0b2a, panel #1a1446, cyan #29e0ff, magenta #ff3df0, yellow #ffe23d, white #ffffff, grey #8a8aa8, dark grey #3c3c5c, red #ff3355, green S1 #3dff6e, orange S2 #ff9a1f, violet S3 #a35cff, pink S4 #ff5fa8, blue #3d6bff, brown/dark red #7a1f3d, black #000000.
Own bitmap font 5×7 (draw from hard-coded glyph data: A–Z, 0–9, punctuation . , ! ? : - + / % ' ( ) and Italian accented letters À È É Ì Ò Ù, mapped to base glyph with a 1-px accent mark). Text helpers: draw at scale 1 or 2, with drop shadow, centred, blinking.
Button identity: S1 green circle, S2 orange triangle, S3 violet square, S4 pink star — always draw the shape icon next to the colour.

Screen layout (in-game):
- Top band (y 0–14): `1UP 000000`, `HI 000000`, level name, big countdown timer.
- Centre (y 14–122): neuron sprite: soma (pulsing circle ~22 px radius, brightness/colour lerps from blue to yellow as V approaches θ), dendrites to 4 synapse ports (layout depends on level), axon to the right edge. Each port: button colour + shape + small power bar showing resource r_i (and weight in finale). Inputs = coloured pixel packets travelling along dendrite to soma (travel time = dendritic delay, or ~150 ms visual for L1/L2).
- Bottom (y 124–180): oscilloscope panel: scrolling trace of V over last 4 s game time, rest line grey, threshold dashed red, spikes as full-height yellow lines, mV labels (-70, -50).
Juice: spike → 2-frame white flash, screen shake 4 px decaying over 200 ms, lightning bolt down axon, ~30 pixel particles, floating "+100" popup. Level start: "READY?" → "GO!" count-in. "HURRY UP!" banner at 10 s left. Boss: flashing "WARNING!!" banner with siren before it appears. Random "NEUROMODULATOR BONUS! x2" event once per level (inputs worth double + score x2 for 5 s, screen tint). Intermission cards ~4 s (skippable with START): one sentence + small pixel illustration.

## Sound (Web Audio, all synthesised)
Voices: 2 pulse (duty via PeriodicWave or two detuned oscillators — simplest: OscillatorNode 'square' and custom PeriodicWave for 25%/12.5% duty), triangle bass, noise (looping white-noise AudioBuffer through a bandpass/highpass). Envelope helpers. Sequencer scheduled on `audioCtx.currentTime` with lookahead (setInterval 25 ms, schedule 100 ms ahead) so tempo never drifts. Compose ORIGINAL loops as note arrays: title theme, one 8-bar loop per level (130–150 BPM), boss theme (minor, tense), finale theme, jingles: level clear, game over, new high score, ACCESS GRANTED, ACCESS DENIED.
SFX: EPSP blip with pitch rising with current V (map V −75..−50 mV to ~200..900 Hz), spike = short noise click + bright upward arpeggio, inhibitory input = descending low buzz, tired synapse = dull thud, boss growl, menu move/select blips, countdown beeps. Duck music to 50 % for 300 ms on each spike. Master gain + music gain nodes controlled from settings.

## Model (game-time units: ms, mV). Slow motion ×20 (show small "SLOW MOTION x20" label).
Fixed step dt = 1 ms, accumulator loop decoupled from rAF (cap catch-up at 250 steps/frame). Forward Euler.
Synapse i (current variable s_i, mV-like): `ds_i/dt = -s_i/τs_i`; on arrival: `s_i += η_i * w_i * r_i * boost`.
Membrane: `τm dV/dt = -(V - EL) + Σ s_i - g_inh*(V - Einh)` where `g_inh` (dimensionless) decays with τ_inh = 150 ms and jumps by w_inh on inhibitory events.
η normalisation: at init (and whenever τm or τs changes) compute η(τs) numerically: simulate one input with s+=1 and find peak of V−EL; η = 1/peak. Then a weight w gives an EPSP peak of exactly w mV. Cache per τs.
Spike when V ≥ θ and not refractory: emit spike event, V = V_reset, all s_i = 0, g_inh = 0, refractory 250 ms (V clamped to V_reset during refractory, then relaxes).
Short-term depression per synapse: `dr/dt = (1-r)/τrec`; on press, use efficacy r then `r -= U*r`. Show "TOO FAST! / TROPPO VELOCE!" sprite near the port when r < 0.4.
Dendritic delay: an input on a synapse at distance x∈[0,1] arrives at the soma after d = x·Dmax (queue events with arrival times); attenuation factor exp(-x·0.5) already folded into level weights (just use configured w).

Default params: EL −70, θ −50, V_reset −75, τm 400, τs 100, t_ref 250, Einh −80.

## Game flow / state machine
ATTRACT (cycle every ~6 s: title screen with big logo "SPIKE!" in pixel letters + "PREMI START / PRESS START" blinking; demo screen where a neuron auto-plays and fires; high-score table; credits line "Experimenta · Festa di Scienza e Filosofia · Foligno 2027"). Any button → TITLE/how-to (one screen: the 4 buttons + START, 3 s or START) → L1 → INTERMISSION → L2 → INTERMISSION → L3 → INTERMISSION → BOSS → INTERMISSION → FINALE → GAME_OVER (final score, rank) → ENTER_INITIALS if top-10 (3 letters; S1/S2 cycle letter down/up, S3 next, START confirm; keyboard letters may type directly) → ATTRACT.
No lives: every level is time-limited and always continues to the next (kids must see every level). Score reflects performance. Difficulty setting scales targets and telegraphs.
Debug: keys 1–5 jump to levels (only when debug overlay is on).

### Level 1 — "Fill the neuron" / "Riempi il neurone" (temporal summation), 30 s
All four buttons → the same single synapse (x=0, w = 6 mV, U=0.2, τrec=1000). Visual: one dendrite + a pixel "bucket" beside the soma whose water level = (V−EL)/(θ−EL), with a hole dripping pixels (the leak). Goal: 5 spikes (normal; easy 4, hard 7). Score 100/spike, +50 bonus per spike if reached with r>0.6 ("NICE RHYTHM"). After the 30 s, if time remains in a 1b mini-stage (15 s) halve τm to 200 ("LEAKY NEURON!" / "NEURONE BUCATO!"). Intermission: IT "Un neurone somma gli ingressi nel tempo, ma dimentica in fretta." EN "A neuron adds up inputs over time, but it forgets quickly."

### Level 2 — "Teamwork" / "Gioco di squadra" (spatial summation), 40 s
4 synapses on 4 separate dendrites (fan layout), w = [8, 7, 9, 7.5] mV, U=0.5, τrec=1500, all x=0. Single button mashed alone must stay below threshold (verify). Prompts: coloured packets scroll down dendrite lanes toward ports like a rhythm game; a "chord" (2–3 buttons, e.g. S1+S3, S2+S3+S4) arrives every ~1.8 s; pressing those buttons within ±150 ms of each other and of the target time = HIT → volley → (should) spike. Score 150 per hit spike, combo multiplier x1..x4 for consecutive hits, "PERFECT/GREAT/MISS" popups. Free presses still feed the model (physics always real). Intermission: IT "Tanti piccoli ingressi, nello stesso momento, fanno sparare il neurone." EN "Many small inputs, at the same moment, make a neuron fire."

### Level 3 — "The right order" / "L'ordine giusto" (dendritic sequence selectivity), 45 s
One long dendrite drawn horizontally/diagonally from far left to soma; ports S1 (distal, x=1.0), S2 (0.67), S3 (0.33), S4 (proximal, 0). Delay d = x·300 ms. τs per synapse = 60 + 80·x ms (distal slower). w = [7, 6.5, 6, 5.5] mV, U=0.3, τrec=800. Neighbour boost β=1.6: an input at site j gets ×1.6 if its distal neighbour (j−1) was pressed within the preceding 250 ms. Visual: packets travel visibly along the dendrite at the speed implied by the delay. Tune so that S1→S2→S3→S4 with 80–120 ms intervals fires reliably and S4→S3→S2→S1 at the same intervals does not (write a self-test, see below). Gameplay alternates: (a) PLAYER turn (6 s): "SWEEP INWARD! / VERSO IL CORPO!" arrow animation; each successful firing sweep = 200 pts. (b) PREDICT turn: a "noise bug" sprite plays a sequence (inward or outward, random); before it plays, player predicts with S4 = "FIRES / SPARA" or S1 = "SILENT / ZITTO" (shown on screen); correct prediction = 150 pts. Intermission: IT "Conta dove arriva un ingresso, e quando." EN "Where an input lands, and when, both matter."

### BOSS — "The Inhibitor" / "L'Inibitore", 45 s
Big original pixel monster (~64×48, made of purple blobs, animated, eyes) sitting near the soma, with HP bar = 8 (easy 6, hard 10). 4 fan synapses as L2 but w randomly reshuffled every 10 s from the set [4, 6, 9, 13] mV ("SHUFFLE!" banner, ports flicker; true weights NOT shown — player must infer from EPSP size on scope), U=0.5, τrec=1500. Inhibition: every 1.5–4 s (random) boss fires an inhibitory event: g_inh += 0.8 (easy 0.5, hard 1.0); 300 ms warning flash on the boss in easy/normal, none in hard; visual purple packets into soma; low buzz. Each spike: boss takes 1 damage, hit flash, shake. Defeat → explosion, "BOSS DEFEATED" + 1000 + time bonus. Intermission: IT "Alcuni ingressi dicono VAI, altri dicono STOP. Il neurone li ascolta tutti." EN "Some inputs say GO, some say STOP. The neuron listens to all of them."

### FINALE — "Teach the neuron" / "Insegna al neurone" (Tempotron)
Separate classifier model (still drawn as the same neuron + scope):
- Afferents: each button b∈{1..4} has 3 contacts with delays D = {0, 150, 300} ms → 12 afferents (index b,k). Weights w[b][k], init uniform random in [0, 0.1]·(θ−EL)… (work in normalised units: θ_t = 1, V_rest = 0).
- Kernel K(t) = V0 (exp(−t/τ) − exp(−t/τs)), τ = 100 ms, τs = 25 ms, V0 normalises peak to 1. K(t)=0 for t<0.
- V(t) = Σ_{b,k} w[b][k] Σ_{presses t_b of button b} K(t − t_b − D_k). Evaluate on a 1 ms grid over the pattern window (3 s + 400 ms tail).
- Output fires if max_t V(t) ≥ 1. t_max = argmax V (for a firing pattern use the first threshold crossing time as t_max, as in the original Tempotron where V is shunted after the spike).
- Learning on error only: Δw[b][k] = ±λ Σ_{t_b < t_max − D_k} K(t_max − t_b − D_k); + for a missed positive, − for a false alarm on a negative. λ = 0.15. Clip weights to [−1, 1.5].
Phases:
A) RECORD (up to 3 s window starting at the first press): "TAP YOUR SECRET RHYTHM / BATTI IL TUO RITMO SEGRETO" with 4–8 taps across any of the 4 buttons; show the taps as a piano-roll (4 lanes × time). If <4 taps, ask again (max 2 retries, then use a default rhythm). Child taps it a SECOND time (confirmation) — both recordings become positive examples.
B) TRAIN (auto, ~15–30 trials shown at fast pace, ~0.6 s per trial): positives = the two recordings with Gaussian jitter σ=60 ms per tap; negatives drawn from: time-reversed rhythm (t → T−t), same times with buttons shuffled (ensure it differs), random pattern with same tap count, and the previous player's rhythm from localStorage if any ("REJECT MARCO!" uses previous player's initials if known, else "ANOTHER PLAYER / UN ALTRO GIOCATORE"). Per trial show the pattern on the piano roll, the V trace on the scope, result badge (green ✓ / red ✗ with "MISS! +" or "FALSE ALARM! −"), and 12 weight power-up bars (4 colours × 3 delays) animating their changes. Accuracy meter over last 8 trials. Stop when the last full pass (2 positives + 4 negatives) is all correct, or after 30 trials.
C) CHALLENGE: "NOW TAP IT AGAIN! / ORA RIBATTILO!" → live tap → classify → ACCESS GRANTED (fireworks, jingle, +2000) or "ALMOST! / QUASI!" (+500, never humiliating). Then "LET SOMEONE ELSE TRY / FAI PROVARE UN ALTRO" 5 s window: if someone taps, classify: rejected → "IMPOSTOR REJECTED! / IMPOSTORE RESPINTO!" (+1000), accepted → "FOOLED ME! / MI HA INGANNATO!". Save this player's rhythm to localStorage as next player's impostor.
Closing card: IT "Hai appena addestrato un neurone. L'intelligenza artificiale impara in modo simile, regolando milioni di pesi." EN "You just trained a neuron. Artificial intelligence learns in a similar way, by adjusting millions of weights." Small credit: "Tempotron: Gütig & Sompolinsky, 2006".

## Persistence (localStorage, key prefix `spike.`)
Top-10 high scores (initials+score), settings, key map, last player's rhythm.

## Self-tests (must exist and pass)
Add `?test` URL mode (or `window.SPIKE_TEST()` function) that runs headless model checks and logs `SPIKE_TEST PASS`/`FAIL` lines to console:
1. η normalisation: single input w=6 → peak 6±0.1 mV.
2. L1: 4 presses at 100 ms intervals fire; 2 presses do not.
3. L2: one button pressed at 10 Hz for 3 s never fires; S1+S3 together (within 20 ms) fire... (adjust: with w 8+9=17 < 20, a 2-chord may need 3 buttons; make chords 3 buttons if 2 can't fire, OR choose weights so 2-chords of the bigger ones fire — just make the test match the design you choose and state it).
4. L3: inward sweep at 100 ms intervals fires, outward does not.
5. Tempotron: with a fixed synthetic positive rhythm and its 4 negatives, training converges to all-correct within 30 trials.
Expose `window.SPIKE` with `{state, setLevel(n), press(b), release(b)}` for automated testing.

## Quality bar
Smooth 60 fps on a modest laptop. No console errors. Works without any input device other than keyboard. Everything readable from 3 m on a big screen (use 2× font for key messages). Comment the model code with the equations.
