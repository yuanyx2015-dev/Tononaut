// Integrate speed instead of multiplying absolute time by a changing level.
export const waveRate = (level: number) =>
  0.28 + 0.72 * Math.max(0, Math.min(1, level));
export function scorePhase(levels: number[], hz: number) {
  const phase = new Float64Array(levels.length + 1);
  // Filter transient peaks without delaying the notes themselves.
  let level = levels[0] ?? 0;
  for (let i = 0; i < levels.length; i++) {
    level += (levels[i] - level) * (1 - Math.exp(-1 / (hz * 0.16)));
    phase[i + 1] = phase[i] + (waveRate(level) * 0.76) / hz;
  }
  return (seconds: number) => {
    const frame = Math.max(0, seconds * hz),
      i = Math.floor(frame);
    if (i >= levels.length) return phase[levels.length];
    return phase[i] + (frame - i) * (phase[i + 1] - phase[i]);
  };
}

// A shared visual clock. Coasting never advances the audio or sheet music.
// Preserve the phase offset on resume, including across repeated toggles.
export function pauseMotion() {
  let last: number | undefined,
    lastPhase = 0,
    position = 0,
    ramp = 0,
    speed = 0;
  return (
    now: number,
    recorded: number,
    playing: boolean,
    skipping: boolean,
    rate: number,
  ) => {
    if (last === undefined) position = lastPhase = recorded;
    const dt = Math.max(0, now - (last ?? now));
    const delta = recorded - lastPhase;
    last = now;
    lastPhase = recorded;
    if (skipping || Math.abs(delta) > 0.35) {
      position += delta;
      ramp = playing ? 1 : 0;
      speed = playing ? rate : 0;
    } else if (playing) {
      ramp = Math.min(1, ramp + dt / 0.85);
      const gain = ramp * ramp * (3 - 2 * ramp);
      position += delta * gain;
      speed = rate * gain;
    } else if (ramp > 0) {
      const before = ramp;
      ramp = Math.max(0, ramp - dt / 1.1);
      const gain = ramp * ramp * (3 - 2 * ramp);
      const previous = before * before * (3 - 2 * before);
      const next = (speed * gain) / previous;
      position += (speed + next) * 0.5 * (before - ramp) * 1.1;
      speed = next;
    }
    return position;
  };
}

// Wrap at the dark perimeter, keeping each particle's seed and depth.
export function travel(x: number, distance: number) {
  const next = x + distance;
  return next - Math.floor(next);
}

// Reveal the moving fabric in place, feathered across slightly staggered strands.
export function entranceOffset(seconds: number) {
  const u = Math.min(1, Math.max(0, seconds / 1.25));
  return 1 - u * u * (3 - 2 * u);
}
export function coverage(x: number, depth: number, remaining: number) {
  if (remaining === 0) return 1;
  const front =
    1.5 * remaining - 0.25 + 0.065 * Math.sin(7 * depth) + 0.04 * depth;
  const u = Math.min(1, Math.max(0, 0.5 + (x - front) / 0.28));
  return u * u * (3 - 2 * u);
}

// Bounded displacement keeps strands together over long passages. Even at
// peak relative speed the score's shared current carries them forward.
export function strandDrift(time: number, z: number, seed: number) {
  return (
    0.038 * Math.sin(time * 1.32 + z * 9 + seed * 0.26) +
    0.012 * Math.sin(time * 2.1 - z * 19 + seed * 0.4) +
    0.004 * Math.sin(time * 3.2 + seed * 6.28)
  );
}
