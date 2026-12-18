# SPIKE! VECTOR: a teaching guide for the presenter

Dec 17, 2026 · Michele Giugliano

*Italian version: [MANUAL_IT.md](MANUAL_IT.md).*

## How to use this guide

This guide accompanies SPIKE! VECTOR at Experimenta (Festa di Scienza e Filosofia, Foligno, April 2027). For each of the five levels it gives the science behind the level in a few paragraphs, a figure simulated with the same model and parameters the game runs, what the visitor sees on screen, and a short set of sentences that the person at the stand can say while someone plays. The sentences are given here in English; the Italian version of this guide has them in Italian, as they would be said at the stand. The figures are meant to be printed on a poster or shown on a second screen beside the cabinet, so that parents and older visitors can connect what happens on the oscilloscope with a textbook picture.

The whole game tells one story, which can be told in a minute: a neuron is a device that adds up thousands of small inputs and decides, many times per second, whether to send a signal of its own. Whether it does so depends on when the inputs arrive (Level 1), how many arrive together (Level 2), where on the dendritic tree they land and in what order (Level 3), and how excitation is balanced by inhibition (Level 4). Finally, the strengths of the inputs are not fixed: they change with experience, and a simple rule that strengthens or weakens them after each mistake is enough to teach a neuron to recognise a pattern in time (Level 5). That last idea is the seed of every artificial neural network.

Two honest points should be clear to the presenter. The game neuron runs about twenty times slower than a real cortical cell, so that a membrane time constant of 20 ms becomes 400 ms and the eye can follow it (the pixel edition says so on screen, “slow motion x20”; the VECTOR edition does not). And the model is deliberately simple: a leaky integrate-and-fire unit with synaptic currents, short-term depression, dendritic delays and shunting inhibition, not a full compartmental model with active channels. The section “Questions visitors ask” lists the simplifications and how to answer questions about them.

On screen the game keeps its language plain. It shows no Greek symbols and no literature references: the threshold line is labelled “SPIKE THRESHOLD” (“SOGLIA PER UNO SPIKE” in Italian), the membrane decay is shown as a curve called “exponential decay”, and every instruction screen waits for a button press. The symbols, numbers and references in this guide are for the presenter, to answer the visitor who wants more.

**In one sentence (for passers-by):** “Each button is a synapse: you send signals to the neuron, and the neuron decides whether to answer with an electrical impulse. Watch the green line: it is the voltage of its membrane.”

## Level 1: temporal summation

The player brings the membrane potential V from rest (−70 mV) to threshold (−50 mV) eight times in 60 seconds (normal difficulty), then five more times in 30 seconds with a leakier membrane. Each button drives its own synapse, on a different basal dendrite about 60 µm from the soma, so all four are proximal and arrive almost at once. Each press produces an excitatory postsynaptic potential (EPSP) of 8 mV, so a single input can never reach threshold: the 20 mV gap needs at least three EPSPs that overlap in time, whether they come from one synapse or from several.

The key idea is that the membrane is a leaky capacitor. Charge brought in by a synapse spreads over the membrane and leaks out through ion channels that are always open, so after each EPSP V relaxes back to rest exponentially with the membrane time constant τm (400 ms in the game, about 20 ms in a real cortical neuron). If the next input arrives before the previous one has decayed, the two add up; if it arrives too late, the first one is already lost. This is temporal summation, and the game draws the exponential decay on the oscilloscope after each peak, without naming τm. In the second stage τm is halved to 200 ms, which is like making the membrane leakier (“LEAKIER MEMBRANE”): the same rhythm that worked before now fails, and the player has to press faster. In this stage the trace also jiggles slightly, because a faint irregular background of synaptic inputs is switched on (about 60 excitatory and 60 inhibitory events per second, 0.15 mV each, roughly half a millivolt of fluctuation): a reminder that a real neuron is never in silence. It is far too small to make the cell fire by itself.

The synapse also tires. Each press uses a fraction (U = 0.2) of the synapse’s available resources, which recover with a time constant of 1 s (Tsodyks and Markram, 1997). Hammering the button therefore produces shrinking EPSPs, visible both on the trace and in the strip below it labelled “synaptic resources”. The best strategy is a short burst followed by a pause, which is roughly how many real synapses are best driven.

What to point at: the staircase of EPSPs climbing towards the dashed amber threshold line, and the smooth exponential relaxation when the player stops.

**What to say:**

- “Each time you press, the neuron receives a small signal: do you see the step on the line? One alone is not enough, the threshold is higher up.”
- “The membrane is like a leaky bucket: if you pour the water slowly, it runs out of the hole. If you pour it quickly, the level rises to the threshold and the neuron fires.”
- “If you press like crazy, the synapse gets tired: the steps get smaller. Better a burst and then a pause.”
- “In the second stage the bucket has a bigger hole: you have to be even faster.”

![Level 1: temporal summation and depression](figures/fig_L1.png)

*Figure 1. Simulation with the same model as the game (τm 400 ms, threshold −50 mV, one 8 mV synapse with depression U 0.2). **a** Four hits 100 ms apart add up and bring V to threshold: the cell fires. **b** The same four hits 600 ms apart: each EPSP fades before the next one and V stays below −60 mV. **c** Hitting at 10 Hz, each EPSP is smaller than the previous one (8 → 3 mV after ten hits): the synapse tires. What to point at: the spacing between the triangles (the hits) decides everything; same strength, different timing, opposite outcome.*

## Level 2: spatial summation

The goal is to make the cell fire nine times in 90 seconds, and the game deliberately gives no instructions about how. Four synapses sit on four different branches, with EPSPs of 8.4 to 10.8 mV, and depression is strong (U = 0.5, recovery 1.5 s). Hammering any single synapse can never reach threshold: its EPSPs shrink faster than they can pile up. The only way to fire is to press three or four buttons together, so that EPSPs from different places on the tree arrive at the soma at the same moment and add up. A hint appears only after several seconds without a spike.

This is spatial summation, and it is the everyday way cortical neurons fire. A pyramidal cell receives about ten thousand excitatory synapses, each contributing well under a millivolt, so firing requires many inputs to be active within a few milliseconds of each other. That is why neurons are often described as coincidence detectors. The level also works well as a cooperative game: with four players, one per button, the group discovers that it has to act together, which is the point being taught.

A small bonus is awarded for firing with exactly three synapses, which pushes the player to read the EPSP amplitudes on the trace and work out which combination is just enough.

What to point at: one button alone gives a plateau below threshold; three together give one tall, sharp rise that crosses it.

**What to say:**

- “Try pressing just one button, hard and fast: see? It never reaches the threshold, the synapse gets tired.”
- “Now press three together. The signals arrive from different branches at the same moment and add up.”
- “A real neuron has thousands of tiny synapses: it fires only when many of them work together. It is teamwork.”
- (with a group) “One of you per button: can you make the neuron fire together?”

![Level 2: spatial summation](figures/fig_L2.png)

*Figure 2. **a** Ten hits on the same synapse at 10 Hz: strong depression (U 0.5) shrinks the EPSPs from 9.6 to about 1.2 mV and V stops at −53 mV, below threshold. **b** Three different synapses hit once each, almost together: the three fresh EPSPs add up and the cell fires. For clarity the dendritic delays are set to zero here; in the game each branch adds its own. What to point at: insisting on one button does not help, cooperating does.*

## Level 3: sequence and direction on a dendrite

Four synapses sit on the same oblique branch at increasing path distance from the soma: S1 at 554 µm (most distal), S2 at 473 µm, S3 at 389 µm and S4 at 284 µm. A signal takes longer to reach the soma from farther away (in the game, 189 to 369 ms in slow motion) and arrives broader and smaller because the dendrite filters it. The player has to discover which order makes the cell fire, then do it eight times. Twice during the level the screen announces “THE SYNAPSES HAVE MOVED!” and waits for a button: the four synapses jump to another long dendrite (a branch of the apical tuft), and the buttons are reassigned to the four positions in a new random order. The player has to find the right order again, and gets 20 extra seconds each time. There is no quiz any more.

The answer is the order S1, S2, S3, S4, from distal to proximal, at about 80 to 120 ms intervals. The distal input starts first and has the longest way to travel; each later, closer input starts later but travels less, so all four arrive at the soma together and sum. Played the other way round, proximal first, the arrivals spread out in time and the cell stays silent. The neuron has become direction selective using nothing but its shape. Wilfrid Rall predicted this in 1964 from cable theory, and Branco, Clark and Häusser (2010) showed it experimentally in cortical pyramidal cells, where NMDA receptors add a supralinear boost when inputs sweep towards the soma; the game includes a simplified version of that boost.

The moves are the teaching point of the level. The first time, a player can find the answer by trial and error and remember a combination of buttons; after a move that combination no longer works, and the only way to succeed quickly is to understand the rule: start from the synapse farthest from the soma and move inwards. The presenter can make this explicit by asking the visitor, after a move, to guess the new order from the positions on the tree before pressing. This is also the moment to explain that the shape of a neuron is not decoration but part of the computation; the intermission that follows says it in one line: “This is how neurons compute”.

What to point at: the four coloured signals travelling along the branch on the left, and on the right the single tall peak for the inward sweep compared with four small bumps for the outward sweep.

**What to say:**

- “The four synapses are on the same branch, at different distances from the cell body. The farthest signal takes longest to arrive.”
- “If you start from the farthest one and move towards the body, the signals all arrive together: the neuron fires. The other way round, they arrive one after another and are lost.”
- “This is how a neuron can tell the direction of a movement, just thanks to its shape. Wilfrid Rall predicted it in the 1960s.”
- (out loud) “Do you think it will fire or not? Decide before you press: that is how you do an experiment.”
- (after a move) “The synapses have moved and the buttons have changed. Look where they are: which one is farthest? Start from there.”

![Level 3: sequence and direction](figures/fig_L3.png)

*Figure 3. **a** The four synapses of the level are 554, 473, 389 and 284 µm from the soma; at a speed of 1.5 µm/ms their signals take 369 to 189 ms to arrive. **b** Hits from the outside towards the soma (1→2→3→4, 100 ms apart): the signals leave the distant points first and all reach the soma together, and each one is boosted by the neighbour just activated (×1.6): the cell fires. **c** Same hits, same rhythm, reverse order: the signals arrive spread over almost half a second and V stops at −52 mV. What to point at: the same set of hits gives opposite results depending on the order; it is a form of direction selectivity.*

## Level 4: balance of excitation and inhibition

The player must make the cell fire twelve times in 90 seconds. The four synapses have very different weights (4, 6, 9 and 13 mV); they are dealt to the buttons in a random order at the start of the level and then stay put, so the player finds the strong ones by reading EPSP amplitudes on the trace. The difficulty comes from an inhibitory basket-cell interneuron that contacts the soma and, at random moments, fires a short burst: four inhibitory postsynaptic potentials 60 ms apart at normal difficulty (three on easy, five on hard). Each IPSP (magenta on the trace) pulls V towards −80 mV and, more importantly, opens a conductance that shunts any EPSP arriving at the same time; the inhibition decays with a time constant of 300 ms. While a burst is acting it is objectively hard to fire the cell: pressing all four buttons together is not enough. It is not impossible, though: two or three quick chords in a row can still reach threshold, and once the burst has faded a single chord works again. So the player learns not only where to press but when.

The lesson is that every cortical neuron lives in a balance between excitation and inhibition. Basket cells wrap their axons around the somata of pyramidal cells and control precisely when they can fire; disturbing this balance is implicated in epilepsy and other disorders. The second lesson is about method: the only way to find the strong synapse is to read EPSP amplitudes on the trace, which is exactly how synaptic strengths are measured in the lab.

What to point at: the different heights of the EPSPs from each button (the weights), the magenta dips of a burst (the IPSPs), and how even all four buttons together barely rise while the burst is acting.

**What to say:**

- “Now the buttons are not all the same. Look how far the line rises at each press: that is how the strength of a synapse is measured.”
- “The magenta line going down is another cell, an inhibitory interneuron, telling the neuron: stop!”
- “When the interneuron fires a burst, even all four buttons together are not enough. Wait for it to pass, or hit two or three times in a row very fast.”
- “In the brain there is always a balance between what pushes and what brakes. If it breaks, problems such as epilepsy can arise.”

![Level 4: inhibitory burst](figures/fig_L4_v2.png)

*Figure 4. Level 4, simulated with the game’s model. (a) The four fixed weights, 4, 6, 9 and 13 mV (delays set to zero for clarity). (b) All four buttons together at 400 ms: without inhibition the cell fires (grey trace); during a burst of 4 IPSPs (magenta ticks, 60 ms apart, conductance towards −80 mV decaying in about 300 ms) V stops at about −57 mV. (c) Two quick chords (400 and 520 ms) during the same burst: the cell fires. What to point at: during the burst firing is hard but not impossible; once the burst is over, a single chord is enough again.*

## Level 5: learning with the Tempotron

The finale turns the neuron into a learner, and on screen it is kept short and simple. The intro says only: tap a rhythm of your own; if the cell does not fire, the synapses you used get stronger; repeat the same rhythm until the cell learns to fire; then the cell learns to ignore background activity. The player taps 6 to 12 taps in 5 seconds and keeps tapping the same rhythm, attempt after attempt, while a learning curve shows the peak of V climbing towards threshold and a small table (“SYNAPTIC STRENGTHS”) shows the strengths growing. In simulations with the game’s parameters the cell fires reliably after a median of 8 to 9 attempts. Then gentle irregular background synaptic activity arrives (random inputs on all synapses, at about half the player’s own tapping rate), and now the rule works the other way: whenever the cell fires, or comes close to firing, for something that is not the player’s rhythm, the synapses that were active get weaker. After each false alarm the player’s rhythm is rehearsed silently, so that silencing the noise does not erase the memory. Finally the player taps the rhythm once more and the cell should recognise it; if it does not, the cell corrects itself and the test is repeated, up to four rounds. The earlier “impostor” test, in which another person tried to fool the cell, has been removed to keep the game simple.

Behind the scenes each button makes three synaptic contacts with different dendritic delays (0, 150 and 300 ms), giving twelve weights; the screen no longer mentions delays, but the presenter may need them to answer the question below. In the game’s self-tests, after the whole finale the learned rhythm makes the cell fire in about 95% of replays (median) and background activity stays silent in about 85% of cases.

This is the Tempotron learning rule of Gütig and Sompolinsky (2006). The voltage is a weighted sum of postsynaptic potentials, the decision is whether its maximum crosses threshold, and after an error each weight changes in proportion to how much its synapse contributed at the time of the maximum:

```math
V(t) = \sum_i w_i \sum_{t_i < t} K(t - t_i) + V_{\mathrm{rest}}, \qquad \Delta w_i = \pm \lambda \sum_{t_i < t_{\max}} K(t_{\max} - t_i)
```

The plus sign applies when the cell should have fired and did not, the minus sign when it fired and should not have, and nothing changes when it was right. The delays are what make the rhythm learnable: a weight on a delayed contact lets an early tap and a later tap arrive at the soma together, so the cell learns which coincidences define this particular rhythm. Without them, four weights could not tell a rhythm from the same taps in reverse order.

The bridge to artificial intelligence is direct. A weighted sum, a threshold, and weights that change after each error is the perceptron of Rosenblatt (1958), and stacking millions of such units trained by error-driven rules is what modern neural networks do. The Tempotron adds time: it learns patterns of spikes, not static numbers, which is closer to what real neurons face.

What to point at: the learning curve rising trial by trial to the threshold line, the weight matrix where a few cells grow bright while others stay dark, and the background activity trials where the peak stays below threshold.

**What to say:**

- “At first the neuron does not know your rhythm: its synapses are weak. Each time it gets it wrong, it strengthens the synapses that contributed most.”
- “Look at the graph at the bottom: the peak rises attempt after attempt, until it crosses the threshold. That is learning.”
- “Now the background noise arrives: if the neuron fires by mistake, those synapses get weaker. It also learns to say no.”
- “Weighted sum, threshold, correction after a mistake: it is the same idea behind artificial neural networks, the ones of artificial intelligence.”

![Finale: Tempotron learning](figures/fig_L5_v2.png)

*Figure 5. The Tempotron as in the game: 4 buttons × 3 dendritic contacts (delays 0, 150, 300 ms) = 12 weights; 5-second trials. **a** Peak of V at each attempt for 30 simulated players repeating a rhythm of 11–14 taps with about 60 ms of imprecision (grey; one example in blue). After each error the weights move towards firing; all 30 reach three firings in a row within 6–10 attempts (median 8). **b** After the whole finale (phase 1, then light random background activity that must stay silent, with rehearsal of the player’s own rhythm, then the final test), the same neuron fires on the learned rhythm (upper triangles) and stays below threshold on an example of background activity (lower triangles). **c** The learned weights: a few contacts do almost all the work (here blue at 150 ms); the neuron has learned when the key taps arrive, not the whole rhythm. In the simulation, at the end of the game the learned rhythm makes the cell fire in about 19 replays out of 20 (median) and background activity stays silent in about 8 cases out of 10. The usual trade-off of a classifier remains: the stricter it is with noise, the more often it also rejects the right rhythm. Panel labels in the image are in Italian.*

## Questions visitors ask, and honest simplifications

**“Is a real neuron this slow?”** No. Everything runs about twenty times slower so the eye can follow it. A real EPSP lasts tens of milliseconds, and a cortical neuron can fire up to a hundred times per second.

**“Is the neuron real?”** The shape is generated by a program using the typical proportions of a layer 5 pyramidal neuron in the cortex: about 1 mm tall, with an apical dendrite reaching the surface and a tuft in layer 1. It is not a reconstruction of one specific cell.

**“Where does the spike come from?”** In the game, crossing threshold triggers a spike by rule, as in an integrate-and-fire model. In a real cell the spike is generated by voltage-gated sodium and potassium channels at the axon initial segment, which the game labels but does not simulate.

**“Do dendrites only delay signals?”** No. Real dendrites contain active channels that can generate local dendritic spikes (sodium, calcium and NMDA spikes). The game captures only the passive delay and filtering plus a simplified NMDA-like boost in Level 3.

**“Do real neurons learn like this?”** Real synapses change with timing-dependent rules (for example spike-timing-dependent plasticity) and with neuromodulators that signal reward or error. The Tempotron is a mathematical idealisation in that spirit, not a description of a specific biological mechanism.

**“Is this how ChatGPT works?”** In its basic unit, yes: weighted sums, a nonlinearity and weights adjusted to reduce error. Modern networks use billions of such units and different learning algorithms (backpropagation), and they do not use spikes or dendrites.

## References

- Rall W (1964). Theoretical significance of dendritic trees for neuronal input-output relations. In: Reiss RF (ed.), *Neural Theory and Modeling*. Stanford University Press.
- Tsodyks MV, Markram H (1997). The neural code between neocortical pyramidal neurons depends on neurotransmitter release probability. *PNAS* 94: 719–723.
- Branco T, Clark BA, Häusser M (2010). Dendritic discrimination of temporal input sequences in cortical neurons. *Science* 329: 1671–1675.
- Gütig R, Sompolinsky H (2006). The tempotron: a neuron that learns spike timing-based decisions. *Nature Neuroscience* 9: 420–428.
- Rosenblatt F (1958). The perceptron: a probabilistic model for information storage and organization in the brain. *Psychological Review* 65: 386–408.
