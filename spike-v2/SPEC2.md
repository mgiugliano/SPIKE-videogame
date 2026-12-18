# SPIKE! v2 — "VECTOR" edition — build specification (answers from Mickey incorporated 2026-12-16)

Version 1 (pixel, cartoon, ages 6–12) stays untouched. v2 is a new single file `index.html`, aimed at ~15-year-olds and adults. Original early-1980s vector-arcade aesthetic (glowing thin lines on black). Do NOT recreate any specific game's art, ships, fonts, layouts or sounds.

## Reused from v1 (copy the code, don't rewrite)
v1 source: /home/user/spike2/v1_index.html. Reuse: input layer (keys Z X C V = S1..S4, B/Space/Enter = START, gamepad, Web Serial input + LIGHTS output with commands A,O,F,B,W,M<hex>), audio engine/sequencer (re-score music: darker, synth-arpeggio, minor), LIF model with synaptic currents, η normalisation, Tsodyks–Markram depression, dendritic delays, inhibition, Tempotron core, localStorage, settings overlay, idle/continue logic, state machine, self-test framework (?test). Keep LIGHTS hooks equivalent.

## Visual language
- Render at native device resolution (canvas sized to window × devicePixelRatio, capped at 2560 wide), logical coordinate space 1280×720 scaled uniformly (letterbox). No pixel art.
- Everything drawn as stroked line segments/polylines (lineWidth ~1.5–2 logical px), additive glow: draw each stroke twice (wide low-alpha + thin bright) with `globalCompositeOperation='lighter'`; optional shadowBlur glow toggle for slow machines.
- Phosphor persistence: instead of clearing, fill black at alpha ~0.25–0.35 each frame (afterglow trails). Spikes/explosions = expanding line bursts.
- Palette: black bg; phosphor green #39ff8a (structure), cyan #3ef2ff (signals/EPSPs), amber #ffb83e (threshold, warnings), white (spikes), magenta #ff4dd8 (inhibition, to avoid clashing with the red S3 button), and the PHYSICAL button colours for the synapses: S1 blue #3d8bff, S2 yellow #ffe03d, S3 red #ff3d4f, S4 green #3dff7a, START white — used on synapse markers, their packets, key labels and the how-to screen (keep them in one constant table: the hardware colours may change). Use those plus the phosphor green/cyan/amber/white structure colours: 'a couple of colours', restrained.
- Vector stroke font: hand-made Hershey-style single-stroke glyphs (A–Z, 0–9, punctuation, accents) defined as line segments in a 4×6 grid; scalable; used for ALL text.
- Optional subtle CRT: slight barrel vignette, faint flicker. No scanlines needed.
- No faces, mascots or cartoon creatures. Opponents are abstract (e.g., inhibitory interneuron drawn as a basket-cell wireframe whose axon wraps the soma).

## The neuron (core visual)
Mickey wants it *a little bit realistic*: aim for something a neuroanatomist recognises as a layer-5 thick-tufted pyramidal cell, not a stick figure. Generator guidance: work in µm (soma ~20 µm, apical trunk ~700–900 µm to the main bifurcation, tuft spanning ~300–400 µm wide at the top, 6–10 obliques leaving the trunk at 30–70°, 5–8 basal dendrites radiating 150–250 µm, total height ~1 mm, axon down with 2–3 collaterals); build branches as random walks with small angular jitter per 5–10 µm step (tortuosity), radius tapering with distance and at each bifurcation (Rall's 3/2 rule-ish), terminal branches thin, occasional short spines/varicosity ticks optional; show a 100 µm scale bar; layer boundaries L1/L2-3/L5 as faint dashed horizontal lines with labels (nice anatomical context). Fit the whole cell into the left panel.
Procedurally generated L5 pyramidal neuron in wireframe (seeded so it is the same every run): soma (triangular-ish outline), thick apical trunk going up, apical tuft branching near the top, 4–6 oblique branches, 5–7 basal dendrites, axon descending with initial segment and a few collaterals. Branch radii taper; draw as two parallel lines for thick parts, single line for thin. Use a compartment list (segments with parent, length, distance from soma) so the model can use real path distances.
- Synapse markers: small bright diamonds on specific branches, labelled S1..S4 with key letters, coloured by synapse hue.
- Activity: each input sends a bright packet along the path from synapse to soma at a speed matching the model delay; dendritic segments glow transiently (brightness ∝ local depolarisation proxy decaying with path distance); soma outline brightness ∝ (V−EL)/(θ−EL); spike = white flash travelling down the axon + radial line burst.
- If SWC morphology is provided later, load from an embedded SWC string instead of the generator (write the generator behind a function `buildMorphology()` that returns the same compartment structure; add an SWC parser).

## Screen layout (attention on V)
- Left ~55%: neuron wireframe.
- Right ~45% (and/or bottom band): LARGE oscilloscope of V(t), the primary game element: graticule grid (vector), mV axis −80..−40, threshold dashed amber, EPSPs visible as distinct bumps, spikes as white vertical lines; secondary small traces for each synapse's current s_i or resource r_i (toggle).
- Top: score, hi-score, level, timer, all in vector font.
- Goals are stated in terms of V, e.g. "BRING V TO THRESHOLD 5 TIMES", "FIRE USING ONLY THE TUFT", and the scope shows target markers (e.g., a dashed target window).

## Levels (all goals expressed through the membrane potential)
1. TEMPORAL SUMMATION — one synapse on a basal dendrite. Goal: 5 spikes in 30 s. Show leak explicitly: after each EPSP the decay curve is annotated with τm. Depression shown as shrinking EPSP amplitudes. Stage B: τm halved.
2. SPATIAL SUMMATION — 4 synapses on 4 different basal/oblique branches, each subthreshold even when hammered (depression). Goal: fire 6 times; no prompts — the player must discover that simultaneous inputs are needed. A hint appears after 8 s without a spike. Optional sub-goal: "fire with exactly 3 synapses" (score bonus based on minimal number of inputs).
3. SEQUENCE / DIRECTION (Rall; Branco, Clark & Häusser 2010) — 4 synapses at increasing path distance on one oblique/tuft branch (S1 distal → S4 proximal). Goal: find which order fires the cell (discovered from the trace), then fire 5 times; then "PREDICT" round: the computer plays an order, player predicts fire/no-fire before it is delivered (S4 = fire, S1 = silent). No falling notes.
4. BALANCE (boss) — hidden inhibitory basket-cell input onto the soma at random times (no telegraph on hard), weights reshuffled every 10 s and hidden; the player infers both from EPSP/IPSP amplitudes on the trace. Goal: 8 spikes in 45 s. The basket cell's wireframe lights only AFTER an IPSP lands (so it's evidence, not a warning).
5. LEARNING (Tempotron) — see below.

## Tempotron finale (redesigned: train until it fires)
- 12 afferents: each button has 3 contacts at different dendritic distances (delays 0/150/300 ms) placed on the morphology; weights shown as marker size/brightness on the tree AND as a 4×3 bar matrix.
- Phase 1 TRAIN-POSITIVE (live, repeated): "TAP YOUR RHYTHM" — the player taps a 4–8 tap rhythm in a 3 s window. Each attempt is one trial: compute V(t) with current weights, draw it on the scope with threshold; if no spike → apply Δw (+) and show which synapses strengthened (they pulse) and the change in peak V; repeat. Learning curve panel: peak V per trial vs threshold. Continues until the rhythm fires the cell on 3 consecutive attempts (or 25 attempts; λ adapts upward if progress stalls). Initial weights small so it typically takes ~5–10 attempts — the player SEES learning happen.
- Phase 2 TRAIN-NEGATIVE: impostor rhythms (DEFAULT: computer-generated: time-reversed, shuffled-buttons, random, previous player's) presented automatically; false alarms → Δw (−). Explain them on screen in plain words: 'OTHER RHYTHMS — THE CELL MUST STAY SILENT' (not the word impostor). Use 'impostor' nowhere in the UI.
- Phase 3 TEST: player taps again → ACCESS GRANTED/ALMOST; another person tries → rejected/fooled. Then interleave until both conditions hold.
- Closing card explains in one screen: weighted sum + threshold + error-driven weight change = the basic idea behind learning in artificial neural networks. Credit Gütig & Sompolinsky 2006.

## Tone
Ages 15+. Real terms: EPSP, IPSP, mV, threshold, dendrite, synaptic weight, depression, τ. Short, punchy sentences. Keep arcade pacing, score, combos, high-score table, chiptune/synth sound. Italian default + English (confirmed). No mascots, no cartoon characters, no faces (confirmed).

## Quality / tests
Same as v1: zero console errors, 60 fps on a modest laptop (cache static morphology into an offscreen canvas; redraw only activity), ?test self-tests incl. morphology-derived delays (inward sequence fires, outward does not), learning convergence (positive rhythm reaches firing within 25 live-like trials with σ=60 ms jitter in ≥90% of seeds), screenshots of every screen reviewed.
