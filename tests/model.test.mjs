import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hex } from '../src/utils/colorMath.ts';
import { baseline, palette, voicing, names } from '../src/data/chords.ts';

test('known OKLCH values convert to sRGB', () => {
  assert.equal(hex({ l: 0, c: 0, h: 0 }), '#000000');
  assert.equal(hex({ l: 1, c: 0, h: 0 }), '#ffffff');
  assert.equal(hex({ l: 0.62795536, c: 0.2576833, h: 29.2339 }), '#ff0000');
  for (let h = 0; h < 360; h += 5)
    assert.match(hex({ l: 0.73, c: 0.4, h }), /^#[0-9a-f]{6}$/);
});
test('all 60 pitches have baselines and flat spellings resolve', () => {
  for (let o = 2; o <= 6; o++)
    for (const n of names)
      assert.ok(Number.isFinite(baseline(n + o, {}).color.h));
  assert.deepEqual(baseline('B♭3', {}), baseline('A♯3', {}));
});
test('a field override preserves distinct tensions until explicitly recolored', () => {
  const p = palette('Dmaj9', {});
  const notes = voicing(p.id, {}, p);
  assert.deepEqual(
    notes.map((n) => n.role),
    ['root', 'chord_tone', 'chord_tone', 'tension', 'tension'],
  );
  assert.notDeepEqual(notes[3].oklch, notes[4].oklch);
  assert.deepEqual(
    voicing(p.id, {}, { ...p, customAccent: true })[4].oklch,
    p.accent,
  );
});

import { timing, envelope, marking } from '../src/utils/envelope.ts';
test('every pedal and key combination ends at the audio cutoff', () => {
  for (let midi = 36; midi <= 95; midi++) {
    const short = timing(9, false, midi),
      long = timing(9, true, midi);
    assert.ok(long.duration > short.duration);
    for (const t of [short, long]) {
      const note = {
        ...t,
        onset: 0,
        clock: () => 0,
        levels: Array(460).fill(0.8),
      };
      assert.equal(envelope(note).brightness, 0);
      assert.ok(envelope(note, t.duration - 0.001).brightness > 0);
      assert.equal(envelope(note, t.duration).brightness, 0);
      assert.ok(envelope(note, t.duration).finished);
    }
  }
});
import { contour } from '../src/utils/envelope.ts';
test('two steps per clean dynamics label', () => {
  assert.deepEqual(
    Array.from({ length: 16 }, (_, i) => marking(i)),
    ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'].flatMap((m) => [m, m]),
  );
});
test('sustain ignores beating and changing pedal does not jump the wave', () => {
  const levels = contour([0.2, 0.9, 0.4, 0.81, 0.25, 0.55, 0.2, 0.36, 0.01]);
  assert.ok(levels.every((v, i) => !i || v <= levels[i - 1]));
  const note = { onset: 0, clock: () => 0.07, levels, ...timing(9, false, 62) };
  const before = envelope(note);
  Object.assign(note, timing(9, true, 62));
  assert.deepEqual(envelope(note), before);
});
import { frequency, keys, paletteFor } from '../src/data/piano.ts';
test('Studio covers 60 distinct pitches and darkens faster than it lightens', () => {
  const hz = new Set();
  assert.equal(frequency(9, 4), 440);
  for (let k = 0; k < keys.length; k++) {
    for (let o = 2; o <= 6; o++) {
      hz.add(frequency(k, o));
      assert.ok(Math.abs(frequency(k, o + 1) / frequency(k, o) - 2) < 1e-12);
      for (const color of paletteFor(k, o))
        assert.match(hex(color), /^#[0-9a-f]{6}$/);
    }
  }
  assert.equal(hz.size, 60);
  const d = (o) => paletteFor(2, o)[1].l;
  assert.ok(d(4) - d(2) > d(6) - d(4));
  assert.ok(paletteFor(0, 4)[0].l < 0.25);
  assert.ok(paletteFor(0, 4)[1].l > 0.9);
});

import { shapeLevel } from '../src/utils/envelope.ts';
test('both fff settings hold their shape and ease down in loudness bands', () => {
  for (const s of [14 / 15, 1]) {
    const at = (db) => shapeLevel(s, 1 - 10 ** (-db / 20));
    assert.equal(at(15), s);
    assert.ok(at(17) < s && at(17) > at(19));
    assert.equal(at(19), at(20));
    assert.ok(at(23) < at(20) && at(27) < at(23));
    for (let i = 1; i <= 500; i++) assert.ok(at(i / 10) <= at((i - 1) / 10));
  }
});
test('recorded D4 hammer peak settles without flashing or dropping out', () => {
  const levels = Array(400).fill(1);
  levels[15] = 0.544;
  levels[25] = 0.389;
  levels[50] = 0.245;
  const n = { levels, onset: 0, ...timing(9, true, 62) };
  const light = (t) => envelope(n, t).brightness;
  assert.ok(light(0.055) > light(0.3) && light(0.3) > 0.8);
  assert.ok(light(0.5) > 0.7 && light(0.5) < light(0.3));
  assert.ok(light(1) < light(0.5));
  assert.equal(light(n.duration), 0);
});

import { releaseKey, damper } from '../src/utils/envelope.ts';
test('D4 rings for 3.7 seconds or nearly ten with pedal, with a soft manual release in either mode', () => {
  for (const held of [true, false]) {
    const n = {
      clock: () => 0,
      onset: 0,
      levels: Array(750).fill(0.5),
      ...timing(15, held, 62),
    };
    assert.ok(Math.abs(n.duration - (held ? 9.84 : 3.7)) < 0.001);
    const ramp = releaseKey(n, 1, 62, held);
    assert.equal(ramp.gain, 1);
    assert.equal(ramp.end, held ? 1.48 : 1.26);
    assert.ok(envelope(n, 1.1).brightness > 0);
    assert.equal(envelope(n, ramp.end).brightness, 0);
  }
});
test('release during the natural tail does not raise the volume or extend the note', () => {
  const n = { onset: 0, ...timing(15, true, 62) };
  const oldEnd = n.duration,
    t = oldEnd - 0.8,
    g = damper(t, n);
  releaseKey(n, t, 62, true);
  assert.ok(Math.abs(g - damper(t, n)) < 0.00001);
  assert.ok(n.duration < oldEnd);
  assert.equal(releaseKey(n, n.duration - 0.05, 62, true), undefined);
});

test('unpedalled fade eases into silence and manual release preserves current gain', () => {
  const n = { onset: 0, ...timing(15, false, 62) };
  const tail = (t) => damper(n.duration - t * n.release, n);
  assert.ok(tail(0.95) > 0.99 && tail(0.05) < 0.01);
  assert.ok(Math.abs(tail(0.5) - 0.5) < 1e-6);
  const t = n.duration - 0.55,
    g = damper(t, n);
  releaseKey(n, t, 62, false);
  assert.ok(Math.abs(g - damper(t, n)) < 1e-6);
});

import { groupTones, harmony, valid } from '../src/utils/harmony.ts';
const tones = (...notes) => notes.map((midi) => ({ midi, brightness: 1 }));
test('full piano range and independent fabrics at a minor tenth', () => {
  assert.equal(
    Array.from({ length: 128 }, (_, i) => i).filter(valid).length,
    88,
  );
  assert.ok(valid(21) && valid(108) && !valid(20) && !valid(109));
  assert.equal(groupTones(tones(62, 76)).length, 1);
  assert.deepEqual(groupTones(tones(77, 69, 62)), [tones(62, 69), tones(77)]);
  assert.deepEqual(groupTones(tones(81, 50)), [tones(50), tones(81)]);
});
test('D carries A with sparse F sharp, adjacent B and C pulse', () => {
  const {
    shares: [red, lime, purple],
    fifth,
  } = harmony(tones(62, 66, 69));
  assert.ok(fifth && red > 0.7 && purple > 0.15 && lime > 0 && lime < 0.04);
  assert.ok(harmony(tones(71, 72)).clash);
  assert.ok(!harmony(tones(60, 71)).clash);
});
