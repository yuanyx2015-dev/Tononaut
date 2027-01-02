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

import { softFold } from '../src/utils/folds.ts';
import { coverage } from '../src/utils/motion.ts';
test('soft strands rise and fall simultaneously across the same column', () => {
  for (let a = 0; a < 6.3; a += 0.1) {
    const slopes = Array.from({ length: 101 }, (_, i) => {
      const z = i / 100 - 0.5;
      const height = (t) => softFold(t, strandPhase(z), z, 0.12);
      return height(a + 0.01) - height(a);
    });
    assert.ok(Math.min(...slopes) < 0 && Math.max(...slopes) > 0);
  }
});
test('the opening reveals existing dots smoothly from right to left', () => {
  for (const z of [-1, 0, 1]) {
    assert.equal(coverage(1, z, 1), 0);
    assert.ok(coverage(0.8, z, 0.5) > coverage(0.2, z, 0.5));
    assert.equal(coverage(0, z, 0.001), 1);
  }
});

import { strandDrift } from '../src/utils/motion.ts';
import { crossingPhase } from '../src/utils/folds.ts';

test('strands overtake each other while the score keeps flowing forward', () => {
  const gaps = [];
  for (let t = -24; t < 0; t += 0.02) {
    const position = (u, z) => u * 0.145 + strandDrift(u, z, 0.35);
    const speed = (position(t, 0.12) - position(t - 0.02, 0.12)) / 0.02;
    assert.ok(speed > 0.05 && speed < 0.24);
    gaps.push(position(t, 0.12) - position(t, -0.12));
  }
  assert.ok(Math.min(...gaps) < -0.04 && Math.max(...gaps) > 0.04);
});

test('neighboring folds exchange vertical order at a fixed angle', () => {
  const gaps = [];
  for (let t = -12; t < 0; t += 0.1) {
    const y = (z) => 0.42 * z + 0.14 *
      softFold(0, strandPhase(z) + crossingPhase(0, t, z), z, 0);
    gaps.push(y(0.04) - y(-0.04));
  }
  assert.ok(Math.min(...gaps) < 0 && Math.max(...gaps) > 0);
});
