import { credits } from '../data/credits';
import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  View,
  Pressable,
  Image,
  Modal,
  ScrollView,
  Linking,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { melodicLines } from '../utils/ornaments';
import { playback } from './playback';
import { scorePhase, pauseMotion, waveRate } from '../utils/motion';
import { transport } from './transport';
import { Text, serif } from '../components/Type';
import { Slider, s, ink } from '../components/ui';
import { Fabric } from '../components/Fabric';
import type { Dictionary } from '../types/synesthesia';
import type { Played } from '../utils/voices';
import { pieces, type Piece } from '../data/pieces';
import { Button, ScreenButtons, gold } from '../components/ScreenButtons';
const fmt = (t: number) =>
  Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const ignore = () => {};
function find(length: number, test: (i: number) => boolean) {
  let lo = 0,
    hi = length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (test(mid)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
function position(t: number, points: number[][]) {
  const i = Math.max(
    1,
    Math.min(
      points.length - 1,
      find(points.length, (k) => points[k][0] <= t),
    ),
  );
  const [a, x] = points[i - 1],
    [b, y] = points[i];
  return x + ((y - x) * (t - a)) / (b - a);
}
function Music({
  piece,
  time,
  height,
  seek,
}: {
  piece: Piece;
  time: number;
  height: number;
  seek: (n: number) => void;
}) {
  const {
    tiles,
    markers,
    timeline: { points },
  } = pieces[piece];
  const [width, resize] = useState(0);
  const tap = useRef(0);
  const scale = height / 690,
    tile = 1300 * scale;
  const x = position(time, points) * scale,
    offset = Math.max(0, x - width * 0.27);
  const first = Math.max(0, Math.floor(offset / tile) - 1);
  return (
    <Pressable
      accessibilityLabel="Tap a note to seek"
      onLayout={(e) => resize(e.nativeEvent.layout.width)}
      onPressIn={(e) => {
        tap.current = (offset + e.nativeEvent.locationX) / scale;
      }}
      onPress={() => {
        const target = tap.current;
        const i = find(points.length, (k) => points[k][1] < target);
        const n =
          i > 0 &&
          (i === points.length ||
            target - points[i - 1][1] < points[i][1] - target)
            ? i - 1
            : i;
        seek(points[Math.min(n, points.length - 2)][0]);
      }}
      style={{ height, overflow: 'hidden', backgroundColor: '#faf6eb' }}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {tiles
          .slice(first, Math.ceil((offset + width) / tile) + 1)
          .map((uri, i) => {
            const left = Math.round((first + i) * tile - offset);
            return (
              <Image
                key={i + first}
                source={{ uri }}
                resizeMode="stretch"
                fadeDuration={0}
                style={{
                  position: 'absolute',
                  left,
                  width: Math.round((first + i + 1) * tile - offset) - left,
                  height,
                }}
              />
            );
          })}
        <View
          style={{
            position: 'absolute',
            left: x - offset - 5,
            top: 0,
            bottom: 0,
            width: 11,
            backgroundColor: '#c54a2525',
            borderLeftWidth: 2,
            borderColor: '#b74223',
          }}
        />
        {markers.map(([number, barX]) => {
          const left = barX * scale - offset;
          return left < -20 || left > width + 20 ? null : (
            <Text
              key={number}
              style={{
                position: 'absolute',
                left: left - 15,
                width: 30,
                top: height * 0.018,
                textAlign: 'center',
                fontSize: Math.max(11, Math.min(15, height * 0.056)),
                fontFamily: serif,
                fontWeight: '600',
                color: '#684832',
              }}
            >
              {number}
            </Text>
          );
        })}
      </View>
    </Pressable>
  );
}
function Skip({
  seconds,
  skip,
}: {
  seconds: number;
  skip: (delta: number) => void;
}) {
  const back = seconds < 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={back ? 'Back 5 seconds' : 'Forward 5 seconds'}
      onPress={() => skip(seconds)}
      style={({ pressed }) => ({
        alignItems: 'center',
        justifyContent: 'center',
        height: 44,
        width: 44,
        borderRadius: 22,
        backgroundColor: pressed ? '#37343a' : 'transparent',
      })}
    >
      <Svg width={29} height={29} viewBox="0 0 32 32">
        <Path
          transform={back ? 'translate(32 0) scale(-1 1)' : undefined}
          d="M23 7.5A11.6 11.6 0 1 0 27 13 M23 2.5V8H17.5"
          stroke={ink}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
      <Text
        style={{
          position: 'absolute',
          color: ink,
          fontWeight: '600',
          fontSize: 13,
          top: 14,
        }}
      >
        5
      </Text>
    </Pressable>
  );
}
export function Player({
  piece,
  db,
  exit,
  library,
  bookmark,
}: {
  piece: Piece;
  db: Dictionary;
  exit: () => void;
  library: () => void;
  bookmark: { current: number };
}) {
  const {
    title,
    composer,
    catalog,
    timeline: { duration, events },
    loudness,
  } = pieces[piece];
  const recordedPhase = useMemo(() => scorePhase(loudness, 40), [loudness]);
  const lines = useMemo(
    () => melodicLines(events, pieces[piece].groupOrnaments),
    [events, piece],
  );
  const longest = useMemo(
    () => lines.reduce((max, l) => Math.max(max, l.event[2]), 0),
    [lines],
  );
  const { height, width } = useWindowDimensions();
  const narrow = width < 640,
    short = height < 520;
  const [info, show] = useState(false);
  const [score, toggle] = useState(true),
    [playing, run] = useState(false),
    [time, setTime] = useState(bookmark.current),
    [error, fail] = useState(false);
  const [seekId, reset] = useState(0);
  const [direction, steer] = useState(0);
  const drift = useMemo(() => pauseMotion(), [piece]);
  const player = useRef<ReturnType<typeof playback> | null>(null);
  const phaseAt = useMemo(
    () => (fallback: number) => {
      const t = player.current?.time ?? fallback;
      return -drift(
        performance.now() / 1000,
        recordedPhase(t),
        playing,
        direction !== 0,
        0.76 * waveRate(loudness[Math.floor(t * 40)] ?? 0),
      );
    },
    [recordedPhase, drift, playing, direction, loudness],
  );
  useEffect(() => {
    const audio = playback(
      transport(piece),
      duration,
      bookmark,
      (on, error) => {
        run(on);
        fail(error);
        setTime(bookmark.current);
      },
    );
    player.current = audio;
    return () => {
      player.current = null;
      audio.close();
    };
  }, [bookmark, piece, duration]);
  function seek(t: number) {
    player.current?.seek(t);
    steer(0);
    reset((v) => v + 1);
    setTime(bookmark.current);
  }
  function skip(delta: number) {
    player.current?.fly(delta);
    steer(player.current?.direction ?? 0);
    reset((v) => v + 1);
    setTime(bookmark.current);
  }
  useEffect(() => {
    if (!playing && !direction) return;
    let id = 0,
      last = -100;
    function tick(now: number) {
      if (now - last >= 30) {
        last = now;
        setTime(player.current!.tick());
        steer(player.current!.direction);
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, direction]);
  const voices = useMemo(
    () =>
      lines.map(
        (
          {
            event: [onset, midi, duration, strength, hand, release, detached],
            ornaments,
          },
          id,
        ): Played => ({
          id,
          ornaments,
          hand,
          midi,
          onset,
          duration,
          strength,
          down: false,
          clock: () => player.current?.time ?? 0,
          levels: Array.from(
            { length: Math.ceil(duration * 50) + 2 },
            (_, i) => (0.4 + 0.6 * strength) * Math.exp(-i / (165 - midi)),
          ),
          detached,
          release:
            release ??
            Math.min(duration * 0.6, id >= lines.length - 7 ? 0.82 : 0.18),
          softTail: true,
        }),
      ),
    [lines],
  );
  const end = find(voices.length, (i) => voices[i].onset <= time);
  const start = find(end, (i) => voices[i].onset < time - longest);
  const active = voices
    .slice(start, end)
    .filter((n) => time < n.onset + n.duration);
  const ids = active.map((n) => n.id).join(',');
  const notes = useMemo(() => active, [ids, voices]);
  const energy = loudness[Math.floor(time * 40)] ?? 0;
  const strength = 0.26 + 0.72 * energy;
  return (
    <View style={{ flex: 1, backgroundColor: '#0b0b0f' }}>
      <View
        style={[
          s.spread,
          {
            paddingHorizontal: narrow ? 12 : 24,
            paddingVertical: short ? 5 : 13,
            gap: 8,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="About the score"
          onPress={() => show(true)}
          style={{ flex: 1, gap: 3 }}
        >
          <Text
            style={{
              fontFamily: serif,
              fontSize: narrow ? 17 : 23,
              color: ink,
            }}
          >
            {title}
          </Text>
          <Text style={{ color: gold, fontSize: narrow ? 11 : 13 }}>
            {composer.split(' ').at(-1)} · {catalog} ⓘ
          </Text>
        </Pressable>
        <Modal transparent visible={info} onRequestClose={() => show(false)}>
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: '#000b',
              padding: 20,
            }}
          >
            <View
              style={{
                width: '100%',
                maxWidth: 440,
                maxHeight: '95%',
                borderRadius: 20,
                backgroundColor: '#1b1b22',
                padding: 20,
                gap: 16,
              }}
            >
              <ScrollView contentContainerStyle={{ gap: 12 }}>
                <Text style={{ fontFamily: serif, fontSize: 23, color: ink }}>
                  Credits &amp; licenses
                </Text>
                {credits[piece].map((section) => (
                  <View key={section.heading} style={{ gap: 6, marginTop: 6 }}>
                    <Text
                      style={{ color: gold, fontWeight: '600', fontSize: 16 }}
                    >
                      {section.heading}
                    </Text>
                    <Text selectable style={[s.caption, { lineHeight: 20 }]}>
                      {section.detail}
                    </Text>
                    {section.links.map(([label, url]) => (
                      <Text key={url} style={{ marginVertical: 6 }}>
                        <Text
                          accessibilityRole="link"
                          style={{
                            color: ink,
                            textDecorationLine: 'underline',

                            fontSize: 14,
                          }}
                          onPress={() => Linking.openURL(url)}
                        >
                          {label}
                        </Text>
                      </Text>
                    ))}
                  </View>
                ))}
              </ScrollView>
              <Button label="Done" onPress={() => show(false)} />
            </View>
          </View>
        </Modal>
        <ScreenButtons
          score={score}
          onScore={() => toggle(!score)}
          onStudio={exit}
        />
      </View>
      {score && (
        <Music
          piece={piece}
          height={Math.round(Math.min(320, height * (short ? 0.34 : 0.355)))}
          time={time}
          seek={seek}
        />
      )}
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <Fabric
          notes={notes}
          db={db}
          strength={strength}
          done={ignore}
          scoreClock={true}
          phaseAt={phaseAt}
          scoreTime={time}
          firstAttack={events[0]?.[0] ?? 0}
          seekId={seekId}
          energy={energy}
          flight={{
            playing,
            direction,
            rate: end - find(end, (i) => voices[i].onset < time - 0.55),
          }}
        />
      </View>
      <View
        style={{
          backgroundColor: '#19191e',
          borderTopWidth: 1,
          borderColor: '#35353d',
          paddingHorizontal: narrow ? 14 : 26,
          paddingVertical: short ? 4 : 15,
        }}
      >
        <View style={{ width: '100%', maxWidth: 950, alignSelf: 'center' }}>
          {error && (
            <Text style={{ color: gold }}>
              Audio unavailable. Try Play again.
            </Text>
          )}
          <View
            style={narrow ? { alignItems: 'stretch' } : [s.row, { gap: 16 }]}
          >
            <View style={[s.row, { gap: 4, justifyContent: 'center' }]}>
              <Skip seconds={-5} skip={skip} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={playing ? 'Pause' : 'Play'}
                onPress={() => player.current?.toggle()}
                style={{
                  width: short ? 38 : 46,
                  height: short ? 38 : 48,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: gold,
                  borderRadius: 25,
                }}
              >
                <Svg width={18} height={18} viewBox="0 0 16 18">
                  <Path
                    fill="#24190e"
                    d={
                      playing
                        ? 'M2 2H6V16H2ZM10 2H14V16H10Z'
                        : 'M2 2Q2 0 4 1L15 8Q16 9 15 10L4 17Q2 18 2 16Z'
                    }
                  />
                </Svg>
              </Pressable>
              <Skip seconds={5} skip={skip} />
            </View>
            <View style={[s.row, { gap: 12 }, !narrow && { flex: 1 }]}>
              <Text style={clock}>{fmt(time)}</Text>
              <View style={{ flex: 1 }}>
                <Slider
                  label="Playback position"
                  inline
                  display={fmt(time)}
                  color={gold}
                  value={time}
                  max={duration}
                  change={seek}
                />
              </View>
              <Text style={clock}>{fmt(duration)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back to Library"
                onPress={library}
                style={({ pressed }) => [
                  s.row,
                  {
                    minWidth: 44,
                    minHeight: 44,
                    justifyContent: 'center',
                    borderRadius: 12,
                    backgroundColor: pressed ? '#433729' : '#28272e',
                    paddingHorizontal: narrow ? 6 : 12,
                    gap: 6,
                  },
                ]}
              >
                <Svg width={20} height={20} viewBox="0 0 24 24">
                  <Path
                    stroke={gold}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    d="M3 4H7V20H3Z M10 4V20 M14 5L18 4L22 19L18 20Z"
                  />
                </Svg>
                {!narrow && (
                  <Text style={{ color: gold, fontSize: 14 }}>Library</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
const clock = {
  color: '#e4e1e8',
  fontSize: 14,
  fontVariant: ['tabular-nums'] as 'tabular-nums'[],
};
