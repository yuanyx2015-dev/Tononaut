import { test } from 'node:test';
import assert from 'node:assert/strict';
import score from '../src/nocturne/timeline.json' with { type: 'json' };
import tiles from '../src/nocturne/strip.json' with { type: 'json' };
import { harmony } from '../src/utils/harmony.ts';
test('continuous score covers every bar in time order', () => {
  const { points, bars, duration } = score;
  assert.equal(bars.length, 79);
  assert.equal(points[0][0], 0);
  assert.equal(points.at(-1)[0], duration);
  assert.ok(points.at(-1)[1] < tiles.length * 1300);
  for (const [i, [time, x]] of points.entries())
    if (i) assert.ok(points[i - 1][0] < time && points[i - 1][1] < x);
  for (const [i, start] of bars.entries())
    assert.ok(
      score.events.some(
        ([at]) => at >= start && at < (bars[i + 1] ?? duration),
      ),
    );
});
test('both hands and pedal tails fit the playback clock', () => {
  assert.equal(new Set(score.events.map((row) => row[4])).size, 2);
  for (const [i, [t, n, d]] of score.events.entries()) {
    assert.ok(!i || t >= score.events[i - 1][0]);
    assert.ok(n >= 21 && n <= 108 && d > 0 && t + d <= score.duration + 0.001);
  }
});
test('minor triads and individual colour dominance', () => {
  const chord = (...notes) =>
    harmony(notes.map((midi) => ({ midi, brightness: 1 })));
  assert.equal(chord(60, 64, 67).root, 1);
  assert.equal(chord(60, 63, 67).minor, true);
  assert.equal(chord(60, 64, 67).minor, false);
  assert.equal(chord(60, 64, 69).root, 2);
});

import levels from '../src/nocturne/loudness.json' with { type: 'json' };
test('performance envelopes follow the same clock as both staves', () => {
  assert.equal(levels.length, score.duration * 40);
  assert.ok(levels.every((v) => v >= 0 && v <= 1));
  assert.ok(score.events.every((e) => e[4] === 0 || e[4] === 1));
  assert.ok(Math.abs(score.events.at(-1)[0] - 359.05) < 0.1);
});

import markers from '../src/nocturne/markers.json' with { type: 'json' };
import { drift } from '../src/utils/drift.ts';
test('labels follow numbered bars including the last bar', () => {
  assert.deepEqual(
    markers.map(([n]) => n),
    [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 79],
  );
  for (const [n, x] of markers) {
    const first = score.points.find(([t]) => t >= score.bars[n - 1]);
    assert.ok(first[1] > x && first[1] - x < 180);
  }
});
test('only departing particles travel toward their nearest edge, fade and clear on seek', () => {
  const field = drift(500);
  const notes = [
    { id: 1, onset: 0, duration: 1, release: 0.2 },
    { id: 2, onset: 0, duration: 2, release: 0.2 },
  ];
  field.update(0.77, notes, 1);
  const draw = field.capture(
    [1, 2],
    [[Array(36).fill('red')], [Array(36).fill('blue')]],
  );
  draw(0, 150, 100, 0.5, 18, 0);
  draw(0, 350, 100, 0.5, 18, 0);
  draw(1, 170, 100, 0.5, 18, 0);
  field.update(0.85, notes.slice(0, 1), 1);
  const start = field.paths(0.85),
    later = field.paths(1.1);
  assert.equal(start.length, 1);
  assert.equal(start[0].color, 'red');
  const xs = Array.from(later[0].d.matchAll(/M([0-9.]+)/g), (m) =>
    Number(m[1]),
  );
  assert.ok(xs[0] < 150 && xs[1] > 350);
  assert.ok(later[0].opacity < start[0].opacity && start[0].opacity < 0.4);
  assert.deepEqual(field.paths(1.7), []);
  field.update(0.2, notes, 1);
  assert.deepEqual(field.paths(0.9), []);
});

import { chordColor } from '../src/utils/harmony.ts';
test('only C major turns deep orange and keeps a trace of blue', () => {
  const chord = (...notes) =>
    harmony(notes.map((midi) => ({ midi, brightness: 1 })));
  const e = { l: 0.83, c: 0.18, h: 72 };
  const major = chord(60, 64, 67);
  assert.ok(major.shares[2] > 0 && major.shares[2] < 0.01);
  assert.ok(major.shares[1] > 0.78);
  assert.ok(major.shares[0] > 0.18 && major.shares[0] < 0.21);
  for (const c of [major, chord(64, 67, 72), chord(60, 64, 67, 72)]) {
    const orange = chordColor(c.key, 64, e);
    const fleck = chordColor(c.key, 60, e);
    assert.ok(fleck.l > orange.l + 0.1 && fleck.c < orange.c);
    assert.ok(fleck.h > 50 && fleck.h < 65);
    assert.ok(orange.l < 0.7 && orange.c > 0.18 && orange.h === 51);
  }
  for (const c of [
    chord(64),
    chord(60, 62, 64),
    chord(60, 64, 67, 71),
    chord(60, 63, 67),
    chord(64, 67, 71),
  ])
    assert.deepEqual(chordColor(c.key, 64, e), e);
});

test('a continuing note reuses departing grains inside the fabric', () => {
  const field = drift(500);
  const notes = [
    { id: 1, onset: 0, duration: 1, release: 0.2 },
    { id: 2, onset: 0, duration: 2, release: 0.2 },
  ];
  field.update(0.77, notes, 1);
  field.capture([1], [[Array(36).fill('red')]])(0, 150, 100, 0.5, 18, 0);
  field.update(0.85, notes, 1);
  assert.deepEqual(field.paths(0.85), []);
});

test('C major separates grey, creamy orange and light orange grains', () => {
  const base = { l: 0.93, c: 0.004, h: 80 };
  const [light, cream, grey] = [0, 1, 2].map((i) =>
    chordColor('0,4,7', 60, base, i),
  );
  assert.ok(grey.c < 0.01 && grey.l < light.l);
  assert.ok(cream.l > 0.88 && cream.c < 0.08 && cream.c > 0.03);
  assert.ok(light.c > cream.c && light.l < cream.l);
  assert.deepEqual(chordColor('0', 60, base), base);
});
test('C minor pairs darker orange with saturated blue', () => {
  const orange = { l: 0.67, c: 0.215, h: 42 },
    blue = { l: 0.56, c: 0.237, h: 262 };
  const dark = chordColor('0,3,7', 63, orange);
  assert.ok(dark.l < orange.l && dark.h > 40 && dark.h < 55);
  for (const grain of [1, 2]) {
    const accent = chordColor('0,3,7', 67, blue, grain);
    assert.ok(accent.h >= 255 && accent.h <= 264 && accent.c > blue.c);
  }
  assert.deepEqual(chordColor('0,3,7,10', 67, blue), blue);
  assert.deepEqual(chordColor('0,3,7', 67, blue, 0), blue);
  assert.deepEqual(chordColor('0,3,7,10', 63, orange), orange);
});

test('C minor favours burnt orange with grey texture and a trace of blue', () => {
  const { shares, key } = harmony(
    [60, 63, 67].map((midi) => ({ midi, brightness: 1 })),
  );
  assert.ok(shares[1] > 0.55 && shares[2] < 0.07);
  const grey = chordColor(key, 60, { l: 0.94, c: 0.004, h: 80 });
  assert.ok(grey.l > 0.55 && grey.l < 0.7 && grey.c < 0.01);
});
