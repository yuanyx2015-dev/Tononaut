import type { Piece } from '../data/pieces';
export function transport(piece: Piece) {
  // A local blob supports media range seeks even in the standalone HTML.
  const encoded = (
    piece === 'debussy'
      ? require('../debussy/sound.json')
      : require('./sound.json')
  ) as string;
  const bytes = Uint8Array.from(
    atob(encoded.slice(encoded.indexOf(',') + 1)),
    (c) => c.charCodeAt(0),
  );
  const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
  const audio = new Audio(url);
  audio.preload = 'auto';
  let pending: number | null = null;
  function applySeek() {
    if (pending !== null && audio.readyState >= 1) {
      audio.currentTime = pending;
      pending = null;
    }
  }
  audio.addEventListener('loadedmetadata', applySeek);
  return {
    get time() {
      return pending ?? audio.currentTime;
    },
    get ended() {
      return pending === null && audio.ended;
    },
    get paused() {
      return audio.paused;
    },
    play: () => {
      applySeek();
      return audio.play();
    },
    pause: () => audio.pause(),
    seek: (seconds: number) => {
      pending = seconds;
      applySeek();
    },
    close: () => {
      audio.removeEventListener('loadedmetadata', applySeek);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
    },
  };
}
