// Integrate speed instead of multiplying absolute time by a changing level.
export const waveRate = (level: number) =>
  0.28 + 0.72 * Math.max(0, Math.min(1, level));
export function scorePhase(levels: number[], hz: number) {
  const phase = new Float64Array(levels.length + 1);
  for (let i = 0; i < levels.length; i++)
    phase[i + 1] = phase[i] + waveRate(levels[i]) / hz;
  return (seconds: number) => {
    const frame = Math.max(0, seconds * hz),
      i = Math.floor(frame);
    if (i >= levels.length) return phase[levels.length];
    return phase[i] + (frame - i) * (phase[i + 1] - phase[i]);
  };
}

// Keep accumulated travel on resume so the cloth never snaps or rewinds.
export function pauseMotion() {
  let previous: number | undefined,
    offset = 0;
  return (now: number, moving: boolean) => {
    if (previous !== undefined && !moving)
      offset += 0.16 * Math.min(0.1, Math.max(0, now - previous));
    previous = now;
    return offset;
  };
}

// Wrap at the dark perimeter, keeping each particle's seed and depth.
export function travel(x: number, distance: number) {
  const next = x + distance;
  return next - Math.floor(next);
}
