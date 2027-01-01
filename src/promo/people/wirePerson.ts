import {Group, Mesh} from 'three';
import {arm, footSolids, legSolids, neckAndHead, torso, type Build} from '../../story/people/person';
import type {Pose} from '../../story/people/pose';
import {Sculpture, swell} from '../../story/form/sculpt';
import {along, cross, mix, mul, sub, unit, type V} from '../../story/form/v';
import {casting} from '../stage/stage';
import {wireMaterial, type WireLook} from '../stage/materials';
import {WireSkin, type Strand} from './wire';

/**
 * The people of the promotional films: ordinary bodies drawn in white lines,
 * who wear and hold real things. They are anyone, so they have no face, no
 * clothes and no name. Movement comes from the same solved joints as every
 * other EverydayTri athlete.
 */
export type WirePerson = {
  readonly group: Group;
  readonly look: (l: Partial<WireLook>) => void;
  /** `feet` false leaves the feet out, for shoes. `hands` draws every finger, for close work. */
  readonly pose: (p: Pose) => void;
};
export type WireOptions = Build & {readonly feet?: boolean; readonly hands?: boolean; /** Metres between lines: 0.024 for a whole figure */ readonly line?: number};

const strandsOf = (given: Pose, o: WireOptions): Strand[] => {
  const line = o.line ?? 0.024;
  const inward = o.curve * 0.021;
  const p: Pose = {...given, arms: given.arms.map((a) => ({...a, shoulder: along(a.shoulder, [given.high.right, -a.side * inward]), elbow: along(a.elbow, [given.high.right, -a.side * inward * 0.5])})) as unknown as Pose['arms']};
  const {axis, low, high, hips, chest, head} = p;
  const s = (t: number): V => along(hips, [axis, t]);
  const bodyFront = (t: number) => unit(mix(low.belly, high.belly, t));
  const top = neckAndHead(p, o);
  const h = (x: number, y: number): V => along(head.ear, [head.face, x], [head.crown, y]);
  const out: Strand[] = [
    {path: [s(-0.03), s(0.16), s(0.34), along(chest, [axis, 0.0])], front: [bodyFront(0), bodyFront(0.35), bodyFront(0.75), bodyFront(1)], solids: torso(p, o), step: line, round: 52, lines: 40, capStart: true, capEnd: true, reach: 0.2},
    {path: [along(chest, [axis, -0.085], [high.belly, -0.012]), along(chest, [axis, 0.0], [high.belly, -0.006]), h(-0.01, -0.03)], front: [high.belly, high.belly, head.face], solids: top.slice(0, 2), step: line * 0.85, round: 28, lines: 20, reach: 0.1},
    // Ears would break the rings, so the head is left clean
    {path: [h(0.004, -0.012), h(-0.006, 0.05)], front: [head.face, head.face], solids: top.slice(2, 8), step: line * 0.8, round: 36, lines: 24, capStart: true, capEnd: true, reach: 0.12},
  ];
  p.arms.forEach((a) => {
    const all = arm(a, o, o.hands ?? false);
    const back = unit(cross(a.palm, a.fingers));
    const bow = unit(sub(a.elbow, mix(a.shoulder, a.wrist, 0.5)));
    const inside = along(a.shoulder, [high.right, -a.side * 0.055], [axis, -0.012]);
    out.push({path: [inside, along(a.shoulder, [unit(sub(a.elbow, a.shoulder)), 0.03]), a.elbow, along(a.wrist, [a.fingers, 0.02])], front: [bow, bow, bow, mul(a.palm, -1)], solids: all.slice(0, 4), step: line, round: 26, lines: 13, reach: 0.09});
    const fingers = o.hands ? 12 : 2;
    out.push({path: [along(a.wrist, [a.fingers, -0.006]), along(a.wrist, [a.fingers, 0.078])], front: [back, back], solids: all.slice(4, 5), step: line * 0.5, round: 20, lines: 12, capStart: true, capEnd: true, reach: 0.05});
    const chains = o.hands ? [0, 1, 2, 3].map((i) => all.slice(5 + i * 3, 8 + i * 3)) : [all.slice(5, 7)];
    chains.push(all.slice(5 + fingers, 7 + fingers));
    for (const c of chains) out.push({path: [c[0]!.a, ...c.map((x) => x.b)], front: [back, back, back, back], solids: c, step: line * 0.5, round: 12, lines: o.hands ? 6 : 8, capEnd: true, reach: 0.03});
  });
  p.legs.forEach((l) => {
    const front = l.front;
    out.push({path: [along(l.hip, [unit(sub(l.knee, l.hip)), 0.03]), l.knee, along(l.ankle, [unit(sub(l.knee, l.ankle)), -0.04])], front: [front, front, front], solids: legSolids(l, o), step: line, round: 32, lines: 16, capStart: true, reach: 0.12});
    if (o.feet === false) return;
    const f = footSolids(l, -0.004).upper;
    const q = (x: number, y: number): V => along(l.ankle, [l.toe, x], [l.top, y]);
    out.push({path: [q(-0.03, -0.022), q(0.06, -0.038), q(0.13, -0.055), q(0.165, -0.06)], front: [l.top, l.top, l.top, l.top], solids: f, step: line * 0.7, round: 24, lines: 12, capStart: true, capEnd: true, reach: 0.08});
  });
  return out;
};

export const makeWirePerson = (o: WireOptions, look?: Partial<WireLook>): WirePerson => {
  const skin = new WireSkin();
  const material = wireMaterial(look);
  const mesh = casting(new Mesh(skin.geometry, material.material));
  mesh.frustumCulled = false;
  // The same body a little smaller, without lines, so no gap ever shows where two parts meet
  const core = new Sculpture();
  const inner = casting(new Mesh(core.geometry, material.plain));
  inner.frustumCulled = false;
  const group = new Group();
  group.add(mesh, inner);
  return {
    group,
    look: material.set,
    pose: (p) => {
      const strands = strandsOf(p, o);
      skin.shape(strands);
      core.shape(strands.flatMap((s) => s.solids).map((s) => swell(s, -0.0045)), o.hands ? 0.011 : 0.015);
    },
  };
};
