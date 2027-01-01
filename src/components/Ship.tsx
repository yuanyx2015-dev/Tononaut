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

// Follow the center fold with inertia. Use the same clock as the particles
// for all idle motion, including the canopy reflection.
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
      warp = 0,
      still = 0,
      previous = NaN,
      drive = 0;
    function tick(now: number) {
      id = requestAnimationFrame(tick);
      if (now - last < 23) return;
      const dt = Math.min(0.075, (now - last) / 1000);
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
      const clock = phase(time);
      const t = -clock * 1.8;
      still = !playing && !direction && previous === clock ? still + dt : 0;
      previous = clock;
      if (still > 0.5) return;
      drive = playing ? Math.min(1, drive + dt / 0.85) : 0;
      const span = Math.min(h, w * 0.87);
      const ease = (tau: number) => 1 - Math.exp(-dt / tau);
      const rush = Math.max(
        Math.min(1, (rate - 3) / 6),
        Math.min(1, energy ** 2 * 1.4),
      );
      force += ((playing ? rush : 0) - force) * ease(0.24);
      warp += (direction - warp) * ease(0.13);
      const x = 0.47 + 0.085 * warp + 0.009 * sin(0.94 * t);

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
        thrust: direction ? 1.5 : drive * (0.45 + force * 0.45),
        warp,
        t,
      });
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  const { width, height, direction } = props;
  const { color, x, y, roll, thrust, warp, t } = pose;
  const size = Math.min(175, width * 0.32, height * 0.65);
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
          <LinearGradient id={uid + 'metal'} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor="#515f73" />
            <Stop offset={0.24 + shift} stopColor="#293246" />
            <Stop offset=".5" stopColor="#151b2b" />
            <Stop offset=".76" stopColor="#070b15" />
            <Stop offset="1" stopColor={deep} />
          </LinearGradient>
          <LinearGradient id={uid + 'glass'} x1="10%" y1="0%" x2="90%" y2="85%">
            <Stop offset="0" stopColor="#273752" />
            <Stop offset=".46" stopColor="#96b8cb" />
            <Stop offset=".75" stopColor={glint} />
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
              const xx = 210 - ((((t * 180 + i * 133) % 420) + 420) % 420),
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
                [-53, 3],
                [-53, -6],
              ]
            : [[66, 0]]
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
          <Path d="M-69 -5L-54 -7V7L-69 5Z" fill="#101729" stroke="#62728c" />
          <Ellipse
            cx="-69"
            rx="1.3"
            ry="4.7"
            fill={jet && direction >= 0 ? '#bcfaff' : '#39455b'}
          />
          <Path
            d="M-64 -7C-39 -8 -26 -15 -3 -15C23 -15 57 -5 81 2C54 8 28 13 -9 13Q-40 13 -64 7Z"
            fill={fill('metal')}
            stroke="#657289"
            strokeWidth=".9"
          />
          <Path
            d="M-31 -10Q-4 -35 37 -6Q4 -12 -31 -10Z"
            fill={fill('glass')}
            stroke="#93a4b6"
            strokeWidth=".85"
          />
          <Path
            d="M-16 -10L-19 -16L-14 -16L-10 -12L-6 -14Q-2 -15 2 -12L8 -11L13 -14L15 -11L10 -9Z"
            fill="#0b1120"
          />
          <Circle cx="-3" cy="-16" r="5.1" fill="#090f1b" />
          <Path
            d="M-4 -20Q1 -21 2 -16"
            stroke="#cee1ee"
            strokeWidth=".68"
            fill="none"
          />
          <Path
            d="M-25 -14Q-4 -29 24 -14"
            stroke="#e7f5ff"
            opacity=".68"
            strokeWidth="1"
            fill="none"
          />
          <Path
            d="M-63 -6C-25 -9 -16 -17 44 -5Q8 -9 -9 -7Z"
            fill={glint}
            opacity=".32"
          />
          <Path
            d="M-63 -6Q-12 -17 45 -5"
            stroke="#dceaff"
            strokeWidth=".74"
            opacity=".74"
            fill="none"
          />
          <Path d="M-59 3Q-17 12 75 2Q10 16 -31 10Z" fill="#060913" />
          <Path d="M-48 9Q-1 18 78 2Q15 12 -48 9" fill={glint} opacity=".84" />
          <Path d="M-54 -2Q-4 1 38 0Q-16 5 -54 -2" fill={deep} opacity=".52" />
          <Path d="M-47 -1L-10 1L-40 1Z" fill={glint} opacity=".72" />
          <Path
            d="M-60 -5L-60 5M-56 -6L-56 6"
            stroke="#080d19"
            strokeWidth="1.4"
          />
          <Path
            d="M-53 -4h6M52 -3l4 1M52 6l4 -.6"
            stroke={direction < 0 ? '#bcfaff' : '#ffce8c'}
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </G>
      </Svg>
    </View>
  );
}
