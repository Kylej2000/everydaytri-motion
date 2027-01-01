import {random} from 'remotion';
import {color} from '../../brand/tokens';
import {ARM, LEG} from '../../motion/skin';
import {DEG, clamp, lerp} from '../../motion/vec';
import {bone, form, type Rows} from '../../space/figure';
import type {Loft, Section} from '../../space/loft';
import {RUNNER, type RunnerPose} from '../../space/runnerPose';
import {add3, mul3, sub3, unit3, v3, type Vec3} from '../../space/space';
import {softness, type Lens, type Place} from '../stage/lens';
import {blend, cloud, put, rgb, smooth, type Cloud, type Rgb} from './cloud';

/**
 * A person made of grains. Every grain has a fixed seat on the skin, so it
 * bends and turns with the body, and is lit like a solid surface: bright where
 * it faces the lamp, coral along the edge behind. There is no outline, no
 * clothing and no wireframe; light alone draws the figure.
 */
const TRUNK: Rows = [[-104, 62, 82, 120], [-60, 90, 106, 150], [0, 98, 110, 158], [60, 92, 98, 146], [120, 86, 90, 136], [180, 90, 90, 140], [250, 102, 102, 154], [330, 103, 110, 168], [405, 90, 102, 172], [448, 74, 86, 156], [482, 58, 68, 106], [506, 34, 40, 50]];
const SKULL: Rows = [[-112, 58, 8, 18], [-98, 84, 20, 36], [-74, 92, 40, 50], [-50, 90, 68, 60], [-30, 99, 82, 66], [-8, 97, 92, 72], [14, 90, 98, 76], [50, 90, 102, 77], [88, 72, 88, 64], [112, 44, 58, 42], [124, 12, 16, 12]];
/** Shoulder to shoulder in one piece: share of the way, then front, back and height */
const YOKE = [[-0.17, 12, 12, 12], [-0.1, 40, 40, 44], [0, 57, 57, 60], [0.12, 62, 62, 58], [0.3, 66, 74, 52], [0.5, 62, 76, 50], [0.7, 66, 74, 52], [0.88, 62, 62, 58], [1, 57, 57, 60], [1.1, 40, 40, 44], [1.17, 12, 12, 12]] as const;
const FOOT: Rows = [[-58, 6, 34, 16], [-44, 38, 70, 31], [0, 40, 71, 36], [56, 8, 71, 39], [112, -20, 69, 42], [156, -38, 67, 34], [178, -50, 61, 14]];

const surfaces = (pose: RunnerPose): readonly Loft[] => {
  const {belly, right} = pose.frame(0.55);
  const {ear, crown, face, right: side} = pose.head;
  const limbs = ([0, 1] as const).flatMap((i): Loft[] => {
    const [leg, arm] = [pose.legs[i], pose.arms[i]];
    const inner = mul3(arm.bow, -1);
    const ahead = v3(Math.cos(leg.pitch * DEG) * leg.heading.x, Math.sin(leg.pitch * DEG), Math.cos(leg.pitch * DEG) * leg.heading.z);
    const up = unit3(v3(Math.sin(leg.pitch * DEG), -Math.cos(leg.pitch * DEG), 0));
    const hand = unit3(sub3(arm.wrist, arm.elbow));
    const fist = bone(arm.elbow, arm.wrist, inner, ARM, 1, 1.06);
    const last = fist[fist.length - 1]!;
    const knuckles = [[22, 27, 20], [50, 38, 24], [80, 36, 23], [102, 14, 10]].map(([x, d, w]): Section => ({...last, c: add3(arm.wrist, mul3(hand, x!)), f: d!, b: d!, w: w!}));
    return [
      bone(leg.hip, leg.knee, leg.front, LEG, 0, 1.06),
      bone(leg.knee, leg.ankle, leg.front, LEG, 1, 1.06),
      form(leg.ankle, unit3(ahead), up, v3(0, 0, 1), FOOT, 2),
      bone(arm.shoulder, arm.elbow, inner, ARM, 0, 1.12),
      [...fist, ...knuckles],
    ];
  });
  const [a, b] = [pose.arms[0].shoulder, pose.arms[1].shoulder];
  const yoke = YOKE.map(([t, f, k, w]): Section => ({c: add3(add3(a, mul3(sub3(b, a), t)), mul3(pose.axis, 22 * Math.sin(Math.PI * clamp(t, 0, 1)) - 6)), front: belly, side: pose.axis, f, b: k, w}));
  // The neck joins the trunk to the skull wherever the head has turned
  const [low, high] = [add3(pose.hips, mul3(pose.axis, 470)), add3(add3(ear, mul3(crown, -38)), mul3(face, -6))];
  const neck = [[0, 62, 74, 74], [0.25, 52, 62, 60], [0.5, 47, 55, 53], [0.75, 48, 54, 52], [1, 50, 56, 52]].map(([t, f, k, w]): Section => ({c: add3(low, mul3(sub3(high, low), t!)), front: belly, side: right, f: f!, b: k!, w: w!}));
  return [form(pose.hips, pose.axis, belly, right, TRUNK, 2), form(ear, crown, face, side, SKULL, 2), yoke, neck, ...limbs];
};
/** Length and average girth of each part in millimetres, for an even spread of grains */
const SIZE: readonly (readonly [number, number])[] = [[600, 720], [236, 500], [460, 370], [150, 360], ...[0, 1].flatMap(() => [[430, 400], [430, 270], [236, 230], [290, 250], [350, 190]] as const)];

type Seats = {readonly part: Uint8Array; readonly t: Float32Array; readonly turn: Float32Array; readonly luck: Float32Array};
/** Each new grain takes the emptiest of a few random places, so there are no clumps, rows or seams */
const seatsFor = (n: number): Seats => {
  const total = SIZE.reduce((sum, [l, g]) => sum + l * g, 0);
  const list: {part: number; t: number; turn: number}[] = [];
  SIZE.forEach(([l, g], part) => {
    const count = part === SIZE.length - 1 ? n - list.length : Math.round(((l * g) / total) * n);
    const reach = Math.sqrt((l * g) / count);
    const [cols, rows] = [Math.max(1, Math.floor(g / reach)), Math.max(1, Math.floor(l / reach))];
    const bins = new Map<number, [number, number][]>();
    for (let i = 0; i < count; i++) {
      let [bt, ba, room] = [0, 0, -1];
      for (let k = 0; k < 6; k++) {
        const [t, a] = [random(`ft${part}-${i}-${k}`), random(`fa${part}-${i}-${k}`)];
        const [cx, cy] = [Math.floor(a * cols), Math.floor(t * rows)];
        let near = 9;
        for (let u = -1; u <= 1; u++)
          for (let w = -1; w <= 1; w++)
            for (const [ot, oa] of bins.get(((cx + u + cols) % cols) + (cy + w) * 1000) ?? []) {
              const da = Math.abs(oa - a);
              near = Math.min(near, Math.hypot(((ot - t) * l) / reach, (Math.min(da, 1 - da) * g) / reach));
            }
        if (near > room) [bt, ba, room] = [t, a, near];
      }
      const bin = Math.floor(ba * cols) + Math.floor(bt * rows) * 1000;
      bins.set(bin, [...(bins.get(bin) ?? []), [bt, ba]]);
      list.push({part, t: bt, turn: ba * 360});
    }
  });
  // Shuffled, so any share of the grains is still a whole person
  const order = list.map((s, i) => [random(`order${i}`), s] as const).sort((a, b) => a[0] - b[0]);
  return {
    part: Uint8Array.from(order, ([, s]) => s.part),
    t: Float32Array.from(order, ([, s]) => s.t),
    turn: Float32Array.from(order, ([, s]) => s.turn),
    luck: Float32Array.from(order, (_, i) => random(`luck${i}`)),
  };
};

export type Skin = {readonly n: number; /** Metres, y up, three numbers a grain */ readonly at: Float32Array; readonly normal: Float32Array};
export type Look = {
  /** 0 is easy and teal, 1 is hard and coral */
  readonly heat: number;
  readonly opacity?: number;
  /** Grain size in millimetres */
  readonly grain?: number;
  /** Only grains i where i % step === offset belong to this figure */
  readonly step?: number;
  readonly offset?: number;
  /** A round window that opens in the skin towards the camera: centre and radius in metres */
  readonly window?: {readonly at: Place; readonly radius: number};
  readonly focus?: number;
  readonly aperture?: number;
  /** 0-1: how many grains stream away behind, and how wildly */
  readonly shed?: number;
  readonly seconds?: number;
  /** Where the figure stands, in metres */
  readonly stand?: Place;
};

const TEAL = {dark: rgb(color.tealDeep), mid: rgb(color.teal), light: rgb(color.chalk), edge: rgb(color.coral)};
const CORAL = {dark: rgb(color.coralDeep), mid: rgb(color.coral), light: rgb('#FFA383'), edge: rgb(color.coralLight)};
const KEY = [0.52, 0.62, 0.59] as const;
const CELL = 9;

export const makeFigure = (n: number) => {
  const seats = seatsFor(n);
  const skinAt = (pose: RunnerPose): Skin => {
    const parts = surfaces(pose);
    const [at, normal] = [new Float32Array(n * 3), new Float32Array(n * 3)];
    for (let i = 0; i < n; i++) {
      const loft = parts[seats.part[i]!]!;
      const u = seats.t[i]! * (loft.length - 1);
      const j = Math.min(loft.length - 2, Math.floor(u));
      const [p, q, k] = [loft[j]!, loft[j + 1]!, u - j];
      const [c, s] = [Math.cos(seats.turn[i]! * DEG), Math.sin(seats.turn[i]! * DEG)];
      const reach = lerp(c >= 0 ? p.f : p.b, c >= 0 ? q.f : q.b, k);
      const w = lerp(p.w, q.w, k);
      const len = Math.hypot(reach * c, w * s) || 1;
      const [a, b] = [(reach * Math.abs(reach) * c) / len, (w * w * s) / len];
      const mixed = (g: (x: Section) => Vec3, axis: 'x' | 'y' | 'z') => g(p)[axis] + (g(q)[axis] - g(p)[axis]) * k;
      const front = (x: Section) => x.front;
      const side = (x: Section) => x.side;
      const mid = (x: Section) => x.c;
      const [fx, fy, fz] = [mixed(front, 'x'), mixed(front, 'y'), mixed(front, 'z')];
      const [sx, sy, sz] = [mixed(side, 'x'), mixed(side, 'y'), mixed(side, 'z')];
      at[i * 3] = (mixed(mid, 'x') + fx * a + sx * b) / 1000;
      at[i * 3 + 1] = (RUNNER.ground - mixed(mid, 'y') - fy * a - sy * b) / 1000;
      at[i * 3 + 2] = (mixed(mid, 'z') + fz * a + sz * b) / 1000;
      normal[i * 3] = fx * c + sx * s;
      normal[i * 3 + 1] = -(fy * c + sy * s);
      normal[i * 3 + 2] = fz * c + sz * s;
    }
    return {n, at, normal};
  };

  /** Draws a skin through a lens. Grains behind the body are hidden by a coarse depth map. */
  const draw = (skin: Skin, lens: Lens, look: Look, into: Cloud = cloud(n)): Cloud => {
    const {heat, opacity = 1, grain = 4.7, step = 1, offset = 0, window, focus = lens.distance, aperture = 5, shed = 0, seconds = 0, stand = [0, 0, 0]} = look;
    const [cols, rows] = [Math.ceil(1400 / CELL), Math.ceil(2200 / CELL)];
    const near = new Float32Array(cols * rows).fill(1e9);
    const [sx, sy, depth, facing] = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    const scale = new Float32Array(n);
    const [ex, ey, ez] = lens.eye;
    // The line of sight to the window
    const line: Place = window ? [ex - window.at[0], ey - window.at[1], ez - window.at[2]] : [0, 0, 1];
    const far = Math.hypot(...line) || 1;
    // The warm lamp stands behind, on the side away from the main one. When the camera is between the two, both edges catch it.
    const turn = (lens.orbit * Math.PI) / 180;
    const [rx, rz] = [Math.cos(turn), -Math.sin(turn)];
    const leftward = smooth((KEY[0] * rx + KEY[2] * rz) * 2.6 + 0.5);
    const sight: Place = [line[0] / far, line[1] / far, line[2] / far];
    for (let i = offset; i < n; i += step) {
      let [x, y, z] = [skin.at[i * 3]! + stand[0], skin.at[i * 3 + 1]! + stand[1], skin.at[i * 3 + 2]! + stand[2]];
      const [nx, ny, nz] = [skin.normal[i * 3]!, skin.normal[i * 3 + 1]!, skin.normal[i * 3 + 2]!];
      // A few grains float just off the skin, so the figure has air round it
      const loose = (seats.luck[i]! * 13.7) % 1;
      if (loose > 0.9) {
        const off = (loose - 0.9) * (0.22 + 0.16 * Math.sin(seconds * 2 + i));
        [x, y, z] = [x + nx * off, y + ny * off, z + nz * off];
      }
      if (window && window.radius > 0) {
        const [dx, dy, dz] = [x - window.at[0], y - window.at[1], z - window.at[2]];
        const ahead = dx * sight[0] + dy * sight[1] + dz * sight[2];
        const [px, py, pz] = [dx - sight[0] * ahead, dy - sight[1] * ahead, dz - sight[2] * ahead];
        const away = Math.hypot(px, py, pz) || 1e-4;
        const edge = window.radius * 1.9;
        // Grains inside the window slide out to its rim, like a curtain being gathered
        if (ahead > 0 && away < edge) {
          const to = window.radius + ((edge - window.radius) * away) / edge;
          const pull = (to - away) / away;
          [x, y, z] = [x + px * pull, y + py * pull, z + pz * pull];
        }
      }
      const [px, py, d, k] = lens.see(x, y, z);
      const [vx, vy, vz] = [ex - x, ey - y, ez - z];
      const face = (nx * vx + ny * vy + nz * vz) / (Math.hypot(vx, vy, vz) || 1);
      sx[i] = px;
      sy[i] = py;
      depth[i] = d;
      scale[i] = k;
      facing[i] = face;
      if (face > 0.05 && d > 0.05) {
        // A grain covers the skin around it
        const r = Math.min(4, Math.max(1, Math.round((k * 0.021 * Math.sqrt((6400 * step) / n)) / CELL)));
        const [cx, cy] = [Math.floor((px + 160) / CELL), Math.floor((py + 140) / CELL)];
        for (let v = -r; v <= r; v++)
          for (let u = -r; u <= r; u++) {
            const [gx, gy] = [cx + u, cy + v];
            if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
            const at = gx + gy * cols;
            if (d < near[at]!) near[at] = d;
          }
      }
    }
    for (let i = offset; i < n; i += step) {
      const [nx, ny, nz] = [skin.normal[i * 3]!, skin.normal[i * 3 + 1]!, skin.normal[i * 3 + 2]!];
      const luck = seats.luck[i]!;
      const cell = Math.floor((sx[i]! + 160) / CELL) + Math.floor((sy[i]! + 140) / CELL) * cols;
      const front = near[cell] ?? 1e9;
      const hidden = smooth((depth[i]! - front - 0.055) / 0.05);
      const shown = smooth((facing[i]! + 0.04) / 0.14) * (1 - hidden);
      const key = smooth((nx * KEY[0] + ny * KEY[1] + nz * KEY[2]) * 0.62 + 0.34);
      // The edge that turns away from the camera on the unlit side catches the second lamp
      const edge = nx * rx + nz * rz;
      const rim = (1 - smooth(facing[i]! / 0.9)) * (smooth(-edge * 1.3 - 0.1) * leftward + smooth(edge * 1.3 - 0.1) * (1 - leftward));
      const tone = (p: typeof TEAL): Rgb => {
        const lit = key < 0.55 ? blend(p.dark, p.mid, key / 0.55) : blend(p.mid, p.light, ((key - 0.55) / 0.45) * (0.55 + 0.45 * luck));
        return blend(lit, p.edge, rim * 0.9);
      };
      const tint = heat <= 0 ? tone(TEAL) : heat >= 1 ? tone(CORAL) : blend(tone(TEAL), tone(CORAL), clamp(heat * 1.6 - luck * 0.6, 0, 1));
      const light = 0.34 + 0.66 * Math.max(key, rim * 0.95);
      let [x, y] = [sx[i]!, sy[i]!];
      let size = scale[i]! * (grain / 1000) * (0.6 + 0.5 * luck + 1.1 * luck ** 14) * (0.7 + 0.4 * key);
      let alpha = opacity * shown * light;
      const wild = (luck * 7.31) % 1;
      if (shed > 0 && wild < 0.3 * shed) {
        // Some grains leave the back of the body, drift behind and fade, then start again
        const own = (i * 0.6180339) % 1;
        const age = (seconds * (0.5 + 0.5 * own) + own * 9 + luck) % 1;
        const back = -1 * age * (0.5 + 1.1 * shed) * (0.5 + own);
        const [wx, wy, wz] = [skin.at[i * 3]! + stand[0], skin.at[i * 3 + 1]! + stand[1], skin.at[i * 3 + 2]! + stand[2]];
        const churn = age * (0.05 + 0.2 * shed * heat);
        const [qx, qy, , qk] = lens.see(wx + back, wy + Math.sin(own * 91 + seconds * 5) * churn + age * 0.05, wz + Math.cos(own * 57 + seconds * 4) * churn);
        [x, y] = [qx, qy];
        size = qk * (grain / 1000) * (0.9 - 0.5 * age);
        alpha = opacity * Math.sin(Math.PI * Math.min(1, age * 1.15)) * 0.72;
      }
      put(into, i, x, y, Math.min(size, 26), depth[i]! > 0.06 ? alpha : 0, tint, Math.min(34, softness(depth[i]!, focus, aperture)));
    }
    return into;
  };
  return {n, seats, skinAt, draw};
};
export type Figure = ReturnType<typeof makeFigure>;
