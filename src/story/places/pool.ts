import {CylinderGeometry, type Group} from 'three';
import {color} from '../../brand/tokens';
import {box, ground, group, many} from '../form/kit';
import {ink, type Paint} from '../stage/paint';
import {makeWater} from '../stage/water';

const FLOOR: Paint = {color: '#8CC7C8', with: '#7ABBBE', patch: [0.5, 0.5, 0.5], chalk: 0.5, rim: 0};
const LINE: Paint = {color: '#2B5C6B', with: '#33697A', patch: [0.4, 0.4, 0.4], chalk: 0.4, rim: 0};

/** A quiet lane along x with still water at y = 0. The lane is 2.4 m wide, with empty lanes either side. */
export const pool = (long: number): Group => {
  const beads = [-1.2, 1.2].map((z) => many(new CylinderGeometry(0.052, 0.052, 0.085, 12).rotateZ(Math.PI / 2), {color: '#F1EDE4', chalk: 0.4, gloss: 0.15}, Math.floor(long / 0.1), (i) => ({at: [-long / 2 + i * 0.1, 0.012, z], tint: Math.floor(i / 9) % 2 ? ink(color.coral) : ink('#FFFFFF')})));
  return group(
    ground(long, 9, [0, -1.35, 0], FLOOR),
    // Tile joints, every half metre
    many(box([0.014, 0.004, 9], [0, 0, 0], LINE).geometry, {...FLOOR, color: '#79B4B8', with: '#6FABB0'}, Math.floor(long / 0.5), (i) => ({at: [-long / 2 + i * 0.5, -1.35, 0]})),
    many(box([long, 0.004, 0.014], [0, 0, 0], LINE).geometry, {...FLOOR, color: '#79B4B8', with: '#6FABB0'}, 18, (i) => ({at: [0, -1.35, -4.5 + i * 0.5]})),
    ...[-2.4, 0, 2.4].map((z) => box([long, 0.006, 0.26], [0, -1.35, z], LINE)),
    ...beads,
    makeWater(long, 9, {deep: '#3FA3AB', shallow: '#A9DEDC', far: '#E8D9C0', above: '#9CCFD2', glint: '#FFE9C8', ripple: 0.42, chop: 0.16, clear: 0.86, flow: 0.45}),
  );
};
