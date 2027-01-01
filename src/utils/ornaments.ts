export type Ornament = {
  onset: number;
  midi: number;
  duration: number;
  interval: number;
};
export type Line = { event: number[]; ornaments: Ornament[] };

// Group connected short attacks with their resolution, independently per
// staff. Only the display timeline changes. Leave chords and rests intact.
export function melodicLines(events: number[][], enabled: boolean): Line[] {
  const lines: Line[] = events.map((event) => ({ event, ornaments: [] }));
  if (!enabled) return lines;
  const folded = new Set<Line>();
  for (const hand of [0, 1]) {
    const staff = lines.filter((line) => line.event[4] === hand);
    const chord = (i: number) =>
      [i - 1, i + 1].some(
        (j) =>
          staff[j] && Math.abs(staff[j].event[0] - staff[i].event[0]) < 0.035,
      );
    for (let i = 0; i < staff.length; i++) {
      if (chord(i)) continue;
      let end = i;
      while (end + 1 < staff.length && !chord(end + 1)) {
        const [start, , duration] = staff[end].event;
        const gap = staff[end + 1].event[0] - start;
        if (gap > 0.125 || duration > 0.16 || gap > duration + 0.012) break;
        end++;
      }
      if (i === end) continue;
      const main = staff[i],
        resolution = staff[end].event;
      const onset = main.event[0],
        finish = resolution[0] + resolution[2];
      for (let j = i; j < end; j++) {
        const [at, midi, duration] = staff[j].event;
        if (midi !== resolution[1])
          main.ornaments.push({
            onset: at,
            midi,
            duration: Math.min(finish - at, Math.max(0.19, duration + 0.12)),
            interval: midi - resolution[1],
          });
      }
      main.event = [...resolution];
      main.event[0] = onset;
      main.event[2] = finish - onset;
      for (let j = i + 1; j <= end; j++) folded.add(staff[j]);
      i = end;
    }
  }
  return lines.filter((line) => !folded.has(line));
}

export function branchAt(note: Ornament, time: number) {
  const u = (time - note.onset) / note.duration;
  if (u <= 0 || u >= 1) return { amount: 0, distance: 0 };
  // A quick, rounded rise and a longer return, driven by the score clock.
  const x = u < 0.32 ? u / 0.32 : (1 - u) / 0.68;
  const amount = x * x * (3 - 2 * x);
  return {
    amount,
    distance: amount * 0.19 * (1 - Math.exp(-Math.max(0, note.interval) / 5)),
  };
}
