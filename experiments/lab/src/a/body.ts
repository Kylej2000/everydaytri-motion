import {DoubleSide, Group, Mesh, type BufferGeometry, type ShaderMaterial} from 'three';
import {color} from '../../../../src/brand/tokens';
import {curve} from '../../../../src/motion/curves';
import {ARM, LEG, type LimbShape} from '../../../../src/motion/skin';
import {DEG} from '../../../../src/motion/vec';
import {RUNNER, type RunLeg, type RunnerPose} from '../../../../src/space/runnerPose';
import {add3, cross3, dot3, mul3, sub3, unit3, type Vec3} from '../../../../src/space/space';
import {clay} from './clay';
import {cone, mesh, oval, type P, type Part} from './solid';

/** Studio millimetres (y down) to metres (y up), with the ground at 0 */
export const p3 = (v: Vec3): P => [v.x / 1000, (RUNNER.ground - v.y) / 1000, v.z / 1000];
const d3 = (v: Vec3): P => [v.x, -v.y, v.z];
const square = (v: Vec3, to: Vec3) => unit3(sub3(v, mul3(to, dot3(v, to))));
type Rows = readonly (readonly [number, number, number, number])[];
const form = (o: Vec3, dir: Vec3, front: Vec3, side: Vec3, rows: Rows) => oval(p3(o), d3(dir), d3(front), d3(side), rows.map(([u, f, b, w]) => [u / 1000, f / 1000, b / 1000, w / 1000] as const));
const limb = (a: Vec3, b: Vec3, front: Vec3, shape: LimbShape, from: number, grow = 1, [start, end] = [0, 1]) => {
  const line = sub3(b, a);
  const length = Math.hypot(line.x, line.y, line.z);
  const dir = unit3(line);
  const f0 = square(front, dir);
  const rows = Array.from({length: 9}, (_, i) => {
    const t = start + ((end - start) * i) / 8;
    const [f, k] = [curve(shape.front, from + t) * grow, curve(shape.back, from + t) * grow];
    return [t * length, f, k, ((f + k) / 2) * 1.02] as const;
  });
  return form(a, dir, f0, cross3(f0, dir), rows);
};

/** [along the spine from the hips, front, back, half-width] */
const CHEST: Rows = [[-8, 110, 120, 170], [40, 102, 110, 161], [90, 87, 94, 140], [170, 92, 92, 142], [250, 104, 104, 156], [330, 104, 112, 168], [410, 88, 104, 168], [462, 70, 84, 140], [500, 56, 66, 88]];
const HIPS: Rows = [[-96, 70, 86, 128], [-40, 94, 107, 153], [20, 98, 108, 156], [60, 90, 98, 146]];
const SKULL: Rows = [[-98, 62, 20, 34], [-70, 88, 46, 52], [-30, 94, 84, 68], [10, 92, 98, 76], [50, 86, 100, 76], [88, 68, 82, 62], [116, 34, 42, 34]];
const CAP: Rows = [[14, 98, 106, 82], [50, 93, 107, 82], [90, 74, 88, 68], [122, 38, 46, 38]];

const shoe = (leg: RunLeg) => {
  const dir = (deg: number): Vec3 => add3(mul3(leg.heading, Math.cos(deg * DEG)), {x: 0, y: Math.sin(deg * DEG), z: 0});
  const [rear, fore] = [dir(leg.pitch), dir(leg.pitch - leg.bend)];
  const at = (from: Vec3, along: Vec3, x: number, up: Vec3, down: number) => add3(add3(from, mul3(along, x)), mul3(up, down));
  const [under, underFore] = [dir(leg.pitch + 90), dir(leg.pitch - leg.bend + 90)];
  const ball = at(leg.ankle, rear, 104, under, 0);
  const upper: Part[] = [
    cone(p3(at(leg.ankle, rear, -26, under, 20)), p3(at(leg.ankle, rear, 50, under, 32)), 0.041, 0.039),
    cone(p3(at(leg.ankle, rear, 46, under, 30)), p3(at(ball, rear, 0, under, 40)), 0.039, 0.036),
    cone(p3(at(ball, fore, 0, underFore, 40)), p3(at(ball, fore, 62, underFore, 48)), 0.037, 0.026),
  ];
  const sole: Part[] = [
    cone(p3(at(leg.ankle, rear, -38, under, 58)), p3(at(ball, rear, 0, under, 60)), 0.021, 0.021),
    cone(p3(at(leg.ankle, rear, -30, under, 58)), p3(at(ball, rear, 0, under, 60)), 0.021, 0.021),
    cone(p3(at(ball, fore, 0, underFore, 60)), p3(at(ball, fore, 78, underFore, 62)), 0.021, 0.014),
  ].flatMap((c, i) => (i === 1 ? [] : [c]));
  // A sole is wider than it is tall
  const side = square(cross3(leg.heading, {x: 0, y: -1, z: 0}), leg.heading);
  const wide = (parts: Part[], z: number) => parts.map((p): Part => ({min: [p.min[0], p.min[1], p.min[2] + z * side.z], max: [p.max[0], p.max[1], p.max[2] + z * side.z], at: (x, y, zz) => p.at(x - side.x * z, y, zz - side.z * z)}));
  return {upper, sole: [...wide(sole, -0.024), ...wide(sole, 0.024), ...sole]};
};

/** The athlete's parts for one moment, grouped by what they are made of */
const partsOf = (pose: RunnerPose) => {
  const mid = pose.frame(0.6);
  const low = pose.frame(0.05);
  const {ear, face, crown, right} = pose.head;
  const up = pose.axis;
  const skin: Part[] = [
    form(ear, crown, face, right, SKULL),
    cone(p3(add3(pose.chest, mul3(up, -10))), p3(add3(add3(ear, mul3(crown, -48)), mul3(face, -22))), 0.062, 0.052),
    // Nose and chin, just enough to give the face a direction
    cone(p3(add3(add3(ear, mul3(face, 92)), mul3(crown, 4))), p3(add3(add3(ear, mul3(face, 106)), mul3(crown, -22))), 0.01, 0.014),
    cone(p3(add3(add3(ear, mul3(face, 70)), mul3(crown, -84))), p3(add3(add3(ear, mul3(face, 74)), mul3(crown, -84))), 0.024, 0.02),
  ];
  const shirt: Part[] = [form(pose.hips, up, mid.belly, mid.right, CHEST)];
  const shorts: Part[] = [form(pose.hips, up, low.belly, low.right, HIPS)];
  for (const arm of pose.arms) {
    const inner = mul3(arm.bow, -1);
    skin.push(limb(arm.shoulder, arm.elbow, inner, ARM, 0), limb(arm.elbow, arm.wrist, inner, ARM, 1));
    // A loose fist: a flat palm, folded fingers and a thumb along the top
    const edge = cross3(arm.palm, arm.fingers);
    const at = (x: number, y: number, z: number) => p3(add3(add3(add3(arm.wrist, mul3(arm.fingers, x * 0.94)), mul3(arm.palm, y * 0.9)), mul3(edge, z * 0.82)));
    const top = edge.y < 0 ? 1 : -1;
    skin.push(cone(at(-6, 0, 0), at(44, 2, 0), 0.02, 0.022));
    for (const z of [-24, -8, 8, 24]) skin.push(cone(at(40, 0, z * 0.8), at(78, 8, z), 0.014, 0.013), cone(at(78, 8, z), at(74, 34, z), 0.013, 0.011), cone(at(74, 34, z), at(50, 34, z), 0.011, 0.01));
    skin.push(cone(at(22, 8, top * 22), at(58, 24, top * 34), 0.013, 0.011), cone(at(58, 24, top * 34), at(78, 34, top * 26), 0.011, 0.009));
    shirt.push(cone(p3(add3(arm.shoulder, mul3(up, 2))), p3(add3(add3(pose.chest, mul3(up, 6)), mul3(mid.right, arm.side * 50))), 0.062, 0.05));
    shirt.push(limb(arm.shoulder, arm.elbow, inner, ARM, 0, 1.24, [-0.05, 0.5]));
  }
  const uppers: Part[] = [];
  const soles: Part[] = [];
  for (const leg of pose.legs) {
    skin.push(limb(leg.hip, leg.knee, leg.front, LEG, 0, 1, [0.2, 1]), limb(leg.knee, leg.ankle, leg.front, LEG, 1));
    shorts.push(limb(leg.hip, leg.knee, leg.front, LEG, 0, 1.17, [-0.04, 0.56]));
    const s = shoe(leg);
    uppers.push(...s.upper);
    soles.push(...s.sole);
  }
  const brow = add3(add3(ear, mul3(crown, 30)), mul3(face, 78));
  const cap: Part[] = [
    form(ear, crown, face, right, CAP),
    ...[-44, -22, 0, 22, 44].map((z) => cone(p3(add3(brow, mul3(right, z))), p3(add3(add3(add3(brow, mul3(face, 66 - Math.abs(z) * 0.5)), mul3(right, z * 0.8)), mul3(crown, -14))), 0.011, 0.007)),
  ];
  // Sunglasses: a slice of a slightly larger head, kept at the front only
  const lens = form(ear, crown, face, right, SKULL.map(([u, f, b, w]) => [u, f + 5, b + 5, w + 5] as const));
  const [fwd, high, eye] = [d3(face), d3(crown), p3(ear)];
  const glass: Part[] = [
    {
      ...lens,
      at: (x, y, z) => {
        const [px, py, pz] = [x - eye[0], y - eye[1], z - eye[2]];
        const ahead = px * fwd[0] + py * fwd[1] + pz * fwd[2];
        const level = px * high[0] + py * high[1] + pz * high[2];
        return Math.max(lens.at(x, y, z), Math.abs(level - 0.004) - 0.0155 - 0.05 * Math.max(0, ahead - 0.02), 0.022 - ahead);
      },
    },
  ];
  // The shorts stop level at the waist, so the shirt hangs over them with a clean hem
  const [waist, rise] = [p3(pose.hips), d3(up)];
  const tucked = shorts.map((s): Part => ({...s, at: (x, y, z) => Math.max(s.at(x, y, z), (x - waist[0]) * rise[0] + (y - waist[1]) * rise[1] + (z - waist[2]) * rise[2] - 0.004)}));
  return {skin, shirt, shorts: tucked, uppers, soles, cap, glass};
};

const DETAIL = {skin: [0.0088, 0.022], shirt: [0.0105, 0.055], shorts: [0.0105, 0.045], uppers: [0.008, 0.02], soles: [0.0075, 0.012], cap: [0.0085, 0.012], glass: [0.006, 0]} as const;
type Layer = keyof typeof DETAIL;

export type Body = {readonly group: Group; readonly materials: Record<Layer, ShaderMaterial>; readonly pose: (p: RunnerPose) => void};
export const makeBody = (): Body => {
  const inside = {side: DoubleSide} as const;
  const materials: Record<Layer, ShaderMaterial> = {
    skin: clay({tint: color.skin, shade: color.skinFarShade, edge: 0.35, ...inside}),
    shirt: clay({tint: color.teal, shade: color.suitFarShade, edge: 0.4, gloss: 0.06, ...inside}),
    shorts: clay({tint: color.suit, shade: color.suitFarShade, edge: 0.4, gloss: 0.05, ...inside}),
    uppers: clay({tint: color.shoe, shade: color.shoeFarShade, edge: 0.25, ...inside}),
    soles: clay({tint: color.coral, shade: color.coralDeep, rim: color.coralLight, edge: 0.3, ...inside}),
    glass: clay({tint: color.carbon, shade: color.ink, rim: color.teal, edge: 0.7, gloss: 0.8, ...inside}),
    cap: clay({tint: color.coral, shade: color.coralDeep, rim: color.coralLight, edge: 0.35, ...inside}),
  };
  const group = new Group();
  const meshes = (Object.keys(DETAIL) as Layer[]).map((key) => {
    const m = new Mesh<BufferGeometry, ShaderMaterial>(undefined, materials[key]);
    m.frustumCulled = false;
    group.add(m);
    return [key, m] as const;
  });
  return {
    group,
    materials,
    pose: (pose) => {
      const parts = partsOf(pose);
      for (const [key, m] of meshes) {
        m.geometry.dispose();
        m.geometry = mesh(parts[key], DETAIL[key][0], DETAIL[key][1]);
      }
    },
  };
};
