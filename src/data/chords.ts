import type {
  Dictionary,
  Note,
  NoteSample,
  ChordSample,
} from '../types/synesthesia';
export const names = [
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
const hues = [22, 328, 282, 240, 60, 125, 222, 156, 350, 310, 43, 92];
export const chords: Record<string, string[]> = {
  'D major': ['D4', 'F♯4', 'A4'],
  'G minor': ['G3', 'B♭3', 'D4'],
  'B♭ major': ['B♭3', 'D4', 'F4'],
  D7: ['D4', 'F♯4', 'A4', 'C5'],
  Dmaj9: ['D4', 'F♯4', 'A4', 'C♯5', 'E5'],
  'C♯ dim': ['C♯4', 'E4', 'G4'],
};
export function baseline(id: string, db: Dictionary): NoteSample {
  id = id.replace('B♭', 'A♯');
  const saved = db[id];
  if (saved?.kind === 'note') return saved;
  if (id === 'D4')
    return {
      kind: 'note',
      id,
      color: { l: 0.557, c: 0.223, h: 26 },
      shimmer: 0.55,
    };
  const n = names.indexOf(id.slice(0, -1));
  return {
    kind: 'note',
    id,
    color: {
      l: [
        0.75, 0.76, 0.64, 0.72, 0.83, 0.83, 0.81, 0.73, 0.7, 0.72, 0.78, 0.89,
      ][n],
      c: 0.18,
      h: hues[n],
    },
    shimmer: 0.55,
  };
}
export function palette(id: string, db: Dictionary): ChordSample {
  const saved = db[id],
    pitches = chords[id];
  if (saved?.kind === 'chord') return saved;
  return {
    kind: 'chord',
    id,
    color: baseline(pitches[0], db).color,
    density: 0.23,
    accent: baseline(pitches[3] ?? 'E5', db).color,
  };
}
export function voicing(
  id: string,
  db: Dictionary,
  override?: ChordSample,
): Note[] {
  const custom = override ?? db[id];
  return chords[id].map((pitch, i) => {
    const base = baseline(pitch, db);
    return {
      pitch,
      role: i === 0 ? 'root' : i < 3 ? 'chord_tone' : 'tension',
      shimmer: base.shimmer,
      oklch:
        custom?.kind === 'chord' && custom.customAccent && i >= 3
          ? custom.accent
          : custom?.kind === 'chord' && i === 0
            ? custom.color
            : base.color,
    };
  });
}
