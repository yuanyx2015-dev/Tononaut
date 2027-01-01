import { voices, nearest, stop, type Played } from './voices';
export { stop, dynamics, release, pedal, lift } from './voices';
import { damper, contour, timing } from './envelope';
// CC0 Kawai grand sustains, Versilian Community Sample Library.
// Stored inline to keep the standalone file playable without a network.
const bank: Record<string, string> = require('../data/kawai.json');
let ctx: AudioContext | undefined;
const cache = new Map<string, Promise<AudioBuffer>>();
function clock() {
  const audio = ctx!;
  const stamp = audio.getOutputTimestamp?.();
  return stamp?.performanceTime && stamp.contextTime !== undefined
    ? Math.min(
        audio.currentTime,
        stamp.contextTime + (performance.now() - stamp.performanceTime) / 1000,
      )
    : audio.currentTime;
}
function volumeFor(v: number) {
  return 0.055 + 0.63 * v ** 1.65;
}
let master: DynamicsCompressorNode | undefined;
function output(ctx: AudioContext) {
  if (!master) {
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -10;
    master.ratio.value = 6;
    master.connect(ctx.destination);
  }
  return master;
}
export async function strike(
  strength: number,
  on: boolean,
  midi: number,
  id: number,
  down = false,
  current: () => boolean = () => true,
  beforeStart?: () => void,
): Promise<Played | null> {
  const audio = (ctx ??= new AudioContext());
  const ready = audio.resume();
  const { source, buffer, rate, offset, pcm } = await prepare(
    audio,
    strength,
    midi,
  );
  await ready;
  if (!current()) return null;

  const volume = audio.createGain(),
    gate = audio.createGain();
  const length = (buffer.duration - offset) / rate;
  // Measure energy in 20 ms frames at the actual transposition. Smooth natural beating.
  const levels: number[] = [];
  const stride = (audio.sampleRate * rate) / 50;
  for (let pos = offset * audio.sampleRate; pos < pcm.length; pos += stride) {
    let sum = 0;
    const end = Math.min(pcm.length, Math.floor(pos + stride));
    for (let j = Math.floor(pos); j < end; j++) sum += pcm[j] * pcm[j];
    levels.push(Math.sqrt(sum / stride));
  }
  const smooth = contour(levels);
  const life: Played = {
    id,
    midi,
    down,
    strength,
    clock,
    onset: audio.currentTime + 0.018,
    levels: smooth,
    ...timing(length, on || down, midi),
  };
  volume.gain.value = volumeFor(strength);
  source.connect(volume).connect(gate).connect(output(audio));
  function update() {
    const now = audio.currentTime,
      end = life.onset + life.duration;
    if (now >= end) return;
    const start = Math.max(now, end - life.release);
    gate.gain.cancelScheduledValues(now);
    gate.gain.setValueAtTime(damper(start - life.onset, life), start);
    const steps = life.softTail ? 48 : 1;
    for (let i = 1; i <= steps; i++) {
      const t = start + ((end - start) * i) / steps;
      gate.gain.linearRampToValueAtTime(
        i === steps ? 0 : damper(t - life.onset, life),
        t,
      );
    }
    source.stop(end);
  }
  function dispose() {
    volume.gain.setTargetAtTime(0, audio.currentTime, 0.005);
    source.stop(audio.currentTime + 0.016);
  }
  beforeStart?.();
  voices.set(id, {
    life,
    length,
    update,
    dispose,
    gain: (v) =>
      volume.gain.setTargetAtTime(volumeFor(v), audio.currentTime, 0.012),
  });
  source.onended = () => {
    voices.delete(id);
    source.disconnect();
    volume.disconnect();
    gate.disconnect();
  };
  source.start(life.onset, offset);
  update();
  return life;
}

async function prepare(audio: AudioContext, strength: number, midi: number) {
  const key = nearest(bank, strength, midi);
  if (!cache.has(key)) {
    const bytes = Uint8Array.from(atob(bank[key]), (c) => c.charCodeAt(0));
    cache.set(key, audio.decodeAudioData(bytes.buffer));
  }
  const buffer = await cache.get(key)!;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const rate = 2 ** ((midi - parseInt(key)) / 12);
  source.playbackRate.value = rate;
  const pcm = buffer.getChannelData(0);
  let first = 0;
  while (first < pcm.length && Math.abs(pcm[first]) < 0.012) first++;
  const offset = Math.max(0, first / audio.sampleRate - 0.003);

  return { source, buffer, rate, offset, pcm };
}
export async function compare(pitches: number[]) {
  stop();
  await Promise.all(pitches.map((m, i) => strike(0.48, false, m, -1 - i)));
}
