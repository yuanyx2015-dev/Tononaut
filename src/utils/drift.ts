// Capture a sparse sample of the actual painted dots during each attack.
// Decay is measured on the audio clock, so pausing freezes the departing dots.
type Dot = { x: number; y: number; seed: number; color: string };
type Cloud = { dots: Dot[]; start: number; opacity: number };
export type Fleck = (
  channel: number,
  x: number,
  y: number,
  seed: number,
  shade: number,
  size: number,
) => boolean;
export function drift(width: number) {
  const samples = new Map<number, Dot[]>();
  let clouds: Cloud[] = [],
    last = -1;
  const launched = new Set<number>();
  function clear() {
    samples.clear();
    clouds = [];
    launched.clear();
    last = -1;
  }
  function update(
    time: number,
    notes: { id: number; onset: number; duration: number; release: number }[],
    gain: number,
  ) {
    if (time < last || time - last > 0.35) clear();
    last = time;
    const active = new Set(notes.map((n) => n.id));
    for (const n of notes) {
      const end = n.onset + n.duration;
      const start = end - Math.min(0.16, n.release * 0.9);
      // When another note continues, the cloth itself reclaims these dots.
      // Reserve the drifting edge trail for a release into silence.
      if (notes.some((other) => other.onset + other.duration > end + 0.025))
        continue;
      if (time >= start && !launched.has(n.id)) {
        const dots = samples.get(n.id);
        if (dots?.length) {
          clouds.push({ dots, start, opacity: 0.32 * gain });
          launched.add(n.id);
          samples.delete(n.id);
        }
      }
    }
    for (const id of samples.keys()) if (!active.has(id)) samples.delete(id);
    for (const id of launched) if (!active.has(id)) launched.delete(id);
    clouds = clouds.filter((c) => time - c.start < 0.78).slice(-24);
  }
  function capture(ids: number[], palettes: string[][][]): Fleck {
    const batches = ids.map((id) => {
      if (launched.has(id)) return null;
      const dots: Dot[] = [];
      samples.set(id, dots);
      return dots;
    });
    return (channel, x, y, seed, shade, size) => {
      const dots = batches[channel];
      if (!dots) return true;
      if (shade >= 7)
        dots.push({
          x,
          y,
          seed,
          color:
            palettes[channel][size][Math.min(30, Math.round(shade / 6) * 6)],
        });
      return false;
    };
  }
  function paths(time: number) {
    const bins = new Map<
      string,
      { d: string; color: string; opacity: number }
    >();
    for (const cloud of clouds) {
      const age = time - cloud.start;
      for (const dot of cloud.dots) {
        const u = age / (0.48 + 0.3 * dot.seed);
        if (u < 0 || u >= 1) continue;
        const opacity = Math.round(cloud.opacity * 24 * (1 - u) ** 1.7) / 24;
        if (opacity <= 0) continue;
        const edge = dot.x < width / 2 ? 0 : width;
        const x =
          dot.x +
          (edge - dot.x) * (1 - (1 - u) ** 2) * (0.57 + 0.43 * dot.seed);
        const y = dot.y + u * (dot.seed - 0.5) * width * 0.08;
        const key = dot.color + opacity;
        let bin = bins.get(key);
        if (!bin) {
          bin = { color: dot.color, opacity, d: '' };
          bins.set(key, bin);
        }
        bin.d += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'h.1m1 .6h.1';
      }
    }
    return [...bins.values()];
  }
  return { update, capture, paths, clear };
}
