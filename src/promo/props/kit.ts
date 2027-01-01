import {BoxGeometry, CylinderGeometry, Group, LatheGeometry, Matrix4, Mesh, TorusGeometry, Vector2, Vector3, type Material} from 'three';
import {color} from '../../brand/tokens';
import type {Pose} from '../../story/people/pose';
import {egg, limb, sculpt} from '../../story/form/sculpt';
import {along, type V} from '../../story/form/v';
import {bar, box, group, hose, place, solid} from '../../story/form/kit';
import {makeBike, makeShoe, makeWornGoggles, wear, SHOE_PAINT} from '../../story/props/gear';
import {matter, rebuild, stuff} from '../stage/materials';
import {casting} from '../stage/stage';

/** Real things for wireframe people to wear, ride and live with */
const same = (hex: string, to: string) => hex.toUpperCase() === to.toUpperCase();
const shoeStuff = (hex: string): Material => (same(hex, SHOE_PAINT.upper.color) ? stuff.coral() : same(hex, SHOE_PAINT.sole.color) ? stuff.chalk() : same(hex, SHOE_PAINT.lace.color) ? stuff.chalk() : same(hex, SHOE_PAINT.lining.color) ? stuff.dark() : stuff.panel());

/** A pair of coral trainers that follow the feet of a pose */
export const makeTrainers = () => {
  const pair = ([1, -1] as const).map((s) => casting(rebuild(makeShoe(s), shoeStuff)) as Group);
  pair.forEach((s) => (s.matrixAutoUpdate = false));
  return {
    group: group(...pair),
    follow: (p: Pose) =>
      p.legs.forEach((l, i) => {
        const [x, y] = [new Vector3(...l.toe), new Vector3(...l.top)];
        pair[i]!.matrix = new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y)).setPosition(new Vector3(...along(l.ankle, [l.top, -0.082])));
        pair[i]!.matrixWorldNeedsUpdate = true;
      }),
  };
};

const onHead = (g: Group) => {
  casting(g);
  return {group: g, follow: (p: Pose) => wear(g, p)};
};
export const makeHelmet = () => {
  const shell = egg([-0.022, 0.066, 0], [[0.985, 0.17, 0], 0.15], [[-0.17, 0.985, 0], 0.098], [[0, 0, 1], 0.104], 0.02);
  const vents = ([-0.046, 0, 0.046] as const).map((z) => limb([0.1, 0.174 - Math.abs(z) * 0.3, z], [-0.13, 0.171 - Math.abs(z) * 0.3, z * 1.1], 0.0125, 0.0155, 0.006, {carve: true}));
  const sides = ([1, -1] as const).map((s) => limb([0.06, 0.1, s * 0.101], [-0.1, 0.09, s * 0.098], 0.011, 0.014, 0.006, {carve: true}));
  const strap = ([1, -1] as const).flatMap((s) => [limb([0.03, 0.05, s * 0.09], [0.012, -0.05, s * 0.078], 0.004, 0.004, 0.002), limb([0.012, -0.05, s * 0.078], [0.05, -0.112, s * 0.012], 0.004, 0.004, 0.002)]);
  return onHead(group(solid(sculpt([shell, ...vents, ...sides], 0.005, [{at: [-0.02, 0.034, 0], out: [0.07, -0.997, 0]}]), stuff.coral()), solid(sculpt(strap, 0.0025), stuff.dark())));
};
export const makeSwimCap = () => onHead(group(solid(sculpt([egg([-0.012, 0.044, 0], [[1, 0, 0], 0.107], [[0, 1, 0], 0.098], [[0, 0, 1], 0.084], 0.02)], 0.005, [{at: [0.03, 0.03, 0], out: [0.25, -0.97, 0]}]), stuff.coral())));
export const makeSwimGoggles = () => onHead(rebuild(makeWornGoggles(), (hex) => (same(hex, color.teal) ? matter({color: color.teal, rough: 0.15, coat: 1}) : stuff.dark())) as Group);

/** The road bike, in teal with dark parts */
export const makeRoadBike = () => {
  const bike = makeBike();
  casting(rebuild(bike.group, (hex) => (same(hex, '#2F7C85') ? matter({color: color.teal, rough: 0.35, coat: 0.6}) : same(hex, '#DAD8D1') ? stuff.chalk() : same(hex, color.coral) ? stuff.coral() : ['#20292F'].some((h) => same(hex, h)) ? stuff.dark() : stuff.metal())));
  return bike;
};

const turned = (profile: readonly (readonly [number, number])[], m: Material) => casting(new Mesh(new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), 48), m));
export const makeMug = (): Group =>
  group(
    turned([[0, 0], [0.036, 0], [0.039, 0.003], [0.04, 0.09], [0.0385, 0.092], [0.0365, 0.09], [0.0355, 0.012], [0, 0.01]], matter({color: color.coral, rough: 0.45, both: true})),
    casting(new Mesh(new CylinderGeometry(0.0358, 0.0358, 0.001, 36).translate(0, 0.078, 0), matter({color: '#1E120D', rough: 0.95}))),
    hose([[0.038, 0.074, 0], [0.062, 0.072, 0], [0.068, 0.046, 0], [0.056, 0.022, 0], [0.038, 0.02, 0]], 0.0055, matter({color: color.coral, rough: 0.45})),
  );
/** A desk lamp whose shade points at `to`. Its light is the studio's `lamp`. */
export const makeLamp = (): Group => {
  const dark = stuff.line();
  const [a, b, c]: V[] = [[0, 0.02, 0], [-0.06, 0.24, 0], [0.13, 0.4, 0]];
  const shade = turned([[0.016, 0.06], [0.022, 0.058], [0.062, 0], [0.0605, 0], [0.02, 0.054]], matter({color: color.teal, rough: 0.5, both: true}));
  shade.position.set(0.15, 0.36, 0);
  shade.rotation.z = 0.35;
  const bulb = new Mesh(new CylinderGeometry(0.045, 0.045, 0.001, 30), matter({color: '#FFE2C8', glow: 1.6, glowColor: '#FFD3AE'}));
  bulb.position.set(0.153, 0.366, 0);
  bulb.rotation.z = 0.35;
  return group(casting(new Mesh(new CylinderGeometry(0.075, 0.08, 0.016, 44).translate(0, 0.008, 0), dark)), bar(a!, b!, 0.006, dark), bar(b!, c!, 0.006, dark), casting(new Mesh(new CylinderGeometry(0.012, 0.012, 0.022, 20).rotateX(Math.PI / 2).translate(...b!), stuff.coral())), shade, bulb);
};
export const makeDesk = (w = 1.5, d = 0.68, h = 0.735): Group => {
  const top = matter({color: '#6B5347', rough: 0.62});
  const leg = stuff.dark();
  return group(box([w, 0.032, d], [0, h - 0.032, 0], top), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => bar([x * (w / 2 - 0.07), h - 0.03, z * (d / 2 - 0.07)], [x * (w / 2 - 0.04), 0, z * (d / 2 - 0.05)], 0.017, leg, 0.012))));
};
/** A simple chair: seat height 0.46, facing +x, its seat centred on the origin */
export const makeChair = (): Group => {
  const shell = matter({color: color.tealDeep, rough: 0.75});
  const leg = stuff.dark();
  const seat = solid(sculpt([limb([-0.17, 0.455, -0.14], [0.17, 0.452, -0.14], 0.022, 0.022, 0.05), limb([-0.17, 0.455, 0.14], [0.17, 0.452, 0.14], 0.022, 0.022, 0.05), egg([0, 0.45, 0], [[1, 0, 0], 0.215], [[0, 1, 0], 0.022], [[0, 0, 1], 0.215], 0.05)], 0.0055), shell);
  const back = solid(sculpt([egg([-0.24, 0.72, 0], [[0.2, 0.98, 0], 0.15], [[0.98, -0.2, 0], 0.018], [[0, 0, 1], 0.2], 0.03)], 0.0055), shell);
  return group(seat, back, ...[-1, 1].map((z) => bar([-0.19, 0.45, z * 0.11], [-0.25, 0.68, z * 0.11], 0.009, leg)), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => bar([x * 0.14, 0.44, z * 0.14], [x * 0.21, 0, z * 0.2], 0.012, leg, 0.009))));
};
export const makePlant = (): Group => {
  const leaf = matter({color: '#2F7F88', rough: 0.7, both: true});
  const blades = Array.from({length: 11}, (_, i): V[] => {
    const a = i * 2.4;
    const r = 0.07 + 0.05 * ((i * 7) % 5) * 0.25;
    const h = 0.2 + 0.03 * ((i * 3) % 6);
    return [[Math.cos(a) * 0.015, 0.1, Math.sin(a) * 0.015], [Math.cos(a) * r * 0.45, 0.1 + h * 0.62, Math.sin(a) * r * 0.45], [Math.cos(a) * r, 0.1 + h, Math.sin(a) * r]];
  });
  const leaves = solid(sculpt(blades.flatMap(([a, b, c], i) => [limb(a!, b!, 0.005, 0.016, 0.004, {flat: {dir: [Math.cos(i * 2.4), 0, Math.sin(i * 2.4)], by: 0.3}}), limb(b!, c!, 0.016, 0.003, 0.01, {flat: {dir: [Math.cos(i * 2.4), 0, Math.sin(i * 2.4)], by: 0.3}})]), 0.006), leaf);
  return group(turned([[0, 0], [0.05, 0], [0.062, 0.11], [0.057, 0.11], [0.05, 0.09], [0, 0.09]], matter({color: '#D8DCDF', rough: 0.8, both: true})), leaves);
};
/** A kit bag on the floor with a towel over it */
export const makeBag = (): Group => {
  const cloth = matter({color: color.panel, rough: 0.9});
  const strap = stuff.coral();
  return group(
    solid(sculpt([limb([-0.17, 0.13, 0], [0.17, 0.13, 0], 0.125, 0.125, 0.05), limb([-0.15, 0.06, 0], [0.15, 0.06, 0], 0.1, 0.1, 0.06)], 0.014, [{at: [0, 0.002, 0], out: [0, -1, 0]}, {at: [0.27, 0, 0], out: [1, 0, 0]}, {at: [-0.27, 0, 0], out: [-1, 0, 0]}]), cloth),
    ...[-1, 1].map((z) => hose([[-0.1, 0.12, z * 0.125], [-0.085, 0.24, z * 0.085], [-0.05, 0.325, z * 0.04], [0.05, 0.325, z * 0.04], [0.085, 0.24, z * 0.085], [0.1, 0.12, z * 0.125]], 0.0085, strap)),
    casting(new Mesh(new BoxGeometry(0.36, 0.006, 0.012).translate(0, 0.256, 0), stuff.metal())),
  );
};
export const ring = (r: number, tube: number, m: Material) => casting(new Mesh(new TorusGeometry(r, tube, 14, 64), m));
export {bar, box, group, hose, place, solid};
