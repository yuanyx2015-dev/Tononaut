import React, { useState, useEffect } from 'react';
import {
  Modal,
  Platform,
  View,
  ScrollView,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { passageStorage, type Passage } from '../storage/calibrationStorage';
import { s, ink, muted, bg, accent } from '../components/ui';

import { compare, stop } from '../utils/strike';
const pairs = [
  {
    name: 'Inversion',
    a: [62, 66, 69],
    b: [66, 69, 74],
    labels: 'D4 F♯4 A4   /   F♯4 A4 D5',
  },
  { name: 'Spacing', a: [50, 57], b: [50, 81], labels: 'D3 A3   /   D3 A5' },
  {
    name: 'Sharpness',
    a: [60, 64, 67, 71],
    b: [64, 67, 71, 72],
    labels: 'C4 E4 G4 B4   /   E4 G4 B4 C5',
  },
];
const observations = [
  [
    '1   Hear the note',
    'Each pitch has its own mix of flecks. C holds light and dark together. F♯ has lime in front, green richness and a trace of blue underneath. Lower octaves darken more quickly than higher ones turn pastel.',
  ],
  [
    '2   Follow the movement',
    'The motion passes rightward through a centred fabric. G moves through a smaller vertical distance than D. Very soft D forms pearls. As the attack gets stronger, rounded folds spend longer at their upper and lower limits.',
  ],
  [
    '3   Group the voices',
    'D3 and A5 can remain two simultaneous forms, the higher one usually farther right. Closer notes can form one field. Two Ds can overlap in different shades. The spacing at which they merge is still unknown.',
  ],
  [
    '4   Give each colour a role',
    'In D major, red defines the field. Purple is visible and F♯ nearly disappears. Inversions can give F♯ or A more space while red still defines the chord. Track the defining colour and the most visible colour separately.',
  ],
  [
    '5   Listen for neighbours',
    'C–E–G–B feels warm with hints of brown. E–G–B–C brings E and B forward. Adjacent B and C feel sharply contrasting. That sharpness can be blinding without adding white. C natural adds clarity in D7. The orange E in Dmaj9 weakens the red.',
  ],
  [
    '6   Follow the release',
    'A clean release lets the next field replace the first. Legato lets movements coexist. Staccato shortens their life. Pedal can leave distinct layers or a muddle. As a tone decays the movement wavers and darkens.',
  ],
];
const empty: Passage = { piece: '', notes: '', perception: '' };
export function PerceptionMap({
  visible,
  close,
}: {
  visible: boolean;
  close: () => void;
}) {
  const [rows, setRows] = useState<Passage[]>([]),
    [draft, setDraft] = useState(empty),
    [ready, setReady] = useState(false),
    [message, setMessage] = useState('');
  useEffect(() => {
    passageStorage
      .load()
      .then((r) => {
        setRows(r);
        setReady(true);
      })
      .catch(() => setMessage('Could not load local observations.'));
  }, []);
  function dismiss() {
    stop();
    close();
  }
  const canSave = ready && draft.piece.trim() && draft.perception.trim();
  async function save() {
    if (!canSave) return;
    setReady(false);
    const updated = [draft, ...rows];
    try {
      await passageStorage.commit(updated);
      setRows(updated);
      setDraft(empty);
      setMessage('Saved on this device.');
    } catch {
      setMessage('Could not save. Your draft is still here.');
    } finally {
      setReady(true);
    }
  }
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={dismiss}>
      <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
        <View style={[s.spread, { padding: 18 }]}>
          <Text style={[s.title, { fontSize: 23 }]}>Perception map</Text>
          <Pressable
            onPress={dismiss}
            accessibilityRole="button"
            style={{ padding: 10 }}
          >
            <Text style={{ color: accent, fontSize: 16 }}>Done</Text>
          </Pressable>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            alignSelf: 'center',
            width: '100%',
            maxWidth: 720,
            padding: 20,
            gap: 18,
            paddingBottom: 60,
          }}
        >
          <Text style={s.small}>PIANO SONATAS / FIRST LISTENING TEST</Text>
          <Text style={styles.copy}>
            Choose two bars from a Mozart or Beethoven sonata you already play.
            Listen once before looking at the visualizer. Play the melody alone,
            then add the left hand at the same tempo. Repeat with a clean
            release, then with pedal.
          </Text>
          <Text style={styles.copy}>
            When the bass enters, do you get one field or two? Which colour
            defines the chord, which takes up the most space, and what survives
            the change? Record any scene that replaces the waves in your own
            words.
          </Text>
          {Platform.OS === 'web' && (
            <View style={styles.card}>
              <Text style={s.label}>Compare isolated chords</Text>
              <Text style={styles.copy}>
                Try A and B with your eyes closed before returning to the
                passage. Listen for one change at a time. These examples also
                change register, so a difference alone won’t tell us its cause.
              </Text>
              {pairs.map((pair) => (
                <View key={pair.name} style={[s.spread, { gap: 8 }]}>
                  <View style={{ flex: 1, gap: 5 }}>
                    <Text style={s.label}>{pair.name}</Text>
                    <Text style={s.caption}>{pair.labels}</Text>
                  </View>
                  {(['a', 'b'] as const).map((k) => (
                    <Pressable
                      key={k}
                      accessibilityRole="button"
                      accessibilityLabel={pair.name + ' ' + k.toUpperCase()}
                      onPress={() =>
                        compare(pair[k]).catch(() =>
                          setMessage('Could not play comparison.'),
                        )
                      }
                      style={({ pressed }) => [
                        s.button,
                        {
                          width: 49,
                          backgroundColor: pressed ? '#595466' : '#32323b',
                        },
                      ]}
                    >
                      <Text style={s.label}>▶ {k.toUpperCase()}</Text>
                    </Pressable>
                  ))}
                </View>
              ))}
            </View>
          )}
          {(['piece', 'notes', 'perception'] as const).map((key, i) => {
            const title = [
              'Sonata, movement and bars',
              'Notes, voicing, dynamics and pedal',
              'What you experienced',
            ][i];
            return (
              <View key={key} style={{ gap: 7 }}>
                <Text style={s.caption}>{title}</Text>
                <TextInput
                  accessibilityLabel={title}
                  multiline={i !== 0}
                  value={draft[key]}
                  onChangeText={(v) => {
                    setDraft({ ...draft, [key]: v });
                    setMessage('');
                  }}
                  style={[styles.input, { minHeight: [44, 60, 84][i] }]}
                />
              </View>
            );
          })}
          <Pressable
            accessibilityRole="button"
            disabled={!canSave}
            onPress={save}
            style={[s.button, { opacity: canSave ? 1 : 0.55 }]}
          >
            <Text style={s.label}>Save observation</Text>
          </Pressable>
          {!!message && <Text style={s.caption}>{message}</Text>}
          {rows.map((row, i) => (
            <View key={i} style={styles.card}>
              <Text style={s.label}>{row.piece}</Text>
              <Text style={s.caption}>{row.notes}</Text>
              <Text style={styles.copy}>{row.perception}</Text>
            </View>
          ))}
          <Text style={s.small}>YOUR DESCRIPTIONS SO FAR</Text>
          <Text style={styles.copy}>
            This is a working model of your experience. The player renders
            single notes. The chord descriptions below are observations to test
            in the sonata.
          </Text>
          {observations.map(([title, copy]) => (
            <View key={title} style={styles.card}>
              <Text style={s.label}>{title}</Text>
              <Text style={styles.copy}>{copy}</Text>
            </View>
          ))}
          <Text style={s.small}>WHAT TO CHECK NEXT</Text>
          <Text style={styles.copy}>
            Try the same notes in a different order or octave, keeping the touch
            and pedal unchanged. Test whether spacing predicts separation and
            whether the melody or the bass changes colour prominence. Repeat on
            another day before treating a pattern as reliable. Keep exceptions
            with the passage.
          </Text>
          <Text style={s.caption}>
            The idle grey waves and slower underlayer are visual design choices.
            No composer-specific rules have been assumed.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  copy: { color: '#ceccd6', fontSize: 15, lineHeight: 23 },
  input: {
    color: ink,
    padding: 12,
    backgroundColor: '#1e1e24',
    borderRadius: 10,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  card: { gap: 9, padding: 16, backgroundColor: '#1c1c22', borderRadius: 14 },
});
