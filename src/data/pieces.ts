import chopin from '../nocturne/timeline.json';
import chopinTiles from '../nocturne/strip.json';
import chopinMarkers from '../nocturne/markers.json';
import chopinLevels from '../nocturne/loudness.json';
import arabesque from '../debussy/timeline.json';
import arabesqueTiles from '../debussy/strip.json';
import arabesqueMarkers from '../debussy/markers.json';
import arabesqueLevels from '../debussy/loudness.json';
export const pieces = {
  chopin: {
    title: 'Nocturne in C minor',
    composer: 'Frédéric Chopin',
    catalogue: 'Op. 48, No. 1',
    groupOrnaments: false,
    timeline: chopin,
    tiles: chopinTiles,
    markers: chopinMarkers,
    loudness: chopinLevels,
  },
  debussy: {
    title: 'Première Arabesque',
    composer: 'Claude Debussy',
    catalogue: 'L. 66, No. 1',
    groupOrnaments: false,
    timeline: arabesque,
    tiles: arabesqueTiles,
    markers: arabesqueMarkers,
    loudness: arabesqueLevels,
  },
};
export type Piece = keyof typeof pieces;
