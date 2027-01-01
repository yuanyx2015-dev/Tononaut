import React from 'react';
import { View, Platform } from 'react-native';
import { Text } from './Type';
import { paletteFor } from '../data/piano';
import { hex } from '../utils/colorMath';
import { valid } from '../utils/harmony';

export const origin = (oct: number) => Math.max(21, 12 * (oct + 1));
export const pitchLabel = (m: number, keys: string[]) =>
  keys[m % 12] + (Math.floor(m / 12) - 1);
const black = (m: number) => [1, 3, 6, 8, 10].includes(m % 12);
type Props = {
  octave: number;
  active: number[];
  keys: string[];
  down: (m: number, key: string) => void;
  up: (key: string) => void;
  short: boolean;
};
export function Piano({ octave, active, keys, down, up, short }: Props) {
  const first = origin(octave),
    end = Math.min(108, 12 * (octave + 2) + 2);
  const notes = Array.from(
    { length: end - first + 1 },
    (_, i) => first + i,
  ).filter(valid);
  const white = notes.filter((m) => !black(m));
  const count = white.length;
  return (
    <View
      style={{
        height: short ? 87 : 134,
        backgroundColor: '#101014',
        borderRadius: 9,
        overflow: 'hidden',
        ...{ touchAction: 'none' },
      }}
    >
      {notes.map((m) => {
        const dark = black(m),
          on = active.includes(m),
          index = white.filter((n) => n < m).length;
        const color = hex(paletteFor(m % 12, 4)[1]);
        const middle = m % 12 === 0;
        const web = Platform.OS === 'web';
        const events = web
          ? {
              onPointerDown: (e: any) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                down(m, 'p' + e.pointerId);
              },
              onPointerUp: (e: any) => up('p' + e.pointerId),
              onPointerCancel: (e: any) => up('p' + e.pointerId),
              onLostPointerCapture: (e: any) => up('p' + e.pointerId),
            }
          : {
              onTouchStart: (e: any) => down(m, 't' + e.nativeEvent.identifier),
              onTouchEnd: (e: any) => up('t' + e.nativeEvent.identifier),
              onTouchCancel: (e: any) => up('t' + e.nativeEvent.identifier),
            };
        return (
          <View
            key={m}
            accessible
            accessibilityRole="button"
            accessibilityLabel={pitchLabel(m, keys)}
            accessibilityState={{ selected: on }}
            onAccessibilityTap={() => {
              down(m, 'a' + m);
              up('a' + m);
            }}
            {...events}
            style={{
              position: 'absolute',
              zIndex: dark ? 2 : 1,
              left: `${((index - (dark ? 0.32 : 0)) * 100) / count}%`,
              width: `${((dark ? 0.64 : 1) * 100) / count}%`,
              top: 0,
              height: dark ? '61%' : '100%',
              backgroundColor: on
                ? middle
                  ? '#ffffff'
                  : color
                : dark
                  ? '#23232c'
                  : '#eae9ed',
              borderColor: '#101014',
              borderWidth: on && middle ? 2 : 1,
              borderBottomWidth: on ? 2 : 5,
              borderBottomColor: on
                ? middle
                  ? '#101014'
                  : '#ffffff'
                : dark
                  ? '#09090d'
                  : '#acaab4',
              borderRadius: dark ? 4 : 5,
              alignItems: 'center',
              justifyContent: 'flex-end',
              paddingBottom: 6,
              ...{ touchAction: 'none', cursor: 'pointer' },
            }}
          >
            <View pointerEvents="none" style={{ alignItems: 'center', gap: 3 }}>
              <Text
                selectable={false}
                adjustsFontSizeToFit
                numberOfLines={1}
                style={{
                  fontSize: dark ? 11 : 13,
                  fontWeight: middle ? '700' : '500',
                  color: on
                    ? middle || paletteFor(m % 12, 4)[1].l > 0.68
                      ? '#181821'
                      : 'white'
                    : dark
                      ? '#dedee6'
                      : '#34343c',
                }}
              >
                {middle || m === 21 ? pitchLabel(m, keys) : keys[m % 12]}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
