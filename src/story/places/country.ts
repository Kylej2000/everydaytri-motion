import {BoxGeometry, ConeGeometry, Group, IcosahedronGeometry, type BufferGeometry} from 'three';
import {group, land, many, roll, tuft} from '../form/kit';
import {egg, sculpt} from '../form/sculpt';
import type {V} from '../form/v';
import {ink, type Paint} from '../stage/paint';

/** Open country. Colours are chosen by each shot, so the same land can be dawn in March or an August evening. */
export type Country = {
  readonly near: Paint;
  readonly far: readonly Paint[];
  readonly grass: Paint;
  readonly leaf: Paint;
  readonly bark: Paint;
};

export const SPRING: Country = {
  near: {color: '#7F8A52', with: '#9A9759', patch: [2.2, 1, 1.4], chalk: 0.7, rim: 0.12},
  far: [{color: '#7D8C5C', with: '#959A63', patch: [9, 4, 6], chalk: 0.6, rim: 0.3}, {color: '#6D8568', with: '#7F9170', patch: [16, 6, 12], chalk: 0.6, rim: 0.3}, {color: '#6A8580', with: '#789089', patch: [30, 10, 20], chalk: 0.5, rim: 0.2}],
  grass: {color: '#8E9A55', with: '#B3A965', patch: [1.4, 1, 1.4], chalk: 0.5, bothSides: true, thin: 0.5, sway: 0.05, rim: 0.5},
  leaf: {color: '#62774A', with: '#7F8A4E', patch: [0.7, 0.6, 0.7], chalk: 0.9, thin: 0.3},
  bark: {color: '#4E4038', with: '#3B312C', chalk: 0.7},
};
export const SUMMER: Country = {
  near: {color: '#A59A5C', with: '#C2AD69', patch: [2.2, 1, 1.4], chalk: 0.7, rim: 0.12},
  far: [{color: '#8F9459', with: '#B3A766', patch: [9, 4, 6], chalk: 0.6, rim: 0.3}, {color: '#7F8C66', with: '#96976C', patch: [16, 6, 12], chalk: 0.6, rim: 0.3}, {color: '#7D8C84', with: '#8E9890', patch: [30, 10, 20], chalk: 0.5, rim: 0.2}],
  grass: {color: '#B8A45E', with: '#D2BC7A', patch: [1.4, 1, 1.4], chalk: 0.5, bothSides: true, thin: 0.6, sway: 0.06, rim: 0.5},
  leaf: {color: '#5D7046', with: '#7D824A', patch: [0.7, 0.6, 0.7], chalk: 0.9, thin: 0.3},
  bark: {color: '#54443A', with: '#3F342E', chalk: 0.7},
};

/** A round-headed tree about 6 m tall: a few masses of leaves, the way a painter blocks them in */
export const crown = (seed: number): BufferGeometry => {
  const s = (k: number) => Math.sin(seed * 12.9 + k * 78.2) * 0.5 + 0.5;
  const puffs = Array.from({length: 11}, (_, i) => {
    const a = i * 2.4 + s(i);
    const r = i < 7 ? 1.25 : 0.55;
    const c: V = [Math.cos(a) * r, 3.1 + (i < 7 ? s(i + 9) * 0.9 : 1.5 + s(i) * 0.5), Math.sin(a) * r];
    const size = 0.85 + s(i + 20) * 0.45;
    return egg(c, [[1, 0, 0], size], [[0, 1, 0], size * 0.82], [[0, 0, 1], size], 0.25);
  });
  return sculpt(puffs, 0.16);
};

const trunk = new ConeGeometry(0.2, 4, 8).translate(0, 1.8, 0);

export const trees = (c: Country, spots: readonly (readonly [x: number, y: number, z: number, size: number])[]): Group =>
  group(
    ...[0, 1, 2].map((k) => many(crown(k + 1), c.leaf, spots.length, (i, luck) => (i % 3 === k ? {at: [spots[i]![0], spots[i]![1], spots[i]![2]], turn: luck('turn') * 360, size: [spots[i]![3], spots[i]![3] * (0.9 + luck('tall') * 0.25), spots[i]![3]], tint: ink('#FFFFFF').multiplyScalar(0.85 + luck('tint') * 0.3)} : null))),
    many(trunk, c.bark, spots.length, (i) => ({at: [spots[i]![0], spots[i]![1], spots[i]![2]], size: [spots[i]![3], spots[i]![3], spots[i]![3]]})),
  );

/** A hedge: low rounded masses along a line */
export const hedge = (c: Country, from: V, to: V, height: number, y: (x: number, z: number) => number, seed = 0): Group => {
  const n = Math.ceil(Math.hypot(to[0] - from[0], to[2] - from[2]) / (height * 0.5));
  return group(many(new IcosahedronGeometry(1, 2), c.leaf, n, (i, luck) => {
    const t = (i + luck(`h${seed}`) * 0.7) / n;
    const [x, z] = [from[0] + (to[0] - from[0]) * t, from[2] + (to[2] - from[2]) * t];
    const k = height * (0.5 + luck(`s${seed}`) * 0.28);
    return {at: [x, y(x, z) + k * 0.55, z + (luck('z') - 0.5) * height * 0.3], size: [k * 1.05, k, k * 0.9], turn: luck('t') * 90, tint: ink('#FFFFFF').multiplyScalar(0.8 + luck('c') * 0.35)};
  }));
};

/** Grass thick near the camera and thinning with distance. `keep` says where it may grow. */
export const meadow = (c: Country, n: number, area: readonly [x0: number, x1: number, z0: number, z1: number], tall: number, y: (x: number, z: number) => number, keep: (x: number, z: number) => boolean, seed = 0) =>
  many(tuft(6), c.grass, n, (_, luck) => {
    const [x, z] = [area[0] + luck(`gx${seed}`) * (area[1] - area[0]), area[2] + luck(`gz${seed}`) * (area[3] - area[2])];
    if (!keep(x, z)) return null;
    const k = tall * (0.55 + luck(`gs${seed}`) * 0.75);
    return {at: [x, y(x, z) - 0.02, z], turn: luck(`gt${seed}`) * 360, size: [k * 1.1, k, k * 1.1], tint: ink('#FFFFFF').multiplyScalar(0.8 + luck(`gc${seed}`) * 0.4)};
  }, false);

/** Ridges one behind another along -x, each fainter than the last. Distances in metres. */
export const ridges = (c: Country, at: readonly number[], rise: readonly number[], wide = 420, seed = 0): Group =>
  group(...at.map((x, i) => land(60, wide + i * 260, 6, 90, [-x, -2, 0], (px, pz) => Math.cos(((px + x) / 30) * 1.5) * rise[i]! * (0.72 + roll(pz, i * 90, 46 + i * 26, seed + i * 1.7) * 0.5), c.far[Math.min(i + 1, c.far.length - 1)]!)));

/** Post and rail fence along x */
export const fence = (x0: number, x1: number, z: number, y: (x: number, z: number) => number, p: Paint): Group => {
  const n = Math.floor((x1 - x0) / 2);
  return group(
    many(new BoxGeometry(0.1, 1.15, 0.08).translate(0, 0.5, 0), p, n + 1, (i, luck) => ({at: [x0 + i * 2, y(x0 + i * 2, z), z], tilt: (luck('f') - 0.5) * 4})),
    ...[0.45, 0.85].map((h) => many(new BoxGeometry(2.04, 0.09, 0.035), p, n, (i) => {
      const [a, b] = [y(x0 + i * 2, z), y(x0 + i * 2 + 2, z)];
      return {at: [x0 + i * 2 + 1, (a + b) / 2 + h, z + 0.05], tilt: (Math.atan2(b - a, 2) * 180) / Math.PI};
    })),
  );
};
