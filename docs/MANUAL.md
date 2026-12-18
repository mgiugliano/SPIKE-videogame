# SPIKE! VECTOR: guida pedagogica per l’animatore

Dec 17, 2026 · Michele Giugliano

## How to use this guide

This guide accompanies SPIKE! VECTOR at Experimenta (Festa di Scienza e Filosofia, Foligno, April 2027). For each of the five levels it gives the science behind the level in a few paragraphs, a figure simulated with the same model and parameters the game runs, what the visitor sees on screen, and a short set of sentences in Italian that the person at the stand can say while someone plays. The figures are meant to be printed on a poster or shown on a second screen beside the cabinet, so that parents and older visitors can connect what happens on the oscilloscope with a textbook picture.

The whole game tells one story, which can be told in a minute: a neuron is a device that adds up thousands of small inputs and decides, many times per second, whether to send a signal of its own. Whether it does so depends on when the inputs arrive (Level 1), how many arrive together (Level 2), where on the dendritic tree they land and in what order (Level 3), and how excitation is balanced by inhibition (Level 4). Finally, the strengths of the inputs are not fixed: they change with experience, and a simple rule that strengthens or weakens them after each mistake is enough to teach a neuron to recognise a pattern in time (Level 5). That last idea is the seed of every artificial neural network.

Two honest points should be clear to the presenter. The game neuron runs about twenty times slower than a real cortical cell, so that a membrane time constant of 20 ms becomes 400 ms and the eye can follow it; the screen says “slow motion x20”. And the model is deliberately simple: a leaky integrate-and-fire unit with synaptic currents, short-term depression, dendritic delays and shunting inhibition, not a full compartmental model with active channels. Section 7 lists the simplifications and how to answer questions about them.

On screen the game keeps its language plain. It shows no Greek symbols and no literature references: the threshold line is labelled “SOGLIA PER UNO SPIKE”, the membrane decay is shown as a curve called “decadimento esponenziale”, and every instruction screen waits for a button press. The symbols, numbers and references in this guide are for the presenter, to answer the visitor who wants more.

**In una frase (per chi passa):** “Ogni pulsante è una sinapsi: tu mandi segnali al neurone, e il neurone decide se rispondere con un impulso elettrico. Guarda la linea verde: è la tensione della sua membrana.”

## Level 1: temporal summation

The player brings the membrane potential V from rest (-70 mV) to threshold (-50 mV) eight times in 60 seconds (normal difficulty), then five more times in 30 seconds with a leakier membrane. Each button drives its own synapse, on a different basal dendrite about 60 µm from the soma, so all four are proximal and arrive almost at once. Each press produces an excitatory postsynaptic potential (EPSP) of 8 mV, so a single input can never reach threshold: the 20 mV gap needs at least three EPSPs that overlap in time, whether they come from one synapse or from several.

The key idea is that the membrane is a leaky capacitor. Charge brought in by a synapse spreads over the membrane and leaks out through ion channels that are always open, so after each EPSP V relaxes back to rest exponentially with the membrane time constant τm (400 ms in the game, about 20 ms in a real cortical neuron). If the next input arrives before the previous one has decayed, the two add up; if it arrives too late, the first one is already lost. This is temporal summation, and the game draws the exponential decay on the oscilloscope after each peak, without naming τm. In the second stage τm is halved to 200 ms, which is like making the membrane leakier (“MEMBRANA PIÙ PERMEABILE”): the same rhythm that worked before now fails, and the player has to press faster. In this stage the trace also jiggles slightly, because a faint irregular background of synaptic inputs is switched on (about 60 excitatory and 60 inhibitory events per second, 0.15 mV each, roughly half a millivolt of fluctuation): a reminder that a real neuron is never in silence. It is far too small to make the cell fire by itself.

The synapse also tires. Each press uses a fraction (U = 0.2) of the synapse’s available resources, which recover with a time constant of 1 s (Tsodyks and Markram, 1997). Hammering the button therefore produces shrinking EPSPs, visible both on the trace and in the strip below it labelled “synaptic resources”. The best strategy is a short burst followed by a pause, which is roughly how many real synapses are best driven.

What to point at: the staircase of EPSPs climbing towards the dashed amber threshold line, and the smooth exponential relaxation when the player stops.

**Cosa dire:**

- “Ogni volta che premi, il neurone riceve un piccolo segnale: vedi il gradino sulla linea? Da solo non basta, la soglia è più in alto.”
- “La membrana è come un secchio bucato: se versi l’acqua piano, esce dal buco. Se la versi in fretta, il livello sale fino alla soglia e il neurone scarica.”
- “Se premi all’impazzata, la sinapsi si stanca: i gradini diventano più piccoli. Meglio una raffica e poi una pausa.”
- “Nella seconda fase il secchio ha un buco più grande: devi essere ancora più veloce.”

![Livello 1: sommazione temporale e depressione](figures/fig_L1.png)

*Figura 1. Simulazione con lo stesso modello del gioco (τm 400 ms, soglia −50 mV, una sinapsi da 8 mV con depressione U 0,2). **a** Quattro colpi a 100 ms di distanza si sommano e portano V alla soglia: la cellula scarica. **b** Gli stessi quattro colpi a 600 ms di distanza: ogni EPSP si spegne prima del successivo e V non supera −60 mV. **c** Colpendo a 10 Hz ogni EPSP è più piccolo del precedente (8 → 3 mV dopo dieci colpi): la sinapsi si stanca. Cosa indicare: la distanza tra i triangoli (i colpi) decide tutto; stessa forza, tempo diverso, esito opposto.*

## Level 2: spatial summation

The goal is to make the cell fire nine times in 90 seconds, and the game deliberately gives no instructions about how. Four synapses sit on four different branches, with EPSPs of 8.4 to 10.8 mV, and depression is strong (U = 0.5, recovery 1.5 s). Hammering any single synapse can never reach threshold: its EPSPs shrink faster than they can pile up. The only way to fire is to press three or four buttons together, so that EPSPs from different places on the tree arrive at the soma at the same moment and add up. A hint appears only after several seconds without a spike.

This is spatial summation, and it is the everyday way cortical neurons fire. A pyramidal cell receives about ten thousand excitatory synapses, each contributing well under a millivolt, so firing requires many inputs to be active within a few milliseconds of each other. That is why neurons are often described as coincidence detectors. The level also works well as a cooperative game: with four players, one per button, the group discovers that it has to act together, which is the point being taught.

A small bonus is awarded for firing with exactly three synapses, which pushes the player to read the EPSP amplitudes on the trace and work out which combination is just enough.

What to point at: one button alone gives a plateau below threshold; three together give one tall, sharp rise that crosses it.

**Cosa dire:**

- “Prova a premere un solo pulsante, forte e veloce: vedi? Non arriva mai alla soglia, la sinapsi si stanca.”
- “Ora premetene tre insieme. I segnali arrivano da rami diversi nello stesso istante e si sommano.”
- “Un neurone vero ha migliaia di sinapsi piccolissime: scarica solo quando molte lavorano insieme. È un lavoro di squadra.”
- (with a group) “Uno per pulsante: riuscite a far scaricare il neurone insieme?”

![Livello 2: sommazione spaziale](figures/fig_L2.png)

*Figura 2. **a** Dieci colpi sulla stessa sinapsi a 10 Hz: la depressione forte (U 0,5) riduce gli EPSP da 9,6 a circa 1,2 mV e V si ferma a −53 mV, sotto soglia. **b** Tre sinapsi diverse colpite una volta ciascuna, quasi insieme: i tre EPSP freschi si sommano e la cellula scarica. Per chiarezza qui i ritardi dendritici sono posti a zero; nel gioco ogni ramo aggiunge il proprio. Cosa indicare: insistere su un solo tasto non serve, collaborare sì.*

## Level 3: sequence and direction on a dendrite

Four synapses sit on the same oblique branch at increasing path distance from the soma: S1 at 554 µm (most distal), S2 at 473 µm, S3 at 389 µm and S4 at 284 µm. A signal takes longer to reach the soma from farther away (in the game, 189 to 369 ms in slow motion) and arrives broader and smaller because the dendrite filters it. The player has to discover which order makes the cell fire, then do it eight times. Twice during the level the screen announces “LE SINAPSI SI SONO SPOSTATE!” and waits for a button: the four synapses jump to another long dendrite (a branch of the apical tuft), and the buttons are reassigned to the four positions in a new random order. The player has to find the right order again, and gets 20 extra seconds each time. There is no quiz any more.

The answer is the order S1, S2, S3, S4, from distal to proximal, at about 80 to 120 ms intervals. The distal input starts first and has the longest way to travel; each later, closer input starts later but travels less, so all four arrive at the soma together and sum. Played the other way round, proximal first, the arrivals spread out in time and the cell stays silent. The neuron has become direction selective using nothing but its shape. Wilfrid Rall predicted this in 1964 from cable theory, and Branco, Clark and Häusser (2010) showed it experimentally in cortical pyramidal cells, where NMDA receptors add a supralinear boost when inputs sweep towards the soma; the game includes a simplified version of that boost.

The moves are the pedagogical point of the level. The first time, a player can find the answer by trial and error and remember a combination of buttons; after a move that combination no longer works, and the only way to succeed quickly is to understand the rule: start from the synapse farthest from the soma and move inwards. The presenter can make this explicit by asking the visitor, after a move, to guess the new order from the positions on the tree before pressing. This is also the moment to explain that the morphology of a neuron is not decoration but part of the computation; the intermission that follows says it in one line: “È così che i neuroni fanno i calcoli”.

What to point at: the four coloured signals travelling along the branch on the left, and on the right the single tall peak for the inward sweep compared with four small bumps for the outward sweep.

**Cosa dire:**

- “Le quattro sinapsi sono sullo stesso ramo, a distanze diverse dal corpo della cellula. Il segnale più lontano ci mette di più ad arrivare.”
- “Se parti da quella più lontana e vieni verso il corpo, i segnali arrivano tutti insieme: il neurone scarica. Al contrario, arrivano in fila e si perdono.”
- “Così un neurone può capire la direzione di un movimento, solo grazie alla sua forma. Lo aveva previsto Wilfrid Rall negli anni Sessanta.”
- (ad alta voce) “Secondo te scarica o no? Decidi prima di premere: è così che si fa un esperimento.”
- (dopo uno spostamento) “Le sinapsi si sono spostate e i pulsanti sono cambiati. Guarda dove sono: qual è la più lontana? Parti da lì.”

![Livello 3: sequenza e direzione](figures/fig_L3.png)

*Figura 3. **a** Le quattro sinapsi del livello stanno a 554, 473, 389 e 284 µm dal soma; con una velocità di 1,5 µm/ms i loro segnali impiegano da 369 a 189 ms per arrivare. **b** Colpi dall’esterno verso il soma (1→2→3→4, a 100 ms l’uno dall’altro): i segnali partono prima dai punti lontani e arrivano tutti insieme al soma, e ciascuno è rinforzato dal vicino appena attivato (×1,6): scarica. **c** Stessi colpi, stesso ritmo, ordine inverso: i segnali arrivano sparpagliati in quasi mezzo secondo e V si ferma a −52 mV. Cosa indicare: lo stesso insieme di colpi dà risultati opposti a seconda dell’ordine; è una forma di selettività alla direzione.*

## Level 4: balance of excitation and inhibition

The player must make the cell fire twelve times in 90 seconds. The four synapses have very different weights (4, 6, 9 and 13 mV); they are dealt to the buttons in a random order at the start of the level and then stay put, so the player finds the strong ones by reading EPSP amplitudes on the trace. The difficulty comes from an inhibitory basket-cell interneuron that contacts the soma and, at random moments, fires a short burst: four inhibitory postsynaptic potentials 60 ms apart at normal difficulty (three on easy, five on hard). Each IPSP (magenta on the trace) pulls V towards −80 mV and, more importantly, opens a conductance that shunts any EPSP arriving at the same time; the inhibition decays with a time constant of 300 ms. While a burst is acting it is objectively hard to fire the cell: pressing all four buttons together is not enough. It is not impossible, though: two or three quick chords in a row can still reach threshold, and once the burst has faded a single chord works again. So the player learns not only where to press but when.

The lesson is that every cortical neuron lives in a balance between excitation and inhibition. Basket cells wrap their axons around the somata of pyramidal cells and control precisely when they can fire; disturbing this balance is implicated in epilepsy and other disorders. The second lesson is methodological: the only way to find the strong synapse is to read EPSP amplitudes on the trace, which is exactly how synaptic strengths are measured in the lab.

What to point at: the different heights of the EPSPs from each button (the weights), the magenta dips of a burst (the IPSPs), and how even all four buttons together barely rise while the burst is acting.

**Cosa dire:**

- “Ora i pulsanti non sono tutti uguali. Guarda quanto sale la linea a ogni pressione: è così che si misura la forza di una sinapsi.”
- “La linea magenta che scende è un’altra cellula, un interneurone inibitorio, che dice al neurone: fermati!”
- “Quando l’interneurone spara una raffica, anche tutti e quattro i pulsanti insieme non bastano. Aspetta che passi, oppure colpisci due o tre volte di fila molto in fretta.”
- “Nel cervello c’è sempre un equilibrio tra chi spinge e chi frena. Se si rompe, possono nascere problemi come l’epilessia.”

![Livello 4: raffica inibitoria](figures/fig_L4_v2.png)

*Figura 4. Livello 4, simulato con il modello del gioco. (a) I quattro pesi fissi, 4, 6, 9 e 13 mV (ritardi posti a zero per chiarezza). (b) Tutti e quattro i pulsanti insieme a 400 ms: senza inibizione la cellula scarica (traccia grigia); durante una raffica di 4 IPSP (tacche magenta, a 60 ms l’uno dall’altro, conduttanza verso −80 mV che decade in circa 300 ms) V si ferma a circa −57 mV. (c) Due accordi rapidi (400 e 520 ms) durante la stessa raffica: la cellula scarica. Cosa indicare: durante la raffica scaricare è difficile ma non impossibile; finita la raffica, basta di nuovo un solo accordo.*

## Level 5: learning with the Tempotron

The finale turns the neuron into a learner, and on screen it is kept short and simple. The intro says only: tap a rhythm of your own; if the cell does not fire, the synapses you used get stronger; repeat the same rhythm until the cell learns to fire; then the cell learns to ignore background activity. The player taps 6 to 12 taps in 5 seconds and keeps tapping the same rhythm, attempt after attempt, while a learning curve shows the peak of V climbing towards threshold and a small table (“FORZA DELLE SINAPSI”) shows the strengths growing. In simulations with the game’s parameters the cell fires reliably after a median of 8 to 9 attempts. Then gentle irregular background synaptic activity arrives (random inputs on all synapses, at about half the player’s own tapping rate), and now the rule works the other way: whenever the cell fires, or comes close to firing, for something that is not the player’s rhythm, the synapses that were active get weaker. After each false alarm the player’s rhythm is rehearsed silently, so that silencing the noise does not erase the memory. Finally the player taps the rhythm once more and the cell should recognise it; if it does not, the cell corrects itself and the test is repeated, up to four rounds. The earlier “impostor” test, in which another person tried to fool the cell, has been removed to keep the game simple.

Behind the scenes each button makes three synaptic contacts with different dendritic delays (0, 150 and 300 ms), giving twelve weights; the screen no longer mentions delays, but the presenter may need them to answer the question below. In the game’s self-tests, after the whole finale the learned rhythm makes the cell fire in about 95% of replays (median) and background activity stays silent in about 85% of cases.

This is the Tempotron learning rule of Gütig and Sompolinsky (2006). The voltage is a weighted sum of postsynaptic potentials, the decision is whether its maximum crosses threshold, and after an error each weight changes in proportion to how much its synapse contributed at the time of the maximum:

```math
V(t) = \sum_i w_i \sum_{t_i < t} K(t - t_i) + V_{\mathrm{rest}}, \qquad \Delta w_i = \pm \lambda \sum_{t_i < t_{\max}} K(t_{\max} - t_i)
```

The plus sign applies when the cell should have fired and did not, the minus sign when it fired and should not have, and nothing changes when it was right. The delays are what make the rhythm learnable: a weight on a delayed contact lets an early tap and a later tap arrive at the soma together, so the cell learns which coincidences define this particular rhythm. Without them, four weights could not tell a rhythm from the same taps in reverse order.

The bridge to artificial intelligence is direct. A weighted sum, a threshold, and weights that change after each error is the perceptron of Rosenblatt (1958), and stacking millions of such units trained by error-driven rules is what modern neural networks do. The Tempotron adds time: it learns patterns of spikes, not static numbers, which is closer to what real neurons face.

What to point at: the learning curve rising trial by trial to the threshold line, the weight matrix where a few cells grow bright while others stay dark, and the background activity trials where the peak stays below threshold.

**Cosa dire:**

- “All’inizio il neurone non conosce il tuo ritmo: le sinapsi sono deboli. Ogni volta che sbaglia, rinforza le sinapsi che hanno contribuito di più.”
- “Guarda il grafico in basso: il picco sale tentativo dopo tentativo, finché supera la soglia. Questo è apprendimento.”
- “Adesso arriva il rumore di fondo: se il neurone scarica per sbaglio, quelle sinapsi si indeboliscono. Impara anche a dire di no.”
- “Somma pesata, soglia, correzione dopo l’errore: è la stessa idea alla base delle reti neurali artificiali, quelle dell’intelligenza artificiale.”

![Finale: apprendimento del Tempotron](figures/fig_L5_v2.png)

*Figura 5. Tempotron come nel gioco: 4 tasti × 3 contatti dendritici (ritardi 0, 150, 300 ms) = 12 pesi; prove di 5 secondi. **a** Picco di V a ogni tentativo per 30 giocatori simulati che ripetono un ritmo di 11–14 colpi con un’imprecisione di circa 60 ms (grigio; in blu un esempio). Dopo ogni errore i pesi si spostano verso la scarica; tutti e 30 arrivano a tre scariche di fila in 6–10 tentativi (mediana 8). **b** Dopo tutto il finale (fase 1, poi attività di fondo casuale e leggera che deve restare muta, con ripasso del proprio ritmo, poi la prova finale), lo stesso neurone scarica sul ritmo appreso (triangoli in alto) e resta sotto soglia su un esempio di attività di fondo (triangoli in basso). **c** I pesi appresi: pochi contatti fanno quasi tutto il lavoro (qui il blu a 150 ms); il neurone ha imparato quando arrivano i colpi chiave, non il ritmo intero. Nella simulazione, a fine gioco il ritmo appreso fa scaricare la cellula in circa 19 ripetizioni su 20 (mediana) e l’attività di fondo resta muta in circa 8 casi su 10. Resta il compromesso tipico di un classificatore: più è severo con il rumore, più a volte rifiuta anche il ritmo giusto.*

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
