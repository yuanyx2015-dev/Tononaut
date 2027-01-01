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

// Only the fabric's visual phase drifts. The score, sound and note envelopes
// all keep their paused timestamp. Ease back to the recorded phase on resume.
export function pauseMotion() {
  let previous: number | undefined,
    offset = 0,
    age = 0;
  return (now: number, playing: boolean) => {
    const dt =
      previous === undefined ? 0 : Math.min(0.1, Math.max(0, now - previous));
    previous = now;
    if (playing) {
      age = 0;
      offset *= Math.exp(-dt / 0.6);
    } else {
      offset += 0.044 * (Math.sin((age + dt) * 1.5) - Math.sin(age * 1.5));
      age += dt;
    }
    return offset;
  };
}
