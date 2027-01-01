import test from 'node:test';
import assert from 'node:assert/strict';
import {
  broadFold,
  foldAmount,
  fabricLimit,
  strandPhase,
} from '../src/utils/folds.ts';

test('wide folds ease in at loud dynamics', () => {
  assert.equal(foldAmount(0.72), 0);
  assert.equal(foldAmount(14 / 15), 1);
  assert.ok(Math.abs(foldAmount(0.825) - 0.5) < 1e-12);
});

test('loud folds balance level stretches and diagonals without vertical jumps', () => {
  const step = (Math.PI * 2) / 1000;
  let flat = 0,
    diagonal = 0;
  for (let i = 0; i < 1000; i++) {
    const a = i * step;
    const y = broadFold(a);
    assert.ok(Math.abs(y + broadFold(a + Math.PI)) < 1e-12);
    const slope = Math.abs(y - broadFold(a + step)) / step;
    assert.ok(slope < 1.274);
    if (Math.abs(y) === 1) flat++;
    if (slope > 1.27) diagonal++;
  }
  assert.ok(flat >= 380 && diagonal >= 380);
});

test('outer strands approach the edges without crossing or clipping', () => {
  let last = -0.47;
  for (let i = -100; i <= 100; i++) {
    const y = fabricLimit(i / 100);
    assert.ok(y > last && y < 0.47);
    last = y;
  }
});

test('loud folds rise, fall and rest simultaneously throughout a cycle', () => {
  for (let i = 0; i < 100; i++) {
    const phase = (i * Math.PI) / 50;
    const changes = Array.from({ length: 101 }, (_, j) => {
      const z = j / 100 - 0.5;
      const y = (a) =>
        broadFold(a + strandPhase(z) + 0.24 * Math.sin(a * 0.58 + z * 5));
      return y(phase + 0.01) - y(phase);
    });
    assert.ok(changes.some((d) => d > 0.005));
    assert.ok(changes.some((d) => d < -0.005));
    assert.ok(changes.includes(0));
  }
});
