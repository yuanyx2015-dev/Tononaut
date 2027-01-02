import { travel, coverage, strandDrift } from './motion';
import { strandCount, type Transfer } from './strands';
import {
  softFold,
  crossingPhase,
  broadFold,
  fabricLimit,
  foldAmount,
  strandPhase,
} from './folds';
import { hex } from './colorMath';
import type { OKLCH } from '../types/synesthesia';

export type Frame = {
  time: number;
  entrance?: number;
  strength: number;
  progress: number;
  shape: number;
  shares?: number[];
  hands?: number[];
  transfer: Transfer;
  branches?: {
    channel: number;
    amount: number;
    distance: number;
    bin: number;
  }[];
  dense?: number;
  toneIds: number[];
  capture?: import('./drift').Fleck;
  pitches?: number[];
  region?: 'upper' | 'corners' | 'center';
  tightness: number;
};
export function swatches(base: OKLCH, maxLightness = 0.95) {
  return Array.from({ length: 36 }, (_, i) => {
    // Fade the outer dabs by coverage instead of painting a near-black rim.
    const k = Math.max((i + 1) / 29, 0.29);
    const l = Math.min(maxLightness, Math.max(0.17, base.l * k));
    return hex({
      l,
      c: base.c * Math.pow(k, 0.84),
      h: base.h + 4 * Math.sin(i * 13),
    });
  });
}
// Fixed lateral positions. A changing displacement passes through the grains.
export function weave(width: number, height: number, count: number) {
  let seed = 876;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const aspect = width / height;
  const span = Math.min(height, width * 0.87);
  const cols = Math.ceil(Math.sqrt((count * width) / span));
  const rows = Math.ceil(count / cols);
  const spacing = Math.sqrt((width * span) / count);
  // Keep the offsets stable across frames, with single dots and irregular clusters.
  const stipples = Array.from({ length: 256 }, (_, i) => {
    const count = 1 + (i % 5);
    let path = 'h.1',
      x = 0,
      y = 0;
    for (let j = 1; j < count; j++) {
      const a = random() * Math.PI * 2,
        r = spacing * (0.23 + 0.82 * random());
      const u = Math.cos(a) * r,
        v = Math.sin(a) * r;
      path += 'm' + (u - x - 0.1).toFixed(1) + ' ' + (v - y).toFixed(1) + 'h.1';
      x = u;
      y = v;
    }
    return path;
  });
  const cache = new Map<number, Float32Array>();
  const grains = Array.from({ length: cols }, (_, i) => {
    const x = (i + 0.5) / cols;
    const edge = Math.max(0, 1 - Math.pow(2 * x - 1, 4));
    const bead = (x - 0.5) * Math.max(6, Math.round((width / span) * 8));
    const dx = bead - Math.round(bead);
    return {
      x,
      edge,
      dx,
      points: Array.from({ length: rows }, (_, j) => {
        const z = ((j + random()) / rows - 0.5) * 2;
        const lane =
          ((Math.floor(((z + 1) * strandCount) / 2) + 0.5) * 2) / strandCount -
          1;
        return {
          ribbon: Math.max(0, 1 - ((Math.abs(lane) - 0.29) / 0.17) ** 2) ** 2,
          fork: Math.sin(lane * 23) * Math.cos(lane * 5) ** 2,
          bias: Math.sin(lane * 11),
          x: ((i + random()) * width) / cols,
          z,
          offset: strandPhase(z),
          choice: random(),
          index: i * rows + j,
          seed: Math.imul(i * rows + j + 1, 0x9e3779b1) >>> 0,
          seam: Math.sin(i * 127.1 + j * 311.7) * 0.135,
          fall: Math.exp(-3.6 * z * z),
          glow: 0.63 + random() * 0.5 + (random() < 0.06 ? 0.22 : 0),
          size: [0, 1, 1, 1, 1, 2][Math.floor(random() * 6)],
          pearl: Math.exp(-8 * dx * dx - 4 * z * z),
        };
      }),
    };
  });
  return ({
    time,
    entrance = 0,
    strength,
    progress,
    shape,
    shares = [1],
    hands,
    transfer,
    branches,
    dense = 0,
    toneIds,
    capture,
    pitches,
    region,
    tightness,
  }: Frame) => {
    const level = shape;
    const wide = foldAmount(level);
    const light = 0.94 * (0.73 + 0.42 * strength);
    const beads = Math.max(0, 1 - level / 0.24) ** 2;
    // Studio keeps a traveling centerline even at the zero slider position.
    const quiet = hands ? 0 : Math.max(0, 1 - strength / 0.18);
    const drive = 1 + Math.pow(level, 3) * 2.45;
    const amplitude = tightness * (0.038 + 0.132 * level) * (1 - beads * 0.9);

    // Each side uses its own distribution. Jitter across the fold interleaves
    // the two pigments without averaging them or drawing two waves.
    // Weighted rendezvous selection keeps other dots in place when one
    // pitch leaves. Cache the per-pitch random costs over successive frames.
    const sides = (hands ? [0, 1] : [0]).map((hand) =>
      shares.flatMap((w, i) => {
        if ((hands?.[i] ?? 0) !== hand || w <= 0) return [];
        const id = toneIds[i];
        let costs = cache.get(id);
        if (!costs) {
          if (cache.size >= 48) cache.delete(cache.keys().next().value!);
          costs = new Float32Array(rows * cols);
          for (let k = 0; k < costs.length; k++) {
            let h =
              Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(id + 1, 0x85ebca6b);
            h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
            h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
            costs[k] = -Math.log((((h ^ (h >>> 16)) >>> 0) + 1) / 4294967297);
          }
          cache.set(id, costs);
        }
        return [{ i, costs, weight: 1 / w }];
      }),
    );
    const paths = Array<string>(108 * shares.length).fill('');
    if (progress >= 1) return paths;
    // Give taller canvases a longer diagonal, anchored at the center.
    const scale = 1 - wide * Math.max(0, Math.min(0.33, (2.7 - aspect) * 0.21));
    // Score time decreases in forward flight. Re-evaluate the fold at
    // each moving column so the cloth can roll as the dots travel.
    for (const grain of grains) {
      const { points } = grain;
      const x = hands ? travel(grain.x, time * 0.145) : grain.x;
      const dx = (x - grain.x) * width;
      const edge = hands ? Math.max(0, 1 - (2 * x - 1) ** 4) : grain.edge;
      const phase =
        (0.5 + (x - 0.5) * scale) * (9 + Math.min(2, aspect) * 2.4) -
        time * 2.04;
      const flutter =
        (strength >= 14 / 15 ? 1 - level : progress) *
        (0.13 * Math.sin(phase * 2.6 - time * 2.8) +
          0.075 * Math.cos(phase * 4.3 + time));
      const angle =
        phase +
        (1 - 0.7 * wide) *
          (0.34 * Math.sin(phase * 0.63 + time * 0.37) + flutter);
      const breath =
        0.34 * Math.sin(phase * 0.46 + time * 0.63) +
        0.17 * Math.sin(phase * 0.91 - time * 0.39);
      const crest =
        (amplitude * Math.tanh(drive * Math.sin(angle))) / Math.tanh(drive);
      // Phase offsets spread the turn across the cloth. Keep the grains
      // together within a column as the loud fold passes through them.
      const wideHeight = tightness * (0.17 + 0.042 * level);

      const thread =
        quiet *
        tightness *
        (0.041 * Math.sin(phase * 1.55) + 0.006 * Math.sin(phase * 3.1 + 0.7));
      const gleam = quiet
        ? 0.69 + 0.82 * (0.5 + 0.5 * Math.cos(phase * 3.1 - 1.2)) ** 5
        : 1;
      const slope = Math.cos(angle) / Math.cosh(drive * Math.sin(angle)) ** 2;
      const shear =
        -Math.min(span * 0.145, width * 0.075) *
        level ** 3 *
        slope *
        (1 - wide);
      const bend =
        (0.17 - 0.105 * level ** 3) *
        Math.cos(phase * 0.77 - time * 0.35) *
        (1 - beads);
      const fold = 0.09 * Math.sin(phase * 1.42 + 0.7) * (1 - beads);

      // Every lane exists even for a solo. Only its separation changes.
      const fork = (0.006 + 0.055 * transfer.spread) * (1 - beads);
      const opening = Math.sin(phase * 0.71 - time * 0.13);
      for (const p of points) {
        const z = p.z;
        const drift = strandDrift(time, z, p.seed / 4294967296);
        const flow = edge * drift * (hands ? 1 : 0.42) * (1 - 0.8 * beads);
        const px = p.x + dx + shear * z + width * flow;
        const crossing = crossingPhase(angle, time, z);
        const offset = p.offset + crossing;
        const ridgeHeight = amplitude * softFold(angle, offset, z, breath);
        const mid =
          (ridgeHeight * 0.86 + crest * 0.14) * (1 - z * z) +
          z * (0.42 + bend * (hands ? 0.6 : 1)) +
          fold * z * z;
        const silk =
          Math.sin(
            (13 + 5 * dense) * z + angle * 0.78 + crossing + Math.sin(5 * z - phase),
          ) *
            0.052 +
          Math.sin((31 + 9 * dense) * z - phase) * 0.012;
        const texture = silk * (hands ? 0.74 : 1);
        const ordinary = (mid + texture * (1 - beads)) * (1 - 0.78 * beads);
        let displacement =
          ordinary + quiet * (0.034 * z + 0.11 * silk - ordinary) + thread;
        if (wide > 0) {
          // Each fold can climb, level off or descend independently.
          const ridge = broadFold(
            angle + offset + 0.24 * Math.sin(phase * 0.58 + z * 5),
          );
          const full = fabricLimit(
            wideHeight * ridge +
              z * (0.49 + 0.035 * Math.cos(phase)) +
              0.63 * texture,
          );
          displacement += wide * (full - ordinary);
        }
        displacement +=
          fork *
          p.fork *
          (opening + 0.55 * p.bias) *
          (1 - 4 * displacement ** 2);
        let y = height / 2 + span * displacement;
        const side = z + p.seam > 0 ? 1 : 0;
        const energy =
          (hands && side === 1 ? 1.13 : 1) *
          ((1 - beads) * p.fall ** (1 - 0.32 * wide) +
            beads * ((1 - quiet) * p.pearl + quiet * p.fall * gleam)) *
          coverage(x + flow, z, entrance) *
          p.glow *
          edge *
          light;
        const shade = Math.min(35, Math.floor(32 * energy));
        if (shade < 2) continue;
        let channel = 0;
        {
          const preferred = hands ? side : 0;
          const candidates = sides[preferred].length
            ? sides[preferred]
            : sides[1 - preferred];
          if (!candidates?.length) continue;
          let best = Infinity;
          for (const candidate of candidates) {
            const cost = candidate.costs[p.index] * candidate.weight;
            if (cost < best) {
              best = cost;
              channel = candidate.i;
            }
          }
          if (
            capture &&
            p.seed < 0x10000000 &&
            capture(
              channel,
              px,
              y,
              p.seed / 0x10000000,
              shade,
              p.size,
            )
          )
            continue;
        }
        // Use screen coordinates so the accents remain in place as folds pass.
        if (!hands && region && pitches) {
          const v = (y - height / 2) / span;
          const target = region === 'upper' ? 2 : region === 'corners' ? 4 : 10;
          const spot =
            region === 'upper'
              ? Math.max(0, Math.min(1, 0.28 - v * 3)) * (0.3 + x)
              : region === 'center'
                ? Math.exp(-32 * v * v)
                : Math.exp(-22 * ((x - 0.76) ** 2 + (v + 0.18) ** 2)) +
                  Math.exp(-22 * ((x - 0.24) ** 2 + (v - 0.18) ** 2));
          const accent = pitches.indexOf(target);
          const base = pitches.indexOf(region === 'corners' ? 9 : 7);
          if (pitches[channel] === target) channel = base;
          if (
            accent >= 0 &&
            base >= 0 &&
            p.choice < shares[accent] * spot * 2.4
          )
            channel = accent;
        }
        channel = transfer.take(p.index, p.seed / 4294967296, channel);
        if (branches?.length && p.ribbon > 0) {
          // A stable band of the original lanes bends outwards. Reassign
          // the dots in place so the main line never loses the whole sheet.
          let shift = 0,
            peak = 0,
            accent = channel;
          for (const branch of branches) {
            if (channel !== branch.channel) continue;
            shift = Math.max(shift, branch.distance);
            if (branch.amount > peak) {
              peak = branch.amount;
              accent = branch.bin;
            }
          }
          const outward = z < 0 ? -1 : 1;
          const room = Math.max(0, 0.49 - outward * displacement);
          y +=
            outward *
            span *
            Math.min(room, shift * p.ribbon * (0.85 + 0.15 * opening));
          if (p.choice < peak * p.ribbon) channel = accent;
        }
        const bin = channel * 108 + shade * 3 + p.size;
        paths[bin] =
          (paths[bin] ?? '') +
          'M' +
          px.toFixed(1) +
          ' ' +
          y.toFixed(1) +
          stipples[p.seed >>> 24];
      }
    }
    return paths;
  };
}
