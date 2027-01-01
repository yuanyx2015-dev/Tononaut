import type { OKLCH } from '../types/synesthesia';

// Convert only at paint time. Reduce chroma along a constant hue/lightness
// ray until all three linear channels are inside the display gamut.
export function hex({ l, c, h }: OKLCH) {
  const angle = (h * Math.PI) / 180;
  function linear(chroma: number) {
    const a = chroma * Math.cos(angle),
      b = chroma * Math.sin(angle);
    const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
      -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
      -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
    ];
  }
  const fits = (rgb: number[]) => rgb.every((v) => v >= 0 && v <= 1);
  let rgb = linear(c);
  if (!fits(rgb)) {
    let low = 0,
      high = c;
    for (let i = 0; i < 14; i++) {
      const mid = (low + high) / 2;
      if (fits(linear(mid))) low = mid;
      else high = mid;
    }
    rgb = linear(low);
  }
  return (
    '#' +
    rgb
      .map((v) => {
        const s = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
        return Math.round(255 * Math.max(0, Math.min(1, s)))
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}
