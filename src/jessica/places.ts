import {BoxGeometry, CylinderGeometry, PlaneGeometry, SphereGeometry, type Object3D} from 'three';
import {color} from '../brand/tokens';
import {bar, box, drape, ground, group, hose, land, many, place, print, roll, solid} from '../story/form/kit';
import {egg, limb, sculpt} from '../story/form/sculpt';
import type {V} from '../story/form/v';
import {cloth} from '../story/people/cast';
import {SPRING, fence, hedge, meadow, ridges, trees, type Country} from '../story/places/country';
import {bunting, rails} from '../story/places/finish';
import {boards as planks, sash, wall} from '../story/places/home';
import {pool} from '../story/places/pool';
import {makeGoggles, makeShoe, turned} from '../story/props/gear';
import type {Light, Paint} from '../story/stage/paint';
import {makeSky} from '../story/stage/sky';
import type {Finish} from '../story/stage/stage';
import {makeChair, makeMug, makePlant, makeTable, WOOD} from './props';

/**
 * Where Jessica lives, works and trains. Each place is a set of things and the
 * light that suits it. Rooms have their back wall at -x and face +x, where the
 * camera usually is; she sits or stands near the origin. Metres.
 */
export type Place = {readonly things: Object3D[]; readonly light: Light; readonly finish?: Finish; /** Curtains, steam, leaves */ readonly move?: (t: number) => void};

const HOME = {
  sage: {color: '#8C9F95', with: '#7F9389', patch: [1.6, 2, 1.6], patchAmount: 0.45, chalk: 0.5},
  clay: {color: '#B98F78', with: '#AC826B', patch: [1.6, 2, 1.6], patchAmount: 0.45, chalk: 0.5},
  blue: {color: '#74899A', with: '#687D8F', patch: [1.6, 2, 1.6], patchAmount: 0.45, chalk: 0.5},
  cream: {color: '#E6DCC9', with: '#D9CDB8', patch: [0.6, 0.6, 0.6], chalk: 0.4, patchAmount: 0.5},
  unit: {color: '#4F6F70', with: '#456364', patch: [0.5, 0.6, 0.5], chalk: 0.4, gloss: 0.06},
  tile: {color: '#E2DACA', with: '#D2C9B8', patch: [0.13, 0.07, 0.13], chalk: 0.35, gloss: 0.22},
  floor: {color: '#A27D5C', with: '#8C6A4D', chalk: 0.45, patch: [0.7, 0.3, 0.06], gloss: 0.1},
  brass: {color: '#B8965E', gloss: 0.5, chalk: 0.3},
  steel: {color: '#A9B1B3', with: '#949EA1', gloss: 0.5, chalk: 0.25},
  dark: {color: '#2C363C', chalk: 0.4, gloss: 0.1},
} as const satisfies Record<string, Paint>;

/** Morning indoors: warm sun from the camera's side, cool light from the room */
const MORNING: Light = {sun: [0.52, 0.5, 0.69], sunColor: '#FFCF9C', sunPower: 0.84, sky: '#8C969C', ground: '#75665C', air: '#D9CBB8', haze: 120, rim: 0.4, shadow: {at: [-0.5, 1, 0], size: 3.2}};
const DAY = () => makeSky({low: '#F7E3C4', mid: '#D9DAD0', high: '#A9C3CC', glow: '#FFF0D2', disc: 0, cloud: 0.5, cloudLit: '#FFF6E6', cloudShade: '#C9CFCE'});
const garden = () => [hedge(SPRING, [-9, 0, -12], [-9, 0, 12], 1.7, () => 0), trees(SPRING, [[-14, 0, -5, 1], [-17, 0, 2, 1.2], [-13, 0, 7, 0.9]]), ground(80, 80, [-42, -0.1, 0], SPRING.near)];
/** Glazing bars between the sun and the room, so the light on the wall has a window in it */
export const paneShade = (l: Light, at: V, w = 1.5, h = 1.7): Object3D => {
  const t = 0.05;
  const g = group(box([t, 3, 6], [0, h / 2, 0], HOME.dark), box([t, 3, 6], [0, -h / 2 - 3, 0], HOME.dark), box([t, h, 3], [0, -h / 2, w / 2 + 1.5], HOME.dark), box([t, h, 3], [0, -h / 2, -w / 2 - 1.5], HOME.dark), box([t, h, 0.05], [0, -h / 2, 0], HOME.dark), box([t, 0.05, w], [0, 0, 0], HOME.dark));
  // Far along the way to the sun, out of any picture, and only its shadow is drawn
  g.position.set(at[0] + l.sun[0] * 9, at[1] + l.sun[1] * 9, at[2] + l.sun[2] * 9);
  g.rotation.y = Math.atan2(-l.sun[2], l.sun[0]);
  g.traverse((o) => { o.layers.disable(0); });
  return g;
};
const boards = (x0: number, x1: number, z0: number, z1: number, p: Paint) => group(planks(x0, x1, z0, z1, p), ground(x1 - x0, z1 - z0, [(x0 + x1) / 2, -0.004, (z0 + z1) / 2], {...p, color: '#7D5E43', with: '#71553C'}));
const at = (g: Object3D, p: V, turn = 0) => place(g, p, turn);

const shelf = (x: number, y: number, z0: number, z1: number, p: Paint = WOOD) => group(box([0.22, 0.03, z1 - z0], [x + 0.11, y, (z0 + z1) / 2], p), ...[z0 + 0.12, z1 - 0.12].map((z) => box([0.18, 0.1, 0.02], [x + 0.09, y - 0.1, z], HOME.dark)));
const jar = (r: number, h: number, p: Paint): Object3D => turned([[0, 0], [r, 0], [r, h * 0.86], [r * 0.8, h * 0.9], [r * 0.8, h], [0, h]], p);
const bowl = (r: number, p: Paint): Object3D => turned([[0, 0], [r * 0.4, 0], [r * 0.95, r * 0.5], [r, r * 0.56], [r * 0.9, r * 0.5], [0, r * 0.1]], p);
const books = (x: number, y: number, z: number, n: number, seed = 0) => group(...Array.from({length: n}, (_, i) => {
  const k = (i * 7 + seed * 3) % 6;
  const t = 0.022 + ((i * 5 + seed) % 4) * 0.007;
  return box([0.15, 0.2 + k * 0.012, t - 0.002], [x, y, z + i * 0.034], {color: ['#4F7E83', '#C4714F', '#D9CDB6', '#3D5363', '#8C7A5E', '#A9B6A8'][k]!, chalk: 0.5});
}));
const frame = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, edge: Paint = WOOD) => group(box([0.02, h + 0.05, w + 0.05], [0, 0, 0], edge), (() => { const m = solid(new PlaneGeometry(w, h).rotateY(Math.PI / 2).translate(0.014, h / 2 + 0.025, 0), {color: '#FFFFFF', map: print(Math.round(w * 800), Math.round(h * 800), draw), chalk: 0.3}); return m; })());
const hills = (sky: string, sun: string, a: string, b: string) => (c: CanvasRenderingContext2D) => {
  const [w, h] = [c.canvas.width, c.canvas.height];
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  c.fillStyle = sun; c.beginPath(); c.arc(w * 0.66, h * 0.34, w * 0.13, 0, 7); c.fill();
  c.fillStyle = a; c.beginPath(); c.moveTo(0, h * 0.62); c.quadraticCurveTo(w * 0.4, h * 0.38, w, h * 0.6); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.fillStyle = b; c.beginPath(); c.moveTo(0, h * 0.74); c.quadraticCurveTo(w * 0.6, h * 0.9, w, h * 0.68); c.lineTo(w, h); c.lineTo(0, h); c.fill();
};
const LANDSCAPE = hills('#E9D6BC', '#E58B62', '#6E9692', '#3F6B70');

/** A lamp hanging from the ceiling */
const pendant = (x: number, y: number, z: number, p: Paint): Object3D => at(group(turned([[0.02, 0.2], [0.05, 0.19], [0.17, 0.03], [0.175, 0]], p), bar([0, 0.2, 0], [0, 2.5, 0], 0.005, HOME.dark), solid(new SphereGeometry(0.045, 16, 12).translate(0, 0.05, 0), {color: '#FFE9C4', glow: 0.8})), [x, y, z]);

/** The kitchen table is where her story happens */
export const kitchen = (): Place => {
  const X = -2.0;
  const hole = [-1.72, 1.12, 1.15, 1.0] as const;
  const units = [-2.35, -1.75, -1.15, -0.55, 0.05, 0.65].map((z) => group(box([0.02, 0.68, 0.56], [X + 0.6, 0.12, z + 0.3], HOME.unit), box([0.02, 0.012, 0.16], [X + 0.625, 0.7, z + 0.3], HOME.brass)));
  const w = group(wall(-3.4, 3.4, 4.4, [hole], HOME.sage), sash(hole, HOME.cream, 2, 2));
  w.position.x = X;
  const shelfAt = X + 0.01;
  return {
    things: [
      DAY(), ...garden(), w, boards(-2.1, 5, -3.2, 3.2, HOME.floor),
      box([0.58, 0.82, 3.7], [X + 0.3, 0.08, -0.6], HOME.unit), box([0.52, 0.08, 3.7], [X + 0.26, 0, -0.6], HOME.dark), ...units,
      box([0.64, 0.035, 3.76], [X + 0.32, 0.9, -0.6], WOOD), box([0.015, 0.2, 3.7], [X + 0.008, 0.935, -0.6], HOME.tile),
      hose([[X + 0.16, 0.93, -1.14], [X + 0.16, 1.2, -1.14], [X + 0.24, 1.27, -1.14], [X + 0.32, 1.2, -1.14]], 0.011, HOME.steel),
      // Kettle, jars, a chopping board
      at(group(turned([[0, 0], [0.085, 0], [0.09, 0.02], [0.07, 0.19], [0.03, 0.215], [0, 0.22]], {color: '#C96E4B', with: '#B85F3F', chalk: 0.35, gloss: 0.3}), hose([[0.06, 0.18, 0], [0.13, 0.19, 0], [0.135, 0.08, 0], [0.085, 0.04, 0]], 0.01, HOME.dark)), [X + 0.3, 0.935, -0.25], 70),
      at(jar(0.05, 0.19, {color: '#E3D8C2', gloss: 0.15}), [X + 0.17, 0.935, 0.06]), at(jar(0.05, 0.15, {color: '#D2A66F', gloss: 0.15}), [X + 0.18, 0.935, 0.19]), at(jar(0.045, 0.12, {color: '#7A8F7B', gloss: 0.15}), [X + 0.19, 0.935, 0.31]),
      (() => { const b = box([0.02, 0.4, 0.27], [X + 0.1, 0.935, 0.66], {...WOOD, color: '#A4774F'}); b.rotation.z = 0.12; return b; })(),
      at(makePlant(0.34), [X + 0.2, 0.935, -2.05]),
      shelf(shelfAt, 1.5, 0.0, 1.05), shelf(shelfAt, 1.86, 0.0, 1.05),
      ...[0.13, 0.25, 0.37].map((z, i) => at(makeMug([{color: '#E8E0D0', chalk: 0.4}, {color: color.coral, chalk: 0.4}, {color: '#5C8A8C', chalk: 0.4}][i]!), [shelfAt + 0.11, 1.53, z], 60)),
      ...[0, 1, 2, 3, 4].map((i) => at(turned([[0, 0], [0.05, 0], [0.11, 0.014], [0.108, 0.018], [0, 0.005]], HOME.cream), [shelfAt + 0.12, 1.53 + i * 0.013, 0.74])),
      at(makePlant(0.26, {color: '#C96E4B', chalk: 0.5}), [shelfAt + 0.11, 1.89, 0.24]), at(bowl(0.1, {color: '#7FA6A3', chalk: 0.4}), [shelfAt + 0.12, 1.89, 0.58]), at(jar(0.045, 0.16, {color: '#D9C7A6'}), [shelfAt + 0.1, 1.89, 0.86]),
      // Fridge with a few papers on it
      box([0.66, 1.78, 0.68], [X + 0.34, 0, 1.68], HOME.cream), box([0.01, 0.012, 0.66], [X + 0.672, 1.15, 1.68], {color: '#B9AF9C'}), bar([X + 0.71, 1.25, 1.42], [X + 0.71, 1.55, 1.42], 0.011, HOME.steel), bar([X + 0.71, 0.75, 1.42], [X + 0.71, 1.05, 1.42], 0.011, HOME.steel),
      box([0.004, 0.2, 0.15], [X + 0.674, 1.36, 1.62], {color: '#F2EBDD'}), box([0.004, 0.13, 0.18], [X + 0.674, 1.4, 1.84], {color: '#E5A27F'}),
      pendant(-0.55, 1.98, 1.02, {color: '#3E6468', with: '#345659', chalk: 0.4, gloss: 0.15, bothSides: true}),
      at(makeTable(0.78, 1.5), [0.66, 0, 0.05]), makeChair(),
    ],
    light: MORNING, finish: {halo: 0.3, vignette: 0.24, contrast: 1.05},
  };
};

/** The same kitchen from her side of the table: what is beyond the laptop when the camera looks over her shoulder */
export const kitchenAcross = (): Place => {
  const clay = HOME.sage;
  const far = group(
    wall(-3.4, 3.4, 4.4, [], clay), box([0.03, 0.15, 6.6], [0.015, 0, 0], HOME.cream),
    box([0.42, 0.78, 1.7], [0.24, 0.1, 0.1], HOME.unit), ...[-0.3, 0.1, 0.5].map((z) => box([0.02, 0.62, 0.38], [0.455, 0.18, z], {...HOME.unit, color: '#3F6B6C'})), box([0.46, 0.03, 1.78], [0.25, 0.88, 0.1], WOOD),
    at(turned([[0.07, 0], [0.085, 0.1], [0.03, 0.2], [0.012, 0.26]], {color: '#5C8A8C', chalk: 0.4, gloss: 0.2}), [0.24, 0.91, -0.5]), at(turned([[0.17, 0], [0.11, 0.22]], {color: '#F4DDB4', with: '#EBCF9F', glow: 0.75, bothSides: true}), [0.24, 1.13, -0.5]),
    books(0.2, 0.91, 0.1, 7, 3), at(makePlant(0.5), [0.24, 0.91, 0.72]),
    at(frame(0.6, 0.8, LANDSCAPE), [0.012, 1.4, 0.12]), at(frame(0.34, 0.44, hills('#D9E0DA', '#F0C48A', '#90AFA6', '#5C8487')), [0.012, 1.55, -0.98]), at(makePlant(1.25), [0.4, 0, 1.55]),
  );
  return {
    things: [boards(-2.1, 5, -3.4, 3.4, HOME.floor), at(far, [3.4, 0, 0], 180), at(makeTable(0.78, 1.5), [0.66, 0, 0.05])],
    light: {...MORNING, sun: [-0.56, 0.55, -0.5], lamps: [{at: [3.16, 1.3, 0.5], reach: 1.6, color: '#FFC07A', power: 0.7}]}, finish: {halo: 0.3, vignette: 0.26, top: 0.3},
  };
};

/** Outside her own front door, where most sessions begin. She stands on the path facing +x, into the morning. */
export const frontDoor = (): Place => {
  const X = -1.5;
  const door = [-0.5, 0.12, 1.0, 2.1] as const;
  const side = [1.15, 0.95, 1.05, 1.25] as const;
  const brick: Paint = {color: '#A3A79B', with: '#949A8F', chalk: 0.7, patch: [0.3, 0.12, 0.3]};
  const front = group(
    wall(-4, 4, 5, [door, side], brick), sash(side, HOME.cream, 2, 2),
    many(new BoxGeometry(0.016, 0.062, 0.212), {...brick, color: '#ADB0A3', with: '#9DA297'}, 1900, (i, luck) => { const [c, r] = [i % 34, Math.floor(i / 34)]; const [y, z] = [0.04 + r * 0.074, -3.6 + c * 0.222 + (r % 2) * 0.111]; return [door, side].some(([a, b, w, h]) => z > a - 0.14 && z < a + w + 0.14 && y > b - 0.1 && y < b + h + 0.12) ? null : {at: [0.004 + luck('b') * 0.004, y, z]}; }),
    box([0.05, 2.28, 0.1], [0.02, 0, -0.55], HOME.cream), box([0.05, 2.28, 0.1], [0.02, 0, 0.55], HOME.cream), box([0.05, 0.1, 1.2], [0.02, 2.22, 0], HOME.cream), box([0.5, 0.1, 1.5], [0.36, 2.42, 0], HOME.unit),
    // The hall behind the open door
    box([0.05, 3, 2], [-1.6, 0, 0], {color: '#6E7C76', chalk: 0.5}), box([1.6, 0.05, 1.4], [-0.9, 0.07, 0], HOME.floor), at(box([0.05, 2.07, 0.97], [0, 0.135, -0.48], {color: '#C96E4B', with: '#B96141', chalk: 0.4, gloss: 0.1}), [-0.2, 0, 0.48], -76),
    box([0.7, 0.12, 1.5], [0.35, 0, 0], {color: '#B9B2A4', with: '#A8A194', patch: [0.3, 0.2, 0.3], chalk: 0.6}),
    at(makePlant(0.85, {color: '#4F6F70', chalk: 0.5}), [0.34, 0, -1.05]), at(makePlant(0.6, {color: '#4F6F70', chalk: 0.5}), [0.3, 0, 0.98]),
  );
  front.position.x = X;
  return {
    things: [makeSky({low: '#FFE0B4', mid: '#E4D5C0', high: '#9DB7C2', glow: '#FFE9C2', cloud: 0.5}), front, ground(14, 14, [3, -0.004, 0], {...SPRING.near}), box([9, 0.02, 1.35], [3, -0.01, 0], {color: '#BDB3A0', with: '#AAA08D', patch: [0.3, 0.2, 0.3], chalk: 0.6})],
    light: {...MORNING, sun: [0.72, 0.42, 0.52], sunColor: '#FFC88E', sunPower: 0.95, sky: '#8C9CA8', ground: '#7C7060', air: '#EBD3B4', rim: 0.6, shadow: {at: [0, 1, 0], size: 2.9}}, finish: {halo: 0.55, vignette: 0.2, top: 0.2, haloColor: '#FFC796'},
  };
};

/** A sofa, a lamp and the end of the day */
export const livingRoom = (): Place => {
  const X = -1.25;
  const sofa: Paint = {color: '#4E7478', with: '#44686C', chalk: 0.6, patch: [0.3, 0.3, 0.3]};
  const w = wall(-3, 3, 4.4, [], HOME.clay);
  w.position.x = X;
  const soft = (a: V, b: V, r: number, by: number, dir: V) => limb(a, b, r, r, 0.03, {flat: {dir, by}});
  return {
    things: [
      w, boards(-1.3, 5, -3, 3, HOME.floor), box([2.3, 0.014, 3.1], [0.55, 0, 0], {color: '#D8C6AA', with: '#C7B392', chalk: 0.9, patch: [0.06, 0.06, 0.5]}),
      solid(sculpt([soft([-0.14, 0.27, -0.82], [-0.14, 0.27, 0.82], 0.17, 2.15, [1, 0, 0]), soft([-0.5, 0.6, -0.84], [-0.5, 0.6, 0.84], 0.16, 1.7, [0, 1, 0]), soft([-0.14, 0.42, -0.98], [-0.14, 0.42, -0.98], 0.13, 2.9, [1, 0, 0]), soft([-0.14, 0.42, 0.98], [-0.14, 0.42, 0.98], 0.13, 2.9, [1, 0, 0]), limb([-0.3, 0.52, 0.98], [0.1, 0.52, 0.98], 0.1, 0.1, 0.05), limb([-0.3, 0.52, -0.98], [0.1, 0.52, -0.98], 0.1, 0.1, 0.05)], 0.022), sofa),
      solid(sculpt([egg([-0.3, 0.64, -0.62], [[0.85, 0.5, 0], 0.07], [[-0.5, 0.85, 0], 0.2], [[0, 0, 1], 0.2], 0.01)], 0.014), {color: '#D9A05B', with: '#C98F4B', chalk: 0.7}),
      solid(sculpt([egg([-0.3, 0.64, 0.66], [[0.85, 0.5, 0.1], 0.07], [[-0.5, 0.85, 0], 0.19], [[0, 0, 1], 0.19], 0.01)], 0.014), {color: '#E4D9C4', with: '#D3C6AE', chalk: 0.7}),
      // Floor lamp
      bar([-0.75, 0, 1.45], [-0.75, 1.5, 1.45], 0.011, HOME.brass), turned([[0.13, 0], [0.13, 0.02], [0, 0.02]], HOME.brass).translateX(-0.75).translateZ(1.45), at(turned([[0.19, 0], [0.13, 0.25]], {color: '#F4DDB4', with: '#EBCF9F', glow: 0.72, bothSides: true}), [-0.75, 1.42, 1.45]),
      at(frame(0.62, 0.82, LANDSCAPE), [X + 0.012, 1.32, -0.42]), at(frame(0.34, 0.44, hills('#D9E0DA', '#F0C48A', '#90AFA6', '#5C8487')), [X + 0.012, 1.55, 0.38]),
      at(makePlant(0.95), [-0.85, 0, -1.55]),
      // A low table
      box([0.5, 0.03, 0.95], [1.05, 0.36, 0.1], WOOD), ...([[0.86, -0.3], [1.24, -0.3], [0.86, 0.5], [1.24, 0.5]] as const).map(([x, z]) => bar([x, 0.36, z], [x, 0, z], 0.014, HOME.dark)),
      at(makeMug({color: '#E8E0D0', chalk: 0.4, gloss: 0.15}), [1.0, 0.39, 0.38], 30), books(1.1, 0.39, -0.24, 1),
    ],
    light: {...MORNING, sun: [0.62, 0.42, 0.66], sunColor: '#FFC38A', sunPower: 0.6, sky: '#7F7F8A', ground: '#6B5751', lamps: [{at: [-0.75, 1.5, 1.45], reach: 3.4, color: '#FFC07A', power: 1}]},
    finish: {halo: 0.4, vignette: 0.32},
  };
};

/** A corner of the spare room with a desk */
export const homeOffice = (): Place => {
  const hole = [-1.25, 0.95, 1.05, 1.25] as const;
  const w = group(wall(-3, 3, 4.4, [hole], HOME.blue), sash(hole, HOME.cream, 2, 2));
  w.position.x = -1.5;
  return {
    things: [
      DAY(), ...garden(), w, boards(-1.6, 5, -3, 3, HOME.floor), at(makeTable(0.7, 1.45, {...WOOD, color: '#C39A70'}), [0.62, 0, 0]), makeChair({color: '#D9CFBE', with: '#C9BEAA', chalk: 0.45}),
      at(shelf(0, 0, 0, 1.3), [-1.49, 1.42, 0.25]), at(shelf(0, 0, 0, 1.3), [-1.49, 1.82, 0.25]), books(-1.39, 1.45, 0.34, 9), books(-1.39, 1.85, 0.84, 11, 2), at(makePlant(0.3), [-1.38, 1.45, 1.3]), at(makePlant(0.24), [-1.38, 1.85, 0.5]),
      at(frame(0.36, 0.48, LANDSCAPE), [-1.485, 0.82, 0.9]), at(makeMug(), [0.58, 0.74, -0.42], 40), books(0.75, 0.74, 0.46, 4, 1),
      // Desk lamp
      bar([0.86, 0.74, 0.44], [0.9, 1.12, 0.5], 0.008, HOME.dark), bar([0.9, 1.12, 0.5], [0.72, 1.3, 0.4], 0.008, HOME.dark), at(turned([[0.07, 0], [0.02, 0.09]], {color: color.coral, chalk: 0.4, bothSides: true}), [0.7, 1.25, 0.39]),
    ],
    light: {...MORNING, sky: '#8F9DA8'}, finish: {vignette: 0.26},
  };
};

/** Early, curtains half open, kit on the bed */
export const bedroom = (): Place => {
  const hole = [0.1, 0.95, 1.15, 1.35] as const;
  const w = group(wall(-3, 3, 4.4, [hole], {...HOME.clay, color: '#B7A59A', with: '#AA978C'}), sash(hole, HOME.cream, 2, 2));
  w.position.x = -1.7;
  const linen: Paint = {color: '#E9E1D3', with: '#D9D0C0', chalk: 0.5, patch: [0.3, 0.3, 0.3], thin: 0.1};
  const cloths = [drape(0.5, 1.85, 4, {color: '#C9B7A4', with: '#B9A693', chalk: 0.5, thin: 0.5}), drape(0.42, 1.85, 4, {color: '#C9B7A4', with: '#B9A693', chalk: 0.5, thin: 0.5})];
  return {
    things: [
      DAY(), ...garden(), w, boards(-1.8, 5, -3, 3, HOME.floor), bar([-1.55, 2.46, -0.2], [-1.55, 2.46, 1.6], 0.011, HOME.brass), ...cloths.map((c, i) => at(group(c.mesh), [-1.55, 2.45, i ? 1.45 : -0.02], 90)),
      // The bed, along the wall on the left
      box([2.0, 0.26, 1.35], [-0.5, 0.06, -1.55], WOOD), box([2.02, 0.9, 0.06], [-0.5, 0.1, -2.26], WOOD),
      solid(sculpt([limb([-1.36, 0.43, -1.5], [0.36, 0.43, -1.5], 0.15, 0.15, 0.05, {flat: {dir: [0, 0, 1], by: 4.4}}), ...[-1.1, -0.1].map((x) => egg([x, 0.62, -2.02], [[1, 0, 0], 0.37], [[0, 0.9, 0.3], 0.09], [[0, -0.3, 0.9], 0.21], 0.02))], 0.024), linen),
      solid(sculpt([limb([-1.36, 0.47, -1.2], [0.36, 0.47, -1.2], 0.14, 0.14, 0.05, {flat: {dir: [0, 0, 1], by: 2.9}})], 0.024), {color: '#5F8486', with: '#527678', chalk: 0.7}),
      at(makeShoe(1), [0.15, 0, -0.55], -25), at(makeShoe(-1), [0.16, 0, -0.68], -18), at(makeGoggles(), [0.05, 0.61, -1.05], 200),
      box([0.42, 0.5, 0.42], [-1.42, 0, 1.9], WOOD), at(turned([[0.11, 0], [0.07, 0.17]], {color: '#F4DDB4', glow: 0.6, bothSides: true}), [-1.42, 0.68, 1.9]), bar([-1.42, 0.5, 1.9], [-1.42, 0.7, 1.9], 0.012, HOME.brass),
    ],
    move: (t) => cloths.forEach((c, i) => c.move(t + i * 2, 0.1)),
    light: {...MORNING, sunColor: '#FFC08C', sunPower: 0.7, sky: '#8891A0', ground: '#6C6062'}, finish: {vignette: 0.28, halo: 0.4},
  };
};

/** The garage: boxes, tools, and somewhere to put a bike */
export const garage = (): Place => {
  const brick: Paint = {color: '#8D9690', with: '#7E8983', chalk: 0.7, patch: [0.3, 0.12, 0.3]};
  const card: Paint = {color: '#B8966D', with: '#A4835C', chalk: 0.6, patch: [0.2, 0.2, 0.2]};
  return {
    things: [
      ground(9, 9, [1, 0, 0], {color: '#9A9A95', with: '#87898A', patch: [0.5, 0.3, 0.5], chalk: 0.7}), box([0.1, 4.4, 7], [-0.95, 0, 0], brick),
      many(new BoxGeometry(0.02, 0.062, 0.212), {...brick, color: '#98A19A', with: '#88938C'}, 1680, (i, luck) => { const [c, r] = [i % 29, Math.floor(i / 29)]; return {at: [-0.895 + luck('b') * 0.006, 0.04 + r * 0.074, -3.1 + c * 0.222 + (r % 2) * 0.111]}; }),
      box([0.3, 0.03, 2.1], [-0.74, 1.72, 0.1], WOOD), box([0.2, 0.14, 0.03], [-0.78, 1.58, -0.7], HOME.dark), box([0.2, 0.14, 0.03], [-0.78, 1.58, 0.9], HOME.dark),
      ...([[-0.72, '#56666F'], [-0.52, '#B9654A'], [-0.25, '#4F7E83'], [0.02, '#CDBD9E']] as const).map(([z, c]) => solid(new CylinderGeometry(0.085, 0.085, 0.18, 24).translate(-0.74, 1.84, z), {color: c, chalk: 0.5})),
      box([0.3, 0.26, 0.42], [-0.74, 1.75, 0.55], card), box([0.5, 0.42, 0.55], [-0.6, 0, -1.55], card, 5), box([0.42, 0.34, 0.46], [-0.62, 0.42, -1.52], card, -7), box([0.48, 0.3, 0.5], [-0.62, 0, 1.62], {...card, color: '#A78761'}, 8),
      // A spade and a rake, and last summer's paddling pool still in its box
      bar([-0.55, 0.02, 1.25], [-0.82, 1.35, 1.32], 0.015, WOOD), box([0.02, 0.3, 0.2], [-0.55, 0.0, 1.25], HOME.steel), bar([-0.6, 0.02, -1.1], [-0.84, 1.5, -1.06], 0.013, WOOD),
      at(hose(Array.from({length: 40}, (_, i): V => [0, Math.cos(i * 0.62) * (0.17 + (i % 3) * 0.012), Math.sin(i * 0.62) * (0.17 + (i % 3) * 0.012)]), 0.011, {color: '#5C7F5A', chalk: 0.5}), [-0.86, 1.32, -0.25]),
    ],
    light: {...MORNING, sun: [0.66, 0.34, 0.67], sunColor: '#FFC58F', sunPower: 0.86, sky: '#76828C', ground: '#6A625E', shadow: {at: [0, 0.9, 0], size: 2.7}}, finish: {halo: 0.35, vignette: 0.3, top: 0.2},
  };
};

/** The hall: hooks, a bench, and the front door with morning behind it */
export const hallway = (): Place => {
  const door = [-0.5, 0, 0.98, 2.08] as const;
  const glass = [0.62, 0.15, 0.34, 1.93] as const;
  const coat = (z: number, p: Paint, l = 0.72) => solid(sculpt([limb([0.11, 1.6, z], [0.15, 1.6 - l, z], 0.075, 0.13, 0.05), limb([0.12, 1.52, z + 0.09], [0.16, 1.04, z + 0.14], 0.048, 0.043, 0.05), limb([0.12, 1.52, z - 0.09], [0.16, 1.04, z - 0.14], 0.048, 0.043, 0.05)], 0.018), p);
  return {
    things: [
      DAY(), ...garden(), wall(-3, 3, 4.4, [door, glass], HOME.sage), sash(glass, HOME.cream, 4, 1), boards(0, 5, -3, 3, HOME.floor),
      box([0.05, 2.07, 0.97], [-0.1, 0.012, -0.01], {color: '#C96E4B', with: '#B96141', chalk: 0.4, gloss: 0.1, patch: [0.4, 0.8, 0.4]}), ...[0.18, 1.02].map((y) => box([0.02, y > 1 ? 0.88 : 0.68, 0.68], [-0.07, y, -0.01], {color: '#BE6645', chalk: 0.4})), bar([-0.05, 1.0, 0.36], [-0.05, 1.0, 0.27], 0.012, HOME.brass), box([0.012, 0.04, 0.24], [-0.06, 0.9, -0.01], HOME.brass),
      ...[-0.56, 0.5].map((z) => box([0.05, 2.14, 0.08], [0.02, 0, z], HOME.cream)), box([0.05, 0.09, 1.14], [0.02, 2.1, -0.03], HOME.cream), box([0.03, 0.15, 2.3], [0.015, 0, -1.75], HOME.cream), box([0.03, 0.15, 1.9], [0.015, 0, 2], HOME.cream),
      box([0.6, 0.018, 0.9], [0.44, 0, 0], {color: '#8F7958', with: '#77624A', patch: [0.02, 0.02, 0.02], chalk: 0.9}),
      // Hooks and coats, and a bench under them
      box([0.025, 0.09, 1.3], [0.012, 1.63, -1.35], WOOD), coat(-1.1, {color: '#3D5363', with: '#33485A', chalk: 0.6}), coat(-1.55, {color: '#D39A4E', with: '#C08840', chalk: 0.6}, 0.62),
      box([0.34, 0.035, 1.25], [0.2, 0.43, -1.38], WOOD), ...[-1.95, -0.82].map((z) => box([0.3, 0.43, 0.035], [0.2, 0, z], WOOD)),
    ],
    light: {...MORNING, sun: [0.55, 0.42, 0.72], shadow: {at: [0.4, 0.9, 0], size: 2.8}}, finish: {vignette: 0.28, halo: 0.35},
  };
};

/** The side of a public pool. She stands on the tiles facing the water, which runs along z beyond +x. Water is at y = -0.18. */
export const poolside = (): Place => {
  const tile: Paint = {color: '#D9D5C8', with: '#CCC9BD', patch: [0.3, 0.3, 0.3], chalk: 0.45, gloss: 0.22};
  const holes = [-6.4, -4, -1.6, 0.8, 3.2, 5.6].map((z) => [z, 1.5, 1.7, 2.9] as const);
  const back = wall(-10, 10, 6, holes, {color: '#C7D3CF', with: '#B7C6C3', patch: [1, 1, 1], chalk: 0.4});
  back.position.x = -3.4;
  const water = pool(34);
  water.rotation.y = Math.PI / 2;
  water.position.set(5.1, -0.18, 0);
  return {
    things: [
      makeSky({low: '#FFF0D6', mid: '#E6E5DA', high: '#BFD3D6', glow: '#FFF4DC'}), back, water, box([4, 0.3, 24], [-1.4, -0.3, 0], tile), box([0.3, 0.32, 24], [0.5, -0.3, 0], {color: '#4FA3A8', with: '#459599', chalk: 0.4, gloss: 0.3}), box([0.2, 1.6, 24], [0.56, -1.7, 0], tile),
      many(new BoxGeometry(4, 0.004, 0.012), {...tile, color: '#BDB9AC'}, 48, (i) => ({at: [-1.4, 0.001, -12 + i * 0.5]})), many(new BoxGeometry(0.012, 0.004, 24), {...tile, color: '#BDB9AC'}, 8, (i) => ({at: [-3.3 + i * 0.5, 0.001, 0]})),
      box([0.4, 0.05, 2.2], [-2.7, 0.42, -1.2], WOOD), ...[-2.1, -0.3].map((z) => box([0.36, 0.42, 0.06], [-2.7, 0, z], HOME.steel)),
      solid(sculpt([limb([-2.7, 0.52, -1.5], [-2.7, 0.52, -1.1], 0.06, 0.06, 0.03, {flat: {dir: [1, 0, 0], by: 2}})], 0.016), cloth.coral), at(hose(Array.from({length: 22}, (_, i): V => { const a = (i / 22) * Math.PI * 2; return [0.03 * Math.sin(a * 3), Math.cos(a) * 0.3, Math.sin(a) * 0.3]; }), 0.055, {color: '#E4734C', with: '#F2EADB', patch: [0.3, 0.3, 0.3], patchAmount: 1, chalk: 0.4}, true), [-3.3, 1.9, 2.95]),
    ],
    light: {sun: [0.5, 0.62, 0.6], sunColor: '#FFD9A8', sunPower: 0.68, sky: '#86A2AA', ground: '#688789', air: '#CFDCD8', haze: 70, rim: 0.45, shadow: {at: [0, 0.8, 0], size: 3}}, finish: {halo: 0.3, darks: '#06222A', vignette: 0.2},
  };
};

/** Country along a way that runs along x, with hills at -z. The camera stands at +z. */
const along = (c: Country, way: Paint, half: number, hillsAt: readonly number[], seed: number) => {
  const y = (x: number, z: number) => { const off = Math.max(0, Math.abs(z) - half); return (roll(x, z, 9, seed) * 0.35 + 0.12) * Math.min(1, off / 5) + (z < 0 ? off * off * 0.0012 : 0); };
  const back = ridges(c, hillsAt, hillsAt.map((h) => h * 0.13), 420, seed);
  back.rotation.y = -Math.PI / 2;
  return {y, parts: [land(150, 90, 150, 90, [0, -0.02, 0], y, c.near), land(150, half * 2, 75, 6, [0, 0.005, 0], (x, z) => roll(x * 6, z * 6, 2, seed) * 0.012, way), back]};
};
const OPEN_SKY = () => makeSky({low: '#F6E2C0', mid: '#B7CCCE', high: '#6C9DB0', glow: '#FFEBC6', cloud: 1, cloudLit: '#FFF6E6', cloudShade: '#BCC9CE'});
const OUTSIDE: Light = {sun: [0.42, 0.52, 0.74], sunColor: '#FFDCAC', sunPower: 0.88, sky: '#93AAB3', ground: '#74735C', air: '#D5DACF', airSun: '#FFE9C8', haze: 140, rim: 0.45, shadow: {at: [0, 0.8, 0], size: 4}};

/** A quiet country road */
export const countryRoad = (): Place => {
  const {y, parts} = along(SPRING, {color: '#83878A', with: '#75797E', patch: [1.4, 1, 0.2], chalk: 0.7, rim: 0.12}, 2.6, [45, 95, 170], 5);
  return {
    things: [OPEN_SKY(), ...parts, ...[-2.3, 2.3].map((z) => box([150, 0.012, 0.1], [0, 0.01, z], {color: '#DAD6CB', with: '#B9B8B2', patch: [0.3, 0.3, 0.1], chalk: 0.8, rim: 0})), hedge(SPRING, [-20, 0, -7.5], [75, 0, -7.5], 1.1, y), fence(-10, 74, 4.6, y, WOOD), meadow(SPRING, 3600, [-6, 26, 2.5, 7], 0.36, y, () => true, 1), meadow(SPRING, 2600, [-6, 34, -7, -2.7], 0.34, y, () => true, 2), trees(SPRING, Array.from({length: 12}, (_, i) => [-10 + i * 7 + Math.sin(i * 5) * 2, 0.3, -12 - ((i * 37) % 11), 0.9 + ((i * 13) % 5) * 0.1] as const))],
    light: OUTSIDE, finish: {halo: 0.3, vignette: 0.14, top: 0.15},
  };
};

/** A path through a park by a lake, where people walk dogs and nobody is in a hurry */
export const parkPath = (): Place => {
  const {y, parts} = along(SPRING, {color: '#C4AC8B', with: '#AE9573', patch: [0.7, 1, 0.16], chalk: 0.8, rim: 0.12}, 1.0, [70, 130], 12);
  return {
    things: [OPEN_SKY(), ...parts, meadow(SPRING, 5200, [-6, 20, -6, 3.4], 0.24, y, (_, z) => Math.abs(z) > 1, 3), trees(SPRING, [[-5, 0, -9, 1], [1.5, 0, -12, 1.15], [8, 0, -8.5, 0.95], [14, 0, -13, 1.2], [20, 0, -9, 1], [27, 0, -12, 1.1]]), hedge(SPRING, [-20, 0, -17], [50, 0, -17], 1.6, y, 2),
      ...[3.6, 15].map((x) => at(group(box([0.42, 0.04, 1.5], [0, 0.44, 0], WOOD), box([0.04, 0.36, 1.5], [-0.22, 0.52, 0], WOOD), ...[-0.6, 0.6].map((z) => box([0.38, 0.44, 0.05], [0, 0, z], HOME.dark))), [x, 0, -2.1], 270))],
    light: OUTSIDE, finish: {halo: 0.35, vignette: 0.14, top: 0.15},
  };
};

/** An ordinary office */
export const workplace = (): Place => {
  const holes = [-2.7, -1.25, 0.2, 1.65].map((z) => [z, 0.9, 1.25, 1.75] as const);
  const back = group(wall(-4, 4, 4.6, holes, {color: '#C9CBC4', with: '#BDC0BA', patch: [1.5, 1.5, 1.5], chalk: 0.4}), ...holes.map((h) => sash(h, {color: '#7B878C', chalk: 0.4}, 1, 1)));
  back.position.x = -3.3;
  const desk = (x: number, z: number) => at(group(makeTable(0.7, 1.4, {color: '#D8CDB9', with: '#CBBFAA', chalk: 0.4}), box([0.03, 0.34, 0.56], [0.12, 0.9, 0], HOME.dark), box([0.05, 0.16, 0.05], [0.13, 0.74, 0], HOME.dark), at(makeChair({color: '#4A6064', with: '#40555A', chalk: 0.5}), [-0.62, 0, 0])), [x, 0, z]);
  const tower = (x: number, z: number, w: number, h: number, c: string) => box([w, h, w], [x, -14, z], {color: c, chalk: 0.4, patch: [2, 1, 2], with: c});
  return {
    things: [
      DAY(), tower(-26, -7, 9, 20, '#A9B7BC'), tower(-34, 4, 11, 24, '#B7C2C4'), tower(-24, 9, 7, 17, '#9DADB4'), back, ground(12, 10, [1, 0, 0], {color: '#8D9896', with: '#828E8D', patch: [0.5, 0.5, 0.5], chalk: 0.7}), desk(-1.7, -1.5), desk(-1.7, 1.0), at(makePlant(1.15), [-2.7, 0, 2.6]), at(makePlant(0.9), [-2.8, 0, -0.25]),
      box([0.7, 0.9, 1.8], [-0.55, 0, -2.5], {color: '#5E7F82', chalk: 0.5}), at(makeMug(), [-0.5, 0.9, -2.0]), pendant(-1.2, 2.2, -1.2, {color: '#E6DCC9', bothSides: true}), pendant(-1.2, 2.2, 1.0, {color: '#E6DCC9', bothSides: true}),
    ],
    light: {...MORNING, sunColor: '#FFE0B8', sunPower: 0.72, sky: '#9AA6AA', ground: '#7C7871', shadow: {at: [-0.5, 1, 0], size: 3}}, finish: {vignette: 0.2},
  };
};

/** The morning of an event: racks, flags and a gate. Kept for a later episode; she has not got there yet. */
export const eventMorning = (): Place => {
  const {parts} = along(SPRING, {color: '#B7B39E', with: '#A5A28B', patch: [0.9, 1, 0.5], chalk: 0.8, rim: 0.12}, 3, [60, 120], 9);
  const sign = print(1600, 260, (c) => { c.fillStyle = color.tealDeep; c.fillRect(0, 0, 1600, 260); c.fillStyle = '#F1EDE4'; c.textAlign = 'center'; c.font = "800 190px 'Sora Studio'"; c.fillText('START', 800, 198); });
  const gate = group(...[-2.6, 2.6].map((z) => box([0.3, 3.3, 0.3], [0, 0, z], {color: color.tealDeep, chalk: 0.45})), box([0.28, 0.9, 5.5], [0, 3, 0], {color: color.tealDeep, chalk: 0.45}), at(solid(new PlaneGeometry(5.2, 0.84).rotateY(Math.PI / 2), {color: '#FFFFFF', map: sign}), [0.15, 3.45, 0]));
  const flags = bunting([-7, 3.4, -3.4], [7, 3.2, -3.4], 0.35, 34);
  const rack = (x: number, z: number) => group(bar([x - 1.6, 0.95, z], [x + 1.6, 0.95, z], 0.022, HOME.steel), ...[-1.6, 1.6].flatMap((d) => [bar([x + d, 0.95, z], [x + d, 0, z + 0.35], 0.018, HOME.steel), bar([x + d, 0.95, z], [x + d, 0, z - 0.35], 0.018, HOME.steel)]));
  return {things: [OPEN_SKY(), ...parts, at(gate, [-7, 0, 0]), rails(-6, 6, -3), flags.group, rack(-1.2, -1.7), rack(2.6, -1.7), trees(SPRING, [[-12, 0, -11, 1], [-5, 0, -13, 1.2], [3, 0, -11, 1], [10, 0, -14, 1.2]])], light: {...OUTSIDE, sunColor: '#FFCF96'}, finish: {halo: 0.4, vignette: 0.14, top: 0.15}, move: flags.move};
};


export const PLACES = {kitchen, kitchenAcross, frontDoor, livingRoom, homeOffice, bedroom, garage, hallway, poolside, countryRoad, parkPath, workplace, eventMorning} as const;
export type PlaceName = keyof typeof PLACES;
