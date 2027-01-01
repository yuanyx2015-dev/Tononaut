export type OKLCH = { l: number; c: number; h: number };
export type Note = {
  pitch: string;
  role: 'root' | 'chord_tone' | 'tension';
  oklch: OKLCH;
  shimmer?: number;
};
export type NoteSample = {
  kind: 'note';
  id: string;
  color: OKLCH;
  shimmer: number;
};
export type ChordSample = {
  kind: 'chord';
  id: string;
  color: OKLCH;
  density: number;
  accent: OKLCH;
  customAccent?: boolean;
};
export type Sample = NoteSample | ChordSample;
export type Dictionary = Record<string, Sample>;
