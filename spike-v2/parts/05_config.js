/* =====================================================================================================
   SPIKE! VECTOR  -  CONFIGURATION
   =====================================================================================================
   This is the ONLY part of the file you need to edit to adapt the game. Open index.html in a text editor,
   change values below, save, reload the page in the browser. No programming needed.
   Rules: keep the commas, keep the quotes ' ' around text, do not delete the { } [ ] brackets.
   If something is wrong the game prints a warning in the browser console (F12) and uses the default.

   Contents (in this order):
     1. language     default language (Italian / English)
     2. buttons      the synapse buttons (keys, colours, names), START key(s), gamepad
     3. levels       which levels are played, their durations, goals and neuron parameters
     4. serial       USB serial link to a microcontroller (button input + lamp output)
     5. music        music on/off, volume, which tune plays where
     6. strings      ALL on-screen texts, Italian and English side by side
     7. display      glow, afterglow, anatomy labels, CRT vignette

   Italiano: questo blocco e' l'unica parte da modificare. Salva il file e ricarica la pagina.
   ===================================================================================================== */
const CONFIG = {

  /* ---------------------------------------------------------------------------------------------
     1. LANGUAGE / LINGUA
     'it' = Italiano, 'en' = English. The player can still switch in the hidden settings screen
     (hold START + the last button for 3 s, or press F1). That choice is remembered in the browser,
     but ONLY as long as this default stays the same: if you edit the default here, your edit wins.
     To ignore everything saved in the browser (language, volume, rebound keys...), set
     ignoreSavedSettings to true. To clear what is saved: browser menu > clear site data for this page.
     --------------------------------------------------------------------------------------------- */
  language: 'it',
  ignoreSavedSettings: false,

  /* ---------------------------------------------------------------------------------------------
     2. BUTTONS / PULSANTI
     One entry per synapse button, between 2 and 6 entries (more than 6 is not supported).
       key    : keyboard key as the browser names it ('KeyZ', 'KeyX', 'Digit1', 'Numpad1', 'ArrowUp'...).
                A microcontroller acting as a USB keyboard just sends these keys.
       label  : 1-3 characters shown on the on-screen button badges (normally the key letter).
       color  : hex colour of the physical button (and of its synapse on the neuron).
       name   : colour name shown in the how-to screen, Italian and English.
     Level 1 and the final Tempotron work with 2-6 buttons (the finale adds synapse sites automatically).
     Levels 2, 3 and the boss are designed for exactly 4 synapses: they use the FIRST FOUR buttons,
     and they are SKIPPED if fewer than 4 buttons are configured.
     To add a 5th / 6th button remove the // in front of the two example lines below (and add the
     matching letters to serial.inputChars if you use the serial link).
     --------------------------------------------------------------------------------------------- */
  buttons: [
    { key: 'KeyZ', label: 'Z', color: '#3d8bff', name: { it: 'BLU',    en: 'BLUE'   } },
    { key: 'KeyX', label: 'X', color: '#ffe03d', name: { it: 'GIALLO', en: 'YELLOW' } },
    { key: 'KeyC', label: 'C', color: '#ff3d4f', name: { it: 'ROSSO',  en: 'RED'    } },
    { key: 'KeyV', label: 'V', color: '#3dff7a', name: { it: 'VERDE',  en: 'GREEN'  } },
    // { key: 'KeyN', label: 'N', color: '#ffffff', name: { it: 'BIANCO',  en: 'WHITE'  } },
    // { key: 'KeyM', label: 'M', color: '#ff9a3d', name: { it: 'ARANCIO', en: 'ORANGE' } },
  ],
  /* START / confirm button: any of these keys works. startColor = colour of the START button badge. */
  startKeys: ['KeyB', 'Space', 'Enter'],
  startColor: '#ffffff',
  /* Gamepad (browser Gamepad API, e.g. a USB arcade encoder in gamepad mode):
     buttons[i] = gamepad button number for synapse button i;  start = gamepad button numbers for START. */
  gamepad: { buttons: [0, 1, 2, 3], start: [9, 8] },

  /* ---------------------------------------------------------------------------------------------
     TIMING / TEMPI  (multipliers: 1 = the original fast arcade pace)
       levelLength : multiplies every level's duration (seconds below)          - durata dei livelli
       goals       : multiplies every spike goal (so longer levels stay challenging) - obiettivi
       reading     : multiplies how long text, teaching and result screens stay up - tempo di lettura
       waitForButton : true = instruction and explanation screens stay up until the player presses
                       any button (false = they disappear by themselves after the reading time)
       idleReturn    : seconds without any button press after which the game goes back to the title
                       screen (so the cabinet never stays stuck on a screen when visitors walk away)
       levelMenu     : true = after the title screen the player chooses which level to play
                       (all levels in a row, or a single level)
     START always skips a text screen once it has been up for about a second.
     --------------------------------------------------------------------------------------------- */
  timing: { levelLength: 2, goals: 1.5, reading: 2, waitForButton: true, idleReturn: 120, levelMenu: true },

  /* ---------------------------------------------------------------------------------------------
     3. LEVELS / LIVELLI
     enabled : false = the level is skipped.  Times are in seconds.
     goal    : [easy, normal, hard] = number of spikes to reach (difficulty is set in the settings screen).
     Neuron parameters (safe to tweak; defaults = the tested game):
       weight(s) : EPSP peak in mV per synapse (threshold is 20 mV above rest, so 8 mV needs ~3 summed EPSPs)
       tauM      : membrane time constant in ms (the game runs ~20x slower than a real cell, so 400 ms)
       tauS      : synaptic current decay (ms)
       U         : fraction of synaptic resources used per press (depression: bigger = tires faster)
       tauRec    : recovery time of the resources (ms)
     --------------------------------------------------------------------------------------------- */
  levels: {
    /* Level 1 - temporal summation (one proximal synapse per button). Stage A, then stage B with a leakier membrane.
       backgroundLeaky : size (mV) of the tiny random background synaptic events added in stage B, so that the
                         trace of V jiggles slightly (about 60 excitatory + 60 inhibitory events per second); 0 = off */
    level1: { enabled: true, seconds: 30, secondsLeaky: 15, goal: [4, 5, 7], goalLeaky: 3,
              weight: 8, tauM: 400, tauMLeaky: 200, tauS: 100, U: 0.2, tauRec: 1000,
              backgroundLeaky: 0.15 },
    /* Level 2 - spatial summation (4 synapses on different branches; needs >= 4 buttons) */
    level2: { enabled: true, seconds: 45, goal: [5, 6, 8],
              weights: [9.6, 8.4, 10.8, 9.0], tauM: 400, tauS: 100, U: 0.5, tauRec: 1500 },
    /* Level 3 - sequence and direction (needs >= 4 buttons). Four synapses on ONE dendrite; the right order fires the cell.
       moves            : how many times, during the level, the synapses jump to another dendrite (with a new button order)
       moveBonusSeconds : seconds added to the clock at every move */
    level3: { enabled: true, seconds: 60, goal: [4, 5, 6], moves: 2, moveBonusSeconds: 20,
              weights: [7, 6.5, 6, 5.5], tauM: 400, U: 0.3, tauRec: 800 },
    /* Boss - excitation versus inhibition (needs >= 4 buttons). The weights are given to the synapses in a random
       order at the start (they do not change). An inhibitory interneuron fires bursts at random moments.
       inhibition    : strength of each IPSP [easy, normal, hard]
       burst         : IPSPs per burst of the interneuron [easy, normal, hard]
       inhibitionTau : how long (ms) the inhibition lasts (decay time constant) */
    boss:   { enabled: true, seconds: 45, goal: [6, 8, 10],
              weights: [4, 6, 9, 13], inhibition: [0.9, 1.2, 1.5], burst: [3, 4, 5], inhibitionTau: 300, tauM: 400, tauS: 100, U: 0.5, tauRec: 1500 },
    /* Finale - Tempotron learning (works with 2-6 buttons; afferents = buttons x delays).
       delays      : the dendritic delays (ms) of the contacts of each button (2 to 4 values, first = 0)
       maxAttempts : training attempts before the game says "good enough" and moves on
       lambda      : learning rate (bigger = learns in fewer attempts)
       streak      : consecutive firings of the player's rhythm needed to finish the first phase
       window      : length of one trial in ms (time the player has to tap the rhythm; was 3000)
       background  : strength of the irregular background activity that must leave the cell silent,
                     as a multiple of the player's own tapping rate (1.0 = same rate; lower = gentler)
       scrambled   : true = also use the player's own taps reversed or moved to other buttons as
                     'must stay silent' patterns (much harder, the learned rhythm becomes less reliable)
       marginFire  : the rhythm keeps being reinforced until V peaks at this multiple of the threshold
                     (1.0 = stop as soon as it fires; higher = a more robust memory)
       marginSilent: background activity is pushed down when V gets above this fraction of the threshold
       rehearse    : true = after each false alarm the player's rhythm is replayed silently and
                     reinforced, so that silencing the background does not erase the memory */
    finale: { enabled: true, delays: [0, 150, 300], maxAttempts: 25, lambda: 0.14, streak: 3,
              window: 5000, background: [0.5, 0.6, 0.4], scrambled: false,
              marginFire: 1.3, marginSilent: 0.9, rehearse: true },
  },

  /* ---------------------------------------------------------------------------------------------
     4. SERIAL / SERIALE  (Chrome or Edge only; the page must be opened from a file or https)
     A microcontroller (Raspberry Pi Pico, Arduino, ESP32) can be connected by USB and talk to the page
     through Web Serial. Connect it from the hidden settings screen (item "COLLEGA LUCI / SERIALE");
     with autoReconnect the page reconnects by itself to a port that was already allowed.
       enabled     : false = no serial code at all
       baudRate    : must match the firmware (115200 is the default everywhere)
       lights      : true = the game sends lamp commands (below) to the board
       inputChars  : for boards that cannot act as a USB keyboard: one character per button in the
                     order of the buttons above, then the START character LAST. An UPPERCASE
                     character received = button pressed, the lowercase one = released.
                     (If you use a board that is a USB keyboard do NOT also echo presses here.)
     Lamp commands sent by the game, one ASCII line each (end of line = \n):
        A        attract-mode chase animation
        O        game mode: lamps follow the presses, mask only
        F        spike flash (all lamps for ~120 ms)
        B        blink all lamps 3 times (boss warning, access granted)
        W        inward wave from the first to the 4th button (Level 3)
        M<hex>   steady mask, hex number, bit 0 = button 1, bit 1 = button 2 ... bit (N-1) = button N,
                 bit N = START.  Example with 4 buttons: M5 = buttons 1 and 3, M10 = START only.
     --------------------------------------------------------------------------------------------- */
  serial: {
    enabled: true,
    baudRate: 115200,
    autoReconnect: true,
    lights: true,
    inputChars: { press: 'ZXCVB', release: 'zxcvb' },
  },

  /* ---------------------------------------------------------------------------------------------
     5. MUSIC / MUSICA
       enabled : false = silence (sound effects stay)
       volume  : 0 to 1, loudness of the music relative to the effects
       soundtrack : which set of tunes plays: 'classic' (the first set, famous melodies), 'epic'
                    (more dramatic, written for this game) or 'ambient' (calm background, written for this game).
                    Visitors can change it in the level menu (S3 / S4); the settings (F1) have it too.
       tracks        : the 'classic' set - which tune plays on which screen
       tracksEpic    : the 'epic' set     tracksAmbient : the 'ambient' set
       Available tune ids:
          'korobeiniki'  Korobeiniki, Russian folk song (19th c.)             A minor, cheerful
          'mountainking' Grieg, In the Hall of the Mountain King (1875)       B minor, accelerating
          'cancan'       Offenbach, Galop infernal (1858)                     fast galop
          'toccata'      Bach, Toccata in D minor BWV 565 (opening)           dramatic
          'original1' ... 'original6'  tunes written for this game
          'ep_title' 'ep_pulse' 'ep_climb' 'ep_circuit' 'ep_boss' 'ep_finale' 'ep_end'   epic set, written for this game
          'am_drift' 'am_glow' 'am_deep' 'am_dawn'                                          ambient set, written for this game
          'none'         no music on that screen
       attract = title, how-to, high-score entry;  level1, level2, level3, boss, finale = those levels;
       gameover = game-over screen (starts after the jingle).
       The classic melodies are public domain, with new arrangements; all other tunes are original.
     --------------------------------------------------------------------------------------------- */
  music: {
    enabled: true,
    volume: 0.6,
    soundtrack: 'epic',
    tracks: { attract: 'korobeiniki', level1: 'original1', level2: 'mountainking', level3: 'original2', boss: 'toccata', finale: 'cancan', gameover: 'original3' },
    tracksEpic: { attract: 'ep_title', level1: 'ep_pulse', level2: 'ep_climb', level3: 'ep_circuit', boss: 'ep_boss', finale: 'ep_finale', gameover: 'ep_end' },
    tracksAmbient: { attract: 'am_drift', level1: 'am_glow', level2: 'am_deep', level3: 'am_glow', boss: 'am_deep', finale: 'am_dawn', gameover: 'am_drift' },
  },

  /* ---------------------------------------------------------------------------------------------
     6. STRINGS / TESTI
     Every text on screen. Each entry: key: { it: 'testo italiano', en: 'English text' }.
     Edit only the text between the quotes. Do NOT rename the keys on the left.
     Special marks inside a text:  {0} {1} ... = numbers/words inserted by the game;  | = line break.
     Texts are drawn in UPPER CASE with the built-in vector font. It has A-Z, 0-9, accented capitals
     (A' E' I' O' U') and . , ! ? : ; - + / % ' ( ) " = * < > _ # & ° and the Greek letters
     tau, theta, delta, sigma, mu.  A character the font lacks is drawn as "?" (the self-test lists them).
     To type Greek letters use the codes: \u03c4 = tau, \u03b8 = theta, \u00b5 = micro, \u03a3 = sigma.
     --------------------------------------------------------------------------------------------- */
  strings: {
    /* ---- GENERAL: words used on many screens / PAROLE COMUNI ---- */
    level: { it: 'LIVELLO',
           en: 'LEVEL' },
    done: { it: 'COMPLETATO',
          en: 'COMPLETE' },
    ready: { it: 'PRONTI?',
           en: 'READY?' },
    go: { it: 'VIA!',
        en: 'GO!' },
    hurry: { it: 'SBRIGATI!',
           en: 'HURRY UP!' },
    score: { it: 'PUNTI',
           en: 'SCORE' },
    hi: { it: 'RECORD',
        en: 'HI' },
    timeup: { it: 'TEMPO SCADUTO',
            en: 'TIME UP' },
    demo: { it: 'DEMO',
          en: 'DEMO' },
    goal: { it: 'OBIETTIVO',
          en: 'GOAL' },
    pressstart: { it: 'PREMI START',
                en: 'PRESS START' },
    now: { it: 'ORA',
         en: 'NOW' },
    rest: { it: 'RIPOSO',
          en: 'REST' },
    pia: { it: 'PIA MADRE',
         en: 'PIA' },
    scope_title: { it: 'V(T)  POT. DI MEMBRANA',
                 en: 'V(T)  MEMBRANE POTENTIAL' },
    keys_hint: { it: '= SINAPSI',
               en: '= SYNAPSES' },
    strip_r: { it: 'RISORSE SINAPTICHE',
             en: 'SYNAPTIC RESOURCES' },
    strip_s: { it: 'CORRENTE SINAPTICA s',
             en: 'SYNAPTIC CURRENT s' },
    strip_tog: { it: 'START = CAMBIA GRAFICO',
               en: 'START = SWITCH GRAPH' },
    basal: { it: 'BASALE',
           en: 'BASAL' },
    oblique: { it: 'OBLIQUO',
             en: 'OBLIQUE' },
    syn_one: { it: 'S1-S{0} > 1 SINAPSI',
             en: 'S1-S{0} > 1 SYNAPSE' },
    key_space: { it: 'SPAZIO',
               en: 'SPACE' },
    key_enter: { it: 'INVIO',
               en: 'ENTER' },
    music_card: { it: 'MUSICA: {0}',
                en: 'MUSIC: {0}' },

    /* ---- NEURON ANATOMY LABELS / ETICHETTE ANATOMICHE ---- */
    a_tuft: { it: 'CIUFFO APICALE',
            en: 'APICAL TUFT' },
    a_trunk: { it: 'TRONCO APICALE',
             en: 'APICAL TRUNK' },
    a_obl: { it: 'OBLIQUI',
           en: 'OBLIQUES' },
    a_basal: { it: 'DENDRITI BASALI',
             en: 'BASAL DENDRITES' },
    a_ais: { it: 'SEGMENTO INIZIALE',
           en: 'INITIAL SEGMENT' },
    a_axon: { it: 'ASSONE',
            en: 'AXON' },
    a_soma: { it: 'SOMA',
            en: 'SOMA' },
    basket: { it: 'INTERNEURONE A CESTO',
            en: 'BASKET CELL' },

    /* ---- LEVEL NAMES / NOMI DEI LIVELLI ---- */
    l1name: { it: 'SOMMAZIONE TEMPORALE',
            en: 'TEMPORAL SUMMATION' },
    l2name: { it: 'SOMMAZIONE SPAZIALE',
            en: 'SPATIAL SUMMATION' },
    l3name: { it: 'SEQUENZA E DIREZIONE',
            en: 'SEQUENCE AND DIRECTION' },
    bossname: { it: 'EQUILIBRIO',
              en: 'BALANCE' },
    l5name: { it: 'APPRENDIMENTO',
            en: 'LEARNING' },

    /* ---- LEVEL 1: temporal summation / sommazione temporale ---- */
    l1_goal: { it: 'SPINGI V ALLA SOGLIA PER {0} VOLTE IN {1} SECONDI.',
             en: 'BRING V TO THRESHOLD {0} TIMES IN {1} SECONDS.' },
    l1_goalB: { it: 'MEMBRANA PIÙ PERMEABILE. SPINGI V ALLA SOGLIA PER {0} VOLTE.',
              en: 'LEAKIER MEMBRANE. BRING V TO THRESHOLD {0} TIMES.' },
    l1_sub: { it: 'Ogni pulsante attiva una sinapsi diversa. Dopo ogni ingresso sinaptico, V torna verso il valore di riposo. Gli ingressi si sommano solo se sono vicini nel tempo. Se attivi troppo in fretta la stessa sinapsi, si affatica e gli ingressi diventano più deboli.',
            en: 'Every button activates a different synapse. After each synaptic input, V returns towards rest. Inputs add up only if they are close in time. Activate the same synapse too fast and it tires: its inputs get weaker.' },
    l1_hint: { it: 'PREMI IN FRETTA, POI ASPETTA: GLI INPUT SI SOMMANO SE SONO VICINI NEL TEMPO.',
             en: 'PRESS FAST, THEN WAIT: INPUTS ADD UP ONLY IF THEY ARE CLOSE IN TIME.' },
    l1_hintB: { it: 'LA MEMBRANA SI SCARICA PIÙ RAPIDAMENTE: PREMI ANCORA PIÙ IN FRETTA.',
              en: 'THE MEMBRANE DISCHARGES FASTER: PRESS EVEN FASTER.' },
    l1_e: { it: 'DECADIMENTO ESPONENZIALE',
          en: 'EXPONENTIAL DECAY' },
    leakyTag: { it: 'MEMBRANA PIÙ PERMEABILE',
              en: 'LEAKIER MEMBRANE' },
    leaky: { it: 'MEMBRANA PIÙ PERMEABILE!',
           en: 'LEAKIER MEMBRANE!' },
    stageclear: { it: 'FASE COMPLETATA',
                en: 'STAGE CLEAR' },
    levelclear: { it: 'LIVELLO SUPERATO',
                en: 'LEVEL CLEAR' },
    timebonus: { it: 'BONUS TEMPO',
               en: 'TIME BONUS' },
    nicerhythm: { it: 'BEL RITMO',
                en: 'NICE RHYTHM' },

    /* ---- LEVEL 2: spatial summation / sommazione spaziale ---- */
    l2_goal: { it: 'FAI SCARICARE LA CELLULA {0} VOLTE. NESSUNA SINAPSI DA SOLA BASTA.',
             en: 'FIRE THE CELL {0} TIMES. NO SINGLE SYNAPSE IS ENOUGH.' },
    l2_sub: { it: 'Quattro sinapsi su rami diversi della cellula. Ognuna, da sola, resta sotto soglia anche se la martelli di colpi: si affatica. Scopri tu come far sommare gli ingressi.',
            en: 'Four synapses on different branches of the cell. Each one alone stays below threshold even if you hammer it: it tires. Find out how to make the inputs add up.' },
    l2_hint: { it: 'SUGGERIMENTO: GLI INGRESSI CHE ARRIVANO INSIEME SI SOMMANO. PROVA A USARE PIÙ SINAPSI CONTEMPORANEAMENTE.',
             en: 'HINT: INPUTS ARRIVING TOGETHER ADD UP. TRY SEVERAL SYNAPSES AT THE SAME TIME.' },
    l2_bonus: { it: 'BONUS: FAI SCARICARE LA CELLULA USANDO SOLO 3 SINAPSI.',
              en: 'BONUS: FIRE THE CELL USING ONLY 3 SYNAPSES.' },
    l2_min: { it: 'MINIMO!',
            en: 'MINIMAL!' },
    syn_used: { it: 'SINAPSI USATE: {0}',
              en: 'SYNAPSES USED: {0}' },

    /* ---- LEVEL 3: sequence and direction / sequenza e direzione ---- */
    l3_goal: { it: 'TROVA L\'ORDINE GIUSTO E FAI SCARICARE LA CELLULA {0} VOLTE.',
             en: 'FIND THE RIGHT ORDER AND FIRE THE CELL {0} TIMES.' },
    l3_sub: { it: 'Quattro sinapsi sullo stesso ramo, a distanze diverse dal soma. Il ritardo dipende dal percorso: guarda V. Ogni tanto le sinapsi si spostano su un altro dendrite.',
            en: 'Four synapses on the same branch, at different distances from the soma. The delay depends on the path: watch V. Now and then the synapses move to another dendrite.' },
    l3_moved: { it: 'LE SINAPSI SI SONO SPOSTATE!',
              en: 'THE SYNAPSES HAVE MOVED!' },
    thr_lab: { it: 'SOGLIA PER UNO SPIKE',
             en: 'SPIKE THRESHOLD' },
    l3_hint0: { it: 'PROVA ORDINI DIVERSI E GUARDA COME CAMBIA V.',
              en: 'TRY DIFFERENT ORDERS AND WATCH HOW V CHANGES.' },
    l3_hint1: { it: 'L\'ORDINE CONTA: GLI INGRESSI LONTANI ARRIVANO PIÙ TARDI.',
              en: 'ORDER MATTERS: DISTAL INPUTS ARRIVE LATER.' },
    l3_hint2: { it: 'PROVA DALLA SINAPSI PIÙ LONTANA ALLA PIÙ VICINA, POI AL CONTRARIO.',
              en: 'TRY FROM THE FARTHEST SYNAPSE TO THE NEAREST, THEN THE REVERSE.' },

    /* ---- BOSS: balance / equilibrio ---- */
    l4_goal: { it: 'FAI SCARICARE LA CELLULA {0} VOLTE.',
             en: 'FIRE THE CELL {0} TIMES.' },
    l4_sub: { it: 'Le sinapsi hanno forze diverse: scopri le più forti guardando V. Un interneurone inibitorio, in momenti a caso, frena la cellula con raffiche di IPSP: mentre agisce è difficile farla scaricare.',
            en: 'The synapses have different strengths: find the strongest by watching V. At random moments an inhibitory interneuron brakes the cell with bursts of IPSPs: while it acts, firing the cell is hard.' },
    l4_hint0: { it: 'LE AMPIEZZE DEGLI EPSP (+MV) SVELANO I PESI. GLI IPSP SONO IN MAGENTA.',
              en: 'EPSP AMPLITUDES (+MV) REVEAL THE WEIGHTS. IPSPS ARE MAGENTA.' },
    l4_hint: { it: 'USA LE SINAPSI PIÙ FORTI: GUARDA QUALE DÀ L\'EPSP PIÙ GRANDE.',
             en: 'USE THE STRONGEST SYNAPSES: SEE WHICH GIVES THE BIGGEST EPSP.' },
    l4_won: { it: 'EQUILIBRIO TROVATO',
            en: 'BALANCE FOUND' },

    /* ---- INTERMISSION screens / schermate tra i livelli ---- */
    inter0: { it: 'UN NEURONE SOMMA GLI INGRESSI NEL TEMPO, MA LA MEMBRANA SI SCARICA RAPIDAMENTE: DOPO UN INPUT, V TORNA AL RIPOSO.',
            en: 'A NEURON ADDS INPUTS OVER TIME, BUT THE MEMBRANE DISCHARGES QUICKLY: AFTER AN INPUT, V RETURNS TO REST.' },
    inter1: { it: 'PIÙ SINAPSI ATTIVE INSIEME SI SOMMANO NELLO SPAZIO. UNA SOLA, ATTIVATA TROPPO IN FRETTA, SI AFFATICA. ESAURISCE LE SCORTE DI MOLECOLE.',
            en: 'SEVERAL SYNAPSES ACTIVE TOGETHER ADD UP IN SPACE. ONE SYNAPSE, ACTIVATED TOO FAST, TIRES. IT RUNS OUT OF ITS STOCK OF MOLECULES.' },
    inter2: { it: 'DOVE SI TROVA LA SINAPSI È IMPORTANTE. SULLO STESSO RAMO CONTA ANCHE L\'ORDINE: È COSÌ CHE I NEURONI FANNO I CALCOLI.',
            en: 'WHERE A SYNAPSE SITS MATTERS. ON THE SAME BRANCH THE ORDER MATTERS TOO: THIS IS HOW NEURONS COMPUTE.' },
    inter3: { it: 'ECCITAZIONE E INIBIZIONE SI BILANCIANO: LA CELLULA SCARICA SOLO SE LA SOMMA PESATA SUPERA LA SOGLIA.',
            en: 'EXCITATION AND INHIBITION BALANCE: THE CELL FIRES ONLY IF THE WEIGHTED SUM EXCEEDS THE THRESHOLD.' },
    il0a: { it: 'INPUT VICINI NEL TEMPO: SI SOMMANO',
          en: 'INPUTS CLOSE IN TIME: THEY ADD UP' },
    il0b: { it: 'INPUT LONTANI NEL TEMPO: SI DISPERDONO',
          en: 'INPUTS FAR APART IN TIME: THEY LEAK AWAY' },
    il2a: { it: 'DISTALE > PROSSIMALE: ARRIVANO INSIEME',
          en: 'DISTAL > PROXIMAL: THEY ARRIVE TOGETHER' },

    /* ---- FINALE: Tempotron learning / apprendimento ---- */
    fin_intro: { it: 'BATTI UN TUO RITMO CON I PULSANTI. SE LA CELLULA NON SCARICA, LE SINAPSI CHE HAI USATO SI RAFFORZANO. RIPETI LO STESSO RITMO FINCHÉ LA CELLULA NON IMPARA A SCARICARE.',
               en: 'TAP A RHYTHM OF YOUR OWN ON THE BUTTONS. IF THE CELL DOES NOT FIRE, THE SYNAPSES YOU USED GET STRONGER. REPEAT THE SAME RHYTHM UNTIL THE CELL LEARNS TO FIRE.' },
    fin_intro2: { it: 'POI LA CELLULA IMPARA A IGNORARE L\'ATTIVITÀ DI FONDO.',
                en: 'THEN THE CELL LEARNS TO IGNORE THE BACKGROUND ACTIVITY.' },
    fin_press: { it: 'PREMI UN PULSANTE PER INIZIARE',
               en: 'PRESS A BUTTON TO BEGIN' },
    fin_tap1: { it: 'BATTI IL TUO RITMO',
              en: 'TAP YOUR RHYTHM' },
    fin_tapn: { it: 'RIBATTI LO STESSO RITMO  (TENTATIVO {0})',
              en: 'TAP THE SAME RHYTHM AGAIN  (ATTEMPT {0})' },
    fin_taphint: { it: '6-12 COLPI IN 5 SECONDI. IL CRONOMETRO PARTE DAL PRIMO COLPO.',
                 en: '6-12 TAPS IN 5 SECONDS. THE FIRST TAP STARTS THE CLOCK.' },
    fin_few: { it: 'TROPPO POCHI COLPI. RIPROVA.',
             en: 'TOO FEW TAPS. TRY AGAIN.' },
    fin_fires: { it: 'LA CELLULA SCARICA! ({0} DI FILA)',
               en: 'THE CELL FIRES! ({0} IN A ROW)' },
    fin_learned: { it: 'HA IMPARATO: SCARICA CON IL TUO RITMO!',
                 en: 'LEARNED: IT FIRES FOR YOUR RHYTHM!' },
    fin_silent: { it: 'NIENTE SPIKE: LE SINAPSI SI RAFFORZANO.',
                en: 'NO SPIKE: THE SYNAPSES GET STRONGER.' },
    fin_p1done: { it: 'LA CELLULA RICONOSCE IL TUO RITMO',
                en: 'THE CELL RECOGNISES YOUR RHYTHM' },
    fin_p1giveup: { it: 'ABBASTANZA BENE: PASSIAMO AVANTI',
                  en: 'GOOD ENOUGH: ON TO THE NEXT STEP' },
    fin_p2intro: { it: 'ORA ARRIVA ATTIVITÀ DI FONDO, IRREGOLARE. LA CELLULA DEVE RESTARE IN SILENZIO: SE SCARICA, LE SINAPSI SI INDEBOLISCONO.',
                 en: 'NOW IRREGULAR BACKGROUND ACTIVITY ARRIVES. THE CELL MUST STAY SILENT: IF IT FIRES, THE SYNAPSES GET WEAKER.' },
    fin_others: { it: 'ATTIVITÀ DI FONDO: LA CELLULA DEVE TACERE',
                en: 'BACKGROUND ACTIVITY: THE CELL MUST STAY SILENT' },
    fin_silentn: { it: 'IN SILENZIO {0}/{1}',
                 en: 'SILENT {0}/{1}' },
    fin_false: { it: 'HA SCARICATO: LE SINAPSI SI INDEBOLISCONO',
               en: 'IT FIRED: THE SYNAPSES GET WEAKER' },
    fin_quiet: { it: 'GIUSTO: RESTA IN SILENZIO',
               en: 'CORRECT: IT STAYS SILENT' },
    fin_p2done: { it: 'LA CELLULA IGNORA IL FONDO',
                en: 'THE CELL IGNORES THE BACKGROUND' },
    fin_p3intro: { it: 'ORA LA PROVA FINALE: BATTI DI NUOVO IL TUO RITMO.',
                 en: 'NOW THE FINAL TEST: TAP YOUR RHYTHM AGAIN.' },
    fin_test1: { it: 'BATTI DI NUOVO IL TUO RITMO',
               en: 'TAP YOUR RHYTHM AGAIN' },
    granted: { it: 'RITMO RICONOSCIUTO!',
             en: 'RHYTHM RECOGNISED!' },
    almost: { it: 'QUASI!',
            en: 'ALMOST!' },
    fin_again: { it: 'ANCORA UN GIRO: LA CELLULA SI CORREGGE',
               en: 'ONE MORE ROUND: THE CELL CORRECTS ITSELF' },
    fin_done: { it: 'ALLENAMENTO COMPLETATO',
              en: 'TRAINING COMPLETE' },
    fin_eq: { it: 'INGRESSI X PESI = SOMMA.  SOMMA > SOGLIA = SPIKE.',
            en: 'INPUTS X WEIGHTS = SUM.  SUM > THRESHOLD = SPIKE.' },
    fin_closing: { it: 'LA CELLULA HA IMPARATO IL TUO RITMO CAMBIANDO LA FORZA DELLE SINAPSI. ANCHE LE RETI NEURALI ARTIFICIALI IMPARANO COSÌ.',
                 en: 'THE CELL LEARNED YOUR RHYTHM BY CHANGING THE STRENGTH OF ITS SYNAPSES. ARTIFICIAL NEURAL NETWORKS LEARN THIS WAY TOO.' },
    fin_stats: { it: 'TENTATIVI: {0}  ·  PRIMO SPIKE AL TENTATIVO {1}',
               en: 'ATTEMPTS: {0}  ·  FIRST SPIKE AT ATTEMPT {1}' },
    fin_scope_idle: { it: 'BATTI UN RITMO',
                    en: 'TAP A RHYTHM' },
    curve: { it: 'PICCO DI V PER TENTATIVO',
           en: 'PEAK V PER ATTEMPT' },
    trial: { it: 'TENTATIVO',
           en: 'ATTEMPT' },
    peak: { it: 'PICCO',
          en: 'PEAK' },
    wmat: { it: 'FORZA DELLE SINAPSI',
          en: 'SYNAPTIC STRENGTHS' },
    ghost: { it: 'RITMO DI RIFERIMENTO',
           en: 'REFERENCE RHYTHM' },
    cat_rev: { it: 'I TUOI COLPI AL CONTRARIO',
             en: 'YOUR TAPS REVERSED' },
    cat_bg: { it: 'ATTIVITÀ SINAPTICA DI FONDO',
            en: 'BACKGROUND SYNAPTIC ACTIVITY' },
    cat_bghi: { it: 'FONDO PIÙ INTENSO',
              en: 'STRONGER BACKGROUND' },
    cat_shuf: { it: 'I TUOI COLPI SU ALTRE SINAPSI',
              en: 'YOUR TAPS ON OTHER SYNAPSES' },
    cat_rand: { it: 'RITMO CASUALE',
              en: 'RANDOM RHYTHM' },
    cat_prev: { it: 'UN ALTRO GIOCATORE',
              en: 'ANOTHER PLAYER' },

    /* ---- ATTRACT and HOW-TO screens / schermata iniziale e istruzioni ---- */
    subtitle: { it: 'IL GIOCO DEL NEURONE',
              en: 'THE NEURON GAME' },
    subtitle2: { it: 'DELLA CORTECCIA CEREBRALE',
               en: 'OF THE CEREBRAL CORTEX' },
    hiscores: { it: 'CLASSIFICA',
              en: 'HIGH SCORES' },
    how_title: { it: 'COME SI GIOCA',
               en: 'HOW TO PLAY' },
    how_start: { it: '{0} = START',
               en: '{0} = START' },
    how_text: { it: 'OGNI PULSANTE È UNA SINAPSI SULLA CELLULA. PREMILO PER INVIARE UN SEGNALE. ATTENZIONE: IL SEGNALE ARRIVA AL CORPO DELLA CELLULA CON UN RITARDO CHE DIPENDE DALLA DISTANZA DELLA SINAPSI.',
              en: 'EACH BUTTON IS A SYNAPSE ON THE CELL. PRESS IT TO SEND A SIGNAL. CAREFUL: THE SIGNAL REACHES THE CELL BODY WITH A DELAY THAT DEPENDS ON HOW FAR AWAY THE SYNAPSE IS.' },
    how_look: { it: 'GUARDA IL POTENZIALE DI MEMBRANA',
              en: 'WATCH THE MEMBRANE POTENTIAL' },
    lg_v: { it: 'V: POTENZIALE DI MEMBRANA',
          en: 'V: MEMBRANE POTENTIAL' },
    lg_thr: { it: 'SOGLIA',
            en: 'THRESHOLD' },
    lg_spike: { it: 'SPIKE',
              en: 'SPIKE' },
    lg_syn: { it: 'SINAPSI (COLORE = PULSANTE)',
            en: 'SYNAPSE (COLOUR = BUTTON)' },
    how_goal: { it: 'TIENI D\'OCCHIO IL POTENZIALE ELETTRICO V: SPINGILO ALLA SOGLIA NEL MODO GIUSTO. COME? SCOPRILO TU, ATTIVANDO LE SINAPSI.',
              en: 'KEEP AN EYE ON THE ELECTRICAL POTENTIAL V: PUSH IT TO THRESHOLD THE RIGHT WAY. HOW? FIND OUT YOURSELF, BY ACTIVATING THE SYNAPSES.' },
    how_go: { it: 'PREMI START PER INIZIARE',
            en: 'PRESS START TO BEGIN' },
    cont: { it: 'PREMI UN PULSANTE PER CONTINUARE',
          en: 'PRESS ANY BUTTON TO CONTINUE' },

    /* ---- LEVEL MENU / scelta del livello ---- */
    menu_title: { it: 'SCEGLI IL LIVELLO',
                en: 'CHOOSE A LEVEL' },
    menu_all: { it: 'TUTTI I LIVELLI, IN ORDINE',
              en: 'ALL LEVELS, IN ORDER' },
    menu_hint: { it: 'S1 / S2 = SU / GIÙ      START = GIOCA',
               en: 'S1 / S2 = UP / DOWN      START = PLAY' },

    /* ---- GAME OVER and initials / fine partita e iniziali ---- */
    gameover: { it: 'GAME OVER',
              en: 'GAME OVER' },
    finalscore: { it: 'PUNTEGGIO FINALE',
                en: 'FINAL SCORE' },
    newrecord: { it: 'NUOVO RECORD!',
               en: 'NEW HIGH SCORE!' },
    rank: { it: 'POSIZIONE',
          en: 'RANK' },
    tryagain: { it: 'RIPROVA!',
              en: 'TRY AGAIN!' },
    thanks: { it: 'GRAZIE PER AVER GIOCATO',
            en: 'THANKS FOR PLAYING' },
    entername: { it: 'SCRIVI LE TUE INIZIALI',
               en: 'ENTER YOUR INITIALS' },
    prevl: { it: 'LETTERA -',
           en: 'LETTER -' },
    nextl: { it: 'LETTERA +',
           en: 'LETTER +' },
    nextpos: { it: 'AVANTI',
             en: 'NEXT' },
    init_ok: { it: 'START = CONFERMA',
             en: 'START = CONFIRM' },
    continue: { it: 'CONTINUI?',
              en: 'CONTINUE?' },

    /* ---- SETTINGS screen (hold START + last button 3 s, or F1) / impostazioni ---- */
    set_title: { it: 'IMPOSTAZIONI',
               en: 'SETTINGS' },
    set_lang: { it: 'LINGUA',
              en: 'LANGUAGE' },
    set_diff: { it: 'DIFFICOLTÀ',
              en: 'DIFFICULTY' },
    easy: { it: 'FACILE',
          en: 'EASY' },
    normal: { it: 'NORMALE',
            en: 'NORMAL' },
    hard: { it: 'DIFFICILE',
          en: 'HARD' },
    set_vol: { it: 'VOLUME',
             en: 'VOLUME' },
    set_music: { it: 'MUSICA',
               en: 'MUSIC' },
    set_crt: { it: 'EFFETTO CRT',
             en: 'CRT EFFECT' },
    set_glow: { it: 'BAGLIORE',
              en: 'GLOW' },
    set_sec: { it: 'TRACCE SECONDARIE',
             en: 'SECONDARY TRACES' },
    set_debug: { it: 'DEBUG',
               en: 'DEBUG' },
    set_key: { it: 'TASTO',
             en: 'KEY' },
    set_press: { it: 'PREMI UN TASTO...',
               en: 'PRESS A KEY...' },
    set_serial: { it: 'COLLEGA LUCI / SERIALE',
                en: 'CONNECT LIGHTS / SERIAL' },
    set_reset: { it: 'AZZERA CLASSIFICA',
               en: 'RESET HIGH SCORES' },
    set_sure: { it: 'SICURO? PREMI START',
              en: 'SURE? PRESS START' },
    set_done: { it: 'FATTO',
              en: 'DONE' },
    set_exit: { it: 'ESCI',
              en: 'EXIT' },
    set_hint: { it: 'S1/S2 SU/GIÙ   S3/S4 -/+   START OK',
              en: 'S1/S2 UP/DOWN   S3/S4 -/+   START OK' },

    /* ---- MUSIC TITLE CARDS (shown at the start of a level) / titoli dei brani ---- */
    trk_korobeiniki: { it: 'KOROBEINIKI, CANTO POPOLARE RUSSO',
                     en: 'KOROBEINIKI, RUSSIAN FOLK SONG' },
    trk_mountainking: { it: 'GRIEG: NELLA SALA DEL RE DELLA MONTAGNA',
                      en: 'GRIEG: IN THE HALL OF THE MOUNTAIN KING' },
    trk_cancan: { it: 'OFFENBACH: GALOP INFERNALE',
                en: 'OFFENBACH: GALOP INFERNAL' },
    trk_toccata: { it: 'BACH: TOCCATA IN RE MINORE',
                 en: 'BACH: TOCCATA IN D MINOR' },
    trk_original1: { it: 'MELODIA ORIGINALE 1',
                   en: 'ORIGINAL TUNE 1' },
    trk_original2: { it: 'MELODIA ORIGINALE 2',
                   en: 'ORIGINAL TUNE 2' },
    trk_original3: { it: 'MELODIA ORIGINALE 3',
                   en: 'ORIGINAL TUNE 3' },
    trk_original4: { it: 'MELODIA ORIGINALE 4',
                   en: 'ORIGINAL TUNE 4' },
    trk_original5: { it: 'MELODIA ORIGINALE 5',
                   en: 'ORIGINAL TUNE 5' },
    trk_original6: { it: 'MELODIA ORIGINALE 6',
                   en: 'ORIGINAL TUNE 6' },
    trk_ep_title: { it: 'SOGLIA', en: 'THRESHOLD' },
    trk_ep_pulse: { it: 'IMPULSO', en: 'IMPULSE' },
    trk_ep_climb: { it: 'ALBERO DENDRITICO', en: 'DENDRITIC TREE' },
    trk_ep_circuit: { it: 'SEQUENZA', en: 'SEQUENCE' },
    trk_ep_boss: { it: 'INTERNEURONE', en: 'INTERNEURON' },
    trk_ep_finale: { it: 'MEMORIA', en: 'MEMORY' },
    trk_ep_end: { it: 'SILENZIO', en: 'SILENCE' },
    trk_am_drift: { it: 'MARE DI IONI', en: 'SEA OF IONS' },
    trk_am_glow: { it: 'SINAPSI LONTANE', en: 'DISTANT SYNAPSES' },
    trk_am_deep: { it: 'STRATO 5', en: 'LAYER 5' },
    trk_am_dawn: { it: 'PLASTICITÀ', en: 'PLASTICITY' },

    /* ---- SOUNDTRACK NAMES (level menu and settings) / nomi delle colonne sonore ---- */
    snd_off: { it: 'SPENTA', en: 'OFF' },
    snd_classic: { it: 'CLASSICA', en: 'CLASSIC' },
    snd_epic: { it: 'EPICA', en: 'EPIC' },
    snd_ambient: { it: 'SOTTOFONDO', en: 'AMBIENT' },
    menu_music: { it: 'S3 / S4 = MUSICA: {0}',
                en: 'S3 / S4 = MUSIC: {0}' },

  },

  /* ---------------------------------------------------------------------------------------------
     7. DISPLAY / SCHERMO
       glow          : true = lines glow (cheap two-pass glow); false = plain thin lines (faster)
       afterglow     : phosphor persistence 0 to 0.9 (0 = none, 0.7 = default, higher = longer trails)
       anatomyLabels : true = write the names of the dendrites, soma, axon and cortical layers
       crt           : true = darkened corners (vignette) and a faint flicker
     --------------------------------------------------------------------------------------------- */
  display: { glow: true, afterglow: 0.7, anatomyLabels: true, crt: true },
};
