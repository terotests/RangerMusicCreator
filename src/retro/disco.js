// SPDX-License-Identifier: MIT
// The DISCO tab of the Synthwave page: the dance floor from 1975 to 1984.
// The disco hits are all still protected, so every style here plays tunes
// written for this repo in the manner of the time. Only the habits of the
// styles are used (four on the floor with open hats off the beat, octave
// basses, string lines and string runs, a scratching guitar, handclaps,
// cowbell, sequencer basses), never a melody, recording or arrangement by
// anyone else. Each style remixes its own two tunes, as RADIO 1969 does.

import { tune } from './tunes.js';

const NAMES = [
  ['Mirror', 'Velvet', 'Midnight', 'Glitter', 'Saturday', 'Satin', 'Golden', 'Starlight', 'Cosmic', 'Diamond', 'Electric', 'Champagne'],
  ['Fever', 'Groove', 'Parade', 'Shuffle', 'Express', 'Hustle', 'Carousel', 'Boogie', 'Parlour', 'Orbit', 'Strut', 'Shimmer'],
];

const T = (id, name, key, minor, chords, melody) => ({ id, name, by: 'Ranger', source: 'Original, written for Ranger in the style of 1970s disco', key, minor, beats: 4, chords, melody });

// ---- disco fever (1977) -----------------------------------------------------------
const FEVER_THEMES = [
  T('mirrorball', 'Mirrorball', 9, true, 'i i iv iv bVII bVII bIII V',
    'r/0.5 A4/0.5 C5/0.5 E5/1 D5/0.5 C5/1 | E5/1.5 C5/0.5 A4/2 | r/0.5 D5/0.5 F5/0.5 A5/1 G5/0.5 F5/1 | A5/1.5 F5/0.5 D5/2 | '
    + 'r/0.5 G5/0.5 B5/0.5 D6/1 B5/0.5 G5/1 | G5/1 F5/0.5 D5/0.5 B4/1 D5/1 | E5/1 G5/1 C6/1.5 B5/0.5 | B5/1 G#5/1 E5/2'),
  T('saturdayorbit', 'Saturday Orbit', 0, false, 'I vi ii V I vi IV-V I',
    'G4/0.5 C5/0.5 E5/0.5 G5/1.5 E5/1 | A5/1 G5/0.5 E5/0.5 C5/2 | A4/0.5 D5/0.5 F5/0.5 A5/1.5 F5/1 | G5/1 F5/0.5 D5/0.5 B4/2 | '
    + 'G4/0.5 C5/0.5 E5/0.5 G5/1.5 C6/1 | C6/1 A5/0.5 G5/0.5 E5/2 | F5/0.5 A5/0.5 C6/1 B5/0.5 G5/0.5 D5/1 | C5/3 r/1'),
];

// ---- philly strings (1975) ---------------------------------------------------------
const PHILLY_THEMES = [
  T('velvetrope', 'Velvet Rope', 5, false, 'Imaj7 vi7 ii7 V7 iii7 vi7 ii7-V7 Imaj7',
    'A5/1.5 C6/0.5 A5/1 F5/1 | F5/1.5 A5/0.5 F5/1 D5/1 | r/0.5 G5/0.5 Bb5/0.5 D6/0.5 C6/1 Bb5/1 | Bb5/1 G5/1 E5/2 | '
    + 'r/0.5 E5/0.5 G5/0.5 C6/0.5 A5/2 | r/0.5 D5/0.5 F5/0.5 A5/0.5 C6/2 | Bb5/1 G5/1 E5/1 G5/1 | F5/3 r/1'),
  T('champagne', 'Champagne Elevator', 2, true, 'i7 iv7 bVII7 bIIImaj7 bVImaj7 iiø V7 i7',
    'D5/0.5 F5/0.5 A5/1 C6/1 A5/1 | Bb5/1.5 G5/0.5 D5/2 | C5/0.5 E5/0.5 G5/1 Bb5/1 G5/1 | A5/1.5 F5/0.5 C5/2 | '
    + 'Bb4/0.5 D5/0.5 F5/1 A5/1 F5/1 | G5/1.5 E5/0.5 Bb4/2 | A4/0.5 C#5/0.5 E5/1 G5/1 E5/1 | D5/3 r/1'),
];

// ---- space disco (1978) ------------------------------------------------------------
const COSMIC_THEMES = [
  T('laserlagoon', 'Laser Lagoon', 4, true, 'i bVI bVII i i bVI bVII V',
    'E4/0.75 G4/0.75 B4/0.5 E5/2 | E5/0.75 D5/0.75 C5/0.5 G4/2 | F#4/0.75 A4/0.75 D5/0.5 F#5/2 | G5/1 E5/1 B4/2 | '
    + 'E4/0.75 G4/0.75 B4/0.5 E5/1 G5/1 | G5/0.75 E5/0.75 C5/0.5 E5/2 | F#5/0.75 D5/0.75 A4/0.5 D5/1 F#5/1 | F#5/1 D#5/1 B4/2'),
  T('cometlounge', 'Comet Lounge', 9, true, 'i i bVII bVII bVI bVI V V',
    'A4/1 r/0.5 A4/0.5 C5/0.5 E5/0.5 A5/1 | G5/0.5 E5/0.5 C5/1 E5/2 | G4/1 r/0.5 G4/0.5 B4/0.5 D5/0.5 G5/1 | F5/0.5 D5/0.5 B4/1 D5/2 | '
    + 'F4/1 r/0.5 F4/0.5 A4/0.5 C5/0.5 F5/1 | E5/0.5 C5/0.5 A4/1 C5/2 | E4/0.5 G#4/0.5 B4/0.5 E5/0.5 G#5/1 B5/1 | B5/0.5 G#5/0.5 E5/1 E5/2'),
];

// ---- hi-nrg (1984) -----------------------------------------------------------------
const HINRG_THEMES = [
  T('heartbeat', 'Heartbeat Express', 7, false, 'I V vi IV I V IV-V I',
    'B4/0.5 D5/0.5 G5/1 B5/0.5 G5/0.5 D5/1 | A5/1 F#5/0.5 D5/0.5 A4/2 | B4/0.5 E5/0.5 G5/1 B5/0.5 G5/0.5 E5/1 | G5/1 E5/0.5 C5/0.5 E5/2 | '
    + 'B4/0.5 D5/0.5 G5/1 B5/0.5 D6/0.5 B5/1 | A5/1 F#5/0.5 A5/0.5 D6/2 | C6/0.5 G5/0.5 E5/1 D5/0.5 F#5/0.5 A5/1 | G5/3 r/1'),
  T('neoncarousel', 'Neon Carousel', 11, true, 'i bVI bIII bVII i bVI iv V',
    'F#5/0.5 r/0.5 F#5/0.5 D5/0.5 B4/1 D5/1 | G5/0.5 r/0.5 G5/0.5 D5/0.5 B4/1 D5/1 | A5/0.5 r/0.5 A5/0.5 F#5/0.5 D5/1 F#5/1 | E5/1 C#5/1 A4/2 | '
    + 'F#5/0.5 r/0.5 F#5/0.5 D5/0.5 B4/1 B5/1 | B5/0.5 r/0.5 B5/0.5 G5/0.5 D5/1 G5/1 | G5/1 E5/1 B4/1 E5/1 | F#5/1 A#5/1 C#5/2'),
];

// ---- boogie (1981) -----------------------------------------------------------------
const BOOGIE_THEMES = [
  T('rollerrink', 'Roller Rink', 2, true, 'i7 IV7 i7 IV7 bVImaj7 bVII7 i7 i7',
    'D5/0.5 F5/0.5 r/0.5 A5/0.5 C6/1 A5/1 | B5/0.5 A5/0.5 G5/1 D5/2 | D5/0.5 F5/0.5 r/0.5 A5/0.5 C6/1 D6/1 | B5/0.5 D6/0.5 B5/1 G5/2 | '
    + 'r/0.5 F5/0.5 A5/0.5 Bb5/0.5 D6/1 Bb5/1 | r/0.5 G5/0.5 Bb5/0.5 C6/0.5 E5/1 G5/1 | A5/1 F5/0.5 D5/0.5 F5/1 A5/1 | D5/3 r/1'),
  T('glittershuttle', 'Glitter Shuttle', 0, false, 'Imaj7 iii7 IV V7 Imaj7 iii7 ii7-V7 I',
    'E5/1 G5/0.5 B5/1 G5/0.5 E5/1 | D5/0.5 E5/0.5 G5/1 B4/2 | F5/1 A5/0.5 C6/1 A5/0.5 F5/1 | D5/0.5 F5/0.5 G5/1 B4/2 | '
    + 'E5/1 G5/0.5 B5/1 C6/0.5 G5/1 | B5/0.5 G5/0.5 E5/1 G5/2 | A5/1 F5/1 G5/1 B5/1 | C6/3 r/1'),
];

export const DISCO_THEMES = [...FEVER_THEMES, ...PHILLY_THEMES, ...COSMIC_THEMES, ...HINRG_THEMES, ...BOOGIE_THEMES];

// ---- the styles ----------------------------------------------------------------------

// The octave bass of the dance floor: the root on the beat, its octave off it,
// and a step up to the next bar on the last eighth.
const OCT = [[0, 0.4, 'R'], [0.5, 0.35, 'O'], [1, 0.4, 'R'], [1.5, 0.35, 'O'], [2, 0.4, 'R'], [2.5, 0.35, 'O'], [3, 0.4, 'R'], [3.5, 0.35, '5']];
// A busier line: the root pushed a sixteenth early, fifths and octaves between.
const FUNK = [[0, 0.7, 'R'], [0.75, 0.25, 'R'], [1.5, 0.4, 'O'], [2, 0.45, 'R'], [2.5, 0.25, '5'], [2.75, 0.25, '5'], [3, 0.4, 'O'], [3.5, 0.4, '5']];
// A sequencer: sixteenths, the octave on every third one.
const SEQ = Array.from({ length: 16 }, (_, k) => [k * 0.25, 0.2, k % 4 === 2 ? 'O' : k % 8 === 7 ? '5' : 'R']);
// Hi-NRG: the bass answers the kick off the beat, an octave up.
const BOUNCE = [[0, 0.2, 'R'], [0.5, 0.4, 'O'], [1, 0.2, 'R'], [1.5, 0.4, 'O'], [2, 0.2, 'R'], [2.5, 0.4, 'O'], [3, 0.2, 'R'], [3.25, 0.2, 'R'], [3.5, 0.4, 'O']];
// The scratching guitar: short chords on the sixteenths around the backbeat.
const CHANK = [[0.5, 0.2], [0.75, 0.2], [1.5, 0.2], [2.5, 0.2], [2.75, 0.2], [3.5, 0.2]];
const CLAV = [[0, 0.2], [0.75, 0.2], [1.5, 0.2], [2.25, 0.2], [3, 0.2], [3.5, 0.2]];

const COMMON = { tab: 'disco', names: NAMES, cells: 'synth', soloUnit: 0.25, bassLo: 33, crash: 'crash', fill: 'toms', riser: true };
// The beat sits under the tune.
// (measured per section on STAR PARTY: drums and bass were 9 dB over the strings before this)
const KIT = { kick: 0.72, snare: 0.62, clap: 0.65, hat: 0.7, tamb: 0.65, cow: 0.6, ebass: 0.78, bass: 0.78 };

export const DISCO_STYLES = {
  fever: {
    ...COMMON,
    name: 'DISCO FEVER', desc: '1977: four on the floor, an octave bass, a scratching guitar, strings with runs and brass answers',
    bpm: [114, 122], keys: [9, 4, 2, 7], minor: 0.6, harmony: 'triad', themes: FEVER_THEMES,
    progs: { A: ['I vi ii V I vi IV-V I'], B: ['IV V iii vi ii V I I', 'vi ii V I IV ii V V'], intro: ['I vi'] },
    minorProgs: { A: ['i i iv iv bVII bVII bIII V'], B: ['iv bVII bIII bVI iv bVII V V', 'bVI bVII i i bVI bVII V V'], intro: ['i iv'] },
    melodyLo: 62, melodyHi: 86,
    lead: { A: ['vln'], B: ['brass', 'vln'], A2: ['vln', 'brass', 'bell'], solo: ['lead', 'ep'], octUp: 'bell' },
    leadArt: { vln: 'sus', brass: 'sus', lead: 'soft' },
    parts: [
      { fn: 'bass', i: 'ebass', grid: OCT, a: 'sus' },
      { fn: 'comp', i: 'gtr', grid: CHANK, a: 'soft', center: 64, n: 3 },
      { fn: 'comp', i: 'ep', pat: 'ep', center: 60, n: 3, min: 0.4 },
      { fn: 'comp', i: 'clav', grid: CLAV, a: 'hit', center: 57, n: 2, min: 0.5, out: ['B'] },
      { fn: 'comp', i: 'pad', center: 64, n: 3, min: 0.55 },
      { fn: 'brass', top: 'brass', low: 'brass', pat: 'stabs', p: 0.7, min: 0.6, center: 60, out: ['B'] },
      { fn: 'run', i: 'vln', every: 4, min: 0.45 },
    ],
    drums: 'disco', lift: [1, 2],
    mix: { ...KIT, gtr: 0.8, clav: 0.7, ep: 0.8 },
    ending: ['vln', 'brass', 'ep'], endBass: 'ebass',
  },
  philly: {
    ...COMMON,
    name: 'PHILLY STRINGS', desc: '1975: a string melody over soft sevenths, electric piano, a walking octave bass and tambourine',
    bpm: [104, 114], keys: [5, 0, 10, 3], minor: 0.35, cells: 'lounge', themes: PHILLY_THEMES,
    progs: { A: ['Imaj7 vi7 ii7 V7 iii7 vi7 ii7-V7 Imaj7'], B: ['IVmaj7 iii7 ii7 V7 IVmaj7 iii7 ii7 V7', 'ii7 V7 Imaj7 vi7 ii7 V7 iii7 VI7'], intro: ['Imaj7 ii7'] },
    minorProgs: { A: ['i7 iv7 bVII7 bIIImaj7 bVImaj7 iiø V7 i7'], B: ['iv7 bVII7 bIIImaj7 bVImaj7 iv7 bVII7 V7 V7'], intro: ['i7 iv7'] },
    melodyLo: 62, melodyHi: 88,
    lead: { A: ['vln'], B: ['ep', 'bell'], A2: ['vln', 'brass'], solo: ['ep', 'lead'] },
    leadArt: { vln: 'sus', brass: 'sus', lead: 'soft' },
    parts: [
      { fn: 'bass', i: 'ebass', grid: FUNK, a: 'sus' },
      { fn: 'comp', i: 'ep', pat: 'ep', center: 62, n: 4 },
      { fn: 'comp', i: 'gtr', grid: [[1, 0.2], [2.5, 0.2], [3, 0.2]], a: 'soft', center: 66, n: 3, min: 0.4 },
      { fn: 'comp', i: 'pad', a: 'soft', center: 66, n: 4, min: 0.45 },
      { fn: 'comp', i: 'vox', center: 64, n: 3, min: 0.8 },
      { fn: 'sparkle', i: 'bell', p: 0.25, min: 0.55, lo: 79 },
      { fn: 'run', i: 'vln', every: 8, min: 0.4, out: ['A', 'A2'] },
    ],
    drums: 'philly', lift: [0, 1, 2],
    mix: { ...KIT, ep: 0.85, gtr: 0.8 },
    ending: ['vln', 'ep', 'bell'], endBass: 'ebass',
  },
  cosmic: {
    ...COMMON,
    name: 'SPACE DISCO', desc: '1978: a sequencer bass in sixteenths, a robot choir, laser toms and a synth lead among the stars',
    bpm: [116, 126], keys: [4, 9, 11, 2], minor: 1, harmony: 'triad', themes: COSMIC_THEMES,
    progs: { A: ['vi IV V vi vi IV V III'], B: ['IV V vi vi IV V III III'], intro: ['vi IV'] },
    minorProgs: { A: ['i bVI bVII i i bVI bVII V', 'i i bVII bVII bVI bVI V V'], B: ['bVI bVII i i bVI bVII V V', 'iv iv bVII bVII bVI bVI V V'], intro: ['i bVII'] },
    melodyLo: 60, melodyHi: 86,
    lead: { A: ['lead'], B: ['vox', 'bell'], A2: ['lead', 'vln'], solo: ['lead', 'bell'] },
    leadArt: {},
    parts: [
      { fn: 'bass', i: 'bass', grid: SEQ, a: 'sus' },
      { fn: 'arp', i: 'arp', unit: 0.25, shape: 'pattern', lo: 57, span: 2, min: 0.45, legato: 0.7 },
      { fn: 'comp', i: 'vox', center: 62, n: 3 },
      { fn: 'comp', i: 'str', center: 70, n: 3, min: 0.6 },
      { fn: 'fx', i: 'etom', every: 4, at: 3, p: 0.8, lo: 50, hi: 62, b: 3.5, d: 0.5, min: 0.4 },
      { fn: 'comp', i: 'clav', grid: CLAV, a: 'hit', center: 57, n: 2, min: 0.7 },
    ],
    drums: 'cosmic', lift: [0, 2],
    mix: { ...KIT, arp: 0.8, clav: 0.6 },
    ending: ['vox', 'str', 'bell'], endBass: 'bass',
  },
  hinrg: {
    ...COMMON,
    name: 'HI-NRG', desc: '1984: fast, a bass that bounces off the kick, cowbell, handclaps, brass stabs and a bell hook',
    bpm: [126, 134], keys: [7, 2, 11, 4], minor: 0.5, harmony: 'triad', themes: HINRG_THEMES,
    progs: { A: ['I V vi IV I V IV-V I'], B: ['vi IV I V vi IV V V', 'IV V vi vi IV V I I'], intro: ['I V'] },
    minorProgs: { A: ['i bVI bIII bVII i bVI iv V'], B: ['bVI bVII i i bVI bVII V V'], intro: ['i bVI'] },
    melodyLo: 64, melodyHi: 88,
    lead: { A: ['bell', 'lead'], B: ['lead'], A2: ['brass', 'bell', 'lead'], solo: ['lead', 'bell'] },
    leadArt: { lead: 'soft' },
    parts: [
      { fn: 'bass', i: 'bass', grid: BOUNCE, a: 'sus' },
      { fn: 'brass', top: 'brass', low: 'brass', pat: 'stabs', p: 0.85, min: 0.4, center: 60 },
      { fn: 'arp', i: 'arp', unit: 0.25, shape: 'updown', lo: 57, span: 2, min: 0.55, legato: 0.7 },
      { fn: 'comp', i: 'pad', center: 64, n: 3, min: 0.5 },
      { fn: 'comp', i: 'str', center: 72, n: 3, min: 0.8 },
    ],
    drums: 'hinrg', lift: [1, 2, 2],
    mix: { ...KIT, cow: 0.6, arp: 0.75 },
    ending: ['pad', 'brass', 'bell'], endBass: 'bass',
  },
  boogie: {
    ...COMMON,
    name: 'BOOGIE', desc: '1981: slower and funky, a rubbery synth bass, handclaps, electric piano and a gliding lead',
    bpm: [104, 112], keys: [2, 7, 0, 9], minor: 0.5, themes: BOOGIE_THEMES,
    progs: { A: ['Imaj7 iii7 IV V7 Imaj7 iii7 ii7-V7 I'], B: ['IVmaj7 V7 iii7 vi7 ii7 V7 Imaj7 Imaj7'], intro: ['Imaj7 IVmaj7'] },
    minorProgs: { A: ['i7 IV7 i7 IV7 bVImaj7 bVII7 i7 i7'], B: ['bVImaj7 bVII7 i7 i7 bVImaj7 bVII7 V7 V7'], intro: ['i7 IV7'] },
    melodyLo: 62, melodyHi: 86,
    lead: { A: ['lead'], B: ['ep', 'bell'], A2: ['lead', 'brass'], solo: ['lead', 'ep'] },
    leadArt: {},
    parts: [
      { fn: 'bass', i: 'bass', grid: FUNK, a: 'sus' },
      { fn: 'comp', i: 'ep', pat: 'ep', center: 62, n: 4 },
      { fn: 'comp', i: 'gtr', grid: CHANK, a: 'soft', center: 66, n: 3, min: 0.45 },
      { fn: 'comp', i: 'clav', grid: CLAV, a: 'hit', center: 57, n: 2, min: 0.55 },
      { fn: 'comp', i: 'pad', a: 'soft', center: 66, n: 3, min: 0.6 },
      { fn: 'sparkle', i: 'bell', p: 0.2, min: 0.7, lo: 79 },
    ],
    drums: 'boogie', lift: [0, 1],
    mix: { ...KIT, gtr: 0.75, clav: 0.7, ep: 0.85 },
    ending: ['ep', 'pad', 'bell'], endBass: 'bass',
  },
};

// ---- a finished track ---------------------------------------------------------------
// STAR PARTY: the disco number of Trade Frontier's dance demo, written out in
// full (theme and chorus) so it is the same tune every time it is rendered.
export const DISCO_PIECES = {
  starparty: {
    id: 'starparty', name: 'Star Party', tab: 'disco', source: 'Original, written for Ranger and Trade Frontier', tag: 'Original · MIT',
    style: 'fever', bpm: 120, key: 9, minor: true, lift: 2, intro: 'i iv',
    sections: {
      A: {
        chords: 'i i bVI bVII i i bVI V',
        melody: tune('A4/0.5 C5/0.5 E5/0.5 A5/1 G5/0.5 E5/1 | r/0.5 E5/0.5 G5/0.5 E5/0.5 C5/1 A4/1 | A4/0.5 C5/0.5 F5/0.5 A5/1 G5/0.5 F5/1 | r/0.5 D5/0.5 G5/0.5 B5/0.5 A5/1 G5/1 | '
          + 'A4/0.5 C5/0.5 E5/0.5 A5/1 C6/0.5 A5/1 | r/0.5 E5/0.5 G5/0.5 A5/0.5 C6/2 | C6/1 A5/0.5 F5/0.5 A5/1 C6/1 | B5/1.5 G#5/0.5 E5/2'),
      },
      B: {
        chords: 'iv bVII bIII bVI iv bVII V V',
        melody: tune('F5/1.5 E5/0.5 D5/1 A5/1 | G5/1.5 F5/0.5 D5/1 B4/1 | E5/1.5 D5/0.5 C5/1 G5/1 | F5/1.5 E5/0.5 C5/1 A4/1 | '
          + 'D5/0.5 F5/0.5 A5/1 D6/2 | D6/1 B5/0.5 G5/0.5 B5/2 | B5/1 G#5/1 E5/1 G#5/1 | B5/2 r/0.5 E5/0.5 G#5/0.5 B5/0.5'),
      },
    },
    form: ['intro', 'A', 'A', 'B', 'A', 'solo', 'B', 'A2', 'A2', 'outro'],
  },
};
