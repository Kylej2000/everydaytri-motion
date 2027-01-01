import {random} from 'remotion';
import {color} from '../../brand/tokens';
import {clamp, lerp, mod} from '../../motion/vec';
import type {Lens} from '../stage/lens';
import {blend, cloud, put, rgb, type Cloud, type Rgb} from './cloud';

/**
 * Training as ground. Each run leaves one thin layer, layers are never quite
 * the same, and together they lift the surface. It is a picture of an idea,
 * not a measurement, so always show it with "Illustrative model".
 */
export type StrataOptions = {
  readonly n: number;
  readonly runs: number;
  /** Which runs were harder. Drawn in coral. */
  readonly hard: readonly number[];
  /** Metres */
  readonly width?: number;
  readonly depth?: number;
  readonly thickness?: number;
};
const TEALS = [color.tealDeep, color.teal, color.suit, color.tealLight].map(rgb);
const [CORAL, CORAL_DARK, CHALK] = [rgb(color.coral), rgb(color.coralDeep), rgb(color.chalk)];

export const makeStrata = ({n, runs, hard, width = 1.42, depth = 0.62, thickness = 0.026}: StrataOptions) => {
  const tops: number[] = [];
  let y = 0;
  for (let j = 0; j < runs; j++) tops.push((y += thickness * (0.65 + 0.8 * random(`layer${j}`))));
  const surface = (j: number, x: number, z: number) => (j < 0 ? 0 : tops[j]! + (Math.min(1, (j + 1) / 6) * thickness * 0.9) * (Math.sin(x * 4.1 + j * 0.55) * 0.6 + Math.sin(x * 9.3 - j * 0.9 + z * 3) * 0.4));
  const run = (i: number) => i % runs;
  const r = (k: string) => Float32Array.from({length: n}, (_, i) => random(`${k}${i}`));
  const [a, b, c, luck] = [r('sa'), r('sb'), r('sc'), r('sl')];
  const height = tops[runs - 1]!;
  /** A place on the finished top, for the grains that will stand up as a runner */
  const onTop = (i: number): readonly [number, number, number] => {
    const [x, z] = [(random(`tx${i}`) - 0.5) * width * 0.9, (random(`tz${i}`) - 0.5) * depth * 0.9];
    return [x, surface(runs - 1, x, z), z];
  };
  return {
    n,
    runs,
    height,
    width,
    depth,
    run,
    luck,
    onTop,
    isHard: (j: number) => hard.includes(j),
    /** Middle of a layer at the near right corner, where a label can point */
    corner: (j: number): readonly [number, number, number] => [width / 2, (surface(j, width / 2, depth / 2) + surface(j - 1, width / 2, depth / 2)) / 2, depth / 2],
    /** `glow` lifts one kind of run above the other: -1 easy, 1 hard. `flow` slides the newest layers back, in metres, under a runner's feet. `built` is how many layers lie there. */
    draw: (lens: Lens, {glow = 0, flow = 0, built = runs, opacity = 1}: {readonly glow?: number; readonly flow?: number; readonly built?: number; readonly opacity?: number} = {}, into: Cloud = cloud(n)): Cloud => {
      for (let i = 0; i < n; i++) {
        const j = run(i);
        const [u, v, k, l] = [a[i]!, b[i]!, c[i]!, luck[i]!];
        let [x, z] = [(u - 0.5) * width, depth / 2];
        let up = v;
        let light = 0.74 + 0.36 * v;
        const face = k < 0.56 ? 0 : k < 0.74 ? 1 : 2;
        if (face === 1) {
          [x, z] = [width / 2, (u - 0.5) * depth];
          light *= 0.55;
        } else if (face === 2) {
          z = (v - 0.5) * depth;
          up = 1;
          // The top of a layer is seen only until the next one covers it
          light = clamp(j + 2 - built, 0.0, 1) * 0.95;
        }
        if (flow && j >= runs - 3 && face !== 1) x = mod(x - flow + width / 2, width) - width / 2;
        const low = surface(j - 1, x, z);
        const h = lerp(low, surface(j, x, z), 0.12 + 0.8 * up);
        const [px, py, , s] = lens.see(x, h, z);
        const tough = hard.includes(j);
        const base: Rgb = tough ? blend(CORAL_DARK, CORAL, 0.35 + 0.65 * v) : TEALS[j % TEALS.length]!;
        const lit = blend(base, CHALK, (face === 2 ? 0.35 : 0.08) * l + (l > 0.97 ? 0.5 : 0));
        const mine = tough ? glow : -glow;
        const edge = face === 2 ? 1 : clamp((0.5 - Math.abs(x / width)) * 30, 0.35, 1);
        put(into, i, px, py, s * 0.0078 * (0.7 + 0.6 * l), opacity * clamp(light * edge * (1 + 0.5 * Math.max(0, mine)) * (1 - 0.62 * Math.max(0, -mine)), 0, 1), lit);
      }
      return into;
    },
  };
};
export type Strata = ReturnType<typeof makeStrata>;
