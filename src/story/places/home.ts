import {BoxGeometry, ExtrudeGeometry, Group, Path, Shape as Outline} from 'three';
import {box, group, many, solid} from '../form/kit';
import type {V} from '../form/v';
import {ink, type Paint} from '../stage/paint';
import {casting} from '../stage/stage';

/** Rooms of an ordinary house, before the lights are on */
export const HOUSE = {
  wall: {color: '#8E9AA0', with: '#7D8B93', chalk: 0.5, patch: [1.7, 2.3, 1.7], patchAmount: 0.45},
  trim: {color: '#D8D5CC', with: '#C3C3BD', chalk: 0.4, patch: [0.5, 0.5, 0.5], patchAmount: 0.6},
  board: {color: '#8D6A50', with: '#765541', chalk: 0.45, patch: [0.7, 0.3, 0.06], gloss: 0.12},
  door: {color: color(0), with: color(1), chalk: 0.4, patch: [0.4, 0.8, 0.4], gloss: 0.1},
  brick: {color: '#7D6B63', with: '#6B5B56', chalk: 0.7, patch: [0.3, 0.12, 0.3]},
} as const satisfies Record<string, Paint>;
function color(i: 0 | 1) {
  return (['#2C6C76', '#245A63'] as const)[i];
}

/** A wall with holes in it, standing in the x = 0 plane and facing +x. Holes are [left z, bottom, width, height]. */
export const wall = (from: number, to: number, height: number, holes: readonly (readonly [number, number, number, number])[], p: Paint, thick = 0.24): Group => {
  const s = new Outline();
  s.moveTo(from, 0).lineTo(to, 0).lineTo(to, height).lineTo(from, height).closePath();
  holes.forEach(([z, y, w, h]) => {
    const o = new Path();
    o.moveTo(z, y).lineTo(z, y + h).lineTo(z + w, y + h).lineTo(z + w, y).closePath();
    s.holes.push(o);
  });
  const g = new ExtrudeGeometry(s, {depth: thick, bevelEnabled: false}).rotateY(-Math.PI / 2);
  return group(solid(g, {...p, bothSides: true}));
};

/** A window in that wall: frame, glazing bars and sill. Same numbers as the hole. */
export const sash = ([z, y, w, h]: readonly [number, number, number, number], p: Paint, rows = 2, cols = 2): Group => {
  const t = 0.05;
  const g = group(
    box([0.1, t, w + 0.16], [0.02, y + h, z + w / 2], p), box([0.16, 0.035, w + 0.2], [0.04, y - 0.035, z + w / 2], p),
    box([0.1, h, t], [0.02, y, z - t / 2], p), box([0.1, h, t], [0.02, y, z + w + t / 2], p),
  );
  for (let i = 1; i < cols; i++) g.add(box([0.04, h, 0.03], [-0.1, y, z + (w * i) / cols], p));
  for (let i = 1; i < rows; i++) g.add(box([0.045, i === rows / 2 ? 0.05 : 0.03, w], [-0.1, y + (h * i) / rows, z + w / 2], p));
  for (const [a, b] of [[z + 0.02, 0.04], [z + w - 0.02, 0.04]] as const) g.add(box([0.05, h, b], [-0.1, y, a], p));
  g.add(box([0.05, 0.05, w], [-0.1, y, z + w / 2], p), box([0.05, 0.05, w], [-0.1, y + h - 0.05, z + w / 2], p));
  return g;
};

/** Wooden floorboards running along x */
export const boards = (x0: number, x1: number, z0: number, z1: number, p: Paint = HOUSE.board): Group => {
  const w = 0.135;
  const n = Math.ceil((z1 - z0) / w);
  const g = many(new BoxGeometry(1, 0.03, w - 0.006), p, n * 3, (i, luck) => {
    const row = i % n;
    const k = Math.floor(i / n);
    const len = (x1 - x0) / 2;
    const k2 = 0.8 + luck('tone') * 0.32;
    return {at: [x0 + len * (k - 0.5) + luck('shift') * 0.8 + len / 2, -0.015, z0 + (row + 0.5) * w], size: [len - 0.004, 1, 1], tint: ink('#FFFFFF').multiplyScalar(k2)};
  });
  return group(casting(g), box([x1 - x0, 0.01, z1 - z0], [(x0 + x1) / 2, -0.045, (z0 + z1) / 2] as V, {color: '#2A2220'}));
};
