import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attackBridge,
  studioShape,
  shapeLevel,
} from '../src/utils/envelope.ts';
import score from '../src/debussy/timeline.json' with { type: 'json' };
import markers from '../src/debussy/markers.json' with { type: 'json' };
import tiles from '../src/debussy/strip.json' with { type: 'json' };
import levels from '../src/debussy/loudness.json' with { type: 'json' };
test('both Studio fff positions decay evenly while Score keeps its bands', () => {
  for (const s of [14 / 15, 1]) {
    for (let i = 0; i <= 100; i++)
      assert.ok(
        Math.abs(
          studioShape(s, 1 - Math.exp(-i / 12), i / 100) - s * (1 - 0.0085 * i),
        ) < 1e-8,
      );
    assert.equal(shapeLevel(s, 0.6), s);
  }
});
test('the visual handoff covers sample onset and resets at silence', () => {
  let t = 1;
  const bridge = attackBridge(),
    note = { id: 1, onset: 0, clock: () => t };
  assert.equal(bridge(note, 0.8), 0.8);
  const next = { ...note, id: 2, onset: 1.018 };
  assert.equal(bridge(next, 0), 0.8);
  t = 1.0455;
  assert.ok(bridge(next, 0.48) > 0.78);
  t = 1.2;
  assert.equal(bridge(next, 0.97), 0.97);
  bridge(undefined, 0);
  assert.equal(bridge({ ...note, id: 3, onset: t }, 0), 0);
});
test('Debussy covers both hands, the 2/4 measure and the ending', () => {
  assert.equal(score.bars.length, 107);
  assert.equal(markers.at(-1)[0], 107);
  assert.ok(
    score.bars[94] - score.bars[93] < 0.6 * (score.bars[93] - score.bars[92]),
  );
  assert.ok(
    score.points.every(
      ([t, x], i) =>
        x < tiles.length * 1300 &&
        (!i || (score.points[i - 1][0] < t && score.points[i - 1][1] < x)),
    ),
  );
  assert.equal(levels.length, Math.ceil(score.duration * 40));
  assert.equal(score.events.length, 1448);
  for (const h of [0, 1])
    assert.ok(score.events.filter((e) => e[4] === h).length > 600);
  assert.ok(
    score.events.every(([t, n, d]) => d > 0 && t + d <= score.duration + 0.001),
  );
});

test('rapid repeats and pitch changes produce a shallow pulse without a blank frame', () => {
  let t = 1;
  const bridge = attackBridge();
  bridge({ id: 1, onset: 0, clock: () => t }, 1);
  for (let id = 2; id < 15; id++) {
    const note = {
      id,
      onset: t + 0.018,
      clock: () => t,
      midi: id < 9 ? 62 : 64,
    };
    for (let i = 0; i <= 18; i++) {
      const value = bridge(
        note,
        Math.min(1, Math.max(0, (t - note.onset) / 0.055)),
      );
      assert.ok(value >= 0.95 && value <= 1);
      if (i === 10) assert.ok(value < 0.96);
      t += 0.01;
    }
  }
});
