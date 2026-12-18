# SPIKE! VECTOR: guida pedagogica per l’animatore

17 dicembre 2026 · Michele Giugliano

*English version: [MANUAL_EN.md](MANUAL_EN.md).*

## Come usare questa guida

Questa guida accompagna SPIKE! VECTOR a Experimenta (Festa di Scienza e Filosofia, Foligno, aprile 2027). Per ciascuno dei cinque livelli spiega in pochi paragrafi la scienza che c’è dietro, presenta una figura simulata con lo stesso modello e gli stessi parametri del gioco, descrive che cosa vede il visitatore sullo schermo e propone alcune frasi che l’animatore può dire mentre qualcuno gioca. Le figure sono pensate per essere stampate su un poster o mostrate su un secondo schermo accanto al cabinato, così che genitori e visitatori più grandi possano collegare quello che succede sull’oscilloscopio con un’immagine da libro di testo.

Tutto il gioco racconta una sola storia, che si può raccontare in un minuto: un neurone è un dispositivo che somma migliaia di piccoli ingressi e decide, molte volte al secondo, se inviare un segnale suo. Se lo fa o no dipende da quando arrivano gli ingressi (livello 1), da quanti ne arrivano insieme (livello 2), da dove cadono sull’albero dendritico e in che ordine (livello 3) e da come l’eccitazione è bilanciata dall’inibizione (livello 4). Infine, la forza degli ingressi non è fissa: cambia con l’esperienza, e basta una regola semplice che la rinforza o la indebolisce dopo ogni errore per insegnare a un neurone a riconoscere una sequenza nel tempo (livello 5). Quest’ultima idea è il seme di tutte le reti neurali artificiali.

Due punti, detti con onestà, devono essere chiari all’animatore. Il neurone del gioco va circa venti volte più lento di una vera cellula della corteccia: una costante di tempo di membrana di 20 ms diventa 400 ms e l’occhio riesce a seguirla (l’edizione pixel lo scrive sullo schermo, “rallentatore ×20”; l’edizione VECTOR no). E il modello è volutamente semplice: un’unità integra-e-spara con perdita (leaky integrate-and-fire), con correnti sinaptiche, depressione a breve termine, ritardi dendritici e inibizione di shunt, non un modello compartimentale completo con canali attivi. La sezione “Domande dei visitatori” elenca le semplificazioni e come rispondere a chi ne chiede conto.

Sullo schermo il gioco usa un linguaggio semplice. Non mostra simboli greci né riferimenti bibliografici: la linea di soglia si chiama “SOGLIA PER UNO SPIKE”, il ritorno della membrana a riposo è una curva chiamata “decadimento esponenziale”, e ogni schermata di istruzioni aspetta la pressione di un pulsante. Simboli, numeri e riferimenti di questa guida servono all’animatore, per rispondere al visitatore che vuole saperne di più.

**In una frase (per chi passa):** “Ogni pulsante è una sinapsi: tu mandi segnali al neurone, e il neurone decide se rispondere con un impulso elettrico. Guarda la linea verde: è la tensione della sua membrana.”

## Livello 1: sommazione temporale

Il giocatore deve portare il potenziale di membrana V dal riposo (−70 mV) alla soglia (−50 mV) otto volte in 60 secondi (difficoltà normale), poi altre cinque volte in 30 secondi con una membrana che perde di più. Ogni pulsante comanda una sinapsi diversa, su un diverso dendrite basale a circa 60 µm dal soma: sono tutte vicine al corpo cellulare e i loro segnali arrivano quasi subito. Ogni pressione produce un potenziale postsinaptico eccitatorio (EPSP) di 8 mV, quindi un ingresso da solo non può mai raggiungere la soglia: per colmare i 20 mV servono almeno tre EPSP che si sovrappongano nel tempo, che vengano da una sola sinapsi o da più sinapsi.

L’idea chiave è che la membrana è un condensatore che perde. La carica portata da una sinapsi si distribuisce sulla membrana ed esce attraverso canali ionici sempre aperti, così dopo ogni EPSP V torna al riposo in modo esponenziale, con la costante di tempo di membrana τm (400 ms nel gioco, circa 20 ms in un vero neurone corticale). Se l’ingresso successivo arriva prima che il precedente si sia spento, i due si sommano; se arriva troppo tardi, il primo è già perso. Questa è la sommazione temporale, e il gioco disegna sull’oscilloscopio il decadimento esponenziale dopo ogni picco, senza nominare τm. Nella seconda fase τm viene dimezzata a 200 ms, come se la membrana perdesse di più (“MEMBRANA PIÙ PERMEABILE”): lo stesso ritmo che prima funzionava ora non basta, e il giocatore deve premere più in fretta. In questa fase la traccia trema anche un poco, perché si accende un debole sottofondo irregolare di ingressi sinaptici (circa 60 eventi eccitatori e 60 inibitori al secondo, da 0,15 mV ciascuno, per una fluttuazione di circa mezzo millivolt): un modo per ricordare che un neurone vero non è mai nel silenzio. Il sottofondo è troppo debole per far scaricare la cellula da solo.

Anche la sinapsi si stanca. Ogni pressione consuma una frazione (U = 0,2) delle risorse disponibili della sinapsi, che si ricaricano con una costante di tempo di 1 s (Tsodyks e Markram, 1997). Premendo all’impazzata gli EPSP diventano sempre più piccoli, come si vede sia sulla traccia sia nella striscia sotto, intitolata “risorse sinaptiche”. La strategia migliore è una breve raffica seguita da una pausa, che è più o meno il modo in cui si stimolano al meglio molte sinapsi vere.

Cosa indicare: la scala di EPSP che sale verso la linea tratteggiata ambra della soglia, e il ritorno dolce, esponenziale, quando il giocatore smette di premere.

**Cosa dire:**

- “Ogni volta che premi, il neurone riceve un piccolo segnale: vedi il gradino sulla linea? Da solo non basta, la soglia è più in alto.”
- “La membrana è come un secchio bucato: se versi l’acqua piano, esce dal buco. Se la versi in fretta, il livello sale fino alla soglia e il neurone scarica.”
- “Se premi all’impazzata, la sinapsi si stanca: i gradini diventano più piccoli. Meglio una raffica e poi una pausa.”
- “Nella seconda fase il secchio ha un buco più grande: devi essere ancora più veloce.”

![Livello 1: sommazione temporale e depressione](figures/fig_L1.png)

*Figura 1. Simulazione con lo stesso modello del gioco (τm 400 ms, soglia −50 mV, una sinapsi da 8 mV con depressione U 0,2). **a** Quattro colpi a 100 ms di distanza si sommano e portano V alla soglia: la cellula scarica. **b** Gli stessi quattro colpi a 600 ms di distanza: ogni EPSP si spegne prima del successivo e V non supera −60 mV. **c** Colpendo a 10 Hz ogni EPSP è più piccolo del precedente (8 → 3 mV dopo dieci colpi): la sinapsi si stanca. Cosa indicare: la distanza tra i triangoli (i colpi) decide tutto; stessa forza, tempo diverso, esito opposto.*

## Livello 2: sommazione spaziale

L’obiettivo è far scaricare la cellula nove volte in 90 secondi, e il gioco di proposito non dice come. Quattro sinapsi stanno su quattro rami diversi, con EPSP da 8,4 a 10,8 mV, e la depressione è forte (U = 0,5, recupero in 1,5 s). Insistendo su una sola sinapsi non si arriva mai alla soglia: i suoi EPSP si rimpiccioliscono più in fretta di quanto riescano ad accumularsi. L’unico modo per scaricare è premere tre o quattro pulsanti insieme, così che EPSP nati in punti diversi dell’albero arrivino al soma nello stesso momento e si sommino. Un suggerimento compare solo dopo alcuni secondi senza spike.

Questa è la sommazione spaziale, ed è il modo normale in cui scaricano i neuroni della corteccia. Una cellula piramidale riceve circa diecimila sinapsi eccitatorie, ciascuna con un contributo ben inferiore al millivolt, quindi per scaricare servono molti ingressi attivi a pochi millisecondi l’uno dall’altro. Per questo i neuroni vengono spesso descritti come rilevatori di coincidenze. Il livello funziona bene anche come gioco di squadra: con quattro giocatori, uno per pulsante, il gruppo scopre che deve agire insieme, che è proprio ciò che si vuole insegnare.

Un piccolo bonus premia chi fa scaricare la cellula con esattamente tre sinapsi: così il giocatore è spinto a leggere l’ampiezza degli EPSP sulla traccia e a capire quale combinazione basta appena.

Cosa indicare: un pulsante da solo dà un plateau sotto la soglia; tre insieme danno una sola salita alta e ripida che la supera.

**Cosa dire:**

- “Prova a premere un solo pulsante, forte e veloce: vedi? Non arriva mai alla soglia, la sinapsi si stanca.”
- “Ora premetene tre insieme. I segnali arrivano da rami diversi nello stesso istante e si sommano.”
- “Un neurone vero ha migliaia di sinapsi piccolissime: scarica solo quando molte lavorano insieme. È un lavoro di squadra.”
- (con un gruppo) “Uno per pulsante: riuscite a far scaricare il neurone insieme?”

![Livello 2: sommazione spaziale](figures/fig_L2.png)

*Figura 2. **a** Dieci colpi sulla stessa sinapsi a 10 Hz: la depressione forte (U 0,5) riduce gli EPSP da 9,6 a circa 1,2 mV e V si ferma a −53 mV, sotto soglia. **b** Tre sinapsi diverse colpite una volta ciascuna, quasi insieme: i tre EPSP freschi si sommano e la cellula scarica. Per chiarezza qui i ritardi dendritici sono posti a zero; nel gioco ogni ramo aggiunge il proprio. Cosa indicare: insistere su un solo tasto non serve, collaborare sì.*

## Livello 3: sequenza e direzione su un dendrite

Quattro sinapsi stanno sullo stesso ramo obliquo, a distanze crescenti dal soma lungo il dendrite: S1 a 554 µm (la più lontana), S2 a 473 µm, S3 a 389 µm e S4 a 284 µm. Un segnale che parte più lontano impiega più tempo ad arrivare al soma (nel gioco, al rallentatore, da 189 a 369 ms) e arriva più largo e più basso, perché il dendrite lo filtra. Il giocatore deve scoprire quale ordine fa scaricare la cellula e poi ripeterlo otto volte. Due volte durante il livello lo schermo annuncia “LE SINAPSI SI SONO SPOSTATE!” e aspetta un pulsante: le quattro sinapsi saltano su un altro dendrite lungo (un ramo del ciuffo apicale) e i pulsanti vengono riassegnati alle quattro posizioni in un nuovo ordine casuale. Il giocatore deve ritrovare l’ordine giusto e ogni volta riceve 20 secondi in più. Non c’è più il quiz.

La risposta è l’ordine S1, S2, S3, S4, dalla sinapsi più lontana alla più vicina, a intervalli di circa 80–120 ms. L’ingresso più lontano parte per primo e ha più strada da fare; ogni ingresso successivo, più vicino, parte dopo ma percorre meno strada, così tutti e quattro arrivano al soma insieme e si sommano. Nell’ordine opposto, dal più vicino al più lontano, gli arrivi si sparpagliano nel tempo e la cellula resta muta. Il neurone è diventato selettivo per la direzione usando soltanto la propria forma. Wilfrid Rall lo previde nel 1964 con la teoria del cavo, e Branco, Clark e Häusser (2010) lo hanno dimostrato sperimentalmente nelle cellule piramidali della corteccia, dove i recettori NMDA aggiungono una spinta sopralineare quando gli ingressi scorrono verso il soma; il gioco ne include una versione semplificata.

Gli spostamenti sono il punto pedagogico del livello. La prima volta un giocatore può trovare la risposta per tentativi e ricordarsi una combinazione di pulsanti; dopo uno spostamento quella combinazione non funziona più, e l’unico modo per riuscire in fretta è capire la regola: partire dalla sinapsi più lontana dal soma e venire verso l’interno. L’animatore può renderlo esplicito chiedendo al visitatore, dopo uno spostamento, di indovinare il nuovo ordine guardando le posizioni sull’albero prima di premere. È anche il momento giusto per spiegare che la forma di un neurone non è un ornamento ma fa parte del calcolo; l’intermezzo che segue lo dice in una riga: “È così che i neuroni fanno i calcoli”.

Cosa indicare: i quattro segnali colorati che viaggiano lungo il ramo a sinistra, e a destra il singolo picco alto della sequenza verso il soma, confrontato con le quattro gobbe basse della sequenza al contrario.

**Cosa dire:**

- “Le quattro sinapsi sono sullo stesso ramo, a distanze diverse dal corpo della cellula. Il segnale più lontano ci mette di più ad arrivare.”
- “Se parti da quella più lontana e vieni verso il corpo, i segnali arrivano tutti insieme: il neurone scarica. Al contrario, arrivano in fila e si perdono.”
- “Così un neurone può capire la direzione di un movimento, solo grazie alla sua forma. Lo aveva previsto Wilfrid Rall negli anni Sessanta.”
- (ad alta voce) “Secondo te scarica o no? Decidi prima di premere: è così che si fa un esperimento.”
- (dopo uno spostamento) “Le sinapsi si sono spostate e i pulsanti sono cambiati. Guarda dove sono: qual è la più lontana? Parti da lì.”

![Livello 3: sequenza e direzione](figures/fig_L3.png)

*Figura 3. **a** Le quattro sinapsi del livello stanno a 554, 473, 389 e 284 µm dal soma; con una velocità di 1,5 µm/ms i loro segnali impiegano da 369 a 189 ms per arrivare. **b** Colpi dall’esterno verso il soma (1→2→3→4, a 100 ms l’uno dall’altro): i segnali partono prima dai punti lontani e arrivano tutti insieme al soma, e ciascuno è rinforzato dal vicino appena attivato (×1,6): scarica. **c** Stessi colpi, stesso ritmo, ordine inverso: i segnali arrivano sparpagliati in quasi mezzo secondo e V si ferma a −52 mV. Cosa indicare: lo stesso insieme di colpi dà risultati opposti a seconda dell’ordine; è una forma di selettività alla direzione.*

## Livello 4: equilibrio tra eccitazione e inibizione

Il giocatore deve far scaricare la cellula dodici volte in 90 secondi. Le quattro sinapsi hanno pesi molto diversi (4, 6, 9 e 13 mV); all’inizio del livello vengono assegnate ai pulsanti in ordine casuale e poi restano ferme, così il giocatore trova quelle forti leggendo l’ampiezza degli EPSP sulla traccia. La difficoltà viene da un interneurone inibitorio a canestro (basket cell) che contatta il soma e, in momenti casuali, spara una breve raffica: quattro potenziali postsinaptici inibitori a 60 ms l’uno dall’altro in difficoltà normale (tre in facile, cinque in difficile). Ogni IPSP (magenta sulla traccia) tira V verso −80 mV e, cosa ancora più importante, apre una conduttanza che “cortocircuita” qualunque EPSP arrivi nello stesso momento; l’inibizione si spegne con una costante di tempo di 300 ms. Mentre la raffica agisce è davvero difficile far scaricare la cellula: premere tutti e quattro i pulsanti insieme non basta. Non è però impossibile: due o tre accordi rapidi di fila possono ancora raggiungere la soglia, e quando la raffica è passata basta di nuovo un solo accordo. Così il giocatore impara non solo dove premere, ma anche quando.

La lezione è che ogni neurone della corteccia vive in equilibrio tra eccitazione e inibizione. Le cellule a canestro avvolgono il loro assone attorno al corpo delle cellule piramidali e controllano con precisione quando possono scaricare; quando questo equilibrio si altera possono comparire l’epilessia e altri disturbi. La seconda lezione riguarda il metodo: l’unico modo per trovare la sinapsi forte è leggere l’ampiezza degli EPSP sulla traccia, che è esattamente il modo in cui si misura la forza delle sinapsi in laboratorio.

Cosa indicare: le diverse altezze degli EPSP di ciascun pulsante (i pesi), gli avvallamenti magenta di una raffica (gli IPSP), e come perfino tutti e quattro i pulsanti insieme salgano appena mentre la raffica agisce.

**Cosa dire:**

- “Ora i pulsanti non sono tutti uguali. Guarda quanto sale la linea a ogni pressione: è così che si misura la forza di una sinapsi.”
- “La linea magenta che scende è un’altra cellula, un interneurone inibitorio, che dice al neurone: fermati!”
- “Quando l’interneurone spara una raffica, anche tutti e quattro i pulsanti insieme non bastano. Aspetta che passi, oppure colpisci due o tre volte di fila molto in fretta.”
- “Nel cervello c’è sempre un equilibrio tra chi spinge e chi frena. Se si rompe, possono nascere problemi come l’epilessia.”

![Livello 4: raffica inibitoria](figures/fig_L4_v2.png)

*Figura 4. Livello 4, simulato con il modello del gioco. (a) I quattro pesi fissi, 4, 6, 9 e 13 mV (ritardi posti a zero per chiarezza). (b) Tutti e quattro i pulsanti insieme a 400 ms: senza inibizione la cellula scarica (traccia grigia); durante una raffica di 4 IPSP (tacche magenta, a 60 ms l’uno dall’altro, conduttanza verso −80 mV che decade in circa 300 ms) V si ferma a circa −57 mV. (c) Due accordi rapidi (400 e 520 ms) durante la stessa raffica: la cellula scarica. Cosa indicare: durante la raffica scaricare è difficile ma non impossibile; finita la raffica, basta di nuovo un solo accordo.*

## Livello 5: apprendimento con il Tempotron

Il finale trasforma il neurone in qualcuno che impara, e sullo schermo è tenuto breve e semplice. L’introduzione dice soltanto: batti un ritmo tuo; se la cellula non scarica, le sinapsi che hai usato si rinforzano; ripeti lo stesso ritmo finché la cellula impara a scaricare; poi la cellula impara a ignorare l’attività di fondo. Il giocatore batte da 6 a 12 colpi in 5 secondi e continua a ripetere lo stesso ritmo, tentativo dopo tentativo, mentre una curva di apprendimento mostra il picco di V che sale verso la soglia e una piccola tabella (“FORZA DELLE SINAPSI”) mostra i pesi che crescono. Nelle simulazioni con i parametri del gioco la cellula scarica in modo affidabile dopo una mediana di 8–9 tentativi. Poi arriva una leggera attività sinaptica di fondo, irregolare (ingressi casuali su tutte le sinapsi, a circa metà della frequenza con cui batte il giocatore), e ora la regola funziona al contrario: ogni volta che la cellula scarica, o ci va vicino, per qualcosa che non è il ritmo del giocatore, le sinapsi che erano attive si indeboliscono. Dopo ogni falso allarme il ritmo del giocatore viene ripassato in silenzio, così che zittire il rumore non cancelli la memoria. Alla fine il giocatore batte il ritmo un’ultima volta e la cellula dovrebbe riconoscerlo; se non succede, la cellula si corregge e la prova si ripete, fino a quattro volte. La vecchia prova dell’“impostore”, in cui un’altra persona cercava di ingannare la cellula, è stata tolta per tenere il gioco semplice.

Dietro le quinte ogni pulsante forma tre contatti sinaptici con ritardi dendritici diversi (0, 150 e 300 ms), per un totale di dodici pesi; lo schermo non parla più di ritardi, ma all’animatore possono servire per rispondere alla domanda qui sotto. Negli autotest del gioco, alla fine del finale il ritmo appreso fa scaricare la cellula in circa il 95% delle ripetizioni (mediana) e l’attività di fondo resta muta in circa l’85% dei casi.

Questa è la regola di apprendimento del Tempotron di Gütig e Sompolinsky (2006). La tensione è una somma pesata di potenziali postsinaptici, la decisione è se il suo massimo supera la soglia, e dopo un errore ogni peso cambia in proporzione a quanto la sua sinapsi ha contribuito nell’istante del massimo:

```math
V(t) = \sum_i w_i \sum_{t_i < t} K(t - t_i) + V_{\mathrm{rest}}, \qquad \Delta w_i = \pm \lambda \sum_{t_i < t_{\max}} K(t_{\max} - t_i)
```

Il segno più vale quando la cellula avrebbe dovuto scaricare e non l’ha fatto, il segno meno quando ha scaricato e non avrebbe dovuto, e quando ha risposto bene non cambia nulla. Sono i ritardi a rendere il ritmo apprendibile: un peso su un contatto ritardato permette a un colpo precoce e a uno successivo di arrivare insieme al soma, così la cellula impara quali coincidenze definiscono quel ritmo in particolare. Senza ritardi, quattro pesi non potrebbero distinguere un ritmo dagli stessi colpi in ordine inverso.

Il ponte con l’intelligenza artificiale è diretto. Una somma pesata, una soglia e dei pesi che cambiano dopo ogni errore sono il percettrone di Rosenblatt (1958), e mettere insieme milioni di unità di questo tipo, addestrate con regole guidate dall’errore, è ciò che fanno le reti neurali moderne. Il Tempotron aggiunge il tempo: impara sequenze di spike, non numeri statici, che è più vicino a ciò che affrontano i neuroni veri.

Cosa indicare: la curva di apprendimento che sale tentativo dopo tentativo fino alla linea di soglia, la tabella dei pesi in cui poche caselle si accendono mentre le altre restano scure, e le prove con l’attività di fondo in cui il picco resta sotto soglia.

**Cosa dire:**

- “All’inizio il neurone non conosce il tuo ritmo: le sinapsi sono deboli. Ogni volta che sbaglia, rinforza le sinapsi che hanno contribuito di più.”
- “Guarda il grafico in basso: il picco sale tentativo dopo tentativo, finché supera la soglia. Questo è apprendimento.”
- “Adesso arriva il rumore di fondo: se il neurone scarica per sbaglio, quelle sinapsi si indeboliscono. Impara anche a dire di no.”
- “Somma pesata, soglia, correzione dopo l’errore: è la stessa idea alla base delle reti neurali artificiali, quelle dell’intelligenza artificiale.”

![Finale: apprendimento del Tempotron](figures/fig_L5_v2.png)

*Figura 5. Tempotron come nel gioco: 4 tasti × 3 contatti dendritici (ritardi 0, 150, 300 ms) = 12 pesi; prove di 5 secondi. **a** Picco di V a ogni tentativo per 30 giocatori simulati che ripetono un ritmo di 11–14 colpi con un’imprecisione di circa 60 ms (grigio; in blu un esempio). Dopo ogni errore i pesi si spostano verso la scarica; tutti e 30 arrivano a tre scariche di fila in 6–10 tentativi (mediana 8). **b** Dopo tutto il finale (fase 1, poi attività di fondo casuale e leggera che deve restare muta, con ripasso del proprio ritmo, poi la prova finale), lo stesso neurone scarica sul ritmo appreso (triangoli in alto) e resta sotto soglia su un esempio di attività di fondo (triangoli in basso). **c** I pesi appresi: pochi contatti fanno quasi tutto il lavoro (qui il blu a 150 ms); il neurone ha imparato quando arrivano i colpi chiave, non il ritmo intero. Nella simulazione, a fine gioco il ritmo appreso fa scaricare la cellula in circa 19 ripetizioni su 20 (mediana) e l’attività di fondo resta muta in circa 8 casi su 10. Resta il compromesso tipico di un classificatore: più è severo con il rumore, più a volte rifiuta anche il ritmo giusto.*

## Domande dei visitatori, e semplificazioni dichiarate

**“Un neurone vero è così lento?”** No. Tutto va circa venti volte più lento perché l’occhio possa seguirlo. Un EPSP vero dura decine di millisecondi, e un neurone della corteccia può scaricare fino a cento volte al secondo.

**“Il neurone è vero?”** La forma è generata da un programma con le proporzioni tipiche di un neurone piramidale dello strato 5 della corteccia: alto circa 1 mm, con un dendrite apicale che arriva fino alla superficie e un ciuffo nello strato 1. Non è la ricostruzione di una cellula specifica.

**“Da dove nasce lo spike?”** Nel gioco, superare la soglia fa partire uno spike per regola, come in un modello integra-e-spara. In una cellula vera lo spike è generato da canali del sodio e del potassio sensibili alla tensione nel segmento iniziale dell’assone, che il gioco indica con un’etichetta ma non simula.

**“I dendriti ritardano soltanto i segnali?”** No. I dendriti veri contengono canali attivi che possono generare spike dendritici locali (spike di sodio, di calcio e NMDA). Il gioco riproduce soltanto il ritardo e il filtraggio passivi, più una spinta semplificata di tipo NMDA nel livello 3.

**“I neuroni veri imparano così?”** Le sinapsi vere cambiano con regole che dipendono dai tempi (per esempio la plasticità dipendente dalla temporizzazione degli spike, STDP) e con neuromodulatori che segnalano ricompensa o errore. Il Tempotron è un’idealizzazione matematica in questo spirito, non la descrizione di un meccanismo biologico preciso.

**“È così che funziona ChatGPT?”** Nella sua unità di base sì: somme pesate, una non linearità e pesi regolati per ridurre l’errore. Le reti moderne usano miliardi di unità di questo tipo e algoritmi di apprendimento diversi (la retropropagazione dell’errore), e non usano né spike né dendriti.

## Bibliografia

- Rall W (1964). Theoretical significance of dendritic trees for neuronal input-output relations. In: Reiss RF (ed.), *Neural Theory and Modeling*. Stanford University Press.
- Tsodyks MV, Markram H (1997). The neural code between neocortical pyramidal neurons depends on neurotransmitter release probability. *PNAS* 94: 719–723.
- Branco T, Clark BA, Häusser M (2010). Dendritic discrimination of temporal input sequences in cortical neurons. *Science* 329: 1671–1675.
- Gütig R, Sompolinsky H (2006). The tempotron: a neuron that learns spike timing-based decisions. *Nature Neuroscience* 9: 420–428.
- Rosenblatt F (1958). The perceptron: a probabilistic model for information storage and organization in the brain. *Psychological Review* 65: 386–408.
