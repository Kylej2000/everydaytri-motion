import {BackSide, BufferAttribute, CatmullRomCurve3, Color, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, Quaternion, SphereGeometry, TubeGeometry, PerspectiveCamera, Vector2, Vector3, type BufferGeometry} from 'three';
import {random} from 'remotion';
import {color} from '../../../../src/brand/tokens';
import {clay} from './clay';

/** Gives a plain Three shape the one extra attribute our material reads */
export const lit = <T extends BufferGeometry>(g: T): T => {
  g.setAttribute('open', new BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(1), 1));
  return g;
};

const LENGTH = 46;
const PATH = new CatmullRomCurve3([[0, 0, 4], [0.1, 0.1, -4], [-1.1, 0.5, -12], [0.7, 1.3, -20], [1.5, 0.2, -28], [0.1, -0.5, -36], [0, 0, -44]].map(([x, y, z]) => new Vector3(x, y, z)));
const CELLS = 190;
/** A red blood cell: a disc, thinner in the middle on both sides */
const discProfile = () => {
  const half = Array.from({length: 15}, (_, i) => {
    const r = i / 14;
    return new Vector2(r * 0.3, 0.3 * Math.sqrt(Math.max(0, 1 - r * r)) * (0.2 + 0.68 * r * r - 0.3 * r ** 4) * 1.12);
  });
  return [...half.map((p) => new Vector2(p.x, -p.y)), ...half.slice(0, -1).reverse()];
};

/** Inside an artery, drifting with the blood. Distances are in vessel radii. */
export const makeVessel = () => {
  const group = new Group();
  const fog = [5, 21, color.coralInk] as const;
  const wall = clay({tint: color.coralDeep, shade: color.coralInk, rim: color.coral, edge: 0.14, bounce: color.coralInk, gloss: 0.05, fog, side: BackSide, pattern: 'float a = atan(vNormal2.y, vNormal2.x); base = mix(base, uShade, 0.45 * smoothstep(0.55, 1.0, sin(vWorld.z * 2.6 + sin(a * 9.0) * 1.4) * 0.5 + 0.5));'});
  const tube = new Mesh(lit(new TubeGeometry(PATH, 220, 1.35, 48)), wall);
  const cells = new InstancedMesh(lit(new LatheGeometry(discProfile(), 30)), clay({tint: color.coral, shade: color.coralDeep, rim: color.coralLight, edge: 0.75, gloss: 0.25, fog}), CELLS);
  const oxygen = new InstancedMesh(lit(new SphereGeometry(0.042, 12, 8)), clay({tint: color.chalk, shade: color.mist, rim: color.chalk, edge: 0.8, fog}), CELLS * 3);
  for (const m of [cells, oxygen]) m.frustumCulled = false;
  const tone = new Color();
  for (let i = 0; i < CELLS; i++) cells.setColorAt(i, tone.setScalar(0.78 + 0.35 * random(`tone${i}`)));
  group.add(tube, cells, oxygen);
  const [m, q, spin, one] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3(1, 1, 1)];
  const at = (u: number) => {
    const t = Math.min(0.999, Math.max(0.001, u));
    return {p: PATH.getPointAt(t), dir: PATH.getTangentAt(t)};
  };
  const place = (i: number, t: number) => {
    const r = (key: string) => random(`${key}${i}`);
    // Blood moves quickest in the middle of the vessel
    const out = Math.sqrt(r('r')) * 0.98;
    const u = ((r('u') + (t * (1 - 0.45 * out * out) * 8.4) / LENGTH) % 1) * 0.98 + 0.01;
    const {p, dir} = at(u);
    const side = new Vector3(0, 1, 0).cross(dir).normalize();
    const up = dir.clone().cross(side);
    const a = r('a') * 2 * Math.PI + t * 0.25;
    // Leave a small clear path along the middle, so nothing fills the lens
    const away = 0.48 + out * 0.6;
    const c = p.add(side.multiplyScalar(Math.cos(a) * away)).add(up.multiplyScalar(Math.sin(a) * away));
    spin.set(r('sx') - 0.5, r('sy') - 0.5, r('sz') - 0.5).normalize();
    q.setFromAxisAngle(spin, r('s') * 6.28 + t * (0.5 + r('v') * 1.3));
    const seats = [0, 1, 2].map((k) => {
      const b = k * 2.09 + r('o') * 6;
      return new Vector3(Math.cos(b) * 0.2, k % 2 ? -0.1 : 0.1, Math.sin(b) * 0.2).applyQuaternion(q).add(c);
    });
    return {c, seats};
  };
  const look = (t: number, camera: PerspectiveCamera) => {
    const eye = 0.06 + t * 0.135;
    camera.position.copy(at(eye).p);
    camera.up.set(Math.sin(t * 0.35) * 0.25, 1, 0);
    camera.lookAt(at(eye + 0.11).p);
  };
  return {
    group,
    look,
    place,
    /** `t` seconds since the shot began */
    update: (t: number, camera: PerspectiveCamera) => {
      for (let i = 0; i < CELLS; i++) {
        const {c, seats} = place(i, t);
        cells.setMatrixAt(i, m.compose(c, q, one));
        seats.forEach((seat, k) => oxygen.setMatrixAt(i * 3 + k, m.compose(seat, q, one)));
      }
      cells.instanceMatrix.needsUpdate = oxygen.instanceMatrix.needsUpdate = true;
      look(t, camera);
    },
  };
};

export const VESSEL_LENS = 62;
/** Follows one oxygen particle on screen, so a label can point at a real one. Picks a particle that stays in clear view. */
export const followOxygen = (vessel: ReturnType<typeof makeVessel>, from: number, to: number) => {
  const lens = new PerspectiveCamera(VESSEL_LENS, 1080 / 1920, 0.02, 80);
  const see = (i: number, k: number, t: number) => {
    vessel.look(t, lens);
    lens.updateMatrixWorld();
    const {c, seats} = vessel.place(i, t);
    const p = seats[k]!;
    const depth = p.distanceTo(lens.position);
    const facing = c.distanceTo(lens.position) - depth;
    const s = p.clone().project(lens);
    return {x: (s.x * 0.5 + 0.5) * 1080, y: (0.5 - s.y * 0.5) * 1920, depth, facing, ahead: s.z < 1};
  };
  // Where every cell is at five moments, to rule out particles that pass behind one
  const moments = [0, 0.25, 0.5, 0.75, 1].map((n) => {
    const t = from + (to - from) * n;
    vessel.look(t, lens);
    return {t, eye: lens.position.clone(), cells: Array.from({length: CELLS}, (_, i) => vessel.place(i, t))};
  });
  const hidden = (i: number, k: number, {eye, cells}: (typeof moments)[number]) => {
    const p = cells[i]!.seats[k]!;
    const line = p.clone().sub(eye);
    const length = line.length();
    line.normalize();
    return cells.some(({c}, n) => {
      if (n === i) return false;
      const d = c.clone().sub(eye);
      const ahead = d.dot(line);
      return ahead > 0 && ahead < length && d.addScaledVector(line, -ahead).length() < 0.32;
    });
  };
  let [best, cost] = [[0, 0] as readonly [number, number], Infinity];
  for (let i = 0; i < CELLS; i++)
    for (let k = 0; k < 3; k++) {
      const views = moments.map((m) => see(i, k, m.t));
      const total = moments.filter((m) => hidden(i, k, m)).length * 9 + views.reduce((sum, v) => sum + (v.ahead ? 0 : 99) + Math.max(0, Math.abs(v.x - 600) - 220) / 40 + Math.max(0, Math.abs(v.y - 800) - 220) / 40 + Math.abs(v.depth - 2.6) * 1.5 + (v.facing > 0.07 ? 0 : 6), 0);
      if (total < cost) [best, cost] = [[i, k], total];
    }
  return (t: number) => see(best[0], best[1], t);
};
