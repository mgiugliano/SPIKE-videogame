/* ===================================================================
   AUDIO  -  Web Audio synth (2 pulse voices, triangle bass, noise),
   look-ahead step sequencer, music library (public-domain melodies in new
   chiptune arrangements + original tunes; three selectable soundtracks), jingles and SFX.
   =================================================================== */
const NOTE_SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midiOf(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) return null;
  return 12 * (+m[3] + 1) + NOTE_SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CHORDQ = { M: [0, 4, 7], m: [0, 3, 7], d: [0, 3, 6], 7: [0, 4, 7, 10], s: [0, 5, 7], m7: [0, 3, 7, 10] };

/* ---- music data: original loops, 8 bars, 16 sixteenth-steps per bar ----
   prog : [rootNote, quality] per bar     bass/arp : 16-char step templates
   lead : 8 bars of 8 eighth-note tokens ('.' rest, '-' hold)
   drums: 16-char template  k=kick s=snare h=hat o=open hat K=kick+hat S=snare+hat      */
const SONGS = {
  original3: {
    bpm: 104, duty: 0.25, arpDuty: 0.125,
    prog: [['A2', 'm'], ['A2', 'm'], ['F2', 'M'], ['G2', 'M'], ['A2', 'm'], ['A2', 'm'], ['D2', 'm'], ['E2', '7']],
    bass: 'r.r.o.r.r.r.o.5.', arp: '0123210301232103', drums: 'K...S...K.h.S.h.',
    lead: ['E5 - - A5 - - G5 E5', 'C5 - - E5 - - D5 C5', 'A4 - - C5 - - E5 F5', 'D5 - - B4 - G4 - -',
           'E5 - - A5 - - C6 B5', 'A5 - - E5 - - C5 -', 'F5 - A5 - D6 - C6 A5', 'B5 - G#5 - E5 - - -'],
  },
  original1: {
    bpm: 118, duty: 0.25, arpDuty: 0.125,
    prog: [['D3', 'm'], ['D3', 'm'], ['Bb2', 'M'], ['C3', 'M'], ['D3', 'm'], ['D3', 'm'], ['G2', 'm'], ['A2', '7']],
    bass: 'r.r.5.r.r.r.5.o.', arp: '0120120201201202', drums: 'K.h.S.h.K.h.S.hk',
    lead: ['D5 - F5 - A5 - F5 D5', 'E5 - F5 - A5 - - -', 'D5 - F5 - Bb5 - A5 F5', 'E5 - G5 - C6 - G5 E5',
           'F5 - A5 - D6 - C6 A5', 'A5 - F5 - D5 - E5 F5', 'G5 - Bb5 - D6 - Bb5 G5', 'C#6 - E6 - A5 - - -'],
  },
  original4: {
    bpm: 124, duty: 0.125, arpDuty: 0.25,
    prog: [['E2', 'm'], ['C3', 'M'], ['G2', 'M'], ['D3', 'M'], ['E2', 'm'], ['C3', 'M'], ['A2', 'm'], ['B2', '7']],
    bass: 'r.r.r.o.r.r.r.5.', arp: '0102010201020102', drums: 'K.hhS.hkK.hhS.ho',
    lead: ['B4 - E5 - G5 - B5 -', 'C5 - E5 - G5 - C6 -', 'B4 - D5 - G5 - B5 -', 'A4 - D5 - F#5 - A5 -',
           'E5 - G5 - B5 - E6 D6', 'C6 - G5 - E5 - G5 C6', 'A5 - C6 - E6 - C6 A5', 'D#6 - B5 - F#5 - - -'],
  },
  original2: {
    bpm: 112, duty: 0.125, arpDuty: 0.25,
    prog: [['C3', 'm'], ['Ab2', 'M'], ['Eb3', 'M'], ['Bb2', 'M'], ['C3', 'm'], ['Ab2', 'M'], ['F2', 'm'], ['G2', '7']],
    bass: 'r.r.5.r.o.r.5.r.', arp: '0123210301232103', drums: 'K...S.h.K.h.S.ho',
    lead: ['G5 - Eb5 - C5 - Eb5 G5', 'Ab5 - Eb5 - C5 - Eb5 Ab5', 'G5 - Bb5 - Eb6 - Bb5 G5', 'F5 - Bb5 - D6 - Bb5 F5',
           'C6 - G5 - Eb5 - G5 C6', 'Eb6 - C6 - Ab5 - C6 Eb6', 'F6 - C6 - Ab5 - C6 F6', 'B5 - D6 - G6 - - -'],
  },
  original5: {
    bpm: 140, duty: 0.125, arpDuty: 0.5,
    prog: [['E2', 'm'], ['F2', 'M'], ['E2', 'm'], ['D2', 'm'], ['E2', 'm'], ['F2', 'M'], ['B1', 'd'], ['B1', '7']],
    bass: 'rrr.rr.rrrr.rr.o', arp: '0.1.2.1.0.1.2.1.', drums: 'K.hkS.hkK.hkS.SS',
    lead: ['E5 . E5 . F5 . E5 .', 'C6 - B5 - A5 - F5 -', 'E5 . E5 . G5 . F5 .', 'D6 - C6 - A5 - F5 -',
           'E5 G5 B5 E6 . D#6 . B5', 'C6 B5 A5 F5 - A5 C6 -', 'D#6 . B5 . F5 . D#5 .', 'F5 - D#5 - B4 - . .'],
  },
  original6: {
    bpm: 120, duty: 0.25, arpDuty: 0.125,
    prog: [['A2', 'm'], ['F2', 'M'], ['C3', 'M'], ['G2', 'M'], ['A2', 'm'], ['F2', 'M'], ['G2', 'M'], ['A2', 'M']],
    bass: 'r.r.5.r.o.r.5.o.', arp: '0120120201201202', drums: 'K.h.S.h.KkhkS.hk',
    lead: ['E5 - A5 - C6 - B5 A5', 'C5 - F5 - A5 - G5 F5', 'E5 - G5 - C6 - E6 C6', 'D5 - G5 - B5 - D6 B5',
           'E5 - A5 - C6 - E6 C6', 'F5 - A5 - C6 - A5 F5', 'G5 - B5 - D6 - B5 G5', 'C#6 - E6 - A6 - - -'],
  },
};


/* ---- music library, new format ------------------------------------------------------------------
   Used for the public-domain melodies (arrangements are new: own bass lines, harmony, drums, tempo).
   Notes are compact strings "PITCH:LENGTH" separated by spaces, LENGTH in sixteenth-note steps (16 steps = 1 bar of 4/4),
   PITCH like E5 F#4 Bb3, or r for a rest.  Every voice must add up to exactly bars*16 steps (the self-test checks it).
     lead  : main pulse voice            harm : second pulse voice (quieter, harmony / doubling)    bass : triangle bass
     prog + arp : optional chord list [['A2','m'],...] (one per bar) and arp template(s) per bar ('' = silent),
                  digits index the chord tones, '.' = rest
     drums : one 16-char pattern, or a list of patterns (one per bar, cycled): k/K kick  s/S snare  h hat  o open hat
     accel : [bpmStart, bpmEnd] tempo ramps up over one pass of the loop                                         */
const PN_ = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = (m) => PN_[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
function parseNotes(str) {
  const out = [];
  for (const tk of String(str).trim().split(/\s+/)) {
    const q = tk.split(':'), len = +q[1];
    if (q.length !== 2 || !Number.isInteger(len) || len < 1) throw new Error('bad note token "' + tk + '"');
    if (q[0] === 'r') out.push({ m: null, len }); else { const m = midiOf(q[0]); if (m === null) throw new Error('bad pitch in "' + tk + '"'); out.push({ m, len }); }
  }
  return out;
}
const notesLen = (str) => parseNotes(str).reduce((a, n) => a + n.len, 0);
const trNotes = (str, semis) => str.trim().split(/\s+/).map(tk => { const q = tk.split(':'); return q[0] === 'r' ? tk : nameOf(midiOf(q[0]) + semis) + ':' + q[1]; }).join(' ');
const rest = (bars) => 'r:' + (bars * 16);
const cat = (...a) => a.join(' ');

/* Korobeiniki (Russian folk song, 19th c.), A minor.  Melody: strain A (4 bars) twice, strain B (4 bars) twice. */
const KORO_A = 'E5:4 B4:2 C5:2 D5:4 C5:2 B4:2  A4:4 A4:2 C5:2 E5:4 D5:2 C5:2  B4:6 C5:2 D5:4 E5:4  C5:4 A4:4 A4:8';
const KORO_B = 'D5:6 F5:2 A5:4 G5:2 F5:2  E5:6 C5:2 E5:4 D5:2 C5:2  B4:4 B4:2 C5:2 D5:4 E5:4  C5:4 A4:4 A4:8';
const KORO_HA = 'C5:4 G4:2 A4:2 B4:4 A4:2 G4:2  F4:4 F4:2 A4:2 C5:4 B4:2 A4:2  G#4:6 A4:2 B4:4 C5:4  A4:4 E4:4 E4:8';
const KORO_HB = 'A4:6 D5:2 F5:4 E5:2 D5:2  C5:6 G4:2 C5:4 B4:2 G4:2  G#4:4 G#4:2 A4:2 B4:4 C5:4  A4:4 E4:4 E4:8';
/* bass bar: syncopated 3+3+2 groups (own pattern) on root / third / fifth */
const tres = (R, Th, F, R2) => R + ':3 ' + R2 + ':3 ' + F + ':2 ' + R + ':3 ' + Th + ':3 ' + F + ':2';
const KB_AM = [tres('A2', 'C3', 'E3', 'A2'), tres('E2', 'G#2', 'B2', 'E2'), tres('D2', 'F2', 'A2', 'D2'), tres('C2', 'E2', 'G2', 'C2')];
const KB_AM2 = [tres('A2', 'C3', 'E3', 'A3'), tres('E2', 'G#2', 'B2', 'E3'), tres('D2', 'F2', 'A2', 'D3'), tres('C2', 'E2', 'G2', 'C3')];
const [bAm, bE7, bDm, bC] = KB_AM, [cAm, cE7, cDm, cC] = KB_AM2;
const ARP8 = '0.1.2.1.0.1.2.1.';

/* Mountain King (Grieg, 1875), B minor: one 4-bar statement of the theme, repeated higher and higher. */
const MK_P = 'B3:2 C#4:2 D4:2 E4:2 F#4:2 D4:2 F#4:4  F4:2 C#4:2 F4:4 r:8  B3:2 C#4:2 D4:2 E4:2 F#4:2 D4:2 F#4:2 B4:2  A4:2 F#4:2 D4:2 F#4:2 A4:8';
const MK_BB = 'B2:2 r:2 B2:2 r:2 B2:2 r:2 B2:2 r:2  F#2:2 r:2 F#2:2 r:2 F#2:2 r:2 F#2:2 r:2  B2:2 r:2 B2:2 r:2 B2:2 r:2 B2:2 r:2  B2:2 r:2 B2:2 r:2 F#2:2 r:2 F#2:2 r:2';

/* Galop infernal (Offenbach, 1858), C major, 2/4 galop (each 4/4 bar here = two 2/4 bars). */
const GA_P = 'G4:2 C5:2 E5:2 G5:2 E5:2 C5:2 G4:2 E4:2  D5:2 B4:2 G4:2 B4:2 D5:4 B4:4  G4:2 C5:2 E5:2 G5:2 E5:2 C5:2 G4:2 E4:2  D5:2 B4:2 G4:2 B4:2 C5:8  ' +
  'C6:2 B5:2 A5:2 G5:2 F5:2 E5:2 D5:2 C5:2  G5:4 E5:4 C5:8  C6:2 B5:2 A5:2 G5:2 A5:2 B5:2 C6:4  G5:2 E5:2 C5:2 E5:2 G5:4 C5:4';
const gbC = 'C2:2 r:2 G2:2 r:2 C2:2 r:2 G2:2 r:2', gbG = 'G2:2 r:2 D3:2 r:2 G2:2 r:2 D3:2 r:2';

/* Toccata (J. S. Bach, BWV 565, c. 1704): the opening gesture, then my own diminished-seventh runs and a D minor close. */
const BT_OPEN = 'A5:1 G5:1 A5:6 r:2 G5:1 F5:1 E5:1 D5:1 C#5:2  D5:12 r:4  A4:1 G4:1 A4:6 r:2 G4:1 F4:1 E4:1 D4:1 C#4:2  D4:12 r:4';
const run8 = (a, b, c, d, e) => [a, b, c, d, e, d, c, b].map(x => x + ':1').join(' ');
const dbl = (str) => str + ' ' + str;
const BT_RUNS = cat(dbl(run8('C#4', 'E4', 'G4', 'Bb4', 'C#5')), dbl(run8('A3', 'C#4', 'E4', 'A4', 'C#5')), dbl(run8('C#5', 'E5', 'G5', 'Bb5', 'C#6')), 'A4:2 G4:2 F4:2 E4:2 D4:2 C#4:2 D4:4');
const BT_END = cat(dbl(run8('D4', 'F4', 'A4', 'D5', 'F5')), dbl(run8('Bb3', 'D4', 'F4', 'Bb4', 'D5')), dbl(run8('A3', 'C#4', 'E4', 'A4', 'C#5')), 'D5:2 C#5:2 D5:2 A4:2 D4:8');

const TRACKS = {
  korobeiniki: {
    bpm: 132, bars: 16, duty: 0.25, arpDuty: 0.125, harmDuty: 0.5,
    lead: cat(KORO_A, KORO_A, KORO_B, KORO_B),
    harm: cat(rest(4), KORO_HA, rest(4), KORO_HB),
    bass: cat(bAm, bAm, bE7, bAm, cAm, cAm, cE7, cAm, bDm, bC, bE7, bAm, cDm, cC, cE7, cAm),
    prog: [['A2', 'm'], ['A2', 'm'], ['E2', '7'], ['A2', 'm'], ['A2', 'm'], ['A2', 'm'], ['E2', '7'], ['A2', 'm'], ['D2', 'm'], ['C2', 'M'], ['E2', '7'], ['A2', 'm'], ['D2', 'm'], ['C2', 'M'], ['E2', '7'], ['A2', 'm']],
    arp: ['', '', '', '', ARP8, ARP8, ARP8, ARP8, '', '', '', '', ARP8, ARP8, ARP8, ARP8],
    drums: ['K...h...K...h...', 'K...h...K...h...', 'K...h...K...h...', 'K...h...K.h.h.h.',
            'K.h.S.h.K.h.S.hk', 'K.h.S.h.K.h.S.hk', 'K.h.S.h.K.h.S.hk', 'K.h.S.h.K.hkSsSS',
            'K.hhS.hhK.hhS.hh', 'K.hhS.hhK.hhS.hh', 'K.hhS.hhK.hhS.hh', 'K.hhS.hhK.hhS.hh',
            'K.hkS.hkK.hkS.hk', 'K.hkS.hkK.hkS.hk', 'K.hkS.hkK.hkS.hk', 'K.hkS.hkKkSsSsSS'],
  },
  mountainking: {
    bpm: 112, accel: [112, 184], bars: 16, duty: 0.125, arpDuty: 0.25, harmDuty: 0.25,
    lead: cat(MK_P, MK_P, trNotes(MK_P, 7), trNotes(MK_P, 12)),
    harm: cat(rest(4), trNotes(MK_P, 12), rest(4), trNotes(MK_P, 7)),
    bass: cat(MK_BB, MK_BB, trNotes(MK_BB, 7), trNotes(MK_BB, 12)),
    drums: [].concat(Array(4).fill('................'), Array(4).fill('K...h...K...h...'), Array(4).fill('K.h.S.h.K.h.S.h.'), ['K.hkS.hkK.hkS.hk', 'K.hkS.hkK.hkS.hk', 'K.hkS.hkK.hkS.hk', 'KkhkSsSsKkSsSsSS']),
  },
  cancan: {
    bpm: 150, bars: 16, duty: 0.25, arpDuty: 0.125, harmDuty: 0.5,
    lead: cat(GA_P, GA_P),
    harm: cat(rest(8), trNotes(GA_P, -9)),
    bass: [gbC, gbG, gbC, gbG, gbC, gbC, gbC, gbG, gbC, gbG, gbC, gbG, gbC, gbC, gbC, gbG].join(' '),
    prog: [['C2', 'M'], ['G2', '7'], ['C2', 'M'], ['G2', '7'], ['C2', 'M'], ['C2', 'M'], ['C2', 'M'], ['G2', '7']].concat([['C2', 'M'], ['G2', '7'], ['C2', 'M'], ['G2', '7'], ['C2', 'M'], ['C2', 'M'], ['C2', 'M'], ['G2', '7']]),
    arp: '..1...1...1...1.',
    drums: ['K.h.S.h.K.h.S.h.'],
  },
  toccata: {
    bpm: 104, bars: 16, duty: 0.125, arpDuty: 0.25, harmDuty: 0.25,
    lead: cat(BT_OPEN, BT_RUNS, BT_OPEN, BT_END),
    harm: cat(trNotes(BT_OPEN, -12), rest(4), trNotes(BT_OPEN, -12), rest(4)),
    bass: cat(rest(4), 'D2:6 r:2 D2:6 r:2', 'A1:6 r:2 A1:6 r:2', 'D2:6 r:2 D2:6 r:2', 'A1:8 D2:8', rest(4), 'D2:6 r:2 D2:6 r:2', 'Bb1:6 r:2 Bb1:6 r:2', 'A1:6 r:2 A1:6 r:2', 'D2:12 r:4'),
    drums: [].concat(Array(4).fill('................'), ['K...............', 'K...............', 'K...K...........', 'K...S...K.S.S.SS'], Array(4).fill('................'), ['K...h...K...h...', 'K...h...K...h...', 'K...h...K...h...', 'KkhkSsSsK...S...']),
  },
};

/* ---- SOUNDTRACKS "EPICA" and "SOTTOFONDO": tunes written for this game (2026-12) ----------------------
   helpers: PG('D2m Bb1 F2 C2') = chord list (root + quality: m M 7 m7 d s, none = M);
            bassLine(prog, pattern) = bass part from the chords, one 16-char pattern per bar (or a list, cycled):
            r root  o octave  5 fifth  3 third  - hold the previous note  . rest
   extra track options: pump (melody ducks on every kick, modern "side-chain" feel), echo (0..0.5 feedback echo),
   gain (loudness of the melodic voices), arpOct (octave of the arpeggio, default 1); drum 'X' = kick + snare + hat */
const PG = (str) => str.trim().split(/\s+/).map(t => { const m = /^([A-G][#b]?\d)(.*)$/.exec(t); return [m[1], m[2] || 'M']; });
function bassLine(prog, pat) {
  const out = [];
  prog.forEach((c, bar) => {
    const p = Array.isArray(pat) ? pat[bar % pat.length] : pat, root = midiOf(c[0]), tones = CHORDQ[c[1]].map(x => root + x);
    for (let i = 0; i < 16; i++) {
      const ch = p[i];
      if (ch === '.' || (ch === '-' && i === 0)) { out.push('r:1'); continue; }
      if (ch === '-') continue;
      let len = 1; while (i + len < 16 && p[i + len] === '-') len++;
      const m = ch === 'o' ? root + 12 : ch === '5' ? root + 7 : ch === '3' ? tones[1] : root;
      out.push(nameOf(m) + ':' + len);
    }
  });
  return out.join(' ');
}
const rep = (x, n) => Array(n).fill(x);
const fillEvery = (pat, fill, n, every) => Array.from({ length: n }, (_, i) => (i + 1) % every === 0 ? fill : pat);

/* EPICA 1 - title: D minor, driving */
const ET_P = PG('D2m Bb1 F2 C2 D2m Bb1 F2 C2 D2m Bb1 F2 C2 D2m Bb1 G2m A27');
const ET_A = 'A4:4 D5:4 E5:2 F5:6  G5:4 F5:2 E5:2 D5:8  C5:4 F5:4 G5:2 A5:6  G5:2 F5:2 E5:4 C5:8';
const ET_B = 'A5:4 D6:4 C6:2 A5:6  Bb5:4 A5:2 G5:2 F5:8  G5:2 A5:2 Bb5:4 D6:4 C6:2 Bb5:2  A5:6 C#6:2 E6:8';
const ET_H = 'F4:4 A4:4 C5:2 D5:6  D5:4 D5:2 C5:2 Bb4:8  A4:4 C5:4 E5:2 F5:6  E5:2 D5:2 C5:4 G4:8';
/* EPICA 2 - level 1: E minor, syncopated */
const EP_P = PG('E2m C2 G2 D2 E2m C2 A2m B27 E2m C2 G2 D2 E2m C2 A2m B27');
const EP_A = 'E5:3 G5:3 B5:2 A5:4 G5:4  E5:3 G5:3 C6:2 B5:4 G5:4  D5:3 G5:3 B5:2 D6:4 B5:4  A5:6 F#5:2 D5:8  E5:3 G5:3 B5:2 E6:4 D6:4  C6:3 B5:3 G5:2 E5:8  A5:3 C6:3 E6:2 D6:4 C6:4  B5:8 D#6:4 F#6:4';
const EP_B = 'B5:8 G5:8  C6:8 E6:8  D6:8 B5:4 G5:4  A5:12 F#5:4  G5:4 B5:4 E6:8  E6:4 D6:4 C6:8  C6:4 B5:4 A5:4 C6:4  B5:4 A5:4 F#5:4 D#5:4';
/* EPICA 3 - level 2: A minor, slow build then climb */
const EC_P = PG('A2m A2m F2 F2 G2 G2 E27 E27 A2m A2m F2 F2 G2 G2 E27 E27');
const EC_A = 'E5:16  E5:8 D5:4 C5:4  C5:16  C5:8 D5:4 E5:4  D5:16  D5:8 E5:4 F5:4  E5:16  G#5:8 B5:8';
const EC_B = 'A5:2 B5:2 C6:4 B5:2 A5:2 E5:4  A5:2 B5:2 C6:4 E6:4 D6:4  C6:2 D6:2 C6:4 A5:4 F5:4  A5:4 C6:4 F6:8  D6:2 E6:2 D6:4 B5:4 G5:4  B5:4 D6:4 G6:8  E6:4 D6:2 C6:2 B5:4 G#5:4  B5:4 G#5:4 E5:8';
/* EPICA 4 - level 3: C minor, call and answer */
const EQ_P = PG('C3m Ab2 Eb3 Bb2 C3m Ab2 F2m G27 C3m Ab2 Eb3 Bb2 C3m Ab2 F2m G27');
const EQ_A = 'G5:2 Eb5:2 C5:2 Eb5:2 G5:4 r:4  Ab5:2 Eb5:2 C5:2 Eb5:2 Ab5:4 r:4  Bb5:2 G5:2 Eb5:2 G5:2 Bb5:4 r:4  D6:4 C6:4 Bb5:8  G5:2 Eb5:2 C5:2 Eb5:2 G5:4 C6:4  Eb6:4 C6:4 Ab5:8  F5:2 Ab5:2 C6:2 F6:2 Eb6:4 C6:4  B5:8 D6:4 G5:4';
/* EPICA 5 - boss: D minor / E flat, galloping */
const EB_P = PG('D2m Eb2 D2m Eb2 D2m Eb2 D2m Eb2 Bb1 C2 D2m D2m Bb1 C2 A17 A17');
const EB_A = 'D5:2 F5:2 A5:4 G5:2 F5:2 E5:4  Eb5:2 G5:2 Bb5:4 C6:2 Bb5:2 G5:4  A5:2 D6:2 F6:4 E6:2 D6:2 A5:4  G5:2 Bb5:2 Eb6:4 D6:4 Bb5:4';
const EB_B = 'F6:8 D6:4 Bb5:4  G6:8 E6:4 C6:4  F6:4 E6:4 D6:4 A5:4  D6:16  Bb5:4 D6:4 F6:8  C6:4 E6:4 G6:8  A6:8 G6:4 E6:4  C#6:4 E6:4 A5:8';
/* EPICA 6 - finale: G minor rising to B flat, triumphant */
const EF_P = PG('G2m Eb2 Bb2 F2 G2m Eb2 C2m D27 Eb2 F2 Bb2 G2m Eb2 F2 D2 D2');
const EF_L = 'D5:4 G5:4 A5:2 Bb5:6  Bb5:4 A5:2 G5:2 Eb5:8  F5:4 Bb5:4 C6:2 D6:6  C6:4 A5:4 F5:8  G5:4 Bb5:4 D6:4 G6:4  G6:4 F6:2 Eb6:2 Bb5:8  C6:4 Eb6:4 G6:4 F6:2 Eb6:2  D6:8 F#5:8  ' +
  'G5:2 Bb5:2 Eb6:4 D6:4 Bb5:4  A5:2 C6:2 F6:4 Eb6:4 C6:4  D6:2 F6:2 Bb6:4 A6:4 F6:4  G6:8 D6:8  Eb6:4 D6:4 C6:4 Bb5:4  C6:4 Bb5:4 A5:4 F5:4  F#5:8 A5:8  D6:16';
/* EPICA 7 - game over: A minor, slow */
const EE_P = PG('A2m F2 C3 G2 A2m F2 D2m E2');
/* SOTTOFONDO: calm, sparse, with echo */
const AD_P = PG('F2 C2 D2m Bb1 F2 C2 D2m Bb1 F2 C2 D2m Bb1 F2 C2 D2m Bb1');
const AG_P = PG('E2m7 C2 G2 D2 E2m7 C2 A2m7 B27 E2m7 C2 G2 D2 E2m7 C2 A2m7 B27');
const AP_P = PG('C3m Ab2 F2m G2 C3m Ab2 F2m G2 C3m Ab2 F2m G2 C3m Ab2 F2m G2');
const AW_P = PG('G2 D2 E2m C2 G2 D2 E2m C2 G2 D2 E2m C2 G2 D2 E2m C2');
const AMB = { duty: 0.5, arpDuty: 0.5, harmDuty: 0.5, arpOct: 2, echo: 0.3, gain: 0.75 };

Object.assign(TRACKS, {
  ep_title: {
    bpm: 112, bars: 16, duty: 0.25, arpDuty: 0.125, harmDuty: 0.25, arpOct: 2, pump: true,
    prog: ET_P, lead: cat(rest(4), ET_A, ET_A, ET_B), harm: cat(rest(8), ET_H, 'F5:16 D5:16 D5:16 C#5:16'),
    bass: bassLine(ET_P, 'r-o-r-o-r-o-r-o-'), arp: '0121012101210121',
    drums: [].concat(rep('K...K...K...K...', 3), ['K...K...K.k.KkSS'], fillEvery('K.h.X.h.K.h.X.h.', 'K.h.X.h.K.hkXsSS', 11, 4), ['K.h.X.h.KkSsXsSS']),
  },
  ep_pulse: {
    bpm: 120, bars: 16, duty: 0.25, arpDuty: 0.125, harmDuty: 0.5, arpOct: 2, pump: true,
    prog: EP_P, lead: cat(EP_A, EP_B), harm: cat(rest(8), 'G4:16 G4:16 G4:16 F#4:16 G4:16 G4:16 E4:16 D#4:16'),
    bass: bassLine(EP_P, 'r-r-o-r-r-r-o-5-'), arp: rep('0.1.2.1.0.1.2.1.', 8).concat(rep('0121012101210121', 8)),
    drums: [].concat(rep('K.h.X.h.K.h.X.h.', 7), ['K.h.X.h.K.hkXsSS'], rep('K.hhX.hhK.hhX.hh', 7), ['K.hhX.hhKkSsXsSS']),
  },
  ep_climb: {
    bpm: 126, bars: 16, duty: 0.125, arpDuty: 0.25, arpOct: 2, pump: true,
    prog: EC_P, lead: cat(EC_A, EC_B), bass: bassLine(EC_P, 'r-r-o-r-r-r-o-r-'), arp: '0.1.2.1.3.1.2.1.',
    drums: [].concat(rep('K...h...K...h...', 7), ['K...h...K.k.SsSS'], rep('K.h.X.h.K.hkX.h.', 7), ['K.hkX.hkKkSsXsSS']),
  },
  ep_circuit: {
    bpm: 116, bars: 16, duty: 0.25, arpDuty: 0.125, harmDuty: 0.5, arpOct: 1, pump: true,
    prog: EQ_P, lead: cat(EQ_A, EQ_A), harm: cat(rest(8), 'Eb5:16 C5:16 G4:16 F4:16 Eb5:16 C5:16 Ab4:16 G4:8 B4:8'),
    bass: bassLine(EQ_P, 'r--r--r-o-r-5-r-'), arp: '0120120120120121',
    drums: [].concat(rep('K..hS.h.K.hhS..h', 7), ['K..hS.h.K.hhSsSS'], rep('K.hhX.hhK.hhX.hh', 7), ['K.hhX.hhKkSsXsSS']),
  },
  ep_boss: {
    bpm: 148, bars: 16, duty: 0.125, arpDuty: 0.25, harmDuty: 0.25, arpOct: 2, pump: true,
    prog: EB_P, lead: cat(rest(4), EB_A, EB_B), harm: cat('D5:16 Eb5:16 D5:16 Eb5:8 F5:8', rest(4), trNotes(EB_B, -12)),
    bass: bassLine(EB_P, 'r-rrr-rrr-rrr-rr'), arp: '0.1.2.1.0.1.2.1.',
    drums: [].concat(rep('K...K...K...K...', 3), ['K...K...K.k.SsSS'], fillEvery('K.hkX.hkK.hkX.hk', 'K.hkX.hkKkSsXsSS', 11, 4), ['KkhkXsSsKkSsSsSS']),
  },
  ep_finale: {
    bpm: 132, bars: 16, duty: 0.25, arpDuty: 0.125, harmDuty: 0.5, arpOct: 2, pump: true,
    prog: EF_P, lead: EF_L, harm: cat(rest(8), 'Bb4:16 C5:16 D5:16 Bb4:16 G4:16 A4:16 A4:16 F#4:16'),
    bass: bassLine(EF_P, 'r-o-r-o-r-o-r-o-'), arp: '0121012101210121',
    drums: [].concat(rep('K.h.S.h.K.h.S.h.', 4), fillEvery('K.h.X.h.K.hkX.h.', 'K.h.X.h.K.hkXsSS', 11, 4), ['KkhkXsSsKkSsSsSS']),
  },
  ep_end: {
    bpm: 88, bars: 8, duty: 0.5, arpDuty: 0.25, arpOct: 1,
    prog: EE_P, lead: 'E5:8 C5:4 A4:4  F5:8 E5:4 C5:4  G5:8 E5:4 C5:4  D5:12 r:4  E5:8 A5:4 G5:4  F5:8 E5:4 D5:4  D5:4 E5:4 F5:4 A5:4  G#5:12 r:4',
    bass: bassLine(EE_P, 'r-------5-------'), arp: '0...1...2...1...', drums: 'K.......S.......',
  },
  am_drift: Object.assign({}, AMB, {
    bpm: 84, bars: 16, prog: AD_P,
    lead: cat(rest(4), 'A5:12 G5:4  E5:16  F5:8 A5:8  D6:12 C6:4  A5:8 C6:8  G5:16  A5:4 F5:4 D5:8  F5:16  C6:12 D6:4  E6:8 C6:8  D6:8 A5:8  Bb5:8 D6:8'),
    bass: bassLine(AD_P, 'r-------o-------'), arp: '0123210301232103', drums: 'k.....h.k...h...',
  }),
  am_glow: Object.assign({}, AMB, {
    bpm: 96, bars: 16, prog: AG_P,
    lead: 'r:32 B5:4 r:4 D6:4 r:4  A5:8 F#5:8  G5:4 r:4 B5:4 r:4  E6:8 D6:8  C6:4 B5:4 A5:8  F#5:16  E5:4 G5:4 B5:8  C6:8 B5:4 G5:4  D6:16  F#6:8 E6:4 D6:4  B5:16  G5:8 E5:8  A5:8 C6:8  B5:16',
    bass: bassLine(AG_P, 'r-------r---5---'), arp: '0.1.2.3.2.1.2.1.', drums: 'k.....h.k.h.....',
  }),
  am_deep: Object.assign({}, AMB, {
    bpm: 100, bars: 16, prog: AP_P,
    lead: cat(rest(4), 'G4:8 C5:8  Eb5:12 C5:4  F5:8 Ab5:8  G5:8 B4:8  C5:4 Eb5:4 G5:8  Ab5:8 G5:4 Eb5:4  F5:4 Ab5:4 C6:8  B5:8 D6:8  Eb6:16  C6:16  Ab5:8 F5:8  G5:8 D5:4 B4:4'),
    bass: bassLine(AP_P, 'r---r---r---5---'), arp: '0.2.1.2.0.2.1.2.', drums: 'k.......k..h....',
  }),
  am_dawn: Object.assign({}, AMB, {
    bpm: 104, bars: 16, prog: AW_P,
    lead: cat(rest(4), 'B5:8 D6:8  A5:8 F#5:8  G5:4 B5:4 E6:8  E6:8 D6:4 C6:4  B5:4 G5:4 D6:8  F#6:8 E6:4 D6:4  E6:4 B5:4 G5:8  C6:8 E6:8  D6:16  A6:8 F#6:8  G6:8 E6:8  E6:8 D6:8'),
    bass: bassLine(AW_P, 'r---o---r---o---'), arp: '0121012101210121', drums: 'k...h.h.k.h.h...',
  }),
});

/* keep the original tunes selectable under their ids; legacy format = 8 bars: prog + templates + 8 lead tokens per bar */
const TUNES = Object.assign({}, SONGS, TRACKS);
TRACK_IDS.push.apply(TRACK_IDS, Object.keys(TUNES));

/* jingles: [noteName|null, beats] ; played once */
const JINGLES = {
  clear:   { bpm: 140, n: [['A4', .5], ['C5', .5], ['E5', .5], ['A5', .5], ['E5', .25], ['A5', .25], ['C#6', 1.5]] },
  over:    { bpm: 110, n: [['G4', .75], ['E4', .75], ['C4', .75], ['G3', 2]] },
  hiscore: { bpm: 160, n: [['C5', .25], ['C5', .25], ['C5', .25], ['G5', .75], ['E5', .25], ['G5', .25], ['C6', .5], ['E6', .5], ['G6', 1.5]] },
  granted: { bpm: 170, n: [['E5', .25], ['G5', .25], ['B5', .25], ['E6', .5], [null, .1], ['E6', .25], ['G6', .25], ['B6', 1.5]] },
  denied:  { bpm: 120, n: [['F3', .5], ['C3', .5], ['F2', 1.2]] },
  boss:    { bpm: 150, n: [['E3', .25], ['E3', .25], ['E3', .25], ['F3', 1.5]] },
  intermission: { bpm: 120, n: [['E5', .5], ['G5', .5], ['C6', 1.5], [null, .5], ['G5', .5], ['E5', 1]] },
};

const AUD = {
  ctx: null, ok: false, master: null, musicG: null, sfxG: null, noiseBuf: null, waves: {},
  song: null, songName: null, loop: true, step: 0, nextT: 0, timer: null, wantSong: null, built: {},
  card: null,
  musicBase() { return CFG.music ? RC.music.volume : 0; },
  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = CFG.vol; this.master.connect(c.destination);
      this.musicG = c.createGain(); this.musicG.gain.value = this.musicBase(); this.musicG.connect(this.master);
      /* melodic voices go through melG (ducked on kicks when a tune has pump) and an optional feedback echo */
      this.melG = c.createGain(); this.melG.connect(this.musicG);
      this.echoIn = c.createGain(); this.echoIn.gain.value = 0; this.melG.connect(this.echoIn);
      this.dly = c.createDelay(1.0); this.dly.delayTime.value = 0.36; this.fb = c.createGain(); this.fb.gain.value = 0.35;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      this.echoIn.connect(this.dly); this.dly.connect(lp); lp.connect(this.fb); this.fb.connect(this.dly); lp.connect(this.musicG);
      this.sfxG = c.createGain(); this.sfxG.gain.value = 0.9; this.sfxG.connect(this.master);
      const len = c.sampleRate; this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.ok = true;
      this.timer = setInterval(() => this.tick(), 25);
      if (this.wantSong) { const w = this.wantSong; this.songName = null; this.play(w.name, w.loop); }
    } catch (e) { this.ok = false; }
  },
  wake() { if (!this.ctx) this.init(); if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); },
  applySettings() { if (!this.ok) return; this.master.gain.value = CFG.vol; this.musicG.gain.value = this.musicBase(); },
  now() { return this.ctx.currentTime; },
  wave(duty) {
    const key = duty.toFixed(3);
    if (this.waves[key]) return this.waves[key];
    const N = 48, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) { re[n] = 2 / (n * Math.PI) * Math.sin(n * Math.PI * duty); im[n] = 2 / (n * Math.PI) * (1 - Math.cos(n * Math.PI * duty)); }
    return (this.waves[key] = this.ctx.createPeriodicWave(re, im));
  },
  /* ---- voices ---- */
  env(gain, t, dur, vol, atk) {
    atk = atk || 0.004;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + atk);
    gain.gain.setValueAtTime(vol, t + Math.max(atk, dur * 0.6));
    gain.gain.linearRampToValueAtTime(0.0001, t + dur);
  },
  pulse(t, f, dur, vol, duty, dest, f2) {
    const c = this.ctx, o = c.createOscillator(), gn = c.createGain();
    o.setPeriodicWave(this.wave(duty)); o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    this.env(gn, t, dur, vol); o.connect(gn); gn.connect(dest || this.sfxG); o.start(t); o.stop(t + dur + 0.03);
  },
  osc(type, t, f, dur, vol, dest, f2) {
    const c = this.ctx, o = c.createOscillator(), gn = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    this.env(gn, t, dur, vol); o.connect(gn); gn.connect(dest || this.sfxG); o.start(t); o.stop(t + dur + 0.03);
  },
  noise(t, dur, vol, ftype, ff, q, dest, ff2) {
    const c = this.ctx, s = c.createBufferSource(), gn = c.createGain(), f = c.createBiquadFilter();
    s.buffer = this.noiseBuf; s.loop = true; f.type = ftype; f.frequency.setValueAtTime(ff, t); f.Q.value = q || 1;
    if (ff2) f.frequency.exponentialRampToValueAtTime(ff2, t + dur);
    this.env(gn, t, dur, vol, 0.002); s.connect(f); f.connect(gn); gn.connect(dest || this.sfxG);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  },
  /* ---- song building ---- */
  build(name) {
    if (this.built[name]) return this.built[name];
    const d = TUNES[name]; if (!d) throw new Error('unknown tune ' + name);
    if (Array.isArray(d.lead)) return (this.built[name] = this.buildLegacy(name, d));
    const bars = d.bars, len = bars * 16, ev = []; for (let i = 0; i < len; i++) ev.push([]);
    const put = (str, voice, fn) => { let p = 0; for (const n of parseNotes(str)) { if (n.m !== null && p < len) ev[p].push(fn(n)); p += n.len; } if (p !== len) throw new Error(name + ' ' + voice + ': ' + p + ' steps, expected ' + len); };
    put(d.lead, 'lead', n => ({ v: 'lead', m: n.m, d: n.len * 0.92, vol: 0.17 }));
    if (d.harm) put(d.harm, 'harm', n => ({ v: 'harm', m: n.m, d: n.len * 0.92, vol: 0.09 }));
    if (d.bass) put(d.bass, 'bass', n => ({ v: 'tri', m: n.m, d: n.len * 0.95, vol: 0.34 }));
    const per = (x, bar) => Array.isArray(x) ? x[bar % x.length] : x;
    for (let bar = 0; bar < bars; bar++) {
      const b0 = bar * 16, dr = per(d.drums || '................', bar), ap = d.arp ? per(d.arp, bar) : '';
      for (let i = 0; i < 16; i++) {
        const ch = dr[i];
        if ('kKX'.includes(ch)) ev[b0 + i].push({ v: 'kick' });
        if ('sSX'.includes(ch)) ev[b0 + i].push({ v: 'snare' });
        if ('hKSX'.includes(ch)) ev[b0 + i].push({ v: 'hat' });
        if (ch === 'o') ev[b0 + i].push({ v: 'ohat' });
        if (ap && ap[i] !== '.' && d.prog) {
          const root = midiOf(d.prog[bar][0]), tones = CHORDQ[d.prog[bar][1]].map(x => root + x), idx = +ap[i];
          ev[b0 + i].push({ v: 'arp', m: tones[idx % tones.length] + 12 * (d.arpOct || 1) + 12 * Math.floor(idx / tones.length), d: 1.2, vol: 0.075 });
        }
      }
    }
    return (this.built[name] = { name, bpm: d.bpm, accel: d.accel || null, len, duty: d.duty, arpDuty: d.arpDuty, harmDuty: d.harmDuty || 0.5, pump: !!d.pump, echo: d.echo || 0, gain: d.gain || 1, ev });
  },
  buildLegacy(name, d) {
    const ev = []; for (let i = 0; i < 128; i++) ev.push([]);
    for (let bar = 0; bar < 8; bar++) {
      const root = midiOf(d.prog[bar][0]), tones = CHORDQ[d.prog[bar][1]].map(x => root + x), b0 = bar * 16;
      const bt = d.bass;
      for (let i = 0; i < 16; i++) {
        const ch = bt[i]; if (ch === '.' || ch === '-') continue;
        let len = 1; while (i + len < 16 && bt[i + len] === '-') len++;
        const m = ch === 'r' ? root : ch === '5' ? root + 7 : ch === 'o' ? root + 12 : tones[1];
        ev[b0 + i].push({ v: 'tri', m, d: len * 1.7, vol: 0.34 });
      }
      for (let i = 0; i < 16; i++) {
        const ch = d.arp[i]; if (ch === '.') continue;
        const idx = +ch, n = tones.length;
        ev[b0 + i].push({ v: 'arp', m: tones[idx % n] + 12 + 12 * Math.floor(idx / n), d: 1.2, vol: 0.075 });
      }
      for (let i = 0; i < 16; i++) {
        const ch = d.drums[i];
        if ('kK'.includes(ch)) ev[b0 + i].push({ v: 'kick' });
        if ('sS'.includes(ch)) ev[b0 + i].push({ v: 'snare' });
        if ('hKS'.includes(ch)) ev[b0 + i].push({ v: 'hat' });
        if (ch === 'o') ev[b0 + i].push({ v: 'ohat' });
      }
      const toks = d.lead[bar].split(' ');
      for (let i = 0; i < toks.length; i++) {
        const tk = toks[i]; if (tk === '.' || tk === '-') continue;
        let len = 1; while (i + len < toks.length && toks[i + len] === '-') len++;
        ev[b0 + i * 2].push({ v: 'lead', m: midiOf(tk), d: len * 2 * 0.92, vol: 0.17 });
      }
    }
    return { name, bpm: d.bpm, accel: null, len: 128, duty: d.duty, arpDuty: d.arpDuty, harmDuty: 0.5, ev };
  },
  play(name, loop) {
    this.wantSong = { name, loop: loop !== false };
    if (!this.ok) return;
    if (this.songName === name && this.song) return;
    this.song = this.build(name); this.songName = name; this.loop = loop !== false;
    const t0 = this.ctx.currentTime, sd = 60 / this.song.bpm / 4;
    this.melG.gain.cancelScheduledValues(t0); this.melG.gain.setValueAtTime(1, t0);
    this.echoIn.gain.setValueAtTime(this.song.echo || 0, t0); this.dly.delayTime.setValueAtTime(Math.min(0.9, sd * 3), t0);
    this.step = 0; this.nextT = this.ctx.currentTime + 0.06;
  },
  /* play the tune configured for a screen role (CONFIG.music.tracks); announce = show the music title card */
  playRole(role, announce) {
    this.role = role;
    const id = soundtrackTracks()[role];
    if (!id || id === 'none' || !TUNES[id]) { this.stop(); return; }
    if (announce) this.card = { id, t: 0 };
    this.play(id, true);
  },
  stop() { this.song = null; this.songName = null; this.wantSong = null; },
  /* after the soundtrack was changed: play the new set's tune for the current screen */
  refreshRole() { if (this.role && this.songName) this.playRole(this.role); },
  stepDur(s, step) { const b = s.accel ? s.accel[0] + (s.accel[1] - s.accel[0]) * step / s.len : s.bpm; return 60 / b / 4; },
  tick() {
    if (!this.ok || !this.song || this.ctx.state !== 'running') return;
    const lim = this.ctx.currentTime + 0.12;
    if (this.nextT < this.ctx.currentTime - 0.3) this.nextT = this.ctx.currentTime + 0.02;
    while (this.nextT < lim && this.song) {
      const s = this.song, evs = s.ev[this.step], sd = this.stepDur(s, this.step);
      for (const e of evs) this.fire(s, e, this.nextT, sd);
      this.step++; this.nextT += sd;
      if (this.step >= s.len) { if (this.loop) this.step = 0; else { this.song = null; } }
    }
  },
  fire(s, e, t, sd) {
    const dur = (e.d || 1) * sd, M = this.musicG, G = this.melG, g = s.gain || 1;
    switch (e.v) {
      case 'lead': this.pulse(t, mtof(e.m), dur, e.vol * 0.8 * g, s.duty, G); this.osc('sawtooth', t, mtof(e.m) * 1.004, dur, e.vol * 0.22 * g, G); break;
      case 'harm': this.pulse(t, mtof(e.m), dur, e.vol * g, s.harmDuty, G); break;
      case 'arp': this.osc('sawtooth', t, mtof(e.m), dur * 0.8, e.vol * 0.7 * g, G); this.pulse(t, mtof(e.m), dur * 0.8, e.vol * 0.5 * g, s.arpDuty, G); break;
      case 'tri': this.osc('triangle', t, mtof(e.m), dur, e.vol, M); break;
      case 'kick': this.osc('sine', t, 150, 0.14, 0.5 * (s.gain < 1 ? 0.6 : 1), M, 42);
        if (s.pump) { const p = G.gain; p.cancelScheduledValues(t); p.setValueAtTime(0.4, t + 0.005); p.linearRampToValueAtTime(1, t + Math.min(0.22, sd * 3.2)); }
        break;
      case 'snare': this.noise(t, 0.11, 0.26, 'bandpass', 2000, 0.8, M); this.osc('triangle', t, 220, 0.07, 0.16, M, 120); break;
      case 'hat': this.noise(t, 0.035, 0.09, 'highpass', 8000, 0.7, M); break;
      case 'ohat': this.noise(t, 0.16, 0.08, 'highpass', 7000, 0.7, M); break;
    }
  },
  duck() {
    if (!this.ok) return;
    const t = this.now(), b = this.musicBase(), p = this.musicG.gain;
    p.cancelScheduledValues(t); p.setValueAtTime(b * 0.5, t); p.setTargetAtTime(b, t + 0.3, 0.08);
  },
  jingle(name) {
    if (!this.ok) return 0;
    const j = JINGLES[name], bd = 60 / j.bpm; let t = this.now() + 0.05, tot = 0;
    for (const [n, beats] of j.n) {
      const d = beats * bd;
      if (n) {
        const m = midiOf(n);
        this.pulse(t, mtof(m), d * 0.95, 0.22, 0.25, this.sfxG);
        this.pulse(t, mtof(m) * 1.005, d * 0.95, 0.1, 0.5, this.sfxG);
        this.osc('triangle', t, mtof(m - 12), d * 0.95, 0.25, this.sfxG);
      }
      t += d; tot += d;
    }
    return tot;
  },
  /* ---- sound effects ---- */
  sfx(name, a) {
    if (!this.ok || this.ctx.state !== 'running') return;
    const t = this.now() + 0.001, S = this.sfxG;
    switch (name) {
      case 'epsp': { // pitch rises with current V (-75..-50 mV -> 200..900 Hz)
        const f = 200 + Math.max(0, Math.min(1, (a + 75) / 25)) * 700;
        this.pulse(t, f, 0.09, 0.16, 0.5, S, f * 1.25); break; }
      case 'spike':
        this.noise(t, 0.04, 0.3, 'highpass', 3500, 0.7, S);
        [84, 88, 91, 96].forEach((m, i) => this.pulse(t + i * 0.035, mtof(m), 0.1, 0.16, 0.25, S));
        this.duck(); break;
      case 'inhib':
        this.osc('sawtooth', t, 120, 0.3, 0.18, S, 60); this.osc('square', t, 123, 0.3, 0.1, S, 62); break;
      case 'tired':
        this.osc('triangle', t, 110, 0.12, 0.3, S, 55); this.noise(t, 0.06, 0.12, 'lowpass', 400, 0.7, S); break;
      case 'growl': {
        const c = this.ctx, o = c.createOscillator(), gn = c.createGain(), l = c.createOscillator(), lg = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t); o.frequency.linearRampToValueAtTime(48, t + 0.5);
        l.frequency.value = 26; lg.gain.value = 0.15; l.connect(lg); lg.connect(gn.gain);
        gn.gain.setValueAtTime(0.18, t); gn.gain.linearRampToValueAtTime(0.0001, t + 0.55);
        o.connect(gn); gn.connect(S); o.start(t); l.start(t); o.stop(t + 0.6); l.stop(t + 0.6); break; }
      case 'move': this.pulse(t, 1100, 0.04, 0.12, 0.5, S); break;
      case 'select': this.pulse(t, 700, 0.05, 0.14, 0.5, S); this.pulse(t + 0.05, 1050, 0.08, 0.14, 0.5, S); break;
      case 'beep': this.pulse(t, 600, 0.12, 0.2, 0.5, S); break;
      case 'go': this.pulse(t, 1200, 0.3, 0.22, 0.5, S); this.pulse(t, 1210, 0.3, 0.1, 0.25, S); break;
      case 'perfect': [76, 83, 88].forEach((m, i) => this.pulse(t + i * 0.05, mtof(m), 0.12, 0.17, 0.25, S)); break;
      case 'great': [72, 79].forEach((m, i) => this.pulse(t + i * 0.06, mtof(m), 0.1, 0.16, 0.5, S)); break;
      case 'miss': this.osc('square', t, 160, 0.18, 0.14, S, 80); break;
      case 'siren': for (let i = 0; i < 6; i++) this.osc('sawtooth', t + i * 0.3, i % 2 ? 900 : 450, 0.3, 0.12, S, i % 2 ? 450 : 900); break;
      case 'explosion': this.noise(t, 1.0, 0.5, 'lowpass', 2500, 0.8, S, 100); this.osc('sawtooth', t, 140, 0.8, 0.3, S, 30); break;
      case 'shuffle': for (let i = 0; i < 8; i++) this.pulse(t + i * 0.04, 300 + Math.random() * 900, 0.05, 0.12, 0.25, S); break;
      case 'tick': this.pulse(t, 500 + (a || 0) * 40, 0.025, 0.1, 0.5, S); break;
      case 'bonus': for (let i = 0; i < 6; i++) this.pulse(t + i * 0.045, mtof(72 + i * 3), 0.1, 0.14, 0.25, S); break;
      case 'hit': this.noise(t, 0.12, 0.35, 'bandpass', 900, 1, S); this.osc('square', t, 300, 0.1, 0.18, S, 90); break;
      case 'ok': this.pulse(t, 880, 0.08, 0.16, 0.5, S); this.pulse(t + 0.07, 1320, 0.14, 0.16, 0.5, S); break;
      case 'bad': this.osc('square', t, 200, 0.25, 0.15, S, 90); break;
      case 'tap': this.pulse(t, a || 500, 0.07, 0.18, 0.5, S); break;
    }
  },
};
