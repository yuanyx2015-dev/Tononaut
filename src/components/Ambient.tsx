import { travel } from '../utils/motion';
import React, { useMemo, useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { hex } from '../utils/colorMath';
import type { OKLCH } from '../types/synesthesia';
import type { NoteLife } from '../utils/envelope';

// The distant sheet travels more slowly than the foreground in Score.
function createAir(w: number, h: number) {
  let seed = 431;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const count = Math.min(24000, Math.max(7800, Math.round((w * h) / 23)));
  const points = Array.from({ length: count }, () => {
    const x = random(),
      z = random() * 2 - 1;
    const falloff = Math.exp(-2.6 * z * z);
    return {
      x,
      z,
      left: 'M' + (x * w).toFixed(1) + ' ',
      shade: Math.round(8 * falloff * (0.36 + 0.64 * random())),
    };
  });
  return (t: number, clock?: number) => {
    if (clock !== undefined) t = clock;
    const paths = Array<string>(9).fill('');
    for (const { x, z, left, shade } of points) {
      const u = clock === undefined ? x : travel(x, clock * 0.054);
      const p = 7.2 * u - 0.54 * (clock ?? t);
      // The creases travel across a single sheet at slightly different angles.
      const crease = p + 0.42 * Math.sin(p * 0.64 + z * 2.1 + t * 0.12);
      const y =
        0.5 +
        0.175 * Math.sin(crease + z * 0.36) +
        z * (0.52 + 0.08 * Math.cos(p)) +
        0.052 * Math.sin(crease + z * 13) +
        0.018 * Math.sin(p * 1.65 + z * 21);
      if (y >= 0 && y <= 1 && shade)
        paths[shade] +=
          (clock === undefined ? left : 'M' + (u * w).toFixed(1) + ' ') +
          (y * h).toFixed(1) +
          'h.1';
    }
    // Keep a dim floor even where the two slow cycles coincide.
    const cycle =
      0.5 + 0.5 * Math.cos(0.64 * t - 0.85 + 0.45 * Math.sin(0.29 * t));
    const fade =
      0.34 +
      0.66 *
        cycle *
        cycle *
        (3 - 2 * cycle) *
        (0.88 + 0.12 * Math.sin(0.31 * t + 0.42));
    return { paths, fade };
  };
}
export const Ambient = React.memo(function Ambient({
  width,
  height,
  base,
  note,
  opacity,
  clock,
}: {
  width: number;
  height: number;
  base: OKLCH;
  note: NoteLife | null;
  opacity: Animated.Value;
  clock?: () => number;
}) {
  const paint = useMemo(() => createAir(width, height), [width, height]);
  const [{ paths, fade }, draw] = useState(() => paint(0));
  const phase = React.useRef(clock);
  phase.current = clock;
  const origin = React.useRef(performance.now());
  const gray = useMemo(() => hex({ l: 0.41, c: 0, h: 0 }), []);
  // Limit the tint's lightness so even high-register notes stay in the background.
  const tint = useMemo(
    () =>
      hex({
        ...base,
        l: Math.min(0.65, 0.42 + 0.28 * base.l),
        c: base.c * 0.94,
      }),
    [base],
  );
  const idle = useMemo(
    () => opacity.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    [opacity],
  );
  useEffect(() => {
    let id = 0,
      last = -100;
    function update(now: number) {
      if (now - last >= 55) {
        draw(paint((now - origin.current) / 1000, phase.current?.()));
        last = now;
      }
      id = requestAnimationFrame(update);
    }
    id = requestAnimationFrame(update);
    return () => cancelAnimationFrame(id);
  }, [paint]);
  function pattern(color: string, alpha: number) {
    return (
      <Svg width="100%" height="100%">
        {paths.map((d, i) =>
          d ? (
            <Path
              key={i}
              d={d}
              fill="none"
              stroke={color}
              strokeOpacity={(alpha * i) / 8}
              strokeLinecap="round"
              strokeWidth={1.18}
            />
          ) : null,
        )}
      </Svg>
    );
  }
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: note ? idle : 1 }]}
      >
        {pattern(gray, 0.39 * fade)}
      </Animated.View>
      {note && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
          {pattern(tint, 0.085 + 0.35 * fade)}
        </Animated.View>
      )}
    </View>
  );
});
