// SPDX-License-Identifier: MIT
// The song composer shared by the Space Age and Synthwave pages. It writes an
// original song (an 8-bar A tune, an 8-bar B tune, an intro) from a style's
// chord progressions and melody rhythms, then arranges it bar by bar through a
// form (intro, A, A, B, A, solo, B, A again louder, outro, final chord), with
// the style's bass line, comping, pads, ostinatos, drums and fills, each
// layer coming in as the music builds. Public-domain pieces replace the
// written tunes with their own melody and chords.
//
// A bar is { beats, bpm, events, info }; events are
// { i: player, a: articulation, b: beat, d: beats, m: midi, v: 0..1 }.
// Pure (no Web Audio), so it runs in node tests and offline renders.

import { Rng } from '../rng.js';
import { bars as chordBars, pcs as chordPcs, fourPcs, chordAt, scalePcs, snap, fit, NAMES, swingEvents } from '../jazz/theory.js';
import { chordName } from '../jazz/ragtime.js';
import { THEMES } from './themes.js';
import { tune } from './tunes.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pc = (m) => ((m % 12) + 12) % 12;
const isIn = (m, ps) => ps.includes(pc(m));

// ---- melody rhythms -----------------------------------------------------------
// One-bar cells: [beat, length]. Grouped by feel; 'end' cells close a phrase.

export const CELLS = {
  lounge: {
    main: [
      [[0, 1.5], [1.5, 0.5], [2, 2]],
      [[0, 1], [1, 1], [2, 1.5], [3.5, 0.5]],
      [[0.5, 0.5], [1, 1], [2, 2]],
      [[0, 2], [2, 1], [3, 1]],
      [[0, 1.5], [1.5, 1.5], [3, 1]],
      [[0, 0.5], [0.5, 0.5], [1, 1], [2, 2]],
    ],
    long: [[[0, 4]], [[0, 2], [2, 2]], [[0, 3], [3, 1]], [[0, 1], [1, 3]]],
    end: [[[0, 4]], [[0, 2], [2, 2]], [[0, 3]]],
  },
  latin: {
    main: [
      [[0, 0.5], [0.5, 1], [1.5, 0.5], [2, 1], [3, 1]],
      [[0, 1.5], [1.5, 1], [2.5, 1.5]],
      [[0.5, 0.5], [1, 0.5], [1.5, 1], [2.5, 0.5], [3, 1]],
      [[0, 1], [1, 0.5], [1.5, 0.5], [2, 2]],
      [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 1.5], [3, 1]],
    ],
    long: [[[0, 2], [2, 2]], [[0, 1.5], [1.5, 2.5]], [[0, 3], [3, 1]]],
    end: [[[0, 1.5], [1.5, 2.5]], [[0, 4]], [[0, 2]]],
  },
  float: {
    main: [[[0, 3], [3, 1]], [[0, 2], [2, 2]], [[0, 4]], [[0, 1], [1, 3]], [[0, 2.5], [2.5, 1.5]]],
    long: [[[0, 4]], [[0, 2], [2, 2]]],
    end: [[[0, 4]]],
  },
  waltz: {
    main: [[[0, 2], [2, 1]], [[0, 1], [1, 1], [2, 1]], [[0, 1.5], [1.5, 0.5], [2, 1]], [[0, 3]], [[0, 1], [1, 2]]],
    long: [[[0, 3]], [[0, 2], [2, 1]]],
    end: [[[0, 3]]],
  },
  synth: {
    main: [
      [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 1], [2.5, 1.5]],
      [[0, 1.5], [1.5, 1.5], [3, 1]],
      [[0, 0.75], [0.75, 0.75], [1.5, 0.5], [2, 2]],
      [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1.5], [3.5, 0.5]],
      [[0, 1], [1, 1], [2, 0.5], [2.5, 1.5]],
      [[0, 0.75], [0.75, 0.75], [1.5, 0.75], [2.25, 1.75]],
    ],
    long: [[[0, 2], [2, 2]], [[0, 1.5], [1.5, 2.5]], [[0, 4]], [[0, 3], [3, 1]]],
    end: [[[0, 4]], [[0, 2], [2, 2]], [[0, 1.5], [1.5, 2.5]]],
  },
};

// ---- voicing ------------------------------------------------------------------

// Notes of a chord as pitch classes: four-note jazz sound or a plain triad
// (with an added ninth when asked).
export function chordTones(key, ch, S) {
  if (S.harmony === 'triad') {
    const t = chordPcs(key, ch).slice(0, 3);
    // The added ninth only where it belongs to the key (not on iii, or on V in minor).
    const ninth = (key + ch.r + 2) % 12;
    const sc = (S.isMinor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x) => (key + x) % 12);
    return S.add9 && sc.includes(ninth) ? [...t, ninth] : t;
  }
  return fourPcs(key, ch);
}

// Close voicing of `pcs` around `center`, moving as little as possible from `prev`.
export function voice(pcs, center, prev, n = pcs.length) {
  let best = null;
  let bestScore = Infinity;
  for (let inv = 0; inv < pcs.length; inv++) {
    const order = [...pcs.slice(inv), ...pcs.slice(0, inv)].slice(0, n);
    for (const base of [center - 7, center - 2, center + 3]) {
      const out = [];
      let m = base - 1;
      for (const p of order) {
        m = snap(m + 1, [p], 1);
        while (pc(m) !== p) m++;
        out.push(m);
      }
      const mid = (out[0] + out[out.length - 1]) / 2;
      let score = Math.abs(mid - center) * 0.6;
      if (prev?.length) score += out.reduce((a, x, k) => a + Math.abs(x - (prev[k] ?? prev[prev.length - 1])), 0) / out.length;
      if (score < bestScore) [best, bestScore] = [out, score];
    }
  }
  return best;
}

// ---- melodies -----------------------------------------------------------------

function scaleOf(key, S, minor) {
  const sc = minor ? S.minorScale || [0, 2, 3, 5, 7, 8, 10] : S.scale || [0, 2, 4, 5, 7, 9, 11];
  return sc.map((x) => (key + x) % 12);
}

function scaleStep(m, steps, scale) {
  let x = m;
  const dir = Math.sign(steps);
  for (let k = 0; k < Math.abs(steps); k++) {
    x += dir;
    while (!isIn(x, scale)) x += dir;
  }
  return x;
}

const strongBeat = (b, beats) => Math.abs(b - Math.round(b)) < 1e-6 && (Math.round(b) % 2 === 0 || beats === 3);

// Pitch classes a melody may use over a chord: its chord tones on strong or
// long notes; on short weak notes, the key's scale notes that also fit the
// chord (so a minor key's flat seventh is not played over a major V).
function notesFor(key, ch, S, keyScale) {
  const tones = chordTones(key, ch, S);
  const cs = scalePcs(key, ch);
  const passing = keyScale.filter((p) => cs.includes(p));
  return { tones, passing: [...new Set([...passing, ...tones])] };
}

const isAnchor = (b, d, k, beats) => k === 0 || d >= 1 || Math.abs(b - Math.round(b)) < 1e-6 && (Math.round(b) % 2 === 0 || beats === 3);

// Nearest pitch with a pitch class in `ps` (ties go up).
function nearest(m, ps) {
  for (let k = 0; k < 12; k++) {
    if (isIn(m + k, ps)) return m + k;
    if (isIn(m - k, ps)) return m - k;
  }
  return m;
}

// One bar of tune on `rhythm`: chord tones on the strong and long notes,
// moving mostly by step towards `goal`, and stepwise passing or neighbour
// notes between them. `fixed` keeps given pitches where they still fit.
function lineBar(rng, rhythm, chords, key, S, keyScale, prev, lo, hi, goal, fixed = null) {
  const out = rhythm.map(([b, d], k) => ({ b, d, m: null, anchor: isAnchor(b, d, k, S.beats) }));
  let last = prev;
  const n = out.length;
  // Strong notes first.
  out.forEach((x, k) => {
    if (!x.anchor) return;
    const { tones } = notesFor(key, chordAt(chords, x.b), S, keyScale);
    if (fixed?.[k] != null) {
      x.m = clamp(nearest(fixed[k], tones), lo, hi);
      if (!isIn(x.m, tones)) x.m = nearest(clamp(fixed[k], lo + 2, hi - 2), tones);
      last = x.m;
      return;
    }
    const want = last + (goal - last) * Math.min(1, (k + 1) / n);
    let best = null;
    let bestScore = Infinity;
    for (let m = Math.max(lo, last - 9); m <= Math.min(hi, last + 9); m++) {
      if (!isIn(m, tones)) continue;
      const step = Math.abs(m - last);
      let sc = step * 0.55 + Math.abs(m - want) * 0.6 + rng.next() * 1.6;
      if (step === 0) sc += 1.2;
      if (step > 7) sc += 3;
      if (sc < bestScore) [best, bestScore] = [m, sc];
    }
    x.m = best ?? clamp(nearest(last, tones), lo, hi);
    last = x.m;
  });
  // Then the weak notes, stepping from the note before towards the next strong one.
  let before = prev;
  out.forEach((x, k) => {
    if (x.m != null) {
      before = x.m;
      return;
    }
    const { passing } = notesFor(key, chordAt(chords, x.b), S, keyScale);
    if (fixed?.[k] != null && isIn(fixed[k], passing)) {
      x.m = clamp(fixed[k], lo, hi);
      before = x.m;
      return;
    }
    const next = out.slice(k + 1).find((y) => y.m != null)?.m ?? goal;
    let dir = Math.sign(next - before);
    if (!dir) dir = rng.chance(0.5) ? 1 : -1;
    let m = scaleStep(before, dir, passing);
    if (m === next && Math.abs(next - before) > 2) m = scaleStep(m, -dir, passing);
    x.m = clamp(m, lo, hi);
    before = x.m;
  });
  return out.map(({ b, d, m }) => ({ b, d, m }));
}

// An 8-bar tune, the way pop and lounge tunes are built: a two-bar idea,
// the same rhythm answered higher, the idea again (refitted to its chords),
// a rising bar and a cadence on the root. B (the chorus or bridge) sits in
// the same register as A and comes down, so it does not strain upwards.
export function writeMelody(rng, S, key, minor, bars, kind, lo, hi, around = null, rhythms = null) {
  const cells = CELLS[S.cells] || CELLS.lounge;
  const pool = kind === 'B' ? [...cells.long, ...cells.main.slice(0, 3)] : cells.main;
  const keyScale = scaleOf(key, S, minor);
  const n = bars.length;
  const c0 = rhythms?.[0] || rng.pick(pool);
  const c1 = rhythms?.[1] || rng.pick(pool);
  const c2 = rhythms?.[2] || rng.pick(pool);
  const cEnd = rhythms?.[3] || rng.pick(cells.end);
  const span = hi - lo;
  const center = around ?? Math.round(lo + span * 0.42);
  // Where each bar of the phrase heads, relative to the centre.
  const shape = kind === 'B' ? [1, 0, 2, -1, 1, -1, 0, -3] : [0, 2, 2, 4, 0, 2, 5, -1];
  let prev = nearest(center + (kind === 'B' ? 1 : 0), chordTones(key, bars[0][0], S));
  const out = [];
  for (let i = 0; i < n; i++) {
    const ph = i % 8;
    const goal = clamp(center + shape[ph], lo + 2, hi - 3);
    let notes;
    if (ph === 7 || i === n - 1) {
      let m = prev + 1;
      notes = cEnd.map(([b, d], k) => {
        const ch = chordAt(bars[i], b);
        const root = (key + ch.r) % 12;
        const tones = ch.r === 0 ? [root, (root + (minor ? 3 : 4)) % 12] : chordTones(key, ch, S);
        if (k === cEnd.length - 1 && ch.r === 0) m = nearest(m - 1, [root]);
        else m = nearest(m - 2, tones);
        if (m < lo) m += 12;
        if (m > hi) m -= 12;
        return { b, d, m };
      });
    } else if (ph === 4 || ph === 5) {
      const src = out[i - 4];
      notes = lineBar(rng, src.map((x) => [x.b, x.d]), bars[i], key, S, keyScale, prev, lo, hi, goal, src.map((x) => x.m));
    } else {
      const cell = ph === 0 || ph === 2 ? c0 : ph === 1 || ph === 3 ? c1 : c2;
      notes = lineBar(rng, cell, bars[i], key, S, keyScale, prev, lo, hi, goal);
    }
    out.push(notes);
    if (notes.length) prev = notes[notes.length - 1].m;
  }
  return out;
}

// The solo is a variation on the tune, not a new line: the A melody keeps
// its notes and rhythm, the second half of the phrase goes up an octave
// when it fits, and a held note may lead into the next one with one or two
// eighth-note steps. So the idea never gets lost under runs.
function soloBar(rng, S, key, minor, chords, lo, hi, theme, prev, energy, barIn = 0) {
  const keyScale = scaleOf(key, S, minor);
  const beats = S.beats;
  const up = barIn % 8 >= 4 && theme.every((x) => x.m + 12 <= hi);
  const skel = theme.map((x) => ({ ...x, m: clamp(x.m + (up ? 12 : 0), lo, hi) }));
  const out = [];
  skel.forEach((x, k) => {
    const next = skel[k + 1];
    const end = next?.b ?? beats;
    const room = end - x.b;
    const { tones } = notesFor(key, chordAt(chords, x.b), S, keyScale);
    const m0 = isIn(x.m, tones) || x.d < 1 ? x.m : nearest(x.m, tones);
    const steps = next ? Math.abs(next.m - m0) : 0;
    if (!next || room < 1.5 || steps < 3 || steps > 7 || !rng.chance(0.35 + 0.3 * energy)) {
      out.push({ b: x.b, d: Math.min(x.d, room), m: m0 });
      return;
    }
    const runN = steps >= 5 ? 2 : 1;
    const start = end - runN * 0.5;
    out.push({ b: x.b, d: start - x.b, m: m0 });
    let m = m0;
    const dir = Math.sign(next.m - m0);
    for (let j = 0; j < runN; j++) {
      const { passing } = notesFor(key, chordAt(chords, start + j * 0.5), S, keyScale);
      m = clamp(scaleStep(m, dir, passing), lo, hi);
      out.push({ b: start + j * 0.5, d: 0.48, m });
    }
  });
  return out;
}

// ---- the parts ----------------------------------------------------------------
// Each takes the bar context and returns events.

const bassRoot = (c, ch) => fit((c.key + ch.r) % 12 + 36, c.bassLo, c.bassLo + 11);
const fifthOf = (root, c) => (root + 7 <= c.bassLo + 16 ? root + 7 : root - 5);

const BASS = {
  bossa: [[0, 1.5, 'R'], [1.5, 0.5, '5'], [2, 1.5, '5'], [3.5, 0.5, 'R']],
  beguine: [[0, 1.5, 'R'], [1.5, 0.5, 'R'], [2, 2, '5']],
  chacha: [[0, 1, 'R'], [1, 1, '5'], [2, 1, 'R'], [3, 0.5, '5'], [3.5, 0.5, '5']],
  two: [[0, 2, 'R'], [2, 2, '5']],
  waltz: [[0, 1, 'R']],
  pedal: [[0, 4, 'R']],
  drive8: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b) => [b, 0.45, 'R']),
  octave8: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b, k) => [b, 0.4, k % 2 ? 'O' : 'R']),
  gallop: [0, 0.5, 0.75, 1, 1.5, 1.75, 2, 2.5, 2.75, 3, 3.5, 3.75].map((b) => [b, 0.22, 'R']),
  dream: [[0, 0.7, 'R'], [0.75, 0.7, 'R'], [1.5, 0.5, 'O'], [2, 0.7, 'R'], [2.75, 0.7, 'R'], [3.5, 0.5, '5']],
  sub: [[0, 2, 'R'], [2, 2, 'R']],
};

function bassPart(c, spec) {
  const pat = spec.grid || BASS[spec.pat];
  const out = [];
  const beats = c.beats;
  for (const [b, d, what] of pat) {
    if (b >= beats) continue;
    const ch = chordAt(c.chords, b);
    let root = bassRoot(c, ch);
    let m = what === 'R' ? root : what === 'O' ? root + 12 : fifthOf(root, c);
    // Anticipate the next bar's root on the last eighth of driving lines.
    if ((spec.pat === 'drive8' || spec.pat === 'gallop') && b >= beats - 0.5 && c.nextChord && c.rng.chance(0.5)) m = bassRoot(c, c.nextChord);
    if (spec.pat === 'pedal' && b === 0 && c.chords.length > 1) {
      for (const k of c.chords) out.push({ i: spec.i, a: spec.a || 'sus', b: k.at, d: beats - k.at, m: bassRoot(c, k), v: c.vel(0.7) });
      return out;
    }
    const dd = spec.pat === 'pedal' ? beats : spec.pat === 'waltz' ? 1 : Math.min(d, beats - b);
    out.push({ i: spec.i, a: spec.a || 'pizz', b, d: dd, m, v: c.vel(b === 0 ? 0.78 : 0.66) });
  }
  // Walking line instead when asked.
  return out;
}

function walkPart(c, spec) {
  const out = [];
  let m = c.state.walk ?? bassRoot(c, c.chords[0]);
  for (let b = 0; b < c.beats; b++) {
    const ch = chordAt(c.chords, b);
    const tones = chordTones(c.key, ch, c.S);
    if (b === 0 || chordAt(c.chords, b - 1) !== ch) m = bassRoot(c, ch);
    else if (b === c.beats - 1 && c.nextChord) m = bassRoot(c, c.nextChord) + (c.rng.chance(0.5) ? 1 : -1);
    else m = snap(m + (c.rng.chance(0.6) ? 3 : -3), tones, 1);
    m = clamp(m, c.bassLo, c.bassLo + 19);
    out.push({ i: spec.i, a: 'pizz', b, d: 0.95, m, v: c.vel(b % 2 ? 0.62 : 0.72) });
  }
  c.state.walk = m;
  return out;
}

// Chords: held, or hit in a rhythm.
const COMP = {
  hold: null,
  bossa: [[0, 0.75], [1.5, 0.5], [2.5, 0.75], [3.5, 0.5]],
  beguine: [[0, 1], [1.5, 0.5], [2, 1.5]],
  chacha: [[0.5, 0.5], [1.5, 0.5], [2.5, 0.5], [3.5, 0.5]],
  offbeat: [[0.5, 0.4], [1.5, 0.4], [2.5, 0.4], [3.5, 0.4]],
  waltz: [[1, 0.9], [2, 0.9]],
  ep: [[0, 0.7], [0.75, 0.7], [1.5, 1], [3, 0.45], [3.5, 0.45]],
  stabs: [[0, 0.4], [1.5, 0.4], [3, 0.4]],
  push: [[0, 2.5], [2.5, 1.5]],
};

function compPart(c, spec) {
  const out = [];
  const pat = spec.grid || COMP[spec.pat];
  const center = spec.center ?? 66;
  const n = spec.n ?? 4;
  if (!pat) {
    for (const ch of c.chords) {
      const tones = chordTones(c.key, ch, c.S);
      const v = voice(tones, center, c.state['v' + spec.i], n);
      c.state['v' + spec.i] = v;
      const d = (c.chords.find((x) => x.at > ch.at)?.at ?? c.beats) - ch.at;
      for (const m of v) out.push({ i: spec.i, a: spec.a || 'sus', b: ch.at, d, m, v: c.vel(0.5) });
    }
    return out;
  }
  for (const [b, d] of pat) {
    if (b >= c.beats) continue;
    const ch = chordAt(c.chords, b);
    const v = voice(chordTones(c.key, ch, c.S), center, c.state['v' + spec.i], n);
    c.state['v' + spec.i] = v;
    for (const m of v) out.push({ i: spec.i, a: spec.a || 'stac', b, d: Math.min(d, c.beats - b), m, v: c.vel(b === 0 ? 0.62 : 0.55) });
  }
  return out;
}

// Strings or pads split over several players (top, middle, low).
function sectionPad(c, spec) {
  const out = [];
  for (const ch of c.chords) {
    const tones = chordTones(c.key, ch, c.S);
    const v = voice(tones, spec.center ?? 67, c.state.pad, Math.max(3, Math.min(4, tones.length)));
    c.state.pad = v;
    const d = (c.chords.find((x) => x.at > ch.at)?.at ?? c.beats) - ch.at;
    const players = spec.players;
    v.forEach((m, k) => {
      const p = players[Math.min(players.length - 1, players.length - 1 - Math.floor((k * players.length) / v.length))];
      out.push({ i: p, a: spec.a || 'sus', b: ch.at, d, m, v: c.vel(0.45) });
    });
    if (spec.low) out.push({ i: spec.low, a: spec.a || 'sus', b: ch.at, d, m: fit((c.key + ch.r) % 12 + 36, 36, 47), v: c.vel(0.45) });
  }
  return out;
}

// Broken chords: arpeggios, ostinatos, glissandi, sparkles.
function arpPart(c, spec) {
  const out = [];
  const unit = spec.unit ?? 0.25;
  const span = spec.span ?? 2;
  let k = c.state['a' + spec.i] ?? 0;
  for (let b = 0; b < c.beats - 1e-6; b += unit) {
    const ch = chordAt(c.chords, b);
    const tones = chordTones(c.key, ch, c.S);
    const notes = [];
    for (let o = 0; o < span; o++) for (const p of tones) notes.push(fit(p + 48, spec.lo ?? 60, (spec.lo ?? 60) + 11) + 12 * o);
    notes.sort((x, y) => x - y);
    const uniq = [...new Set(notes)];
    const shape = spec.shape || 'up';
    const len = uniq.length;
    let idx;
    if (shape === 'up') idx = k % len;
    else if (shape === 'updown') {
      const per = Math.max(1, 2 * len - 2);
      const p = k % per;
      idx = p < len ? p : per - p;
    } else idx = [0, 2, 1, 3, 2, 4, 3, 5][k % 8] % len;
    out.push({ i: spec.i, a: spec.a || 'hit', b, d: unit * (spec.legato ?? 0.9), m: uniq[idx], v: c.vel(Math.abs(b - Math.round(b)) < 1e-6 ? 0.6 : 0.48) });
    k++;
  }
  c.state['a' + spec.i] = k;
  return out;
}

function glissPart(c, spec) {
  // A harp glissando up the chord at the start of every few bars.
  if (c.barIn % (spec.every ?? 4) !== 0) return [];
  const ch = c.chords[0];
  const tones = chordTones(c.key, ch, c.S);
  const out = [];
  let m = fit((c.key + ch.r) % 12 + 48, 48, 59);
  const steps = 14;
  for (let k = 0; k < steps; k++) {
    out.push({ i: spec.i, a: 'hit', b: k * (1 / steps) * (spec.len ?? 1), d: 1, m, v: c.vel(0.4 + k * 0.02) });
    m = snap(m + 1, tones, 1);
    if (m > 96) break;
  }
  return out;
}

function sparklePart(c, spec) {
  const out = [];
  for (let b = 0.5; b < c.beats; b += 1) {
    if (!c.rng.chance(spec.p ?? 0.35)) continue;
    const tones = chordTones(c.key, chordAt(c.chords, b), c.S);
    out.push({ i: spec.i, a: 'hit', b, d: 1, m: fit(c.rng.pick(tones) + 72, spec.lo ?? 79, (spec.lo ?? 79) + 14), v: c.vel(0.45) });
  }
  return out;
}

// Short brass figures: muted trumpets and trombones in close harmony.
function brassPart(c, spec) {
  const pat = COMP[spec.pat || 'stabs'];
  const out = [];
  for (const [b, d] of pat) {
    if (b >= c.beats || !c.rng.chance(spec.p ?? 0.8)) continue;
    const ch = chordAt(c.chords, b);
    const tones = chordTones(c.key, ch, c.S);
    const v = voice(tones, spec.center ?? 64, c.state.brass, 4);
    c.state.brass = v;
    v.forEach((m, k) => out.push({ i: k >= 2 ? spec.top : spec.low, a: spec.a || 'stac', b, d, m, v: c.vel(0.66) }));
  }
  return out;
}

// A string run: sixteenths up the scale through the end of a bar, arriving a
// step under a note of the next chord (the swoop into a new phrase).
function runPart(c, spec) {
  const every = spec.every ?? 4;
  if (c.barIn % every !== every - 1) return [];
  const ch = chordAt(c.chords, c.beats - 0.5);
  const cs = scalePcs(c.key, ch);
  // the chord's own scale, so the run goes by step (over a minor key's V: its major third)
  const ps = cs.length >= 6 ? cs : [...new Set([...cs, ...chordTones(c.key, ch, c.S)])];
  const n = spec.n ?? 8;
  const unit = 0.25;
  const start = c.beats - n * unit;
  let m = nearest(spec.top ?? 84, chordTones(c.key, c.nextChord || ch, c.S));
  const ms = [];
  for (let k = 0; k < n; k++) {
    m = scaleStep(m, -1, ps);
    ms.unshift(m);
  }
  // (marked as a lead line: the notes are not moved off the tune)
  return ms.map((x, k) => ({ i: spec.i, a: 'sus', b: start + k * unit, d: unit * 0.95, m: x, v: c.vel(0.42 + 0.03 * k), lead: true }));
}

function fxPart(c, spec) {
  if (c.barIn % (spec.every ?? 8) !== (spec.at ?? 0) || !c.rng.chance(spec.p ?? 0.7)) return [];
  const m = c.rng.int(spec.lo ?? 72, spec.hi ?? 88);
  return [{ i: spec.i, a: spec.a || 'hit', b: spec.b ?? c.rng.pick([0, 1, 2]), d: spec.d ?? 2, m, v: 0.6 }];
}

// ---- drums --------------------------------------------------------------------
// Grids: player -> list of [beat, velocity, articulation?]. 'x' strings are 16ths.

export function grid(str, v = 0.6, unit = 0.25, a = 'hit') {
  const out = [];
  [...str].forEach((ch, k) => {
    if (ch === 'x') out.push([k * unit, v, a]);
    else if (ch === 'X') out.push([k * unit, Math.min(1, v + 0.25), a]);
    else if (ch === 'o') out.push([k * unit, v, 'open']);
  });
  return out;
}

export const DRUMS = {
  // Space Age
  beguine: { bgh: grid('..x...x...x...x.', 0.5), bgl: grid('x.....x.x.......', 0.55), mrc: grid('x.x.x.x.x.x.x.x.', 0.35), clv: grid('x.....x.....x...', 0.5, 0.25), ride: grid('x...x...x...x...', 0.35) },
  bossa: { tap: grid('x..x..x...x..x..', 0.5), hh: grid('x.x.x.x.x.x.x.x.', 0.3), cgl: grid('x.......x.x.....', 0.45), mrc: grid('..x...x...x...x.', 0.3) },
  chacha: { gui: grid('x.......x.......', 0.55), clv: grid('x...x...x...x...', 0.45), cgh: grid('....X.......x...', 0.5), cgl: grid('............x.x.', 0.55), bgh: grid('x.x.x.x.x.x.x.x.', 0.3) },
  jungle: { cgl: grid('x..x..x.x..x..x.', 0.6), cgh: grid('..x...x...x...xx', 0.45), bgh: grid('x.x.x.x.x.x.x.x.', 0.3), mrc: grid('xxxxxxxxxxxxxxxx', 0.2) },
  waltz: { tap: grid('....x...x...', 0.35), ride: grid('x...........', 0.35) },
  orbit: {},
  apollo: { kick: grid('x.....x.x.......', 0.7), tap: grid('....x.......x...', 0.62), hh: grid('x.x.x.x.x.x.x.x.', 0.3), cgl: grid('......x.......x.', 0.35) },
  apolloB: { kick: grid('x...x...x...x...', 0.6), tap: grid('....x.......x...', 0.62), ride: grid('x.x.x.x.x.x.x.x.', 0.3), mrc: grid('..x...x...x...x.', 0.3) },
  // Radio 1969
  rock69: { kick: grid('x.....x.x.......', 0.8), snr: grid('....x.......x...', 0.8), hh: grid('x.x.x.x.x.x.x.x.', 0.4) },
  rock69B: { kick: grid('x.x...x.x.x.....', 0.8), snr: grid('....x.......x...', 0.8), ride: grid('x.x.x.x.x.x.x.x.', 0.4) },
  soul69: { kick: grid('x..x..x...x.....', 0.7), snr: grid('....x.......x...', 0.7), tamb: grid('....x.......x...', 0.8), hh: grid('x.x.x.x.x.x.x.x.', 0.3) },
  soul69B: { kick: grid('x..x..x...x.....', 0.7), snr: grid('x...x...x...x...', 0.55), tamb: grid('x...x...x...x...', 0.7), hh: grid('x.x.x.x.x.x.x.x.', 0.3) },
  blues69: { kick: grid('x.......x.......', 0.65), snr: grid('....x.......x...', 0.7), hh: grid('x.x.x.x.x.x.x.x.', 0.35) },
  blues69B: { kick: grid('x.......x.......', 0.65), snr: grid('....x.......x...', 0.7), ride: grid('x.x.x.x.x.x.x.x.', 0.4) },
  pop69: { kick: grid('x.......x.x.....', 0.6), snr: grid('....x.......x...', 0.6), tamb: grid('x.x.x.x.x.x.x.x.', 0.45) },
  swing: { ride: grid('x...x..xx...x..x', 0.4), hh: grid('....x.......x...', 0.35), tap: grid('................', 0.3) },
  // Synthwave
  outrun: { kick: grid('x.......x.x.....', 0.85), snare: grid('....x.......x...', 0.8), hat: grid('x.x.x.x.x.x.x.x.', 0.45) },
  italo: { kick: grid('x...x...x...x...', 0.85), clap: grid('....x.......x...', 0.7), hat: grid('..o...o...o...o.', 0.4) },
  dark: { kick: grid('x.....x...x.....', 0.95), snare: grid('........x.......', 0.95), hat: grid('xxxxxxxxxxxxxxxx', 0.32) },
  dream: { kick: grid('x.........x.....', 0.75), snare: grid('....x.......x...', 0.65), hat: grid('x.x.x.x.x.x.x.x.', 0.3), clap: grid('............x...', 0.4) },
  drive: { kick: grid('x......x..x.....', 0.85), snare: grid('....x.......x...', 0.8), hat: grid('x.xxx.xxx.xxx.xx', 0.38) },
  // Second grooves for the B sections and solos, so the beat changes with the song.
  outrunB: { kick: grid('x...x...x...x...', 0.85), snare: grid('....x.......x...', 0.8), hat: grid('..o...o...o...o.', 0.4) },
  italoB: { kick: grid('x...x...x...x...', 0.85), clap: grid('....x.......x...', 0.7), hat: grid('x.o.x.o.x.o.x.o.', 0.36) },
  darkB: { kick: grid('x.x...x.x.x.....', 0.9), snare: grid('....x.......x...', 0.85), hat: grid('..x...x...x...x.', 0.34) },
  dreamB: { kick: grid('x.....x...x.....', 0.75), snare: grid('....x.......x...', 0.65), hat: grid('x.xxx.xxx.xxx.xx', 0.26), clap: grid('....x.......x...', 0.3) },
  driveB: { kick: grid('x...x...x...x...', 0.85), snare: grid('....x.......x...', 0.8), hat: grid('..o...o...o...o.', 0.4) },
  // Disco: four on the floor, the hat opening off the beat, claps and tambourine on the backbeat.
  disco: { kick: grid('x...x...x...x...', 0.85), snare: grid('....x.......x...', 0.7), clap: grid('....x.......x...', 0.5), hat: grid('x.o.x.o.x.o.x.o.', 0.4), tamb: grid('..x...x...x...x.', 0.4) },
  discoB: { kick: grid('x...x...x...x...', 0.85), snare: grid('....x.......x..x', 0.7), clap: grid('....x.......x...', 0.5), hat: grid('xxoxxxoxxxoxxxox', 0.36), tamb: grid('x.x.x.x.x.x.x.x.', 0.35) },
  philly: { kick: grid('x...x...x...x...', 0.75), snare: grid('....x.......x...', 0.65), hat: grid('x.o.x.o.x.o.x.o.', 0.36), tamb: grid('....x.......x...', 0.5) },
  phillyB: { kick: grid('x...x...x...x...', 0.75), snare: grid('....x..x....x...', 0.65), hat: grid('xxoxxxoxxxoxxxox', 0.32), tamb: grid('x.x.x.x.x.x.x.x.', 0.35) },
  cosmic: { kick: grid('x...x...x...x...', 0.9), clap: grid('....x.......x...', 0.7), hat: grid('..o...o...o...o.', 0.42), cow: grid('x..x..x...x..x..', 0.3) },
  cosmicB: { kick: grid('x...x...x...x...', 0.9), snare: grid('....x.......x...', 0.75), clap: grid('....x.......x...', 0.5), hat: grid('x.o.x.o.x.o.x.o.', 0.38) },
  hinrg: { kick: grid('x...x...x...x...', 0.92), clap: grid('....x.......x...', 0.75), hat: grid('..o...o...o...o.', 0.42), cow: grid('x.x.x.x.x.x.x.x.', 0.3) },
  hinrgB: { kick: grid('x...x...x...x...', 0.92), snare: grid('....x.......x...', 0.75), clap: grid('....x.......x...', 0.6), hat: grid('x.o.x.o.x.o.x.o.', 0.4), tamb: grid('..x...x...x...x.', 0.4) },
  boogie: { kick: grid('x.....x.x.....x.', 0.85), snare: grid('....x.......x...', 0.7), clap: grid('....x.......x...', 0.65), hat: grid('x.x.x.o.x.x.x.o.', 0.36) },
  boogieB: { kick: grid('x...x...x...x...', 0.85), clap: grid('....x.......x...', 0.7), hat: grid('x.o.x.o.x.o.x.o.', 0.36), cow: grid('x..x..x...x.x...', 0.3), tamb: grid('..x...x...x...x.', 0.35) },
};

function drumPart(c, name) {
  const g = (c.section === 'B' || c.section === 'solo') && DRUMS[name + 'B'] ? DRUMS[name + 'B'] : DRUMS[name];
  const out = [];
  const e = c.energy;
  for (const [p, hits] of Object.entries(g)) {
    if (!c.has(p)) continue;
    for (const [b, v, a] of hits) {
      if (b >= c.beats) continue;
      // Light parts drop out when it is quiet.
      const off = Math.abs(b - Math.round(b)) > 1e-6;
      const sixteenth = Math.abs(b * 2 - Math.round(b * 2)) > 1e-6;
      if (e < 0.3 && (p === 'mrc' || p === 'hat' || p === 'bgh' || p === 'tamb' || p === 'cow') && off) continue;
      // Hats: sixteenths only once the song builds, and accented like a
      // drummer's hand (beat, offbeat, then the soft in-between notes).
      let acc = 1;
      if (p === 'hat') {
        if (sixteenth && e < 0.55) continue;
        acc = sixteenth ? 0.55 : off ? 0.8 : 1;
      }
      out.push({ i: p, a: a || 'hit', b, d: a === 'open' ? 0.5 : 0.25, v: clamp(v * acc * (0.75 + 0.4 * e) * (0.92 + c.rng.next() * 0.16), 0.05, 1) });
    }
  }
  // Busier hats at high energy.
  if (g.hat && e > 0.75 && name !== 'dark' && name !== 'italo') for (let b = 0.25; b < c.beats; b += 0.5) out.push({ i: 'hat', a: 'hit', b, d: 0.2, v: 0.15 });
  return out;
}

function fillPart(c) {
  const S = c.S;
  const out = [];
  if (S.fill === 'toms') {
    const ms = [62, 59, 55, 52, 50, 47, 45, 43];
    ms.forEach((m, k) => out.push({ i: 'etom', a: 'hit', b: 2 + k * 0.25, d: 0.25, m, v: 0.55 + k * 0.05 }));
  } else if (S.fill === 'timbale') {
    for (let k = 0; k < 6; k++) out.push({ i: 'tap', a: 'hit', b: 2.5 + k * 0.25, d: 0.25, v: 0.5 + k * 0.08 });
  } else if (S.fill === 'congas') {
    [[2, 'cgh'], [2.5, 'cgh'], [3, 'cgl'], [3.25, 'cgl'], [3.5, 'cgl'], [3.75, 'cgl']].forEach(([b, p], k) => out.push({ i: p, a: 'hit', b, d: 0.25, v: 0.55 + k * 0.06 }));
  } else if (S.fill === 'snare') {
    // A drummer's fill on the snare into the next section.
    [2, 2.5, 3, 3.25, 3.5, 3.75].forEach((b, k) => b < c.beats && out.push({ i: 'snr', a: 'hit', b, d: 0.25, v: 0.45 + k * 0.08 }));
  } else if (S.fill === 'timp') {
    out.push({ i: 'timp', a: 'roll', b: c.beats - 2, d: 2, m: fit((c.key + 7) % 12 + 36, 40, 52), v: 0.35, v2: 0.75 });
  }
  return out;
}

// ---- forms --------------------------------------------------------------------

const SECTION_ENERGY = { intro: 0.3, A: 0.5, B: 0.6, solo: 0.68, A2: 0.92, outro: 0.4, end: 0.5, rest: 0 };

export class RetroComposer {
  // styles: the page's style table; pieces: its public-domain pieces by id;
  // band: { range, sectionOf }.
  constructor({ styles, pieces = {}, band, style, piece = null, seed = 1, intensity = 0.6, auto = true, tempo = 1, avail = {}, loop = true }) {
    this.styles = styles;
    this.pieces = pieces;
    this.players = band;
    this.styleId = style;
    this.piece = piece ? pieces[piece] : null;
    // The style is part of the seed, so the same number gives a different song in each style.
    let h = 0;
    for (const ch of String(piece || style)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    this.rng = new Rng((seed ^ h) >>> 0);
    this.intensity = intensity;
    this.auto = auto;
    this.tempo = tempo;
    this.avail = avail;
    this.loop = loop;
    this.ended = false;
    this.barNo = 0;
    this.newSong();
  }

  get S() {
    return this.song.S;
  }

  newSong() {
    const rng = this.rng;
    const P = this.piece;
    const S = this.styles[P ? P.style : this.styleId];
    const wantMinor = P ? !!P.minor : rng.chance(S.minor ?? 0);
    const beats = P?.beats || S.beats || 4;
    // Style songs are remixes of a public-domain theme.
    const theme = P || S.remix === false ? null : pickTheme(rng, beats, wantMinor, S.themes);
    const minor = theme ? theme.minor : wantMinor;
    const key = P ? P.key : rng.pick(S.keys);
    const SS = { ...S, beats, isMinor: minor };
    const lead = this.players.range[S.lead.A[0]] || [60, 84];
    const lo = Math.max(lead[0], S.melodyLo ?? 64);
    const hi = Math.min(lead[1], S.melodyHi ?? 84);
    const progs = minor ? S.minorProgs || S.progs : S.progs;
    const sec = {};
    let around = null;
    for (const k of ['A', 'B']) {
      if (P?.sections?.[k]) {
        const ps = P.sections[k];
        sec[k] = { chords: chordBars(ps.chords, beats), melody: ps.melody };
      } else if (P && k === 'B') {
        // A piece given only its theme: the bridge carries the theme's motif
        // through the piece's B chords, as a style remix does.
        const chords = chordBars(P.bChords || rng.pick(progs.B), beats);
        sec[k] = { chords, melody: sequenceTheme(sec.A, chords, key, minor, SS, lo, hi) };
      } else if (theme && k === 'A') {
        sec[k] = { chords: chordBars(theme.chords, beats), melody: remixTheme(rng, theme, SS, key, lo, hi) };
      } else {
        const chords = chordBars(rng.pick(progs[k]), beats);
        // A remix's B is the theme's own motif carried through the B chords
        // as a sequence (moved by scale steps with each chord), the way a
        // pop bridge reuses its hook; other songs get a written B.
        const melody = theme ? sequenceTheme(sec.A, chords, key, minor, SS, lo, hi) : writeMelody(rng, SS, key, minor, chords, k, lo, hi, around);
        sec[k] = { chords, melody };
      }
      // The chorus is centred on the verse's own register.
      const ms = sec[k].melody.flat().map((x) => x.m);
      if (k === 'A' && ms.length) around = Math.round(ms.reduce((x, y) => x + y, 0) / ms.length);
    }
    const intro = P?.intro ? chordBars(P.intro, beats) : chordBars(rng.pick(progs.intro || [progs.A[0].split(/\s+/).slice(0, 2).join(' ')]), beats);
    const bpm = P?.bpm || rng.int(S.bpm[0], S.bpm[1]);
    const form = P?.form || S.form || ['intro', 'A', 'A', 'B', 'A', 'solo', 'B', 'A2', 'outro'];
    this.song = {
      S: SS, key, minor, bpm, sec, intro, form,
      name: P ? P.name : theme ? `${theme.name} (${songName(rng, S.names)} mix)` : songName(rng, S.names),
      theme: theme ? { id: theme.id, name: theme.name, source: theme.source } : null,
      soloist: rng.pick(S.lead.solo || S.lead.A),
      lift: P ? P.lift ?? 0 : S.lift ? rng.pick(S.lift) : 0,
      accel: P?.accel ?? 1,
    };
    this.plan = [];
    for (const f of form) {
      const len = f === 'intro' || f === 'outro' ? (P?.introBars ?? S.introBars ?? 4) : this.sectionLen(f);
      for (let i = 0; i < len; i++) this.plan.push({ section: f, i, len });
    }
    this.plan.push({ section: 'end', i: 0, len: 1 });
    this.pos = 0;
    this.state = {};
    this.climaxed = false;
  }

  sectionLen(f) {
    const k = f === 'A2' || f === 'solo' ? 'A' : f;
    return this.song.sec[k].chords.length;
  }

  // NEXT: skip to the next section.
  next() {
    const cur = this.plan[this.pos]?.section;
    while (this.pos < this.plan.length - 1 && this.plan[this.pos].section === cur) this.pos++;
  }

  climax() {
    const at = this.plan.findIndex((p, k) => k >= this.pos && p.section === 'A2');
    if (at >= 0) this.pos = at;
    else {
      const len = this.sectionLen('A');
      const rest = this.plan.slice(this.pos);
      this.plan = [...this.plan.slice(0, this.pos), ...Array.from({ length: len }, (_, i) => ({ section: 'A2', i, len })), ...rest];
    }
  }

  end() {
    const at = this.plan.findIndex((p, k) => k >= this.pos && p.section === 'outro');
    if (at >= 0 && at > this.pos) this.pos = at;
    else if (at < 0) this.pos = this.plan.length - 1;
    this.loop = false;
  }

  energyFor(section, i, len) {
    let e = SECTION_ENERGY[section] ?? 0.5;
    if (section === 'outro') e = 0.45 - (0.25 * i) / len;
    if (section === 'intro') e = 0.25 + (0.15 * i) / len;
    if (!this.auto) return this.intensity;
    return clamp(e * (0.55 + this.intensity * 0.8), 0.05, 1);
  }

  has(p) {
    const s = this.players.sectionOf[p];
    return this.avail[s] !== false;
  }

  nextBar() {
    if (this.pos >= this.plan.length) {
      if (!this.loop) {
        this.ended = true;
        return null;
      }
      this.newSong();
      return this.restBar();
    }
    const step = this.plan[this.pos++];
    const song = this.song;
    const S = song.S;
    if (step.section === 'end') return this.endBar();
    const kind = step.section === 'A2' || step.section === 'solo' ? 'A' : step.section;
    const lift = step.section === 'A2' ? song.lift : 0;
    const key = (song.key + lift) % 12;
    let chords;
    let melody = null;
    if (kind === 'intro' || kind === 'outro') chords = song.intro[step.i % song.intro.length];
    else {
      chords = song.sec[kind].chords[step.i];
      melody = song.sec[kind].melody[step.i];
    }
    const nextStep = this.plan[this.pos];
    let nextChord = null;
    if (nextStep && nextStep.section !== 'end') {
      const nk = nextStep.section === 'A2' || nextStep.section === 'solo' ? 'A' : nextStep.section;
      nextChord = nk === 'intro' || nk === 'outro' ? song.intro[nextStep.i % song.intro.length][0] : song.sec[nk].chords[nextStep.i][0];
    }
    const energy = this.energyFor(step.section, step.i, step.len);
    const rng = this.rng;
    const c = {
      rng, S, key, minor: song.minor, chords, nextChord, beats: S.beats, energy, state: this.state, section: step.section, barIn: step.i, len: step.len,
      bassLo: S.bassLo ?? 33,
      has: (p) => this.has(p),
      vel: (base) => clamp(base * (0.62 + 0.55 * energy) * (0.94 + rng.next() * 0.1), 0.05, 1),
    };
    let events = [];
    const add = (evs) => {
      for (const e of evs) if (this.has(e.i)) events.push(e);
    };

    // The tune (or the solo).
    const L = S.lead;
    if (melody && step.section !== 'solo') {
      const players = step.section === 'A2' ? L.A2 || L.A : step.section === 'B' ? L.B || L.A : L.A;
      const [main, ...doubles] = players;
      const notes = melody.map((n) => ({ ...n, m: n.m + lift }));
      add(this.leadEvents(main, notes, c, 0, 0.72));
      for (const d of doubles) add(this.leadEvents(d, notes, c, d === L.octDown ? -12 : d === L.octUp ? 12 : 0, 0.55));
    } else if (step.section === 'solo') {
      const r = this.players.range[song.soloist] || [60, 84];
      const prev = this.state.solo ?? Math.round((r[0] + r[1]) / 2);
      const theme = song.sec.A.melody[step.i % song.sec.A.melody.length] || [];
      const line = soloBar(rng, S, key, song.minor, chords, Math.max(r[0], 58), Math.min(r[1], 88), theme, prev, energy, step.i);
      if (line.length) this.state.solo = line[line.length - 1].m;
      add(this.leadEvents(song.soloist, line, c, 0, 0.66));
    }

    // The accompaniment, layer by layer.
    for (const spec of S.parts) {
      if (spec.min != null && energy < spec.min) continue;
      if (spec.max != null && energy > spec.max) continue;
      if (spec.in && !spec.in.includes(step.section)) continue;
      if (spec.out && spec.out.includes(step.section)) continue;
      if (!this.has(spec.i || spec.players?.[0] || spec.top || 'cb')) continue;
      const fn = PART_FNS[spec.fn];
      add(fn(c, spec));
    }
    if (S.drums && (S.drumsIn ? S.drumsIn.includes(step.section) : step.section !== 'intro' || energy > 0.35)) add(drumPart(c, S.drums));
    // Fills and crashes at the joins.
    const lastOfSection = step.i === step.len - 1 && nextStep && nextStep.section !== step.section;
    if (lastOfSection && S.fill && energy > 0.35) {
      events = events.filter((e) => !(e.b >= 2 && ['snare', 'clap', 'kick', 'tap', 'cgh', 'cgl'].includes(e.i)));
      add(fillPart(c));
      if (S.riser && nextStep.section === 'A2') add([{ i: 'sweep', a: 'hit', b: 0, d: S.beats, v: 0.7 }]);
    }
    if (step.i === 0 && S.crash && step.section !== 'intro' && energy > 0.4) add([{ i: S.crash, a: S.crash === 'cym' ? 'crash' : 'hit', b: 0, d: 2, v: 0.5 + energy * 0.3 }]);

    events = this.finish(events, c);
    const bpm = clamp(song.bpm * this.tempo * Math.pow(song.accel, this.sectionIndex()), 40, 260);
    this.lastBpm = bpm;
    this.barNo++;
    return {
      beats: S.beats, bpm, events,
      info: { section: step.section, name: song.name, bar: this.barNo, chord: chordName(key, chords[0]), key: NAMES[key] + (song.minor ? ' minor' : ' major'), label: S.labels?.[step.section] },
    };
  }

  sectionIndex() {
    let n = 0;
    for (let k = 1; k < this.pos; k++) if (this.plan[k].section !== this.plan[k - 1].section) n++;
    return n;
  }

  leadEvents(p, notes, c, shift, vel) {
    const r = this.players.range[p];
    const art = this.S.leadArt?.[p] || (this.players.sectionOf[p] === 'rhythm' ? 'hit' : 'sus');
    const out = [];
    notes.forEach((n, k) => {
      let m = n.m + shift;
      if (r) m = fit(m, r[0], r[1]);
      const prev = notes[k - 1];
      out.push({ i: p, a: art, b: n.b, d: n.d, m, v: c.vel(vel + (n.d >= 1.5 ? 0.05 : 0)), glide: !!prev && Math.abs(prev.b + prev.d - n.b) < 0.01, lead: true });
    });
    return out;
  }

  // Ranges, swing, nothing past the bar line, and no accompaniment note a
  // semitone from a held tune note.
  finish(events, c) {
    const out = [];
    this.clearLead(events, c);
    // A style's own balance: `mix` scales a player's (non-lead) velocities.
    const mix = c.S.mix;
    for (const e of events) {
      if (mix?.[e.i] && !e.lead) e.v = Math.max(0.03, e.v * mix[e.i]);
      if (e.m != null && this.players.range[e.i]) {
        const [lo, hi] = this.players.range[e.i];
        if (e.m < lo || e.m > hi) e.m = fit(e.m, lo, hi);
        if (e.m > hi) continue;
      }
      if (e.b >= c.beats - 1e-6) continue;
      e.d = Math.max(0.05, e.d);
      e.v = clamp(e.v, 0.02, 1);
      out.push(e);
    }
    if (c.S.swing && c.S.swing > 0.5) swingEvents(out, c.S.swing, 1);
    for (const e of out) {
      if (!e.glide) delete e.glide;
      delete e.lead;
    }
    return out;
  }

  // Keys, pads and arpeggios move off a note that rubs a semitone against the
  // tune (a major seventh under the melody's root, say) to the nearest triad
  // note that does not.
  clearLead(events, c) {
    const lead = events.filter((e) => e.lead && e.d >= 0.5);
    if (!lead.length) return;
    const DRUMS = this.players.sectionOf;
    for (const e of events) {
      if (e.lead || e.m == null || e.m < 52) continue;
      const sec = DRUMS[e.i];
      if (sec === 'drums' || sec === 'rhythm' || sec === 'bass') continue;
      const over = lead.filter((l) => l.b < e.b + Math.min(e.d, 1) - 0.05 && l.b + l.d > e.b + 0.05);
      const rubs = (m) => over.some((l) => [1, 11].includes(pc(l.m - m)));
      if (!rubs(e.m)) continue;
      const triad = chordPcs(c.key, chordAt(c.chords, e.b)).slice(0, 3);
      let best = null;
      for (let k = 1; k <= 5 && best == null; k++) for (const m of [e.m - k, e.m + k]) if (best == null && isIn(m, triad) && !rubs(m)) best = m;
      if (best != null) e.m = best;
    }
  }

  endBar() {
    const song = this.song;
    const S = song.S;
    const key = song.key;
    const ch = { r: 0, q: song.minor ? 'min' : S.endChord || 'maj7', at: 0 };
    const events = [];
    const tones = chordTones(key, song.minor ? { r: 0, q: 'min' } : ch, S);
    const v = voice(tones, 66, null, Math.min(4, tones.length));
    for (const p of S.ending || []) {
      if (!this.has(p)) continue;
      const r = this.players.range[p];
      if (!r) {
        events.push({ i: p, a: p === 'cym' ? 'swell' : 'hit', b: 0, d: S.beats, v: 0.6 });
        continue;
      }
      for (const m of v) events.push({ i: p, a: S.leadArt?.[p] || 'sus', b: 0, d: S.beats, m: fit(m, r[0], r[1]), v: 0.5 });
    }
    if (this.has(S.endBass || 'cb')) events.push({ i: S.endBass || 'cb', a: 'sus', b: 0, d: S.beats, m: fit(key + 36, S.bassLo ?? 33, (S.bassLo ?? 33) + 11), v: 0.6 });
    this.barNo++;
    return {
      beats: S.beats, bpm: (this.lastBpm || song.bpm * this.tempo) * 0.85, events: this.finish(events, { S: { ...S, swing: 0 }, beats: S.beats }),
      info: { section: 'end', name: song.name, bar: this.barNo, chord: chordName(key, ch), key: NAMES[key] + (song.minor ? ' minor' : ' major') },
    };
  }

  restBar() {
    this.barNo++;
    return { beats: this.song.S.beats, bpm: 100, events: [], info: { section: 'rest', name: this.song.name, bar: this.barNo } };
  }
}

// ---- remixes ------------------------------------------------------------------

// A theme in the wanted mode and metre (any mode when none fits).
function pickTheme(rng, beats, minor, pool = THEMES) {
  const fit = pool.filter((t) => t.beats === beats);
  if (!fit.length) return null;
  const same = fit.filter((t) => t.minor === minor);
  return rng.pick(same.length ? same : fit);
}

// ---- sequences ------------------------------------------------------------------

const MAJ_SC = [0, 2, 4, 5, 7, 9, 11];
const MIN_SC = [0, 2, 3, 5, 7, 8, 10];

function degreeOf(m, tonic, minor) {
  const sc = minor ? MIN_SC : MAJ_SC;
  const rel = m - tonic;
  const oct = Math.floor(rel / 12);
  const r = rel - oct * 12;
  let idx = sc.indexOf(r);
  let alt = 0;
  if (idx < 0) [idx, alt] = [sc.indexOf(r - 1), 1];
  if (idx < 0) [idx, alt] = [sc.indexOf(r + 1), -1];
  return { deg: idx + 7 * oct, alt };
}

function pitchOf(deg, alt, tonic, minor) {
  const sc = minor ? MIN_SC : MAJ_SC;
  const oct = Math.floor(deg / 7);
  return tonic + sc[deg - 7 * oct] + 12 * oct + alt;
}

// B from A: each B bar takes the A bar in the same place of a four-bar
// phrase and moves it by the scale steps between the two chords' roots
// (never more than three steps, so it stays in the register). Strong notes
// that then rub against the B chord move to the nearest chord note, and the
// last bar lands on the chord's root.
function sequenceTheme(A, chords, key, minor, S, lo, hi) {
  const tonic = 60 + key;
  const rootDeg = (ch) => degreeOf(tonic + ch.r, tonic, minor).deg;
  const n = chords.length;
  return chords.map((bar, i) => {
    const j = i % 4 + (i >= 4 && A.melody.length > 4 ? 4 : 0);
    const src = A.melody[Math.min(j, A.melody.length - 1)] || [];
    const aCh = A.chords[Math.min(j, A.chords.length - 1)];
    const out = src.map((x) => {
      const ch = chordAt(bar, x.b);
      let sh = (((rootDeg(ch) - rootDeg(chordAt(aCh, x.b))) % 7) + 7) % 7;
      if (sh > 3) sh -= 7;
      const { deg, alt } = degreeOf(x.m, tonic, minor);
      let m = pitchOf(deg + sh, alt, tonic, minor);
      const tones = chordTones(key, ch, S);
      const strong = x.d >= 0.75 || Math.abs(x.b - Math.round(x.b)) < 1e-6 && Math.round(x.b) % 2 === 0;
      const rub = tones.some((t) => [1, 11].includes(pc(m - t)));
      if (!isIn(m, tones) && (strong || (rub && x.d >= 0.75))) m = nearest(m, tones);
      while (m > hi) m -= 12;
      while (m < lo - 2) m += 12;
      return { b: x.b, d: x.d, m };
    });
    if (i === n - 1 && out.length) {
      const last = out[out.length - 1];
      last.m = nearest(last.m, [(key + bar[bar.length - 1].r) % 12]);
    }
    return out;
  });
}

// The theme moved to the song's key and the octave that sits best in the
// lead's range, with the style's rhythm feel: synth styles push some notes
// an eighth ahead of the beat, as synth-pop does.
function remixTheme(rng, theme, S, key, lo, hi) {
  const base = (((key - theme.key) % 12) + 12) % 12;
  const want = lo + (hi - lo) * 0.42;
  let best = null;
  let bestScore = Infinity;
  for (const oct of [-24, -12, 0, 12, 24]) {
    const mel = tune(theme.melody, base + oct);
    const ms = mel.flat().map((x) => x.m);
    const mean = ms.reduce((a, b) => a + b, 0) / ms.length;
    const out = ms.filter((m) => m < lo - 2 || m > hi).length;
    const score = Math.abs(mean - want) + out * 4;
    if (score < bestScore) [best, bestScore] = [mel, score];
  }
  if (S.cells === 'synth') {
    for (const bar of best) for (let k = 1; k < bar.length; k++) {
      const p = bar[k - 1];
      const n = bar[k];
      if (n.b >= 1 && Number.isInteger(n.b) && p.d >= 1 && Math.abs(p.b + p.d - n.b) < 1e-6 && rng.chance(0.4)) {
        p.d -= 0.5;
        n.b -= 0.5;
        n.d += 0.5;
      }
    }
  }
  return best;
}

export const PART_FNS = { bass: bassPart, walk: walkPart, comp: compPart, pad: sectionPad, arp: arpPart, gliss: glissPart, sparkle: sparklePart, brass: brassPart, fx: fxPart, run: runPart };

function songName(rng, names) {
  if (!names) return 'Untitled';
  return `${rng.pick(names[0])} ${rng.pick(names[1])}`;
}
