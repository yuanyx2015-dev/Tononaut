import React from 'react';
import Svg, { Path } from 'react-native-svg';
import type { Piece } from '../data/pieces';

// Each miniature is a stable, stippled fold drawn from the piece's palette.
function fold(piece: Piece) {
  const nocturne = piece === 'chopin';
  const pigments = nocturne
    ? ['#ff8445', '#ffd591', '#f46348', '#8b95eb']
    : ['#86a3ff', '#a6eeec', '#7784fd', '#f1b6fa'];
  const dots = Array<string>(12).fill('');
  let seed = nocturne ? 31 : 67;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5600; i++) {
    const x = random(),
      s = random() * 2 - 1;
    const phase = x * 7.4 + (nocturne ? 0.2 : 2.7);
    const y =
      42 +
      16 * Math.sin(phase + s * 0.88) +
      s * 12 * Math.cos(phase * 1.56) +
      6 * Math.sin(3 * s + phase * 1.2);
    const tone = random() < 0.1 ? 3 : Math.floor(random() * 3);
    const shade = Math.min(
      2,
      Math.floor((Math.abs(s) * 0.55 + random() * 0.45) * 3),
    );
    dots[3 * tone + shade] +=
      'M' +
      (x * 280).toFixed(1) +
      ' ' +
      (y + (random() - 0.5) * 10).toFixed(1) +
      'h.1';
  }
  return dots.map((d, i) => (
    <Path
      key={i}
      d={d}
      stroke={pigments[Math.floor(i / 3)]}
      strokeWidth={[1.35, 1, 0.85][i % 3]}
      strokeOpacity={[0.95, 0.66, 0.36][i % 3]}
      strokeLinecap="round"
    />
  ));
}
export const ScoreCover = React.memo(function ScoreCover({
  piece,
}: {
  piece: Piece;
}) {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 280 84"
      preserveAspectRatio="none"
    >
      {fold(piece)}
    </Svg>
  );
});
