import {BoxGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Shape, type Texture} from 'three';
import {many} from '../../story/form/kit';
import {matter, screenMaterial, stuff, type Showing} from '../stage/materials';
import {casting} from '../stage/stage';

/**
 * A plain phone and a plain laptop, unbranded, with real pictures of the
 * product on their screens. Sizes are in metres and true to life.
 */
const rounded = (w: number, h: number, r: number) => {
  const s = new Shape();
  const [x, y] = [-w / 2, -h / 2];
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};
/** A slab with round corners and a small bevel, lying in x and y, its middle at the origin */
export const slab = (w: number, h: number, d: number, r: number, bevel = Math.min(d * 0.35, 0.002)) => {
  const g = new ExtrudeGeometry(rounded(w - bevel * 2, h - bevel * 2, Math.max(0.0005, r - bevel)), {depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 14});
  return g.translate(0, 0, -d / 2 + bevel);
};

export type Device = {
  readonly group: Group;
  /** Puts a picture on the screen; `b` is the one that comes after it */
  readonly show: (a: Texture | null, s?: Showing, b?: Texture | null) => void;
  /** Width and height of the display in metres */
  readonly display: readonly [number, number];
};

export const PHONE = {w: 0.0736, h: 0.1582, d: 0.0082, edge: 0.0028} as const;
/** Stands upright, facing +z */
export const makePhone = (): Device => {
  const group = new Group();
  const body = casting(new Mesh(slab(PHONE.w, PHONE.h, PHONE.d, 0.0125, 0.0018), stuff.graphite()));
  const [w, h] = [PHONE.w - PHONE.edge * 2, PHONE.h - PHONE.edge * 2];
  const glass = new Mesh(slab(PHONE.w - 0.0022, PHONE.h - 0.0022, 0.0006, 0.0115, 0.0002).translate(0, 0, PHONE.d / 2), matter({color: '#0A0E12', rough: 0.25}));
  const screen = screenMaterial(h / w, 0.0098 / w);
  const face = new Mesh(new PlaneGeometry(w, h).translate(0, 0, PHONE.d / 2 + 0.00042), screen.material);
  const metal = stuff.metal();
  const key = (y: number, l: number, s: number) => {
    const m = casting(new Mesh(new BoxGeometry(0.0012, l, 0.0026), metal));
    m.position.set(s * (PHONE.w / 2 + 0.0003), y, 0);
    return m;
  };
  group.add(body, glass, face, key(0.025, 0.018, 1), key(0.034, 0.011, -1), key(0.018, 0.011, -1));
  return {group, show: screen.show, display: [w, h]};
};

export const LAPTOP = {w: 0.318, d: 0.222, h: 0.0125} as const;
/** Stands on y = 0 with its hinge at the origin: the keyboard reaches towards +z and the screen faces +z. `open` in degrees. */
export const makeLaptop = (): Device & {readonly open: (deg: number) => void; readonly lid: Group} => {
  const group = new Group();
  const shell = matter({color: '#56636C', rough: 0.4, metal: 0.45});
  const base = casting(new Mesh(slab(LAPTOP.w, LAPTOP.d, LAPTOP.h, 0.011, 0.002).rotateX(-Math.PI / 2).translate(0, LAPTOP.h / 2, LAPTOP.d / 2), shell));
  const well = new Mesh(slab(0.274, 0.104, 0.0006, 0.004, 0.0002).rotateX(-Math.PI / 2).translate(0, LAPTOP.h, 0.073), matter({color: '#2A343B', rough: 0.8}));
  const keys = many(slab(0.0158, 0.0158, 0.0016, 0.0022, 0.0004).rotateX(-Math.PI / 2), stuff.dark(), 70, (i) => {
    const [row, col] = [Math.floor(i / 14), i % 14];
    if (row === 4 && col > 3 && col < 10) return col === 4 ? {at: [0, LAPTOP.h + 0.001, 0.034 + row * 0.0195], size: [6.9, 1, 1]} : null;
    return {at: [(col - 6.5) * 0.0192, LAPTOP.h + 0.001, 0.034 + row * 0.0195]};
  });
  const pad = new Mesh(slab(0.118, 0.07, 0.0006, 0.005, 0.0002).rotateX(-Math.PI / 2).translate(0, LAPTOP.h, 0.173), matter({color: '#4B5861', rough: 0.45, metal: 0.3}));
  const lid = new Group();
  lid.position.set(0, LAPTOP.h * 0.75, 0.003);
  const H = 0.212;
  const back = casting(new Mesh(slab(LAPTOP.w, H, 0.0062, 0.011, 0.0016).translate(0, H / 2, -0.0031), shell));
  const bezel = new Mesh(slab(LAPTOP.w - 0.004, H - 0.004, 0.0005, 0.0095, 0.0002).translate(0, H / 2, 0.0001), matter({color: '#0A0E12', rough: 0.35}));
  const [w, h] = [LAPTOP.w - 0.014, H - 0.016];
  const screen = screenMaterial(h / w, 0.0055 / w);
  const face = new Mesh(new PlaneGeometry(w, h).translate(0, H / 2 + 0.001, 0.00052), screen.material);
  lid.add(back, bezel, face);
  group.add(base, well, keys, pad, lid);
  const open = (deg: number) => void (lid.rotation.x = ((90 - deg) * Math.PI) / 180);
  open(112);
  return {group, show: screen.show, display: [w, h], open, lid};
};

/** A sheet of glass or card that floats: a picture on a thin slab, facing +z */
export const makeCard = (w: number, h: number, map: Texture, o: {readonly corner?: number; readonly depth?: number; readonly edge?: string} = {}) => {
  const group = new Group();
  const depth = o.depth ?? 0.006;
  const corner = o.corner ?? 0.018;
  const body = casting(new Mesh(slab(w, h, depth, corner, 0.0015), matter({color: o.edge ?? '#3B464E', rough: 0.5})));
  const face = screenMaterial(h / w, corner / w);
  face.show(map, {glare: 0.6});
  const front = new Mesh(new PlaneGeometry(w, h).translate(0, 0, depth / 2 + 0.0006), face.material);
  group.add(body, front);
  return {group, show: face.show, fade: (k: number) => void ((body.material as MeshStandardMaterial).color.set(o.edge ?? '#3B464E').multiplyScalar(k), face.show(map, {dim: k, glare: 0.6}))};
};
