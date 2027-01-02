import { Ship, type Flight } from './Ship';
import React, { useEffect, useMemo, useState, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { swatches, weave } from '../utils/field';
import { envelope, studioShape, attackBridge } from '../utils/envelope';
import {
  groupTones,
  harmony,
  chordColor,
  articulatedColor,
  articulatedShare,
} from '../utils/harmony';
import type { Played } from '../utils/voices';
import { paletteFor } from '../data/piano';
import type { Dictionary, OKLCH } from '../types/synesthesia';
import { branchAt } from '../utils/ornaments';
import { waveRate, entranceOffset } from '../utils/motion';
import { strandPool } from '../utils/strands';
import { drift } from '../utils/drift';
import { Ambient } from './Ambient';

export function brighten(color: OKLCH) {
  return { ...color, l: color.l + 0.055 * (1 - color.l ** 3) };
}
export function Fabric({
  notes,
  db,
  strength,
  done,
  scoreClock = false,
  scoreTime = 0,
  firstAttack = 0,
  phaseAt,
  seekId = 0,
  energy = 1,
  flight,
}: {
  notes: Played[];
  db: Dictionary;
  strength: number;
  scoreClock?: boolean;
  scoreTime?: number;
  firstAttack?: number;
  phaseAt?: (t: number) => number;
  seekId?: number;
  energy?: number;
  flight?: Flight;
  done: (ids: number[]) => void;
}) {
  const [{ width, height }, resize] = useState({ width: 0, height: 0 });
  const trail = useMemo(
    () => (scoreClock ? drift(width) : undefined),
    [scoreClock, width, height, seekId],
  );
  const [residue, show] = useState<
    ReturnType<ReturnType<typeof drift>['paths']>
  >([]);
  useEffect(() => {
    if (!trail) return;
    trail.update(scoreTime, notes, Math.min(1, energy * 3));
    const paths = trail.paths(scoreTime);
    show((last) => (!paths.length && !last.length ? last : paths));
  }, [trail, scoreTime, notes, energy]);
  const groups = useMemo(
    () => (scoreClock || !notes.length ? [notes] : groupTones(notes)),
    [notes, scoreClock],
  );
  const bridge = useMemo(attackBridge, []);
  const opacity = useRef(new Animated.Value(0)).current;
  const leadModel = useMemo(
    () => harmony(groups[0].map((n) => ({ midi: n.midi, brightness: 1 }))),
    [groups],
  );
  const lead = groups[0][leadModel.root];
  const base = useMemo(
    () =>
      lead
        ? chordColor(
            leadModel.key,
            lead.midi,
            brighten(
              paletteFor(lead.midi % 12, Math.floor(lead.midi / 12) - 1, db)[1],
            ),
          )
        : { l: 0.5, c: 0, h: 0 },
    [lead, leadModel.key, db],
  );
  useEffect(() => {
    if (!notes.length) {
      bridge(undefined, 0);
      opacity.setValue(0);
      return;
    }
    let id = 0;
    function tick() {
      const frames = notes.map((n) => envelope(n));
      const light = Math.max(...frames.map((f) => f.brightness));
      opacity.setValue(
        !scoreClock && notes.length === 1 ? bridge(notes[0], light) : light,
      );
      const ended = notes.filter((_, i) => frames[i].finished);
      if (ended.length && !scoreClock) done(ended.map((n) => n.id));
      else id = requestAnimationFrame(tick);
    }
    tick();
    return () => cancelAnimationFrame(id);
  }, [notes, done, opacity, scoreClock]);
  const middle = (flight && phaseAt) || residue.length ? (
    <>
      {residue.length > 0 && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width="100%" height="100%">
            {residue.map((bin, i) => (
              <Path
                key={i}
                d={bin.d}
                stroke={bin.color}
                strokeWidth={1.4}
                strokeLinecap="round"
                strokeOpacity={bin.opacity}
                fill="none"
              />
            ))}
          </Svg>
        </View>
      )}
      {flight && phaseAt && (
        <Ship
          {...flight}
          width={width}
          height={height}
          color={base}
          energy={energy}
          phase={phaseAt}
          time={scoreTime}
        />
      )}
    </>
  ) : null;
  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        resize({ width, height });
      }}
    >
      {width > 0 && height > 0 && (
        <>
          <Ambient
            clock={phaseAt ? () => phaseAt(scoreTime) : undefined}
            width={width}
            height={height}
            base={base}
            note={lead ?? null}
            opacity={opacity}
          />
          {groups.map((group, i) => {
            const w =
              groups.length === 1 ? width : (width / groups.length) * 1.095;
            return (
              <Sheet
                key={i}
                slot={i}
                budget={Math.round(
                  Math.min(
                    scoreClock ? 15000 : 44000,
                    Math.max(6500, (width * height) / 11),
                  ) / groups.length,
                )}
                trail={trail}
                scoreClock={scoreClock}
                phaseAt={phaseAt}
                firstAttack={firstAttack}
                width={w}
                height={height}
                left={((i + 0.5) * width) / groups.length - w / 2}
                notes={group}
                db={db}
                strength={strength}
                visibility={scoreClock ? Math.min(1, energy * 3) : 1}
              >
                {i === 0 && middle}
              </Sheet>
            );
          })}
        </>
      )}
    </View>
  );
}
function Sheet({
  children,
  visibility,
  slot,
  budget,
  firstAttack = 0,
  phaseAt,
  trail,
  scoreClock,
  width,
  height,
  left,
  notes,
  db,
  strength,
}: {
  width: number;
  height: number;
  children: React.ReactNode;
  visibility: number;
  slot: number;
  budget: number;
  firstAttack?: number;
  phaseAt?: (t: number) => number;
  trail?: ReturnType<typeof drift>;
  scoreClock: boolean;
  left: number;
  notes: Played[];
  db: Dictionary;
  strength: number;
}) {
  const count = budget;
  const pool = useMemo(() => strandPool(), [width, height, count, trail]);
  const paint = useMemo(
    () => weave(width, height, count),
    [width, height, count],
  );
  const bridge = useMemo(attackBridge, []);
  const opacity = useRef(new Animated.Value(0)).current;
  const [frame, draw] = useState<{
    paths: string[];
    colors: string[][][];
    hands?: number[];
  }>({
    paths: [],
    colors: [],
  });
  const motion = useRef({
    at: 0,
    phase: 0,
    previous: 0,
    rate: waveRate(strength),
    tightness: 1,
    progress: 0,
    ageFraction: 0,
    density: 0,
    power: strength,
  });
  const tones = useMemo(
    () =>
      Array.from(
        new Map(notes.map((n) => [n.midi + 128 * (n.hand ?? 0), n])).values(),
      ),
    [notes],
  );
  const model = useMemo(
    () => harmony(tones.map((n) => ({ midi: n.midi, brightness: 1 }))),
    [tones],
  );
  const colors = useMemo(
    () =>
      tones.map((n) =>
        paletteFor(n.midi % 12, Math.floor(n.midi / 12) - 1, db).map(
          (c, grain) => {
            const main = chordColor(model.key, n.midi, brighten(c), grain);
            if (model.fifth && n.midi % 12 === 2) {
              main.l *= 0.94;
              main.c *= 1.12;
            }
            const pc = n.midi % 12;
            if (model.minor) {
              main.l *= 0.86;
              main.c *= 1.06;
            }
            if (model.key === '0,4,9' && pc === 9) main.h += 12;
            if (model.key === '0,5,9' && pc === 9) main.h = 254;
            if (model.key === '0,5,9' && pc === 0) {
              main.h = 146;
              main.c = 0.065;
            }
            if (model.key === '1,6,10' && pc === 6) {
              main.l += 0.05;
              main.c *= 1.14;
            }
            if (model.key === '1,4,7' && pc !== 7) {
              main.l *= 0.83;
              main.h += pc === 1 ? 13 : -10;
              main.c *= 1.4;
            }
            if (model.key === '0,2,7' && pc === 0) {
              main.h = 26;
              main.c = 0.055;
            }
            if (model.key === '0,2,7' && pc === 2) {
              main.l += 0.07;
              main.h -= 6;
            }
            if (model.key === '2,7,11' && pc === 2) main.h = 308;
            if (model.key === '2,7,10' && pc !== 7) main.h = 311;
            if (n.hand === 1) {
              // Restore pigment lost to octave darkening, without lifting the fade.
              main.l += Math.max(0, 0.61 - main.l) * 0.48;
              main.c *= 1.25 + 0.6 * Math.max(0, 1 - main.l);
            }
            return swatches(
              articulatedColor(main, grain, n.detached),
              model.key === '0,4,7' ? (pc === 0 ? 0.94 : 0.71) : undefined,
            );
          },
        ),
      ),
    [tones, db, model],
  );
  const accents = useMemo(
    () =>
      tones.flatMap((tone, channel) =>
        (tone.ornaments ?? []).map((note) => ({
          note,
          channel,
          pigment: {
            id: note.midi + 128 * (tone.hand ?? 0),
            hand: tone.hand ?? 0,
            colors: paletteFor(
              note.midi % 12,
              Math.floor(note.midi / 12) - 1,
              db,
            ).map((c) => swatches(brighten(c))),
          },
        })),
      ),
    [tones, db],
  );
  const targets = useMemo(
    () =>
      tones.map((n, i) => ({
        id: n.midi + 128 * (n.hand ?? 0),
        colors: colors[i],
        hand: n.hand ?? 0,
      })),
    [tones, colors],
  );
  const size = Math.min(
    3.4,
    Math.sqrt((width * Math.min(height, width * 0.87)) / count),
  );
  const power = useRef(strength);
  power.current = strength;
  useEffect(() => {
    if (!notes.length) {
      bridge(undefined, 0);
      opacity.setValue(0);
      pool.clear();
      draw({ paths: [], colors: [] });
      return;
    }
    let id = 0;

    let paintedPhase = NaN, paintedTime = NaN;
    const strikes = tones.map((t) =>
      notes.filter((n) => n.midi === t.midi && n.hand === t.hand),
    );
    function tick(now: number) {
      // Keep a ringing pitch visible during the attack of a repeated strike.
      const frames = strikes.map((group) =>
        group
          .map((n) => envelope(n))
          .reduce((a, b) => (a.brightness > b.brightness ? a : b)),
      );
      const light = Math.max(...frames.map((f) => f.brightness));
      const motionState = motion.current;
      if (!scoreClock) {
        const dt = (now - motionState.previous) / 1000;
        motionState.previous = now;
        motionState.phase += dt * motionState.rate;
        motionState.rate +=
          (waveRate(power.current * light) - motionState.rate) *
          (1 - Math.exp(-dt / 0.12));
      }
      const elapsed =
        (phaseAt ? phaseAt(notes[0].clock()) : motionState.phase) + slot * 0.67;
      // Only adjacent B and C produce a restrained contrast pulse.
      const contrast = model.clash
        ? Math.min(...frames.map((f) => f.brightness))
        : 0;
      opacity.setValue(
        (!scoreClock && notes.length === 1 ? bridge(notes[0], light) : light) *
          (1 - contrast * 0.115 * (0.5 + 0.5 * Math.sin(elapsed * 9))),
      );
      // After coasting, freeze even the subpixel easing of the fabric.
      const scoreTime = scoreClock ? notes[0].clock() : NaN;
      const held = paintedPhase === elapsed && paintedTime === scoreTime;
      if (held) motionState.at = now;
      if (!held && now - motion.current.at >= 38 && light > 0) {
        paintedPhase = elapsed;
        paintedTime = scoreTime;
        const { shares } = harmony(
          tones.map((n, i) => ({
            midi: n.midi,
            brightness: frames[i].brightness,
          })),
        );
        const state = motion.current;
        const blend = 1 - Math.exp(-(now - state.at) / (scoreClock ? 260 : 85));
        state.at = now;
        state.density += (Number(model.minor) - state.density) * blend;
        state.power += (power.current - state.power) * blend;
        const powerLevel = scoreClock ? state.power : power.current;
        state.progress +=
          (Math.min(...frames.map((f) => f.progress)) - state.progress) * blend;
        state.tightness +=
          ((tones[model.root].midi % 12 === 7 ? 0.66 : 1) - state.tightness) *
          blend;
        if (!scoreClock) {
          const fraction = Math.min(
            ...notes.map((n) =>
              Math.max(0, (n.clock() - n.onset) / n.duration),
            ),
          );
          state.ageFraction += (fraction - state.ageFraction) * blend;
        }
        const progress = scoreClock ? 0 : state.progress;
        const hands = scoreClock ? tones.map((t) => t.hand ?? 0) : undefined;
        const transfer = pool.frame(
          scoreClock ? notes[0].clock() : now / 1000,
          targets,
          frames.reduce((sum, f) => sum + f.brightness / light, 0),
        );
        const branches = accents
          .map(({ note, channel, pigment }) => {
            const { amount, distance } = branchAt(note, notes[0].clock());
            return { channel, pigment, amount, distance };
          })
          .filter((b) => b.amount > 0);
        const paths = paint({
          branches: branches.map(({ pigment, ...branch }) => ({
            ...branch,
            bin: transfer.pigments.push(pigment) - 1,
          })),
          transfer,
          time: elapsed,
          entrance: scoreClock
            ? entranceOffset(notes[0].clock() - firstAttack)
            : 0,
          strength: powerLevel,
          progress,
          shape: scoreClock
            ? powerLevel
            : studioShape(powerLevel, progress, state.ageFraction),
          tightness: state.tightness,
          shares: shares.map((weight, i) =>
            articulatedShare(
              model.key,
              tones[i].midi % 12,
              weight,
              tones[i].detached,
            ),
          ),
          hands,
          dense: state.density,
          toneIds: targets.map((t) => t.id),
          capture: trail?.capture(
            tones.map((t) => t.id),
            colors,
          ),
          region:
            model.key === '2,7,11'
              ? 'upper'
              : model.key === '0,4,9'
                ? 'corners'
                : model.key === '2,7,10'
                  ? 'center'
                  : undefined,
          pitches: tones.map((t) => t.midi % 12),
        });
        draw({
          paths,
          colors: transfer.pigments.map((t) => t.colors),
          hands: hands && transfer.pigments.map((t) => t.hand),
        });
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [
    paint,
    pool,
    notes,
    tones,
    model,
    opacity,
    colors,
    targets,
    accents,
    slot,
    scoreClock,
    trail,
    firstAttack,
    phaseAt,
  ]);
  const layer = (front: boolean) => (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: visibility }]}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width,
          height,
          left,
          opacity,
          mixBlendMode: 'screen',
        }}
      >
        <Svg width="100%" height="100%">
          <G>
            {frame.paths.map((d, i) => {
              // The largest stipples are a fixed random sixth of the fabric.
              // Draw them once, in front, so they stay on their original paths.
              if ((!!children && i % 3 === 2) !== front) return null;
              const shade = Math.floor((i % 108) / 3),
                tone = Math.floor(i / 108),
                palette = frame.colors[tone],
                bass = frame.hands?.[tone] === 1;
              return d && palette ? (
                <Path
                  key={i}
                  d={d}
                  fill="none"
                  stroke={palette[i % 3][shade]}
                  strokeOpacity={Math.min(1, (shade / 9) ** 1.7)}
                  strokeWidth={size * (0.32 + 0.11 * (i % 3)) * (bass ? 1.16 : 1)}
                  strokeLinecap="round"
                />
              ) : null;
            })}
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
  return (
    <>
      {layer(false)}
      {children}
      {children && layer(true)}
    </>
  );
}
