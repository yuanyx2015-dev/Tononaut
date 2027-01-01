import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playback } from '../src/nocturne/playback.ts';
import {
  waveRate,
  scorePhase,
  pauseMotion,
  travel,
} from '../src/utils/motion.ts';
function setup(mark = { current: 0 }) {
  const media = {
    time: 0,
    paused: true,
    ended: false,
    play: async () => {
      media.paused = false;
    },
    pause: () => {
      media.paused = true;
    },
    seek: (t) => {
      media.time = t;
      media.ended = false;
    },
    close: () => {
      media.paused = true;
    },
  };
  const states = [];
  const player = playback(media, 367, mark, (p, e) => states.push([p, e]));
  return { media, player, states, mark };
}
test('pause and jumps keep their position across screen changes', async () => {
  const { media, player, mark } = setup();
  player.toggle();
  await Promise.resolve();
  media.time = 142.4;
  player.toggle();
  assert.equal(player.time, 142.4);
  player.skip(-5);
  assert.equal(media.time, 137.4);
  assert.ok(media.paused);
  player.skip(5);
  player.toggle();
  await Promise.resolve();
  media.time = 144;
  player.close();
  assert.equal(setup(mark).media.time, 144);
});
test('unexpected media reset cannot rewind the score', async () => {
  const { media, player, states } = setup({ current: 82 });
  player.toggle();
  await Promise.resolve();
  media.time = 0;
  media.paused = true;
  player.tick();
  assert.equal(media.time, 82);
  assert.deepEqual(states.at(-1), [false, false]);
  player.toggle();
  await Promise.resolve();
  media.time = 83;
  assert.equal(player.tick(), 83);
});
test('old rejected play requests cannot stop a later play', async () => {
  const { media, player, states } = setup();
  let reject;
  const play = media.play;
  media.play = () =>
    new Promise((_, r) => {
      reject = r;
    });
  player.toggle();
  player.toggle();
  media.play = play;
  player.toggle();
  reject(Error('aborted'));
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(states.at(-1), [true, false]);
});
test('skips stay in range and replay starts only from the end', async () => {
  const { player, media } = setup();
  player.skip(-5);
  assert.equal(player.time, 0);
  player.seek(366.98);
  player.toggle();
  await Promise.resolve();
  assert.equal(media.time, 366.98);
  player.skip(5);
  assert.equal(media.time, 367);
  assert.equal(media.paused, true);
  player.toggle();
  await Promise.resolve();
  assert.equal(media.time, 0);
});
test('quiet motion is slower, continuous and reproducible when seeking', () => {
  const phase = scorePhase([0, 1, 0.5], 1);
  assert.ok(
    waveRate(0) > 0 &&
      waveRate(0) < waveRate(0.5) &&
      waveRate(0.5) < waveRate(1),
  );
  assert.ok(phase(1) - phase(0) < phase(2) - phase(1));
  assert.ok(phase(1.001) - phase(0.999) < 0.003);
  assert.equal(phase(0.5), (waveRate(0) * 0.76) / 2);
});

test('score coasts to a complete stop, accelerates and can reverse while paused', () => {
  const motion = pauseMotion();
  motion(0, 0, false, false, 0.5);
  for (let i = 1; i <= 60; i++) motion(i / 60, i / 120, true, false, 0.5);
  const start = motion(1, 0.5, false, false, 0.5);
  const middle = motion(1.55, 0.5, false, false, 0.5);
  const end = motion(2.1, 0.5, false, false, 0.5);
  assert.ok(middle > start && end > middle && middle - start > end - middle);
  assert.equal(motion(5, 0.5, false, false, 0.5), end);
  motion(5, 0.5, true, false, 0.5);
  const first = motion(5.1, 0.55, true, false, 0.5);
  assert.ok(first > end && first - end < 0.01);
  const last = motion(5.2, 0.6, true, false, 0.5);
  assert.ok(last - first > first - end);
  assert.ok(motion(5.3, 0.3, false, true, 0.5) < last);
});
test('particles move left going forward and wrap reversibly', () => {
  assert.ok(travel(0.5, -0.1) < 0.5);
  assert.ok(travel(0.5, 0.1) > 0.5);
  assert.ok(Math.abs(travel(travel(0.02, -0.2), 0.2) - 0.02) < 1e-9);
});
test('silent flights interpolate, accumulate taps and restore playback only on landing', async () => {
  const { player, media } = setup({ current: 12 });
  player.toggle();
  await Promise.resolve();
  player.fly(5, 0);
  assert.equal(player.tick(410), 14.5);
  assert.ok(media.paused);
  assert.equal(media.time, 12);
  player.fly(5, 410);
  assert.equal(player.tick(1600), 22);
  assert.equal(media.time, 22);
  assert.ok(!media.paused);
  player.toggle();
  player.fly(-5, 1700);
  assert.equal(player.direction, -1);
  assert.equal(player.tick(2600), 17);
  assert.ok(media.paused);
  player.fly(-5, 2700);
  player.seek(1);
  assert.equal(player.direction, 0);
  assert.equal(player.tick(3800), 1);
  player.fly(-5, 3900);
  assert.equal(player.tick(4900), 0);
});

import { entranceOffset } from '../src/utils/motion.ts';
test('the first attack enters from the right once, including after a silent lead-in', () => {
  assert.equal(entranceOffset(-2.38), 1);
  assert.equal(entranceOffset(0), 1);
  assert.ok(entranceOffset(0.25) > entranceOffset(0.75));
  assert.ok(entranceOffset(0.75) > 0);
  assert.equal(entranceOffset(1.25), 0);
  assert.equal(entranceOffset(60), 0);
});
