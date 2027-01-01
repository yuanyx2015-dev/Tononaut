import type { OKLCH } from '../types/synesthesia';

// The three grain sizes carry separate pigments, including C's neutral flecks.
export function chordColor(
  key: string,
  midi: number,
  base: OKLCH,
  grain = 1,
): OKLCH {
  const pc = midi % 12;
  if (key === '0,3,7') {
    // Minor shading is applied to the whole palette in Fabric.
    if (pc === 0)
      return { ...base, l: base.l * (grain === 1 ? 0.68 : 1.22), c: 0.004 };
    if (pc === 3) return { ...base, l: base.l * 0.86, h: 47 };
    if (pc === 7 && grain !== 0)
      return { ...base, c: Math.max(base.c, 0.27), h: 261 };
    return base;
  }
  if (key !== '0,4,7') return base;
  if (pc === 7) return { ...base, l: base.l * 0.78 };
  const octave = Math.floor(midi / 12) - 5;
  const shade = (l: number) =>
    l * 0.76 ** Math.max(0, -octave) + 0.018 * Math.max(0, octave);
  if (pc === 0) {
    if (grain === 2) return { l: shade(0.72), c: 0.004, h: 65 };
    if (grain === 1) return { l: shade(0.91), c: 0.055, h: 61 };
    return { l: shade(0.79), c: 0.14, h: 58 };
  }
  return { l: shade(0.65), c: 0.2, h: 51 };
}
export type Tone = { midi: number; brightness: number };
export const low = 21,
  high = 108;
export const valid = (m: number) =>
  Number.isInteger(m) && m >= low && m <= high;
// A chord is anchored at its lowest pitch. Never bridge two distant
// registers through a chain of intermediate notes.
export function groupTones<T extends { midi: number }>(notes: T[]) {
  const groups: T[][] = [];
  for (const n of [...notes].sort((a, b) => a.midi - b.midi)) {
    const last = groups.at(-1);
    if (!last || n.midi - last[0].midi >= 15) groups.push([n]);
    else last.push(n);
  }
  return groups;
}

// Relative amounts of unmixed pigment, keyed by sorted pitch classes.
// Values are first-pass estimates from the listening descriptions.
const pigments: Record<string, Record<number, number>> = {
  '0,3,7': { 0: 0.65, 3: 1, 7: 0.11 },
  '0,4,7': { 0: 0.24, 4: 1, 7: 0.006 },
  '0,5,7': { 0: 0.12, 5: 1, 7: 0.36 },
  '0,2,7': { 0: 0.45, 2: 1, 7: 0.04 },
  '2,7,11': { 2: 0.1, 7: 1, 11: 0.014 },
  '2,6,9': { 2: 1, 6: 0.032, 9: 0.26 },
  '2,5,9': { 2: 1, 5: 0.13, 9: 0.33 },
  '2,5,10': { 2: 0.24, 5: 0.023, 10: 1 },
  '1,4,7': { 1: 1, 4: 0.69, 7: 0.06 },
  '0,5,9': { 0: 0.18, 5: 1, 9: 0.075 },
  '1,6,10': { 1: 0.15, 6: 1, 10: 0.073 },
  '0,4,9': { 0: 0.02, 4: 0.11, 9: 1 },
  '4,7,11': { 4: 1, 7: 0.08, 11: 0.75 },
  '2,7,10': { 2: 0.13, 7: 1, 10: 0.19 },
};
export function harmony(tones: Tone[]) {
  const pcs = tones.map((t) => t.midi % 12);
  const unique = [...new Set(pcs)].sort((a, b) => a - b);
  const key = unique.join(',');
  const minor =
    unique.length === 3 &&
    unique.some(
      (n) => unique.includes((n + 3) % 12) && unique.includes((n + 7) % 12),
    );
  const fifth = pcs.includes(2) && pcs.includes(9);
  const clash = tones.some(
    (t) => t.midi % 12 === 11 && tones.some((n) => n.midi === t.midi + 1),
  );
  const profile = pigments[key];
  const amounts = pcs.map(
    (pc, i) =>
      profile?.[pc] ??
      (fifth
        ? pc === 2
          ? 1
          : pc === 9
            ? 0.26
            : pc === 6
              ? 0.032
              : 0.22
        : clash || i === 0
          ? 1
          : 0.56),
  );
  const root = amounts.indexOf(Math.max(...amounts));
  const weights = tones.map(({ brightness }, i) => brightness * amounts[i]);
  const total = weights.reduce((a, b) => a + b, 0);
  return {
    key,
    root,
    minor,
    fifth,
    clash,
    shares: weights.map((w) => w / (total || 1)),
  };
}

// Detached strokes lighten the small grains. Untagged performances and
// sustained notes use the original note and chord palette without a tint.
export function articulatedColor(
  base: OKLCH,
  grain: number,
  detached = 0,
): OKLCH {
  if (!detached || grain !== 0) return base;
  return {
    ...base,
    l: base.l + (0.96 - base.l) * detached,
    c: base.c * (1 - detached) ** 3,
  };
}
export function articulatedShare(
  key: string,
  pc: number,
  weight: number,
  detached = 0,
) {
  return key === '0,4,7' && pc === 7 ? weight * (1 - 0.82 * detached) : weight;
}
