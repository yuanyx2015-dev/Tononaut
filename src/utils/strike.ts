import { createAudioPlayer } from 'expo-audio';
import { bank } from '../data/bank.native';
import { voices, nearest, stop, type Played } from './voices';
import { damper, timing } from './envelope';
export { stop, dynamics, release, pedal, lift } from './voices';
const clock = () => performance.now() / 1000;
export async function strike(
  strength: number,
  on: boolean,
  midi: number,
  id: number,
  down = false,
  current: () => boolean = () => true,
  beforeStart?: () => void,
): Promise<Played | null> {
  const key = nearest(bank, strength, midi),
    rate = 2 ** ((midi - parseInt(key)) / 12);
  const player = createAudioPlayer(bank[key], { updateInterval: 50 });
  const deadline = clock() + 5;
  while (!player.isLoaded) {
    if (clock() > deadline) {
      player.remove();
      throw Error('Piano sample timeout');
    }
    await new Promise((resolve) => setTimeout(resolve, 12));
  }
  if (!current()) {
    player.remove();
    return null;
  }
  player.shouldCorrectPitch = false;
  player.setPlaybackRate(rate);
  const length = player.duration / rate || 12;
  const life: Played = {
    id,
    midi,
    down,
    strength,
    onset: clock(),
    clock,
    levels: Array.from({ length: 1000 }, (_, i) => Math.exp(-i / (160 - midi))),
    ...timing(length, on || down, midi),
  };
  let removed = false;
  function dispose() {
    if (removed) return;
    removed = true;
    clearInterval(timer);
    voices.delete(id);
    player.remove();
  }
  function update() {
    const age = clock() - life.onset;
    if (age >= life.duration) {
      dispose();
      return;
    }
    player.volume = (0.07 + 0.61 * life.strength ** 1.6) * damper(age, life);
  }
  const timer = setInterval(update, 20);
  beforeStart?.();
  voices.set(id, {
    life,
    length,
    dispose,
    update,
    gain: (v) => {
      life.strength = v;
      update();
    },
  });
  update();
  player.play();
  return life;
}
export async function compare(pitches: number[]) {
  stop();
  await Promise.all(pitches.map((m, i) => strike(0.48, false, m, -i - 1)));
}
