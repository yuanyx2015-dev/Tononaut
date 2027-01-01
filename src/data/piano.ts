import type { OKLCH, Dictionary } from '../types/synesthesia';
export const keys = [
  'C',
  'C♯',
  'D',
  'D♯',
  'E',
  'F',
  'F♯',
  'G',
  'G♯',
  'A',
  'A♯',
  'B',
];
export const flats = [
  'C',
  'D♭',
  'D',
  'E♭',
  'E',
  'F',
  'G♭',
  'G',
  'A♭',
  'A',
  'B♭',
  'B',
];
const colors = [
  [0.93, 0.004, 80],
  [0.86, 0.045, 25],
  [0.557, 0.223, 26],
  [0.67, 0.215, 42],
  [0.81, 0.183, 72],
  [0.8, 0.17, 143],
  [0.86, 0.21, 121],
  [0.56, 0.237, 262],
  [0.65, 0.19, 264],
  [0.57, 0.235, 304],
  [0.54, 0.115, 54],
  [0.46, 0.075, 61],
];
export function frequency(index: number, octave: number) {
  return 440 * 2 ** ((index - 9 + 12 * (octave - 4)) / 12);
}
function tint([l, c, h]: number[], octave: number): OKLCH {
  const up = Math.max(0, octave - 4),
    low = Math.max(0, 4 - octave);
  return {
    l: (l + (1 - l) * up * 0.24) * 0.64 ** low,
    c: c * (1 - 0.22 * up) * 0.68 ** low,
    h,
  };
}
export function paletteFor(index: number, octave: number, db: Dictionary = {}) {
  const id = keys[index] + octave;
  const saved = db[id];
  const main =
    saved?.kind === 'note' ? saved.color : tint(colors[index], octave);
  // Small grains sit under the dominant layer. C retains separate dark and light values.
  switch (index) {
    case 0:
      return [
        tint([0.17, 0.002, 80], octave),
        main,
        tint([0.26, 0.004, 80], octave),
      ];
    case 1:
      return [
        tint([0.23, 0.04, 23], octave),
        main,
        tint([0.63, 0.13, 24], octave),
      ];
    case 6:
      return [
        tint([0.51, 0.17, 255], octave),
        main,
        tint([0.69, 0.2, 144], octave),
      ];
    case 8:
      return [tint([0.6, 0.2, 303], octave), main, main];
    default:
      return [main, main, main];
  }
}
