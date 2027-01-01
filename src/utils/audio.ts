export interface Piano {
  play(pitches: readonly string[]): Promise<'playing' | 'unavailable'>;
}
export const piano: Piano = {
  async play(_pitches) {
    return 'unavailable';
  },
};
