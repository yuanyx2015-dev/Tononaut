import React, { useState } from 'react';
import { Text, View, Pressable } from 'react-native';
import { s, Slider, Chip, Grid, Dot, accent, bg } from '../components/ui';
import { PointillistCanvas } from '../components/PointillistCanvas';
import { chords, names, baseline, palette, voicing } from '../data/chords';
import type { Dictionary, Sample, OKLCH } from '../types/synesthesia';
import { hex } from '../utils/colorMath';

function ColorEditor({
  value,
  change,
}: {
  value: OKLCH;
  change: (v: OKLCH) => void;
}) {
  return (
    <View>
      <Slider
        label="Lightness"
        value={value.l}
        change={(l) => change({ ...value, l })}
      />
      <Slider
        label="Chroma"
        value={value.c}
        max={0.4}
        change={(c) => change({ ...value, c })}
      />
      <Slider
        label="Hue"
        value={value.h}
        max={360}
        color={hex({ ...value, l: 0.76, c: 0.16 })}
        change={(h) => change({ ...value, h })}
      />
    </View>
  );
}
type Props = {
  db: Dictionary;
  commit: (d: Dictionary) => Promise<boolean>;
  initial: string;
  select: (id: string) => void;
  busy: boolean;
};
export function Calibration({ db, commit, initial, select, busy }: Props) {
  const [note, setNote] = useState(() => baseline('D4', db)),
    [chord, setChord] = useState(() => palette(initial, db));
  const [single, mode] = useState(true),
    [accentEdit, edit] = useState(false),
    [library, show] = useState(false),
    [confirm, ask] = useState(false),
    [saved, mark] = useState('');
  const sample = single ? note : chord;
  const pitched = chords[chord.id].length > 3;
  const accentMode = !single && accentEdit && pitched;
  const color = accentMode ? chord.accent : sample.color;
  const count = Object.keys(db).length;
  function open(item: Sample) {
    mode(item.kind === 'note');
    if (item.kind === 'note') setNote(item);
    else setChord(item);
    edit(false);
    show(false);
    ask(false);
    mark('');
  }
  async function remove(key?: string) {
    const next = key ? { ...db } : {};
    if (key) delete next[key];
    if (await commit(next)) {
      if (!key || key === note.id) setNote(baseline(note.id, next));
      if (!key || key === chord.id) setChord(palette(chord.id, next));
      ask(false);
      mark('');
    }
  }
  return (
    <View style={{ gap: 19 }}>
      <Text style={[s.title, { fontSize: 26 }]}>Synesthesia Color Picker</Text>
      <View style={s.row}>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={s.caption}>{count} saved · Goal 30–50 samples</Text>
          <View
            style={{ height: 4, backgroundColor: '#35343d', borderRadius: 4 }}
          >
            <View
              style={{
                height: 4,
                width: `${Math.min(100, count * 2)}%`,
                backgroundColor: accent,
                borderRadius: 4,
              }}
            />
          </View>
        </View>
        <Chip
          title={library ? 'Close' : 'View saved'}
          flex={0}
          onPress={() => {
            show(!library);
            ask(false);
          }}
        />
      </View>
      {library ? (
        <View style={s.section}>
          {!count && (
            <Text style={s.caption}>
              Save a note or chord to start your collection.
            </Text>
          )}
          {Object.values(db).map((item) => (
            <View style={s.spread} key={item.id}>
              <Pressable
                onPress={() => open(item)}
                style={[s.row, { flex: 1, minHeight: 46 }]}
              >
                <Dot size={22} color={hex(item.color)} />
                <Text style={s.label}>{item.id}</Text>
                <Text style={s.caption}>Edit</Text>
              </Pressable>
              <Pressable
                disabled={busy}
                onPress={() => remove(item.id)}
                style={{ padding: 12 }}
              >
                <Text style={{ color: '#ffa5ab' }}>Delete</Text>
              </Pressable>
            </View>
          ))}
          {count > 0 &&
            (confirm ? (
              <View style={s.section}>
                <Text style={s.label}>Delete all saved samples?</Text>
                <View style={s.row}>
                  <Chip title="Cancel" onPress={() => ask(false)} />
                  <Chip title="Delete all" onPress={() => !busy && remove()} />
                </View>
              </View>
            ) : (
              <Chip title="Reset collection" onPress={() => ask(true)} />
            ))}
        </View>
      ) : (
        <>
          <View style={s.row}>
            <Chip
              title="Single note"
              selected={single}
              onPress={() => {
                mode(true);
                mark('');
              }}
            />
            <Chip
              title="Chord palette"
              selected={!single}
              onPress={() => {
                mode(false);
                mark('');
              }}
            />
          </View>
          {single ? (
            <View style={s.section}>
              <Grid
                columns={6}
                items={names}
                value={note.id.slice(0, -1)}
                change={(n) => open(baseline(n + note.id.slice(-1), db))}
              />
              <Text style={s.small}>OCTAVE</Text>
              <Grid
                columns={5}
                items={['2', '3', '4', '5', '6']}
                value={note.id.slice(-1)}
                change={(o) => open(baseline(note.id.slice(0, -1) + o, db))}
              />
            </View>
          ) : (
            <Grid
              items={Object.keys(chords)}
              value={chord.id}
              change={(v) => open(palette(v, db))}
            />
          )}
          <PointillistCanvas
            notes={
              single
                ? [
                    {
                      pitch: note.id,
                      oklch: note.color,
                      role: 'root',
                      shimmer: note.shimmer,
                    },
                  ]
                : voicing(chord.id, db, chord)
            }
            focus={0.32}
            height={114}
            density={chord.density}
          />
          {!single && pitched && (
            <View style={s.row}>
              <Chip
                title="Dominant field"
                selected={!accentMode}
                onPress={() => edit(false)}
              />
              <Chip
                title="Tension accent"
                selected={accentMode}
                onPress={() => edit(true)}
              />
            </View>
          )}
          <View style={s.spread}>
            <Text style={s.label}>
              {sample.id} ·{' '}
              {single
                ? 'Baseline'
                : accentMode
                  ? 'Tension accent'
                  : 'Dominant field'}
            </Text>
            <View style={s.row}>
              <Dot color={hex(color)} size={23} />
              <Text style={s.caption}>{hex(color).toUpperCase()}</Text>
            </View>
          </View>
          <View>
            <ColorEditor
              value={color}
              change={(v) => {
                mark('');
                if (single) setNote({ ...note, color: v });
                else
                  setChord(
                    accentMode
                      ? { ...chord, accent: v, customAccent: true }
                      : { ...chord, color: v },
                  );
              }}
            />
            {single ? (
              <Slider
                label="Shimmer"
                value={note.shimmer}
                change={(shimmer) => {
                  mark('');
                  setNote({ ...note, shimmer });
                }}
              />
            ) : (
              <Slider
                label="Fleck density"
                value={chord.density}
                change={(density) => {
                  mark('');
                  setChord({ ...chord, density });
                }}
              />
            )}
          </View>
          {!single && !pitched && (
            <Text style={s.caption}>
              This triad uses chord tones for flecks. Choose D7 or Dmaj9 to edit
              tension accents.
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            style={[s.button, { backgroundColor: accent, minHeight: 52 }]}
            onPress={async () => {
              if (await commit({ ...db, [sample.id]: sample })) {
                mark(sample.id);
                if (!single) select(chord.id);
                else if (!db[chord.id])
                  setChord(palette(chord.id, { ...db, [sample.id]: sample }));
              }
            }}
          >
            <Text style={[s.label, { color: bg }]}>
              {busy
                ? 'Saving…'
                : saved === sample.id
                  ? 'Saved ✓'
                  : (db[sample.id] ? 'Update ' : 'Save ') + sample.id}
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
