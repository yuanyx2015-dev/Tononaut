// Keep the last confirmed position independent of resets in the media element.
export type Media = {
  readonly time: number;
  readonly ended: boolean;
  readonly paused: boolean;
  play(): Promise<void>;
  pause(): void;
  seek(t: number): void;
  close(): void;
};
export function playback(
  media: Media,
  duration: number,
  bookmark: { current: number },
  changed: (playing: boolean, error: boolean) => void,
) {
  let wanted = false,
    starting = false,
    request = 0,
    closed = false;
  let flight:
    { from: number; to: number; start: number; ms: number } | undefined;
  function fly(delta: number, now = performance.now()) {
    const from = flight ? bookmark.current : read();
    const to = Math.max(0, Math.min(duration, (flight?.to ?? from) + delta));
    if (to === from && !flight) return;
    request++;
    starting = false;
    media.pause();
    flight = {
      from,
      to,
      start: now,
      ms: Math.min(1050, 420 + Math.abs(to - from) * 80),
    };
  }
  function land(t: number) {
    flight = undefined;
    const resume = wanted && t < duration;
    wanted = false;
    seek(t);
    if (resume) toggle();
  }
  function seek(seconds: number) {
    if (flight) return land(seconds);
    const t = Math.min(duration, Math.max(0, seconds));
    bookmark.current = t;
    if (t === duration) pause();
    media.seek(t);
  }
  function read() {
    if (flight || !wanted || starting) return bookmark.current;
    const t = media.time;
    if (!Number.isFinite(t)) return bookmark.current;
    // Backwards movement is only valid after an explicit seek.
    if (t < bookmark.current - 0.15) {
      media.seek(bookmark.current);
    } else bookmark.current = Math.min(duration, Math.max(bookmark.current, t));
    return bookmark.current;
  }
  function pause() {
    read();
    request++;
    starting = false;
    wanted = false;
    media.pause();
    changed(false, false);
  }
  function toggle() {
    if (flight) {
      wanted = !wanted;
      changed(wanted, false);
      return;
    }
    if (wanted) {
      pause();
      return;
    }
    if (bookmark.current >= duration) seek(0);
    else if (media.ended || Math.abs(media.time - bookmark.current) > 0.05)
      media.seek(bookmark.current);
    const id = ++request;
    wanted = true;
    starting = true;
    changed(true, false);
    media
      .play()
      .then(() => {
        if (id === request) starting = false;
      })
      .catch(() => {
        if (id !== request || closed) return;
        starting = false;
        wanted = false;
        changed(false, true);
      });
  }
  function tick(now = performance.now()) {
    if (flight) {
      const { from, to, start, ms } = flight;
      const u = Math.min(1, Math.max(0, (now - start) / ms));
      bookmark.current = from + (to - from) * u * u * (3 - 2 * u);
      if (u >= 1) land(to);
      return bookmark.current;
    }
    if (flight || !wanted || starting) return bookmark.current;
    const finished =
      media.ended &&
      (bookmark.current >= duration - 0.5 || media.time >= duration - 0.1);
    if (finished || read() >= duration) {
      wanted = false;
      request++;
      media.pause();
      bookmark.current = duration;
      changed(false, false);
    } else if (media.paused) pause();
    return bookmark.current;
  }
  if (bookmark.current > 0) media.seek(bookmark.current);
  return {
    fly,
    get direction() {
      return flight ? Math.sign(flight.to - flight.from) || 1 : 0;
    },
    toggle,
    tick,
    seek,
    skip: (seconds: number) => seek(read() + seconds),
    get time() {
      return bookmark.current;
    },
    close() {
      read();
      closed = true;
      wanted = false;
      request++;
      media.close();
    },
  };
}
