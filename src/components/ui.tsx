import React, { useRef } from 'react';
import { Text, serif } from './Type';
import { View, StyleSheet, Pressable } from 'react-native';
export const ink = '#ffffff',
  muted = '#c4c2d0',
  accent = '#c6b4ff',
  panel = '#1d1d24',
  bg = '#101014';
export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  spread: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { color: ink, fontSize: 34, fontWeight: '600', letterSpacing: -1.2 },
  label: { color: ink, fontWeight: '500', fontSize: 16 },
  caption: { color: muted, fontSize: 13 },
  small: { color: muted, fontSize: 11, fontWeight: '600', letterSpacing: 1.6 },
  section: { gap: 13 },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: panel,
    minHeight: 44,
    borderRadius: 13,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: '#2e2d36',
  },
  wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
export function Chip({
  title,
  selected,
  onPress,
  flex = 1,
}: {
  title: string;
  selected?: boolean;
  onPress: () => void;
  flex?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        { flexGrow: flex, opacity: pressed ? 0.7 : 1 },
        selected && { backgroundColor: '#372e50', borderColor: '#af93f4' },
      ]}
    >
      <Text
        style={{
          color: selected ? '#ddceff' : ink,
          fontSize: 14,
          fontWeight: '500',
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
export function Grid({
  items,
  value,
  change,
  columns = 3,
}: {
  items: string[];
  value: string;
  change: (v: string) => void;
  columns?: number;
}) {
  return (
    <View style={{ gap: 8 }}>
      {Array.from({ length: Math.ceil(items.length / columns) }, (_, r) => (
        <View key={r} style={s.row}>
          {items.slice(r * columns, (r + 1) * columns).map((item) => (
            <View key={item} style={{ flex: 1 }}>
              <Chip
                title={item}
                selected={value === item}
                onPress={() => change(item)}
              />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
export function Dot({ color, size = 11 }: { color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: color,
      }}
    />
  );
}
export function Slider({
  label,
  value,
  change,
  max = 1,
  color = accent,
  ends,
  display,
  inline,
  steps,
}: {
  label: string;
  value: number;
  change: (v: number) => void;
  max?: number;
  color?: string;
  ends?: string[];
  display?: string;
  inline?: boolean;
  steps?: number;
}) {
  const width = useRef(1),
    start = useRef(0);
  const ticks = steps ? steps - 1 : inline ? Math.ceil(max * 40) : 1000;
  const update = (x: number) =>
    change(
      (Math.round(Math.max(0, Math.min(1, x / width.current)) * ticks) /
        ticks) *
        max,
    );
  const pct = `${(value / max) * 100}%` as const;
  return (
    <View>
      {!inline && (
        <View style={s.spread}>
          <Text style={s.label}>{label}</Text>
          <Text
            style={[
              { color: steps ? ink : accent, fontVariant: ['tabular-nums'] },
              label === 'Dynamics' && {
                fontFamily: serif,
                fontWeight: '700',
                fontStyle: 'italic',
                fontSize: 22,
                letterSpacing: -0.7,
                paddingHorizontal: 3,
              },
            ]}
          >
            {display ??
              (max === 360
                ? Math.round(value) + '°'
                : max < 1
                  ? value.toFixed(3)
                  : Math.round(value * 100) + '%')}
          </Text>
        </View>
      )}
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.round((value / max) * 100),
          text: display,
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          update(
            width.current *
              (value / max +
                (e.nativeEvent.actionName === 'increment'
                  ? 1 / Math.min(100, ticks)
                  : -1 / Math.min(100, ticks))),
          )
        }
        style={{
          height: 42,
          justifyContent: 'center',
          marginHorizontal: 10,
          ...{ touchAction: 'none' },
        }}
        onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={({ nativeEvent: e }) => {
          start.current = e.pageX - e.locationX;
          update(e.locationX);
        }}
        onResponderMove={({ nativeEvent: e }) =>
          update(e.pageX - start.current)
        }
      >
        <View
          pointerEvents="none"
          style={{ height: 5, borderRadius: 5, backgroundColor: '#53525e' }}
        >
          <View
            style={{
              width: pct,
              backgroundColor: color,
              height: 5,
              borderRadius: 5,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: pct,
              top: -8,
              marginLeft: -10.5,
              width: 21,
              height: 21,
              borderRadius: 11,
              backgroundColor: ink,
              borderWidth: 3,
              borderColor: color,
            }}
          />
        </View>
      </View>
      {ends && (
        <View style={s.spread}>
          {ends.map((t) => (
            <Text key={t} style={s.caption}>
              {t}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}
