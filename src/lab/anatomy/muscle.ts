import {Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Quaternion, SphereGeometry, Vector3, Euler} from 'three';
import {random} from 'remotion';
import {color} from '../../brand/tokens';
import {clay} from './clay';
import {cone, mesh} from './solid';
import {lit} from './vessel';

/**
 * Between the strands of a muscle fibre, in micrometres. The growth is the
 * published average, not a dramatic guess: endurance training raised
 * mitochondrial content by 23 ± 5% across the studies pooled by Mølmen,
 * Almquist and Skattebo (Sports Medicine, 2025), and 26 to 32 is 23%.
 */
export const BEFORE = 26;
export const AFTER = 32;

/** One mitochondrion, opened at the front to show the folded inner membrane */
const organelle = () =>
  mesh([cone([-0.03, -0.38, 0], [0.02, 0, 0], 0.3, 0.3), cone([0.02, 0, 0], [-0.03, 0.38, 0], 0.3, 0.3)], 0.016, 0, (d, x, y, z) => {
    const fold = Math.sin(y * 31 + 1.1 * Math.sin(x * 8 + y * 3));
    const ridge = Math.min(1, Math.max(0, fold * 1.5 + 0.3));
    // Folds reach in from alternate sides, as they do under a microscope
    const reach = Math.sin(y * 15.5 + 0.8) > 0 ? x + 0.2 : 0.2 - x;
    const floor = -0.15 + 0.21 * ridge * Math.min(1, Math.max(0, reach * 5));
    const hollow = Math.max(d + 0.055, floor - z);
    return Math.max(d, z - 0.1, -hollow);
  });

export type Slot = {readonly at: Vector3; readonly turn: Quaternion; readonly size: Vector3; /** Order of arrival: the first 26 are there from the start */ readonly order: number};
export const SLOTS: readonly Slot[] = (() => {
  const places = Array.from({length: 6}, (_, col) => Array.from({length: col === 1 || col === 3 ? 6 : 5}, (_r, row) => ({col, row}))).flat();
  // New ones appear across the whole picture, never in one corner
  const late = [3, 9, 14, 18, 24, 29];
  return places.map(({col, row}, i) => {
    const r = (k: string) => random(`${k}${i}`) - 0.5;
    const tall = col === 1 || col === 3;
    return {
      at: new Vector3((col - 2.5) * 1.3 + 0.12 + r('x') * 0.34, 3.4 - row * (tall ? 1.36 : 1.56) - (tall ? 0 : 0.3) + r('y') * 0.34, 0.62 + r('z') * 0.75),
      turn: new Quaternion().setFromEuler(new Euler(r('a') * 0.4, r('b') * 0.6, r('c') * 1.1)),
      size: new Vector3(1 + r('w') * 0.3, 0.92 + r('h') * 0.5, 1),
      order: late.includes(i) ? BEFORE + late.indexOf(i) : 0,
    };
  });
})();

export const makeMuscle = () => {
  const group = new Group();
  const fog = [14.5, 22, color.carbon] as const;
  const strand = clay({
    tint: color.suit, shade: color.tealInk, rim: color.teal, edge: 0.4, bounce: color.tealInk, gloss: 0.06, fog,
    // The stripes that give this kind of muscle its name: one repeat is one sarcomere
    pattern: `float rep = fract(vPlace.y / 2.3);
      float band = smoothstep(0.16, 0.24, rep) * (1.0 - smoothstep(0.76, 0.84, rep));
      float line2 = 1.0 - smoothstep(0.0, 0.022, min(rep, 1.0 - rep));
      float thread = 0.5 + 0.5 * sin(atan(vPlace.z, vPlace.x) * 34.0);
      base = mix(base, uRim * 0.72, 0.55 * (1.0 - band));
      base = mix(base, uShade, 0.3 * band + 0.75 * line2 + 0.16 * thread);`,
  });
  const strands = new InstancedMesh(lit(new CylinderGeometry(0.52, 0.52, 26, 40, 1)), strand, 24);
  const [m, q, one] = [new Matrix4(), new Quaternion(), new Vector3(1, 1, 1)];
  for (let i = 0; i < 24; i++) {
    const [col, row] = [i % 8, Math.floor(i / 8)];
    strands.setMatrixAt(i, m.compose(new Vector3((col - 3) * 1.3 + 0.12 + (row % 2) * 0.65, random(`s${i}`) * 0.5, -row * 1.15), q, one));
  }
  const bodies = new InstancedMesh(
    organelle(),
    clay({tint: color.coral, shade: color.coralDeep, rim: color.coralLight, edge: 0.55, gloss: 0.3, fog, pattern: 'float deep = smoothstep(-0.14, 0.05, vPlace.z); float inner = smoothstep(0.03, 0.06, 0.3 - length(vPlace.xz)) ; base = mix(base, mix(uShade * 0.7, uRim, deep), inner * step(vPlace.z, 0.085));'}),
    AFTER,
  );
  const DROPS = AFTER * 4;
  const oxygen = new InstancedMesh(lit(new SphereGeometry(0.05, 12, 8)), clay({tint: color.chalk, shade: color.mist, rim: color.chalk, edge: 0.8, fog}), DROPS);
  for (const o of [strands, bodies, oxygen]) o.frustumCulled = false;
  group.add(strands, bodies, oxygen);
  const tone = new Color();
  const size = new Vector3();
  return {
    group,
    /** `t` seconds, `weeks` 0 to 1 through the training block */
    update: (t: number, weeks: number) => {
      SLOTS.forEach((s, i) => {
        const late = s.order >= BEFORE;
        const k = late ? Math.min(1, Math.max(0, weeks * 1.5 - ((s.order - BEFORE) / (AFTER - BEFORE)) * 0.5)) : 1;
        const grown = k * k * (3 - 2 * k);
        // Each new one is bright when it arrives, then settles to the same coral as the rest
        bodies.setColorAt(i, tone.setScalar(late ? 1.22 + 0.5 * (1 - weeks) : 0.8));
        bodies.setMatrixAt(i, m.compose(s.at, s.turn, size.copy(s.size).multiplyScalar(Math.max(0.0001, grown))));
        for (let d = 0; d < 4; d++) {
          const r = (key: string) => random(`${key}${i}-${d}`);
          const go = (r('go') + t * 0.42) % 1;
          const e = go * go * (3 - 2 * go);
          const a = r('a') * 6.28;
          const from = new Vector3(s.at.x + Math.cos(a) * 1.1, s.at.y + 1.5 + Math.sin(a) * 0.7, s.at.z + 1.6 + r('z'));
          const to = new Vector3(s.at.x + (r('tx') - 0.5) * 0.2, s.at.y + (r('ty') - 0.5) * 0.6, s.at.z + 0.1);
          const shrink = Math.min(1, go * 6) * Math.min(1, (1 - go) * 5) * (late ? grown : 1);
          oxygen.setMatrixAt(i * 4 + d, m.compose(from.lerp(to, e), q, size.setScalar(Math.max(0.0001, shrink))));
        }
      });
      bodies.instanceMatrix.needsUpdate = oxygen.instanceMatrix.needsUpdate = true;
      if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
    },
  };
};
