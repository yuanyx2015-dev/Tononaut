import test from 'node:test';
import assert from 'node:assert/strict';
import { strandPool, strandCount } from '../src/utils/strands.ts';
const pigment = (id) => ({
  id,
  hand: 0,
  colors: Array.from({ length: 3 }, () => Array(36).fill(String(id))),
});
const a = pigment(62),
  b = pigment(69);
test('every point keeps exactly one colour as a chord opens and closes', () => {
  const pool = strandPool();
  function paint(time, tones) {
    const f = pool.frame(time, tones, tones.length);
    const ids = Array.from(
      { length: strandCount },
      (_, i) => f.pigments[f.take(i, i / strandCount, tones.length - 1)].id,
    );
    assert.ok(ids.every((id) => id === 62 || id === 69));
    return ids.filter((id) => id === 69).length;
  }
  assert.equal(paint(0, [a]), 0);
  const attack = paint(0.07, [a, b]);
  assert.ok(attack > 240 && attack < 270);
  assert.equal(paint(0.15, [a, b]), strandCount);
  const tail = paint(0.22, [a]);
  assert.ok(tail > attack && tail < strandCount);
  assert.equal(paint(0.22, [a]), tail);
  assert.equal(paint(0.55, [a]), 0);
});
test('branching settles more slowly than it opens and clears on seek', () => {
  const pool = strandPool();
  const step = (t, n) => pool.frame(t, [a], n).spread;
  assert.equal(step(2, 1), 0);
  const open = step(2.15, 6);
  assert.ok(open > 0.7 && open < 1);
  const close = step(2.3, 1);
  assert.ok(close < open && close > 0.45);
  assert.equal(step(0, 1), 0);
});
