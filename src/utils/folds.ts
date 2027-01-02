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

// Phase varies through the cloth, never reversing its horizontal travel.
export function softFold(
  angle: number,
  offset: number,
  z: number,
  breath: number,
) {
  return (
    0.28 * Math.sin(angle) +
    0.72 * Math.sin(angle + 0.87 * offset + breath * Math.sin(z * 8))
  );
}

// Two ripples travel across depth at different rates, letting neighboring
// folds trade places without changing the overall height of the fabric.
export function crossingPhase(angle: number, time: number, z: number) {
  return (
    0.68 * Math.sin(9 * z + angle * 0.47 + time * 1.42) +
    0.32 * Math.sin(17 * z - angle * 0.29 + time * 1.13)
  );
}
