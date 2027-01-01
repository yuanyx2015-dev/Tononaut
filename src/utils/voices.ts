import { releaseKey, timing, type NoteLife } from './envelope';
export type Played = NoteLife & {
  midi: number;
  hand?: number;
  detached?: number;
  ornaments?: import('./ornaments').Ornament[];
  id: number;
  strength: number;
  down: boolean;
  released?: boolean;
};
export type InstrumentVoice = {
  life: Played;
  length: number;
  update: () => void;
  gain: (v: number) => void;
  dispose: () => void;
};
export const voices = new Map<number, InstrumentVoice>();
export function stopExcept(keep?: number) {
  for (const [id, v] of voices) {
    if (id === keep) continue;
    v.dispose();
    voices.delete(id);
  }
}
export function stop() {
  stopExcept();
}
export function dynamics(value: number) {
  for (const v of voices.values()) {
    v.gain(value);
    v.life.strength = value;
  }
}
export function damp(v: InstrumentVoice, slow = false) {
  const n = v.life;
  if (n.released) return;
  n.released = true;
  n.down = false;
  if (releaseKey(n, n.clock(), n.midi, slow)) v.update();
}
export function release(slow = false) {
  for (const v of voices.values()) damp(v, slow);
}
export function lift(id: number, held: boolean) {
  const v = voices.get(id);
  if (!v) return;
  v.life.down = false;
  if (!held) damp(v);
}
export function pedal(on: boolean) {
  for (const v of voices.values()) {
    const n = v.life;
    if (n.released || n.down) continue;
    if (!on) {
      damp(v);
      continue;
    }
    if (n.clock() - n.onset >= n.duration - n.release) continue;
    Object.assign(n, timing(v.length, true, n.midi));
    v.update();
  }
}
export function nearest(
  bank: Record<string, unknown>,
  strength: number,
  midi: number,
) {
  const vel = strength < 0.54 ? 2 : 3;
  return Object.keys(bank)
    .filter((k) => k.endsWith('-' + vel))
    .sort(
      (a, b) => Math.abs(parseInt(a) - midi) - Math.abs(parseInt(b) - midi),
    )[0];
}
