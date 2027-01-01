// A fixed loom for each continuous fabric. A strand keeps its pigment until
// its turn to change. Only one pigment is painted at any point in the swap.
export const strandCount = 512;
type Pigment = { id: number; colors: string[][]; hand: number };
export function strandPool() {
  const owners: Pigment[] = [];
  let last = -1,
    spread = 0;
  function clear() {
    owners.length = 0;
    spread = 0;
    last = -1;
  }
  function frame(time: number, targets: Pigment[], voices: number) {
    if (time < last || time - last > 0.6) clear();
    const dt = last < 0 ? 0 : time - last;
    last = time;
    const opening = Math.min(1, Math.max(0, (voices - 1) / 4));
    spread +=
      (opening - spread) *
      (1 - Math.exp(-dt / (opening > spread ? 0.105 : 0.32)));
    const active = new Set(targets.map((t) => t.id));
    const pigments = targets.slice();
    const bins = new Map(targets.map((p, i) => [p, i]));
    function take(index: number, seed: number, channel: number) {
      const old = owners[index];
      const next = targets[channel];
      if (
        !old ||
        (old.id === next.id && old.colors[1][25] === next.colors[1][25])
      ) {
        owners[index] = next;
        return channel;
      }
      const period = active.has(old.id) ? 0.14 : 0.39;
      const cycle = time / period + seed;
      if (Math.floor(cycle) !== Math.floor(cycle - dt / period)) {
        owners[index] = next;
        return channel;
      }
      let bin = bins.get(old);
      if (bin === undefined) {
        bin = pigments.length;
        bins.set(old, bin);
        pigments.push(old);
      }
      return bin;
    }
    return { spread, pigments, take };
  }
  return { frame, clear };
}
export type Transfer = ReturnType<ReturnType<typeof strandPool>['frame']>;
