import React, { useState, useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { s, Dot, Slider, Grid, accent, bg } from '../components/ui';
import { PointillistCanvas } from '../components/PointillistCanvas';
import { chords, palette, voicing } from '../data/chords';
import { hex } from '../utils/colorMath';
import { piano } from '../utils/audio';
import type { Dictionary } from '../types/synesthesia';

export function Preview({
  db,
  id,
  select,
}: {
  db: Dictionary;
  id: string;
  select: (v: string) => void;
}) {
  const [focus, setFocus] = useState(0),
    [silent, setSilent] = useState(false);
  const notes = useMemo(() => voicing(id, db), [id, db]);
  return (
    <View style={{ gap: 25 }}>
      <View style={{ gap: 16 }}>
        <View style={s.spread}>
          <View style={{ gap: 4 }}>
            <Text style={s.small}>LIVE CHORD</Text>
            <Text style={s.title}>{id}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Preview audio"
            onPress={async () =>
              setSilent((await piano.play(chords[id])) === 'unavailable')
            }
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Svg width={22} height={22} viewBox="0 0 22 22">
              <Path
                d="M6 4Q6 2 8 3L19 10Q20 11 19 12L8 19Q6 20 6 18Z"
                fill={bg}
              />
            </Svg>
          </Pressable>
        </View>
        {silent && (
          <Text style={s.caption}>
            Audio preview is a stub. No piano samples are loaded.
          </Text>
        )}
        <PointillistCanvas
          notes={notes}
          density={palette(id, db).density}
          focus={focus}
        />
        <View style={{ ...s.row, justifyContent: 'space-evenly' }}>
          {notes.map((n) => (
            <View key={n.pitch} style={{ ...s.row, gap: 6 }}>
              <Dot color={hex(n.oklch)} />
              <Text style={[s.label, { fontSize: 14 }]}>{n.pitch}</Text>
            </View>
          ))}
        </View>
      </View>
      <Slider
        label="Focus / Zoom"
        value={focus}
        change={setFocus}
        ends={['Whole chord', 'Individual notes']}
      />
      <View style={s.section}>
        <Text style={s.small}>CHORD PRESETS</Text>
        <Grid
          items={Object.keys(chords)}
          value={id}
          change={(v) => {
            select(v);
            setSilent(false);
          }}
        />
      </View>
    </View>
  );
}
