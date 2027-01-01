import test from 'node:test';
import assert from 'node:assert/strict';
import score from '../src/bach/timeline.json' with { type: 'json' };
import markers from '../src/bach/markers.json' with { type: 'json' };
import levels from '../src/bach/loudness.json' with { type: 'json' };
import tiles from '../src/bach/strip.json' with { type: 'json' };
import { articulatedColor, articulatedShare } from '../src/utils/harmony.ts';
test('the Invention fits the playback clock and continuous staff', () => {
  const { duration, points, events, bars } = score;
  assert.equal(bars.length, 22);
  assert.deepEqual(
    markers.map((m) => m[0]),
    [5, 10, 15, 20, 22],
  );
  assert.equal(points.at(-1)[0], duration);
  assert.ok(points.at(-1)[1] < tiles.length * 1300);
  assert.equal(levels.length, Math.ceil(duration * 40));
  assert.ok(
    points.every(
      ([t, x], i) => !i || (t > points[i - 1][0] && x > points[i - 1][1]),
    ),
  );
  assert.deepEqual(new Set(events.map((e) => e[4])), new Set([0, 1]));
  for (const [i, [t, p, d, v, h, r, a]] of events.entries()) {
    assert.ok(!i || t >= events[i - 1][0]);
    assert.ok(
      t + d <= duration + 0.001 &&
        d > 0 &&
        p >= 21 &&
        p <= 108 &&
        v > 0 &&
        r <= d &&
        a >= 0 &&
        a <= 1,
    );
  }
});
test('detached strokes brighten a subset of grains and reduce G only in C major', () => {
  const c = { l: 0.6, c: 0.2, h: 50 };
  const pale = articulatedColor(c, 0, 0.6);
  assert.ok(pale.l > c.l && pale.c < 0.03);
  assert.deepEqual(articulatedColor(c, 0, 0), c);
  assert.deepEqual(articulatedColor(c, 1, 0.6), c);
  assert.ok(articulatedShare('0,4,7', 7, 0.1, 0.6) < 0.1);
  assert.equal(articulatedShare('0,4,7', 7, 0.1), 0.1);
  assert.equal(articulatedShare('0,3,7', 7, 0.1, 0.6), 0.1);
});
