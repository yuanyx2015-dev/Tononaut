import React, { useEffect, useRef, useState, useId } from 'react';
import { View } from 'react-native';
import Svg, {
  G,
  Defs,
  LinearGradient,
  Stop,
  Path,
  Circle,
  Ellipse,
} from 'react-native-svg';
import { hex } from '../utils/colorMath';
import type { OKLCH } from '../types/synesthesia';

export type Flight = { playing: boolean; direction: number; rate: number };
type Props = Flight & {
  width: number;
  height: number;
  energy: number;
  phase: (t: number) => number;
  time: number;
  color: OKLCH;
};
const { sin, cos } = Math;

// Follow the center fold with inertia. Keep the pilot on a separate clock
// so a seek never teleports the ship or resets its attitude.
export function Ship(props: Props) {
  const current = useRef(props);
  current.current = props;
  const [pose, set] = useState({
    x: props.width * 0.47,
    y: props.height * 0.5,
    color: props.color,
    roll: 0,
    thrust: 0,
    warp: 0,
    t: 0,
  });
  useEffect(() => {
    let { h: hue, c: chroma } = current.current.color;
    let id = 0,
      last = 0,
      y = 0,
      roll = 0,
      force = 0,
      warp = 0;
    function tick(now: number) {
      id = requestAnimationFrame(tick);
      if (now - last < 23) return;
      const dt = Math.min(0.075, (now - last) / 1000),
        t = now / 1000;
      last = now;
      const {
        width: w,
        height: h,
        playing,
        direction,
        rate,
        phase,
        time,
        energy,
      } = current.current;
      const span = Math.min(h, w * 0.87);
      const ease = (tau: number) => 1 - Math.exp(-dt / tau);
      const rush = Math.max(
        Math.min(1, (rate - 3) / 6),
        Math.min(1, energy ** 2 * 1.4),
      );
      force += ((playing ? rush : 0) - force) * ease(0.24);
      warp += (direction - warp) * ease(0.13);
      const x = 0.47 + 0.085 * warp + 0.009 * sin(0.94 * t);
      const clock = phase(time);
      const a = x * (9 + Math.min(2, w / h) * 2.4) - clock * 2.04;
      const fold = a + 0.34 * sin(a * 0.63 + clock * 0.37);
      const target = span * ((0.055 + 0.09 * energy) * sin(fold) - 0.065);
      y += (target - y) * ease(direction ? 0.34 : 0.18);
      roll += (cos(fold) * 11 + warp * 5 - roll) * ease(0.26);
      const buffeting = force * (sin(t * 13) + 0.53 * sin(t * 21));
      const pigment = current.current.color;
      if (pigment.c > 0.01)
        hue +=
          (((((pigment.h - hue + 540) % 360) + 360) % 360) - 180) * ease(0.13);
      chroma += (pigment.c - chroma) * ease(0.14);
      set({
        color: { l: pigment.l, h: hue, c: chroma },
        x: w * x,
        y:
          h * 0.5 +
          y +
          Math.min(4, h * 0.02) * (sin(1.3 * t) + buffeting * 0.7),
        roll: roll + 1.4 * sin(1.07 * t) + buffeting * 1.8,
        thrust: direction ? 1.5 : playing ? 0.5 + force * 0.46 : 0,
        warp,
        t,
      });
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  const { width, height, direction } = props;
  const { color, x, y, roll, thrust, warp, t } = pose;
  const size = Math.min(154, width * 0.27, height * 0.65);
  const uid = 'ship' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const fill = (key: string) => 'url(#' + uid + key + ')';
  const glint = hex({ ...color, l: 0.78, c: Math.min(0.16, color.c) });
  const deep = hex({ ...color, l: 0.41, c: Math.min(0.15, color.c) });
  const shift = sin(t * 1.6) * 0.055;
  const jet = thrust * (1 + 0.05 * sin(t * 24));
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size * 3,
        height: size,
        left: x - size * 1.5,
        top: y - size * 0.5,
        transform: [{ rotate: roll + 'deg' }],
      }}
    >
      <Svg width="100%" height="100%" viewBox="-240 -80 480 160">
        <Defs>
          <LinearGradient id={uid + 'metal'} x1="0%" y1="0%" x2="10%" y2="100%">
            {[
              '#8997b4',
              '#fbffff',
              glint,
              '#495470',
              '#101627',
              deep,
              glint,
              '#fff8dd',
            ].map((c, i) => (
              <Stop
                key={i}
                offset={
                  [
                    0,
                    0.18,
                    0.34 + shift,
                    0.48 + shift,
                    0.54 + shift,
                    0.76,
                    0.91,
                    1,
                  ][i]
                }
                stopColor={c}
              />
            ))}
          </LinearGradient>
          <LinearGradient id={uid + 'glass'} x1="0%" y1="0%" x2="85%" y2="100%">
            <Stop offset="0" stopColor="#bffaff" />
            <Stop offset=".34" stopColor="#345874" />
            <Stop offset=".75" stopColor="#12162e" />
            <Stop offset="1" stopColor={deep} />
          </LinearGradient>
          <LinearGradient id={uid + 'fire'} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0" stopColor={glint} stopOpacity="0" />
            <Stop offset=".68" stopColor="#71deff" />
            <Stop offset="1" stopColor="white" />
          </LinearGradient>
        </Defs>
        {direction !== 0 && (
          <G opacity={Math.abs(warp) * 0.55}>
            {Array.from({ length: 19 }, (_, i) => {
              const xx = direction * (210 - ((t * 680 + i * 133) % 420)),
                yy = (i % 2 ? -1 : 1) * (27 + i * 2.6);
              return (
                <Path
                  key={i}
                  d={'M' + xx + ' ' + yy + 'h' + (15 + i * 2)}
                  stroke={i % 3 ? glint : '#fff'}
                  strokeWidth=".9"
                />
              );
            })}
          </G>
        )}
        {jet > 0 &&
          (direction < 0
            ? [
                [-47, 4],
                [-46, -13],
              ]
            : [[60, 0]]
          ).map(([u, v], i) => (
            <G
              key={i}
              transform={
                'translate(' +
                -u +
                ' ' +
                -v +
                ') scale(' +
                (direction < 0 ? -0.63 : 1) * jet +
                ' ' +
                (direction < 0 ? 0.55 : 1) +
                ')'
              }
            >
              <Ellipse
                cx="-28"
                cy="0"
                rx="49"
                ry="11"
                fill={fill('fire')}
                opacity=".19"
              />
              <Path
                d="M-102 0Q-30 -2 0 -6V6Q-28 2 -102 0"
                fill={fill('fire')}
              />
              <Path d="M-35 0L1 -2V2Z" fill="#faffff" />
            </G>
          ))}
        <G strokeLinejoin="round">
          <Path
            d="M-47 -3L-68 -34Q-57 -36 -25 -14L-7 -5Z"
            fill={fill('metal')}
            stroke="#bcd1e9"
          />
          <Path
            d="M-65 -9H-39V9H-65Z"
            fill={fill('metal')}
            stroke="#171b31"
            strokeWidth="2"
          />
          <Ellipse
            cx="-65"
            rx="2.8"
            ry="8"
            fill={jet && direction >= 0 ? '#ccffff' : '#293245'}
          />
          <Path
            d="M-38 -6C-21 -49 19 -49 46 -5Z"
            fill={fill('glass')}
            stroke="#9ebdd4"
            strokeWidth="1.7"
          />
          <Path
            d="M-25 -4L-21 -24Q-12 -27 -10 -14L-6 -6"
            fill="#11162a"
            stroke="#687e95"
            strokeWidth="3"
          />
          <Path d="M-10 -3Q-10 -21 7 -17L19 -6Z" fill="#edece3" />
          <Circle
            cx="1"
            cy="-22"
            r="13"
            fill="#fff6df"
            stroke="#222945"
            strokeWidth="1.6"
          />
          <Ellipse
            cx="5"
            cy="-22"
            rx="9.6"
            ry="8.1"
            fill="#111b31"
            stroke="#ffb54c"
            strokeWidth="2"
          />
          <Path
            d="M0 -25Q4 -30 11 -25"
            stroke="#b8eaff"
            strokeWidth="2"
            fill="none"
          />
          <Circle cx="-10" cy="-21" r="3.7" fill="#859ab4" stroke="white" />
          <Path
            d="M-4 -12L6 -10L17 -13"
            fill="none"
            stroke="#fbfbf4"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <Path
            d="M-26 -22Q-14 -38 7 -37"
            stroke="white"
            strokeWidth="2"
            fill="none"
          />
          <Path
            d="M-59 -12C-21 -6 10 -17 45 -8Q66 -4 76 3Q49 22 -5 20Q-39 19 -59 11Z"
            fill={fill('metal')}
            stroke="#c6dcee"
            strokeWidth="1.2"
          />
          <Path
            d="M-53 -9Q-20 -2 25 -10Q-17 3 -53 -9"
            fill="#fff"
            opacity=".9"
          />
          <Path d="M-43 5Q18 14 72 3Q23 19 -43 5" fill={glint} />
          <Path
            d="M-15 8Q4 3 30 7Q0 12 -45 35L-60 34Z"
            fill={fill('metal')}
            stroke="#d0d9e5"
          />
          <Path d="M-54 32L-15 12L-47 32Z" fill="#182136" />
          <Path
            d="M-52 32h8M48 -5l6 2"
            stroke="#ffeabb"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <Path
            d="M44 -5l6 2M42 14l6 -1"
            stroke={direction < 0 ? 'white' : '#273449'}
            strokeWidth="3"
          />
        </G>
      </Svg>
    </View>
  );
}
