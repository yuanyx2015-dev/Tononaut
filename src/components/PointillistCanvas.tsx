import React, { useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';
import { View } from 'react-native';
import type { Note } from '../types/synesthesia';
import { hex } from '../utils/colorMath';

type Props = {
  notes: Note[];
  focus: number;
  density?: number;
  height?: number;
};
// Batch like marks into paths. Changing the viewBox never reseeds the painting.
function paint(notes: Note[], density: number) {
  let seed = 7331;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const tones = notes.filter((n) => n.role === 'chord_tone');
  const accents = notes.filter((n) => n.role === 'tension');
  const root = notes.find((n) => n.role === 'root') ?? notes[0];
  const groups = new Map<
    string,
    { note: Note; shade: number; size: number; d: string }
  >();
  for (let row = -1; row < 106; row++)
    for (let col = -1; col < 158; col++) {
      const x = (col + rand() * 0.62) * 2.55,
        y = (row + rand() * 0.62) * 2.55;
      const u = x / 400,
        v = y / 264;
      const wave =
        v + 0.21 * Math.sin(u * 5.7 + v * 2.4) + 0.08 * Math.cos(u * 9 - v * 4);
      const crest = (1 + Math.sin(wave * 13 + u * 3)) / 2;
      const sparkle = rand(),
        pick = rand(),
        tint = rand(),
        grain = rand(),
        scale = rand();
      const isFleck =
        sparkle <
        (density <= 0.25 ? density : 0.25 + (density - 0.25) * 0.24) *
          (0.22 + 1.1 * crest);
      let note = root;
      if (isFleck && accents.length)
        note = accents[Math.floor(pick * accents.length)];
      else if (tones.length && (isFleck || pick < 0.09 + 0.32 * crest ** 3)) {
        note = tones[Math.floor(tint * tones.length)];
      }
      const shade = Math.round(
        3 * (wave - 0.55) * -0.38 + 3.4 * (crest - 0.58) + (grain - 0.5) * 3,
      );
      const size = Math.floor(scale * 3);
      const key = note.pitch + '/' + shade + '/' + size;
      if (!groups.has(key)) groups.set(key, { note, shade, size, d: '' });
      groups.get(key)!.d +=
        'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'l.32 -.15';
    }
  return [...groups.values()].sort(
    (a, b) =>
      Number(a.note.role === 'tension') - Number(b.note.role === 'tension'),
  );
}
export function PointillistCanvas({
  notes,
  focus,
  density = 0.23,
  height,
}: Props) {
  const paths = useMemo(() => paint(notes, density), [notes, density]);
  const zoom = 1 + focus * focus * 7;
  const w = 400 / zoom,
    h = 264 / zoom;
  return (
    <View
      accessible
      accessibilityLabel="Pointillist chord painting"
      style={{
        borderRadius: 22,
        overflow: 'hidden',
        backgroundColor: '#100e1c',
        width: '100%',
        ...(height ? { height } : { aspectRatio: 400 / 264 }),
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`${200 - w / 2} ${132 - h / 2} ${w} ${h}`}
        preserveAspectRatio="xMidYMid slice"
      >
        {paths.map(({ note, shade, size, d }, i) => {
          const color = note.oklch,
            shimmer = note.shimmer ?? 0.55;
          const l = Math.max(
            0.02,
            Math.min(
              0.98,
              color.l +
                (1 - focus) * (shade * (0.046 + shimmer * 0.065) - 0.065),
            ),
          );
          return (
            <Path
              key={i}
              d={d}
              stroke={hex({ ...color, l: focus === 1 ? color.l : l })}
              strokeWidth={(1.84 + size * 0.54) * (1 - 0.53 * focus)}
              strokeLinecap="round"
              fill="none"
            />
          );
        })}
      </Svg>
    </View>
  );
}
