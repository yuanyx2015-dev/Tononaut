import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  Platform,
  View,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text, serif } from '../components/Type';
import { Fabric, brighten } from '../components/Fabric';
import { marking } from '../utils/envelope';
import { lift, release, strike, stop, pedal, dynamics } from '../utils/strike';
import { Slider, s, ink, muted } from '../components/ui';
import { keys as sharps, flats, paletteFor } from '../data/piano';
import { hex } from '../utils/colorMath';
import type { Dictionary } from '../types/synesthesia';
import { ScreenButtons } from '../components/ScreenButtons';
import { stopExcept } from '../utils/voices';
import type { Played } from '../utils/voices';
import { Piano, pitchLabel } from '../components/Piano';
import { valid, groupTones, harmony, chordColor } from '../utils/harmony';
let serial = 0;
export function Studio({ db, open }: { db: Dictionary; open: () => void }) {
  const [error, report] = useState(false),
    [pitch, setPitch] = useState(2),
    [octave, setOctave] = useState(4);
  const [keyboard, setKeyboard] = useState(false),
    [useFlats, setFlats] = useState(false);
  const keys = useFlats ? flats : sharps;
  const [step, setStep] = useState(9),
    [held, setHeld] = useState(false),
    [notes, setNotes] = useState<Played[]>([]);
  const [releasing, setReleasing] = useState(false);
  const fingers = React.useRef(new Map<string, number>()).current;
  const sustain = React.useRef(false),
    epoch = React.useRef(0);
  const soloFrom = React.useRef(0),
    pendingHeld = React.useRef(-1);
  const playing = notes.length > 0 && !releasing;
  const selected = (octave + 1) * 12 + pitch;
  const active = Array.from(new Set(notes.map((n) => n.midi))).sort(
    (a, b) => a - b,
  );
  const primary = groupTones(
    active.map((midi) => ({ midi, brightness: 1 })),
  )[0];
  const model = harmony(primary ?? []);
  const current = primary?.[model.root]?.midi ?? selected;
  const base = useMemo(
    () =>
      paletteFor(current % 12, Math.floor(current / 12) - 1, db).map((c) =>
        chordColor(model.key, current, brighten(c)),
      ),
    [current, db, model.key],
  );
  const label = active.length
    ? active.map((m) => pitchLabel(m, keys)).join('  ')
    : pitchLabel(selected, keys);
  const strength = step / 15;
  const tint = hex(base[1]),
    contrast = base[1].l > 0.61 ? '#101014' : '#fff';
  const highlight = hex({ ...base[1], l: Math.max(0.8, base[1].l) });
  const done = React.useCallback(
    (ids: number[]) =>
      setNotes((prev) => prev.filter((n) => !ids.includes(n.id))),
    [],
  );
  const { width, height } = useWindowDimensions(),
    compact = width < 700;
  function setRegister(o: number) {
    if (o < 0 || o > 8) return;
    setOctave(o);
    setPitch((p) => (o === 0 ? Math.max(9, p) : o === 8 ? 0 : p));
  }
  function toggle() {
    sustain.current = !sustain.current;
    setHeld(sustain.current);
    if (!sustain.current) {
      // When lifting the pedal, favour the most recently pressed key still down.
      const keep = Math.max(...fingers.values(), -1);
      const last = keep >= 0 ? keep : Math.max(...notes.map((n) => n.id), -1);
      soloFrom.current = serial + 1;
      pendingHeld.current = keep;
      stopExcept(last);
      setNotes((prev) => prev.filter((n) => n.id === last));
    }
    pedal(sustain.current);
  }
  function allOff() {
    epoch.current++;
    fingers.clear();
    release(sustain.current);
    setReleasing(true);
  }
  function up(key: string) {
    const id = fingers.get(key);
    if (id === undefined) return;
    fingers.delete(key);
    lift(id, sustain.current);
  }
  async function begin(midi: number, key?: string) {
    if (!valid(midi) || (key && fingers.has(key))) return;
    const id = ++serial;
    const replace = !sustain.current;
    let token = epoch.current;
    if (!sustain.current) {
      // Invalidate older sample loads before they can start sounding.
      epoch.current++;
      token = epoch.current;
      fingers.clear();
      // Keep the old voice and its strands until the replacement is ready.
    }
    const current = () =>
      token === epoch.current &&
      (id >= soloFrom.current || id === pendingHeld.current);
    if (key) fingers.set(key, id);
    report(false);
    setReleasing(false);
    try {
      const next = await strike(
        strength,
        sustain.current,
        midi,
        id,
        !!key,
        current,
        replace ? stop : undefined,
      );
      if (!next) return;
      if (!current()) {
        lift(id, false);
        return;
      }
      if (key && fingers.get(key) !== id) lift(id, sustain.current);
      setNotes((prev) => (replace ? [next] : [...prev, next]));
    } catch {
      if (!current()) return;
      report(true);
      if (key && fingers.get(key) === id) fingers.delete(key);
    }
  }
  function choose(index: number, oct: number) {
    setPitch(index);
    void begin((oct + 1) * 12 + index);
  }
  useEffect(
    () => () => {
      epoch.current++;
      stop();
    },
    [],
  );
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    function blur() {
      for (const key of fingers.keys()) up(key);
    }
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('blur', blur);
    };
  });
  function mode(name: string, on: boolean, press: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        onPress={press}
        style={{
          paddingHorizontal: width < 450 ? 8 : 12,
          paddingVertical: 9,
          borderRadius: 12,
          backgroundColor: on ? '#42424b' : 'transparent',
        }}
      >
        <Text
          style={{ fontWeight: '500', fontSize: 13, color: on ? ink : muted }}
        >
          {name}
        </Text>
      </Pressable>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: '#08080b' }}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <Fabric notes={notes} db={db} strength={strength} done={done} />
        <View
          style={[
            s.spread,
            {
              position: 'absolute',
              left: width < 560 ? 12 : 24,
              right: width < 560 ? 12 : 24,
              top: height < 520 ? 8 : 19,
            },
          ]}
        >
          <View style={[s.row, { flex: 1, flexWrap: 'wrap' }]}>
            <Text
              style={{
                color: ink,
                fontWeight: '500',
                fontSize: active.length > 5 ? 16 : 24,
                fontFamily: serif,
                letterSpacing: -0.4,
              }}
            >
              {label}
            </Text>
            <Text style={{ color: muted, fontSize: 15 }}>Piano</Text>
          </View>
          <ScreenButtons studio onScore={open} onStudio={() => {}} />
        </View>
        {error && (
          <Text style={{ color: ink, marginTop: 85, textAlign: 'center' }}>
            Audio unavailable. Try a key again.
          </Text>
        )}
      </View>
      <View
        style={{
          backgroundColor: '#19191e',
          borderTopWidth: 1,
          borderColor: '#35353d',
          paddingHorizontal: compact ? 14 : 24,
          paddingVertical: height < 530 ? 6 : 16,
        }}
      >
        <View
          style={{
            alignSelf: 'center',
            width: '100%',
            maxWidth: 860,
            marginBottom: height < 530 ? 6 : 16,
            gap: 8,
          }}
        >
          <View style={[s.spread, { height: 36 }]}>
            <View style={{ flexDirection: 'row' }}>
              {mode('Notes', !keyboard, () => setKeyboard(false))}
              {mode('Piano', keyboard, () => setKeyboard(true))}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={useFlats ? 'Use sharps' : 'Use flats'}
                onPress={() => setFlats((v) => !v)}
                hitSlop={3}
                style={{
                  marginLeft: 4,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: '#42424b',
                  width: 44,
                  gap: 3,
                }}
              >
                <Text
                  style={{ fontSize: 18, color: useFlats ? '#898894' : ink }}
                >
                  ♯
                </Text>
                <Text
                  style={{ fontSize: 18, color: useFlats ? ink : '#898894' }}
                >
                  ♭
                </Text>
              </Pressable>
            </View>

            <View style={[s.row, { gap: width < 380 ? 3 : 8 }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Octave down"
                disabled={octave === 0}
                onPress={() => setRegister(octave - 1)}
                style={[styles.step, { opacity: octave === 0 ? 0.45 : 1 }]}
              >
                <Text style={styles.sign}>−</Text>
              </Pressable>
              <Text
                style={{
                  color: ink,
                  minWidth: width < 380 ? 42 : 72,
                  textAlign: 'center',
                  fontSize: 14,
                }}
              >
                {width < 380 ? 'Oct.' : 'Octave'} {octave}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Octave up"
                disabled={octave === 8}
                onPress={() => setRegister(octave + 1)}
                style={[styles.step, { opacity: octave === 8 ? 0.45 : 1 }]}
              >
                <Text style={styles.sign}>+</Text>
              </Pressable>
            </View>
          </View>
          {keyboard ? (
            <Piano
              octave={octave}
              active={active}
              down={begin}
              up={up}
              keys={keys}
              short={height < 600}
            />
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
              {keys.map((name, index) => {
                const midi = (octave + 1) * 12 + index;
                const selected = active.length
                  ? active.includes(midi)
                  : pitch === index;
                const tint = hex(brighten(paletteFor(index, 4, db)[1]));
                return (
                  <Pressable
                    key={name}
                    disabled={!valid(midi)}
                    accessibilityRole="button"
                    accessibilityLabel={name}
                    accessibilityState={{ selected }}
                    onPress={() => choose(index, octave)}
                    style={({ pressed }) => ({
                      flexGrow: 1,
                      flexBasis: width < 560 ? '15%' : '7%',
                      height: height < 530 ? 33 : 46,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      borderRadius: 9,
                      borderWidth: 1,
                      borderColor: selected ? ink : '#42424b',
                      backgroundColor: selected ? '#46464f' : '#29292f',
                      opacity: !valid(midi) ? 0.24 : pressed ? 0.65 : 1,
                    })}
                  >
                    <Text
                      style={{
                        color: ink,
                        fontSize: 15,
                        fontWeight: selected ? '700' : '400',
                      }}
                    >
                      {name}
                    </Text>
                    <View
                      style={{
                        backgroundColor: tint,
                        width: selected ? 22 : 12,
                        height: 3,
                        borderRadius: 3,
                      }}
                    />
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
        <View
          style={{
            alignSelf: 'center',
            maxWidth: 860,
            width: '100%',
            flexDirection: compact ? 'column' : 'row',
            alignItems: compact ? 'stretch' : 'center',
            gap: compact ? 6 : 24,
          }}
        >
          <View style={compact ? {} : { flex: 1 }}>
            <Slider
              color={tint}
              label="Dynamics"
              display={marking(step)}
              steps={16}
              value={strength}
              change={(v) => {
                setStep(Math.round(v * 15));
                dynamics(v);
              }}
            />
          </View>
          <View
            style={[
              s.row,
              {
                justifyContent: 'center',
                gap: width < 430 ? 6 : 10,
                flexWrap: 'wrap',
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sustain pedal"
              accessibilityState={{ selected: held }}
              onPress={toggle}
              style={[
                styles.button,
                {
                  backgroundColor: held ? '#41414a' : '#29292f',
                  borderWidth: 1,
                  borderColor: held ? highlight : '#494850',
                },
              ]}
            >
              <Svg width={21} height={20} viewBox="0 0 24 24">
                <Path
                  stroke={held ? highlight : ink}
                  strokeWidth={1.8}
                  fill="none"
                  d="M3 18h18M4 14l14-9q4-1 2 4L7 16Z"
                />
              </Svg>
              <Text
                style={{
                  color: held ? highlight : ink,
                  fontWeight: '500',
                }}
              >
                {width < 390 ? 'Pedal' : 'Sustain pedal'}
              </Text>
            </Pressable>
            {!keyboard && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (playing) {
                    allOff();
                  } else void begin(selected);
                }}
                style={({ pressed }) => [
                  styles.button,
                  {
                    backgroundColor: tint,
                    borderColor: base[1].l < 0.39 ? highlight : tint,
                    borderWidth: 1,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Svg width={15} height={18} viewBox="0 0 16 18">
                  <Path
                    fill={contrast}
                    d={
                      playing
                        ? 'M2 2H6V16H2ZM10 2H14V16H10Z'
                        : 'M2 2Q2 0 4 1L15 8Q16 9 15 10L4 17Q2 18 2 16Z'
                    }
                  />
                </Svg>
                <Text style={{ color: contrast, fontWeight: '600' }}>
                  {playing ? 'Release' : 'Play ' + keys[pitch]}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  step: {
    width: 36,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#34343c',
  },
  sign: { fontSize: 20, color: ink },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    height: 48,
    minWidth: 112,
    borderRadius: 24,
    paddingHorizontal: 11,
  },
});
