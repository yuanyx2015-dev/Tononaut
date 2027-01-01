import { createAudioPlayer } from 'expo-audio';
import type { Piece } from '../data/pieces';
export function transport(piece: Piece) {
  const audio = createAudioPlayer(
    piece === 'debussy'
      ? require('../debussy/arabesque.mp3')
      : require('./nocturne.mp3'),
    {
      updateInterval: 35,
    },
  );
  let ended = false,
    pending: number | null = null,
    seeking = false,
    closed = false,
    requested = false,
    started = false;
  async function flush() {
    if (closed || seeking || !audio.isLoaded || pending === null) return;
    seeking = true;
    const t = pending;
    try {
      await audio.seekTo(t, 0, 0);
    } catch {
      if (!closed) requested = false;
    } finally {
      seeking = false;
      if (!closed) {
        if (pending !== t) void flush();
        else {
          pending = null;
          if (requested && !audio.playing) audio.play();
        }
      }
    }
  }
  const sub = audio.addListener('playbackStatusUpdate', (s) => {
    if (s.isLoaded && pending !== null) {
      void flush();
      return;
    }
    if (s.playing) started = true;
    if (s.didJustFinish) ended = true;
  });
  return {
    get time() {
      return pending ?? audio.currentTime;
    },
    get ended() {
      return ended;
    },
    get paused() {
      return pending === null && (!requested || (started && !audio.playing));
    },
    play: async () => {
      requested = true;
      started = false;
      ended = false;
      if (pending === null) audio.play();
      else await flush();
    },
    pause: () => {
      requested = false;
      audio.pause();
    },
    seek: (seconds: number) => {
      ended = false;
      started = false;
      pending = seconds;
      void flush();
    },
    close: () => {
      closed = true;
      sub.remove();
      audio.remove();
    },
  };
}
