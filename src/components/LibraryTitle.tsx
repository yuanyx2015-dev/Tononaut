import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Svg, { Path, G, Defs, ClipPath } from 'react-native-svg';
import { gold } from './ScreenButtons';

// Shaped Dancing Script Medium outlines keep the same ligatures offline and on Expo Go.
import glyphs from './libraryWord.json';
const clamp = (v: number) => Math.max(0, Math.min(1, v));
export function LibraryTitle() {
  const [t, set] = useState(0);
  useEffect(() => {
    let alive = true,
      id = 0;
    function start(reduced: boolean) {
      if (!alive) return;
      cancelAnimationFrame(id);
      if (reduced) {
        set(2);
        return;
      }
      const at = performance.now();
      function tick() {
        const s = (performance.now() - at) / 1000;
        set(s);
        if (s < 2) id = requestAnimationFrame(tick);
      }
      tick();
    }
    AccessibilityInfo.isReduceMotionEnabled()
      .then(start)
      .catch(() => start(true));
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      start,
    );
    return () => {
      alive = false;
      cancelAnimationFrame(id);
      sub.remove();
    };
  }, []);
  const line = clamp((t - 1.02) / 0.68);
  const progress = clamp(t / 1.22);
  const pen = 121 + 164 * (progress * progress * (3 - 2 * progress));
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel="Library"
      style={{ width: '100%', aspectRatio: 404 / 94 }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 404 94">
        <Defs>
          <ClipPath id="writeLibrary">
            <Path d={`M0 0 H${pen + 7} l-14 64 H0Z`} />
          </ClipPath>
        </Defs>
        <G clipPath="url(#writeLibrary)" fill="#fff5e5">
          {glyphs.map((d, i) => (
            <Path key={i} d={d} />
          ))}
        </G>
        <G
          transform="translate(202 67)"
          stroke={gold}
          fill="none"
          strokeLinecap="round"
        >
          {[1, -1].map((side) => (
            <G key={side} transform={'scale(' + side + ' 1)'}>
              <Path
                d="M0 0 C16 30 134 -12 157 21 C161 28 152 29 152 23"
                strokeWidth={1.45}
                strokeDasharray={[196, 196]}
                strokeDashoffset={196 * (1 - line)}
              />
              <Path
                d="M7 3 Q16 8 40 7 Q18 12 7 3Z"
                fill={gold}
                strokeWidth={0.45}
                opacity={clamp(line * 4)}
              />
            </G>
          ))}
          <Path
            d="M0 10L2.8 14 0 18 -2.8 14Z"
            fill={gold}
            opacity={clamp(line * 4)}
          />
        </G>
      </Svg>
    </View>
  );
}
