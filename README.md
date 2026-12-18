# SPIKE! The neuron game

Two arcade games about how a single neuron adds up its inputs and fires, made for
Experimenta, Festa di Scienza e Filosofia, Foligno 2027. Players press four coloured
"synapse" buttons and watch what the neuron does. Both games are single HTML files
with no dependencies: open `index.html` in Chrome, Edge, Firefox or Safari and play.

**Play online:** https://blog.giugliano.info/SPIKE-videogame/ (GitHub Pages serves the
latest version of `main`, so every push is playable there a minute or two later).
The landing page lets you pick Italian or English for each version. Without the landing page,
add `?lang=it` or `?lang=en` to a game's address, for example `spike-v2/?lang=en`.

**Guide for the presenter:** [Italiano](docs/MANUAL_IT.md) · [English](docs/MANUAL_EN.md)

![SPIKE! installation at the festival stand (render)](docs/installation/spike_installation_wide.jpg)

![SPIKE! VECTOR title screen](spike-v2/screenshots/01_attract_title_1920_en.png)

## Versions

| Folder | Version | Audience | Look |
| --- | --- | --- | --- |
| [`spike/`](spike/) | v1, pixel edition | children 6 to 12 | colourful 1980s pixel arcade, cartoon neuron |
| [`spike-v2/`](spike-v2/) | v2, VECTOR edition | teenagers and adults | glowing vector lines, realistic layer 5 pyramidal cell, big membrane potential oscilloscope |

Both versions have five levels: temporal summation, spatial summation, input order along
a dendrite, an inhibitory "boss", and a finale where the neuron learns the player's own
rhythm with the Tempotron rule (Gütig and Sompolinsky, 2006). Text is in Italian and English.

## Controls

| Button | Keyboard | Gamepad |
| --- | --- | --- |
| S1 to S4 (synapses) | Z, X, C, V | buttons 0 to 3 |
| START | B, Space or Enter | button 9 |

F1 (or holding START and S4 for 3 seconds) opens the settings. Add `?test` to the URL to
run the built-in self tests.

## What is in each folder

`spike/` (v1)
- `index.html`: the complete game.
- `SPEC.md`: the build specification.
- `firmware/spike_pico/spike_pico.ino`: Arduino sketch for a Raspberry Pi Pico arcade
  controller. The Pico acts as a USB keyboard (Z X C V B) and, over Web Serial, drives the
  button lamps through a ULN2803. Wiring notes are at the top of the file. The same
  controller works with v2.
- `screenshots/`: images of v1.

`spike-v2/` (VECTOR edition)
- `index.html`: the complete game, built from `parts/`. The `CONFIG` block at the top of
  the file holds every tunable value (texts, timings, model parameters, colours).
- `parts/`: the source split into modules (config, core, strings, input, audio, model,
  morphology, view, levels, finale, states, main).
- `build.sh`: joins `parts/` back into `index.html`. Run `sh spike-v2/build.sh` after
  editing a part.
- `SPEC2.md`: the build specification for v2.
- `manual_figs/`: simulation figures for the level guide (one per level).
- `screenshots/`: images of v2 at 1920×1080.

`docs/`
- `MANUAL_IT.md` (Italiano) and `MANUAL_EN.md` (English): the teaching guide for the
  presenter at the stand, one section per level, with the science, what to point at,
  and sentences to say to visitors.
- `figures/`: the five figures of the guide, simulated with the game's own model.
- `installation/`: renders of the planned festival stand (roll-up banner, screen and
  button console).
- `rollup/`: print file for the 80 × 200 cm roll-up banner (`SPIKE_rollup_80x200.pdf`,
  vector text, neuron artwork at 200 ppi) and a small preview showing the logo area at
  the bottom, which is left blank in print.

## Hardware

![The button console: four lit synapse buttons, START and the Pico controller (render)](docs/installation/spike_installation_dash_closeup.jpg)

Any USB keyboard or gamepad works. For the festival cabinet, see the Pico firmware above:
five arcade buttons with lamps, wired to GP2 to GP6 (buttons) and GP10 to GP14 (lamps).
