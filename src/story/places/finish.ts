import {BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, PlaneGeometry, Shape as Outline, type BufferGeometry} from 'three';
import {color} from '../../brand/tokens';
import {bar, box, group, many, print, solid} from '../form/kit';
import {clamp} from '../../motion/vec';
import {ease, type V} from '../form/v';
import {cloth, skin, AMA, DEV, JOAN, TOM} from '../people/cast';
import {makePerson, type Look} from '../people/person';
import {between, plan, type Plan} from '../people/pose';
import type {Paint} from '../stage/paint';

/** The end of a small local race: a plain arch, a low fence, and people who came to watch */

/** An arch over the path, across z, facing +x and -x. Leave out a post when a camera looks through it. */
export const arch = (half: number, height: number, posts: readonly (1 | -1)[] = [1, -1]): Group => {
  const post: Paint = {color: color.tealDeep, with: '#1E5A63', chalk: 0.45, patch: [0.5, 0.8, 0.5]};
  const w = half * 2 + 0.9;
  const sign = print(2048, 320, (c) => {
    c.fillStyle = '#DDD8CD';
    c.fillRect(0, 0, 2048, 320);
    c.fillStyle = color.coral;
    c.fillRect(0, 288, 2048, 32);
    c.fillStyle = color.ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = "800 218px 'Sora Studio'";
    c.fillText('FINISH', 1024, 150);
  });
  const face = new PlaneGeometry(w - 0.1, (w - 0.1) * (320 / 2048));
  // Lettering on the side people arrive at. The back is plain, so words can pass over it.
  const sign0 = solid(face, {color: '#FFFFFF', map: sign, chalk: 0.3, rim: 0});
  sign0.position.set(-0.17, height - 0.02, 0);
  sign0.rotation.y = -Math.PI / 2;
  return group(...posts.map((s) => box([0.3, height + 0.34, 0.3], [0, 0, s * (half + 0.3)], post)), box([0.3, (w - 0.1) * (320 / 2048) + 0.06, w], [0, height - 0.36, 0], post), sign0);
};

/** Bunting on a sagging line between two points */
export const bunting = (a: V, b: V, sag: number, n: number): {readonly group: Group; readonly move: (t: number) => void} => {
  const s = new Outline();
  s.moveTo(-0.1, 0).lineTo(0.1, 0).lineTo(0, -0.24).closePath();
  const flag: BufferGeometry = new ExtrudeGeometry(s, {depth: 0.004, bevelEnabled: false});
  const at = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  const turn = (Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 180) / Math.PI;
  const tones = [color.coral, color.teal, '#F1EDE4'];
  const flags = Array.from({length: n}, (_, i) => { const m = solid(flag, {color: tones[i % 3]!, chalk: 0.4, thin: 0.6, bothSides: true}); m.position.set(...at((i + 0.5) / n)); m.rotation.order = 'YXZ'; m.rotation.y = (turn * Math.PI) / 180; return m; });
  const line = Array.from({length: 12}, (_, i) => bar(at(i / 12), at((i + 1) / 12), 0.005, cloth.charcoal, 0.005, 5));
  return {group: group(...line, ...flags), move: (t) => flags.forEach((f, i) => { f.rotation.x = Math.sin(t * 2.6 + i * 1.1) * 0.22 + 0.1; })};
};

/** Low rails each side of the path */
export const rails = (x0: number, x1: number, z: number): Group => {
  const p: Paint = {color: '#C9CCC8', with: '#AEB4B3', chalk: 0.35, gloss: 0.1};
  const n = Math.floor((x1 - x0) / 2);
  return group(
    many(new CylinderGeometry(0.018, 0.018, 1.02, 8).translate(0, 0.51, 0), p, n + 1, (i) => ({at: [x0 + i * 2, 0, z]})),
    bar([x0, 1.02, z], [x1, 1.02, z], 0.019, p), bar([x0, 0.16, z], [x1, 0.16, z], 0.014, p),
    many(new BoxGeometry(0.008, 0.84, 0.008).translate(0, 0.58, 0), p, n * 14, (i) => ({at: [x0 + i / 7, 0, z]})),
  );
};

const tone = (l: Look, top: Paint, hair: Look['hair'], heft: number, skinTone: Paint): Look => ({...l, top: {paint: top, sleeve: 'long', loose: 0.8}, hair, heft, skin: skinTone, bottom: {paint: cloth.charcoal, leg: 'long', loose: 0.7}});
/** Arms up, clapping, leaning on the rail, a child held up to see: ten ways to stand by a fence */
const CLAP = (x: number, y: number, open: number): Plan['hands'] => [{at: [x, y, open], pole: [-0.4, -0.7, 0.6], fingers: [0.7, 0.7, -0.1], palm: [0, 0, -1], curl: 0.1}, {at: [x, y, open], pole: [-0.4, -0.7, 0.6], fingers: [0.7, 0.7, -0.1], palm: [0, 0, -1], curl: 0.1}];
const UP: Plan['hands'] = [{at: [0.16, 1.86, 0.3], pole: [0.2, -0.3, 1], curl: 0.5}, {at: [0.14, 1.84, 0.28], pole: [0.2, -0.3, 1], curl: 0.5}];
const LEAN: Plan['hands'] = [{at: [0.36, 1.06, 0.2], pole: [-0.5, -0.4, 0.8], curl: 0.6}, {at: [0.36, 1.06, 0.14], pole: [-0.5, -0.4, 0.8], curl: 0.6}];
const feet: Plan['feet'] = [{at: [0, 0.078, 0.12]}, {at: [0.04, 0.078, 0.12]}];

const hair = (c: string, style: Look['hair']['style']): Look['hair'] => ({style, paint: {color: c, chalk: 0.5}});
const looks = [
  tone(TOM, cloth.navy, hair('#5A3D2C', 'short'), 0.6, skin.fair), tone(JOAN, cloth.oat, hair('#A39C95', 'bun'), 0.4, skin.fair), tone(DEV, cloth.teal, hair('#2A211F', 'short'), 0.4, skin.brown),
  tone(AMA, cloth.chalk, hair('#7A5234', 'tail'), 0.3, skin.warm), tone(TOM, cloth.deepTeal, hair('#3A2A22', 'cap'), 0.9, skin.deep), tone(JOAN, cloth.coral, hair('#2A211F', 'tail'), 0.5, skin.deep),
];
const poses: readonly [Plan['hands'], number, number][] = [[CLAP(0.3, 1.3, 0.05), 4, 2], [UP, -2, -4], [LEAN, 16, 6], [CLAP(0.28, 1.42, 0.14), 2, -2], [UP, 0, -6], [CLAP(0.32, 1.22, 0.1), 6, 2]];
const made = new Map<number, Group>();
/** Six people, sculpted once each and shared by every place they stand */
const body = (k: number): Group => {
  const have = made.get(k);
  if (have) return have;
  const person = makePerson(looks[k]!);
  const [hands, lean, nod] = poses[k]!;
  person.pose(plan({hips: [0, 0.93, 0], facing: 0, lean, nod, hands, feet, look: ((k * 31) % 20) - 10}), 0.02);
  made.set(k, person.group);
  return person.group;
};

/** People along a rail, looking across it. They are sculpted once and only sway, which keeps a crowd cheap. */
export const crowd = (spots: readonly (readonly [x: number, z: number, facing: number])[], seed = 0): {readonly group: Group; readonly move: (t: number, joy: number) => void} => {
  const all = new Group();
  const people = spots.map(([x, z, facing], i) => {
    const k = (i + seed) % 6;
    const g = body(k).clone();
    g.position.set(x, 0, z);
    g.rotation.y = (facing * Math.PI) / 180;
    g.scale.setScalar(0.92 + ((i * 7 + seed) % 5) * 0.035);
    all.add(g);
    return {g, k, facing: g.rotation.y};
  });
  return {
    group: all,
    move: (t, joy) => people.forEach(({g, k, facing}, i) => {
      const beat = t * (2.1 + (i % 4) * 0.17) + i * 1.7;
      g.position.y = Math.abs(Math.sin(beat * 1.5)) * 0.025 * joy * (k === 1 || k === 4 ? 1.8 : 0.6);
      g.rotation.y = facing + Math.sin(beat * 0.5) * 0.05;
      g.rotation.z = Math.sin(beat * 0.8) * 0.012;
    }),
  };
};

/** How each person greets someone finishing: nobody does the same thing, or does it at the same moment */
const MANNERS = [
  {late: 0.1, kind: 'clap', rate: 1.9}, {late: 0.45, kind: 'cheer', rate: 1}, {late: 0.9, kind: 'touched', rate: 1}, {late: -0.5, kind: 'clap', rate: 1.6}, {late: 0.25, kind: 'wave', rate: 1.2}, {late: 0.6, kind: 'clap', rate: 2.2}, {late: 0.3, kind: 'cheer', rate: 0.8},
] as const;
const manner = (kind: (typeof MANNERS)[number]['kind'], beat: number): Plan['hands'] => {
  const s = Math.sin(beat * Math.PI * 2);
  if (kind === 'clap') return CLAP(0.29, 1.3 + s * 0.012, 0.085 + s * 0.065);
  if (kind === 'cheer') return [{at: [0.2, 1.82 + s * 0.05, 0.34], pole: [0.1, -0.3, 1], curl: 0.8}, {at: [0.16, 1.78 - s * 0.045, 0.36], pole: [0.1, -0.3, 1], curl: 0.8}];
  if (kind === 'wave') return [{at: [0.22, 1.74, 0.36 + s * 0.11], pole: [0.1, -0.3, 1], curl: 0.1}, {at: [0.34, 1.07, 0.16], pole: [-0.5, -0.4, 0.8], curl: 0.6}];
  // Both hands to the mouth: somebody's mother, perhaps
  return [{at: [0.17, 1.4, 0.05], pole: [0.1, -1, 0.5], fingers: [-0.2, 1, -0.25], palm: [-1, 0, 0], curl: 0.3}, {at: [0.185, 1.39, 0.045], pole: [0.1, -1, 0.5], fingers: [-0.2, 1, -0.25], palm: [-1, 0, 0], curl: 0.3}];
};
const WAIT: readonly Plan['hands'][] = [LEAN, [{at: [0.1, 0.87, 0.24], curl: 0.5}, {at: [0.1, 0.87, 0.24], curl: 0.5}], CLAP(0.27, 1.22, 0.02)];

/** A few people near the camera who each notice, turn to follow the runner, and respond in their own way. Only those in view are drawn. */
export const welcome = (spots: readonly (readonly [x: number, z: number])[], seed = 0): {readonly group: Group; readonly move: (t: number, runner: number, crossing: number, view: readonly [number, number]) => void} => {
  const all = new Group();
  const people = spots.map(([x, z], i) => {
    const person = makePerson(looks[(i * 5 + seed) % 6]!);
    person.group.scale.setScalar(0.94 + ((i * 7 + seed) % 5) * 0.03);
    person.group.position.set(x, 0, z);
    all.add(person.group);
    return {person, x, z, way: MANNERS[(i + seed) % MANNERS.length]!, wait: WAIT[(i * 2 + seed) % 3]!};
  });
  return {
    group: all,
    move: (t, runner, crossing, [left, right]) => people.forEach(({person, x, z, way, wait}, i) => {
      person.group.visible = x > left && x < right;
      if (!person.group.visible) return;
      const go = ease(t, crossing + way.late - 0.45, crossing + way.late + 0.45);
      const towards = clamp((Math.atan2(runner - x, -z) * 180) / Math.PI, -58, 58);
      const sway = Math.sin(t * 0.9 + i * 2.1);
      const joy = way.kind === 'cheer' ? go : go * 0.4;
      const from: Plan = {hips: [0, 0.925, 0], facing: -90 + towards * 0.35, twist: -towards * 0.25, lean: 7 + sway, nod: 5, look: towards * 0.4, hands: wait, feet};
      const to: Plan = {...from, hips: [sway * 0.015, 0.915 + Math.abs(Math.sin(t * 2.2 * way.rate + i)) * 0.03 * joy, 0], lean: way.kind === 'touched' ? 9 : 2 + sway * 2, nod: way.kind === 'touched' ? 12 : 0, hands: manner(way.kind, t * way.rate * 0.62 + i * 0.37)};
      person.pose(plan(between(from, to, go)), 0.021);
    }),
  };
};
