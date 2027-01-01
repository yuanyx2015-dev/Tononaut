// The damper closes at the same time for both the sample and the visible layers.
export type NoteLife = {
  onset: number;
  duration: number;
  release: number;
  softTail?: boolean;
  levels: number[];
  clock: () => number;
};
export function damper(age: number, note: NoteLife) {
  const u = Math.min(1, Math.max(0, (note.duration - age) / note.release));
  return note.softTail ? u * u * (3 - 2 * u) : u;
}
export function envelope(note: NoteLife, now = note.clock()) {
  const age = now - note.onset;
  const frame = Math.max(0, age * 50),
    i = Math.floor(frame);
  const a = note.levels[i] ?? 0,
    b = note.levels[i + 1] ?? a;
  const level = a + (frame - i) * (b - a);
  const energy = Math.min(1, Math.max(0, level * damper(age, note)));
  // Compress the loud hammer transient once, in the opacity channel.
  // The rest of the decline stays tied to the recorded level and damper.
  const attack = Math.min(1, Math.max(0, age / 0.055));
  return {
    time: Math.max(0, age),
    progress: 1 - energy,
    brightness: (attack * Math.log1p(42 * energy)) / Math.log(43),
    finished: age >= note.duration,
  };
}
export function timing(length: number, pedal: boolean, midi: number) {
  const duration = Math.min(
    length,
    pedal ? 14 - (midi - 36) * 0.16 : 5 - (midi - 36) * 0.05,
  );
  return {
    duration,
    softTail: !pedal,
    release: Math.min(duration * 0.5, pedal ? 1.3 : 1.15),
  };
}
export const markings = ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'];
export function marking(step: number) {
  return markings[Math.floor(step / 2)];
}

// Follow the decay trend without replaying beats between piano strings as flashes.
// A backward peak pass rejects short dips, then smooth the falling contour.
export function contour(levels: number[]) {
  let peak = 0;
  const result = levels.slice();
  for (let i = result.length - 1; i >= 0; i--)
    result[i] = peak = Math.max(peak, result[i]);
  let prev = 1;
  return result.map(
    (v) => (prev = prev * 0.88 + (0.12 * v) / Math.max(0.00001, peak)),
  );
}

// Use elapsed time for the loudest Studio gestures. Sample energy still
// controls their brightness, including short releases and the pedal tail.
export function studioShape(
  strength: number,
  progress: number,
  elapsed: number,
) {
  if (strength < 14 / 15) return shapeLevel(strength, progress);
  return strength * (1 - 0.85 * Math.min(1, Math.max(0, elapsed)));
}

// Preserve visible light across the loading delay and hammer attack only.
export function attackBridge() {
  let last = 0,
    from = 0,
    id: number | undefined;
  return (
    note: { id: number; onset: number; clock: () => number } | undefined,
    light: number,
  ) => {
    if (!note) {
      id = undefined;
      return (last = 0);
    }
    if (id !== note.id) {
      id = note.id;
      from = last;
    }
    const age = note.clock() - note.onset;
    if (!from) return (last = light);
    // Recover the underlying level from the hammer ramp. Crossfade the
    // visible fabric over 160 ms, with a small soft pulse on every strike.
    const attack = Math.min(1, Math.max(0, age / 0.055));
    const target = attack > 0 ? Math.min(1, light / attack) : from;
    const u = Math.min(1, Math.max(0, age / 0.16));
    const fade = u * u * (3 - 2 * u);
    const pulse = 0.045 * Math.sin(Math.PI * u) ** 2;
    return (last = (from + (target - from) * fade) * (1 - pulse));
  };
}

// Step through loudness bands, not timer intervals. At fff, the first 16 dB
// of decay leave the crest tall. Ease each drop over a narrow dB range.
export function shapeLevel(strength: number, progress: number) {
  const remaining = Math.max(0, 1 - progress);
  if (strength < 14 / 15) return strength * (0.2 + 0.8 * remaining ** 0.6);
  const drop = -20 * Math.log10(Math.max(1e-6, remaining));
  let height = 1;
  for (const [threshold, amount] of [
    [16, 0.1],
    [20, 0.13],
    [24, 0.16],
    [28, 0.17],
    [32, 0.15],
    [39, 0.14],
  ]) {
    const t = Math.max(0, Math.min(1, (drop - threshold) / 2.5));
    height -= amount * t * t * (3 - 2 * t);
  }
  return strength * height;
}

// Shorten the remaining decay without jumping back to full gain if
// the original release ramp has already started.
export function releaseKey(
  life: NoteLife,
  now: number,
  midi: number,
  pedal: boolean,
) {
  const age = Math.max(0, now - life.onset);
  const remaining = life.duration - age;
  const seconds = (pedal ? 0.48 : 0.26) * 2 ** ((62 - midi) / 96);
  if (remaining <= seconds) return;
  const gain = damper(age, life);
  life.softTail = false;
  life.duration = age + seconds;
  life.release = seconds / gain;
  return { gain, end: life.onset + life.duration };
}
