import test from 'node:test';
import assert from 'node:assert/strict';
import { melodicLines, branchAt } from '../src/utils/ornaments.ts';
import bach from '../src/bach/timeline.json' with { type: 'json' };

test('quick turns hold their principal note continuously without changing score timing', () => {
  const events = [
    [0, 60, 0.09, 0.5, 0],
    [0.01, 43, 0.7, 0.5, 1],
    [0.05, 65, 0.09, 0.5, 0],
    [0.1, 60, 0.3, 0.5, 0],
  ];
  const original = structuredClone(events);
  const [main, bass] = melodicLines(events, true);
  assert.deepEqual(events, original);
  assert.deepEqual(main.event.slice(0, 3), [0, 60, 0.4]);
  assert.equal(main.ornaments.length, 1);
  assert.equal(main.ornaments[0].interval, 5);
  assert.deepEqual(bass.event, events[1]);
  assert.deepEqual(
    melodicLines(events, false).map((l) => l.event),
    original,
  );
});

test('higher ornaments reach farther and rejoin smoothly on the score clock', () => {
  const at = (interval, t) =>
    branchAt({ interval, onset: 0, duration: 0.2, midi: 60 + interval }, t);
  let previous = 0;
  for (const gap of [1, 2, 5, 7, 12, 24]) {
    const peak = at(gap, 0.064);
    assert.ok(peak.distance > previous && peak.distance < 0.2);
    previous = peak.distance;
    assert.ok(at(gap, 0.03).distance < peak.distance);
    assert.ok(at(gap, 0.12).distance < peak.distance);
    assert.deepEqual(at(gap, 0.12), at(gap, 0.12));
    assert.equal(at(gap, 0.2).distance, 0);
    assert.equal(at(gap, 0).amount, 0);
  }
  assert.equal(at(-3, 0.064).distance, 0);
});
test('repeated chord strikes and rests stay distinct', () => {
  const events = [
    [0, 60, 0.09, 0.5, 0],
    [0, 67, 0.09, 0.6, 0],
    [0.08, 65, 0.04, 0.5, 0],
    [0.19, 60, 0.3, 0.5, 0],
  ];
  assert.deepEqual(
    melodicLines(events, true).map((l) => l.event),
    events,
  );
});
test('Bach ornaments in either hand stay inside a single sustained visual event', () => {
  const lines = melodicLines(bach.events, true);
  const ornamented = lines.filter((l) => l.ornaments.length);
  assert.deepEqual(new Set(ornamented.map((l) => l.event[4])), new Set([0, 1]));
  assert.ok(lines.every((l, i) => !i || l.event[0] >= lines[i - 1].event[0]));
  for (const { event, ornaments } of ornamented)
    for (const n of ornaments) {
      assert.ok(
        n.onset >= event[0] &&
          n.onset + n.duration <= event[0] + event[2] + 0.0001,
      );
    }
});
