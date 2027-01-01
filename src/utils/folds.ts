// Leave ordinary dynamics unchanged. Ease into the wider fold at ff–fff.
export function foldAmount(level: number) {
  const u = Math.max(0, Math.min(1, (level - 0.72) / 0.21));
  return u * u * (3 - 2 * u);
}

// One half-cycle is pi radians. Split it equally between a diagonal
// crossing and a level stretch, rounding both ends of the crossing.
export function broadFold(angle: number) {
  const ramp = (Math.asin(Math.sin(angle)) * 4) / Math.PI;
  const distance = Math.abs(ramp);
  if (distance <= 0.78) return ramp;
  if (distance >= 1.22) return Math.sign(ramp);
  return Math.sign(ramp) * (1 - (1.22 - distance) ** 2 / 0.88);
}

// A soft boundary preserves separation between the outer strands.
export function fabricLimit(y: number) {
  const outside = Math.abs(y) - 0.32;
  if (outside <= 0) return y;
  return Math.sign(y) * (0.32 + 0.15 * Math.tanh(outside / 0.15));
}

// Vary the timing continuously through the cloth. Neighboring strands
// stay together, while deeper folds can be half a cycle apart.
export function strandPhase(z: number) {
  return 3.02 * Math.sin(5 * z) ** 3;
}

// Two narrow return currents. Feather the boundaries using each dab's
// persistent seed rather than redrawing random directions on every frame.
export function currentBand(depth: number, seed: number) {
  const z = depth + 0.065 * (seed - 0.5);
  return Math.abs(z + 0.31) < 0.091 ? 1 : Math.abs(z - 0.39) < 0.105 ? 2 : 0;
}

export function currentTime(time: number, band: number) {
  if (!band) return time;
  const rate = band === 1 ? 0.54 : 0.71;
  const phase = band === 1 ? 1.3 : 4.7;
  return (
    -rate * time +
    0.18 * Math.sin(time * 0.83 + phase) +
    0.09 * Math.sin(time * 1.41 + phase * 3)
  );
}
