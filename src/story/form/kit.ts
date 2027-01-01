import {random} from 'remotion';
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, Group, InstancedMesh, LinearMipmapLinearFilter, Matrix4, Mesh, PlaneGeometry, Quaternion, TubeGeometry, Vector3,
  type Color, type Material, type Object3D,
} from 'three';
import {casting} from '../stage/stage';
import {paint, type Paint} from '../stage/paint';
import {add, len, mul, sub, type V} from './v';

/** Small building blocks for places and equipment. Sizes in metres. */
const material = (p: Paint | Material) => ('color' in p && typeof p.color === 'string' ? paint(p as Paint) : (p as Material));
export const vec = (v: V) => new Vector3(...v);

/** A box by its size and the middle of its base */
export const box = (size: V, at: V, p: Paint | Material, turn = 0): Mesh => {
  const m = new Mesh(new BoxGeometry(...size).translate(0, size[1] / 2, 0), material(p));
  m.position.set(...at);
  m.rotation.y = (turn * Math.PI) / 180;
  return casting(m);
};

/** A level surface, its middle at `at` */
export const ground = (w: number, d: number, at: V, p: Paint | Material): Mesh => {
  const m = new Mesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2), material(p));
  m.position.set(...at);
  return casting(m);
};

/** A round bar between two points */
export const bar = (a: V, b: V, ra: number, p: Paint | Material, rb = ra, sides = 14): Mesh => {
  const d = sub(b, a);
  const m = new Mesh(new CylinderGeometry(rb, ra, len(d), sides), material(p));
  m.position.copy(vec(mul(add(a, b), 0.5)));
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), vec(d).normalize());
  return casting(m);
};

/** A bent tube through several points */
export const hose = (pts: readonly V[], r: number, p: Paint | Material, closed = false, steps = pts.length * 8): Mesh => casting(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts.map(vec), closed, 'centripetal'), steps, r, 10, closed), material(p)));

export const solid = (g: BufferGeometry, p: Paint | Material): Mesh => casting(new Mesh(g, material(p)));

export const group = (...parts: readonly Object3D[]): Group => {
  const g = new Group();
  g.add(...parts);
  return g;
};
export const place = <T extends Object3D>(o: T, at: V, turn = 0, scale = 1): T => {
  o.position.set(...at);
  o.rotation.y = (turn * Math.PI) / 180;
  o.scale.setScalar(scale);
  return o;
};

/** The same thing many times: `where` gives a place, a turn in degrees and a size for each, or null to leave it out */
export const many = (g: BufferGeometry, p: Paint | Material, n: number, where: (i: number, luck: (k: string) => number) => {at: V; turn?: number; size?: V; tint?: Color; tilt?: number} | null, shadows = true): InstancedMesh => {
  const list = Array.from({length: n}, (_, i) => where(i, (k) => random(`${k}-${i}`))).filter((x) => x !== null);
  const m = new InstancedMesh(g, material(p), list.length);
  const q = new Quaternion();
  const lean = new Quaternion();
  list.forEach((x, i) => {
    q.setFromAxisAngle(new Vector3(0, 1, 0), ((x.turn ?? 0) * Math.PI) / 180).multiply(lean.setFromAxisAngle(new Vector3(0, 0, 1), ((x.tilt ?? 0) * Math.PI) / 180));
    m.setMatrixAt(i, new Matrix4().compose(vec(x.at), q, new Vector3(...(x.size ?? [1, 1, 1]))));
    if (x.tint) m.setColorAt(i, x.tint);
  });
  m.frustumCulled = false;
  return shadows ? casting(m) : m;
};

/** A few blades of grass from one root, one metre tall before scaling */
export const tuft = (blades = 6): BufferGeometry => {
  const at: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < blades; i++) {
    const a = random(`ta${i}`) * 6.28;
    const r = random(`tr${i}`) * 0.16;
    const h = 0.55 + random(`th${i}`) * 0.45;
    const lean = 0.1 + random(`tl${i}`) * 0.34;
    const w = 0.028;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const [sx, sz] = [-Math.sin(a) * w, Math.cos(a) * w];
    const [mx, mz] = [x + Math.cos(a) * lean * 0.4, z + Math.sin(a) * lean * 0.4];
    const [ex, ez] = [x + Math.cos(a) * lean, z + Math.sin(a) * lean];
    const tri = [[x - sx, 0, z - sz], [x + sx, 0, z + sz], [mx + sx * 0.7, h * 0.6, mz + sz * 0.7], [x - sx, 0, z - sz], [mx + sx * 0.7, h * 0.6, mz + sz * 0.7], [mx - sx * 0.7, h * 0.6, mz - sz * 0.7], [mx - sx * 0.7, h * 0.6, mz - sz * 0.7], [mx + sx * 0.7, h * 0.6, mz + sz * 0.7], [ex, h, ez]];
    tri.forEach((p) => {
      at.push(...p);
      // Lit like the ground it grows from, so a field reads as one surface
      normal.push(Math.cos(a) * 0.35, 0.9, Math.sin(a) * 0.35);
      uv.push(0, p[1]!);
    });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  return g;
};

/** Ground with a shape: height in metres for any x and z */
export const land = (w: number, d: number, cols: number, rows: number, at: V, height: (x: number, z: number) => number, p: Paint | Material): Mesh => {
  const g = new PlaneGeometry(w, d, cols, rows).rotateX(-Math.PI / 2).translate(...at);
  const pos = g.getAttribute('position') as BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + height(pos.getX(i), pos.getZ(i)));
  g.computeVertexNormals();
  return casting(new Mesh(g, material(p)));
};

/** A picture drawn with the 2D canvas, for print on things: a calendar, a sign */
export const print = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): CanvasTexture => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  draw(canvas.getContext('2d')!);
  const t = new CanvasTexture(canvas);
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
};

/** Gentle hills from a few sines, the same every time */
export const roll = (x: number, z: number, size: number, seed = 0) =>
  Math.sin(x / size + seed) * 0.5 + Math.sin(z / size / 0.8 + seed * 2.3 + x / size / 2.1) * 0.35 + Math.sin((x + z) / size / 0.43 + seed * 5.1) * 0.15;

/** A cloth hanging in folds: metres wide and tall, its top edge at the origin. `move` makes the lower part drift. */
export const drape = (w: number, h: number, folds: number, p: Paint): {mesh: Mesh; move: (t: number, air: number) => void} => {
  const [cols, rows] = [folds * 10, 26];
  const g = new PlaneGeometry(w, h, cols, rows).translate(0, -h / 2, 0);
  const mesh = casting(new Mesh(g, paint({bothSides: true, ...p})));
  const pos = g.getAttribute('position') as BufferAttribute;
  const base = Float32Array.from(pos.array);
  return {
    mesh,
    move: (t, air) => {
      for (let i = 0; i < pos.count; i++) {
        const [x, y] = [base[i * 3]!, base[i * 3 + 1]!];
        const down = -y / h;
        const a = (x / w) * folds * Math.PI * 2;
        const wave = Math.sin(t * 0.9 - down * 2.6 + x * 2.2) * 0.6 + Math.sin(t * 1.7 - down * 4 + x * 5) * 0.25;
        pos.setXYZ(i, x + Math.sin(a * 0.5) * 0.012 + down * down * air * 0.25 * wave, y, Math.sin(a) * (0.028 + 0.012 * down) + Math.sin(a * 0.37 + 1) * 0.016 + down * down * air * (0.55 + wave * 0.45));
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
};
