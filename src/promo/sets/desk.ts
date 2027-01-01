import {Group, Mesh, MeshStandardMaterial, PlaneGeometry, type Texture} from 'three';
import {along, cross, ease, mix, sub, unit, type V} from '../../story/form/v';
import {between, plan, type Plan} from '../../story/people/pose';
import {lerp} from '../../motion/vec';
import {LAPTOP, makeCard, makeLaptop} from '../devices/device';
import {makeWirePerson} from '../people/wirePerson';
import {box, makeChair, makeDesk, makeHelmet, makeLamp, makeMug, makePlant, makeRoadBike, makeTrainers, place} from '../props/kit';
import {advice, calendar, entryConfirmed} from '../props/papers';
import {matter, stuff} from '../stage/materials';
import {casting, studio, type Eye, type Shot} from '../stage/stage';

/** Someone at a desk at home. They face +x; the laptop faces them. Used by the opening, the clutter and the calm after it. */
export const DESK = {top: 0.735, laptop: [0.5, 0.735, 0] as V, seat: [0, 0.535, 0] as V} as const;

const feet = [{at: [0.36, 0.078, 0.12], turn: 8}, {at: [0.28, 0.078, 0.13], turn: 12}] as const;
export const SITTING = {
  /** Typing, looking at the screen */
  typing: {hips: DESK.seat, facing: 0, lean: 9, nod: 14, hands: [{at: [0.43, 0.79, 0.085], pole: [-0.3, -0.8, 0.5], palm: [0.1, -1, 0], fingers: [1, -0.12, -0.12], curl: 0.38}, {at: [0.43, 0.79, 0.085], pole: [-0.3, -0.8, 0.5], palm: [0.1, -1, 0], fingers: [1, -0.12, -0.12], curl: 0.38}], feet},
  /** Done: sits up, pleased */
  pleased: {hips: DESK.seat, facing: 0, lean: 1, nod: 3, hands: [{at: [0.36, 0.775, 0.16], pole: [-0.3, -0.8, 0.6], palm: [0, -1, 0], fingers: [1, 0, -0.35], curl: 0.3}, {at: [0.36, 0.775, 0.16], pole: [-0.3, -0.8, 0.6], palm: [0, -1, 0], fingers: [1, 0, -0.35], curl: 0.3}], feet},
  /** Now what? One hand goes to the back of the head */
  wondering: {hips: DESK.seat, facing: 0, lean: -5, tip: 2, nod: -4, look: -16, cock: 8, hands: [{at: [-0.05, 1.235, 0.13], pole: [0.25, 0.1, 1], palm: [0.2, 0.2, -1], fingers: [-0.5, 0.5, -0.55], curl: 0.3}, {at: [0.34, 0.775, 0.17], pole: [-0.3, -0.8, 0.6], palm: [0, -1, 0], fingers: [1, 0, -0.35], curl: 0.35}], feet},
  /** Too much: elbows on the desk, head in both hands */
  overwhelmed: {hips: DESK.seat, facing: 0, lean: 25, nod: 24, shrug: 0.02, hands: [{at: [0.325, 1.13, 0.118], pole: [0.45, -1, 0.5], palm: [-0.35, 0, -1], fingers: [-0.25, 1, -0.1], curl: 0.22}, {at: [0.325, 1.13, 0.118], pole: [0.45, -1, 0.5], palm: [-0.35, 0, -1], fingers: [-0.25, 1, -0.1], curl: 0.22}], feet},
  /** At ease: a hand on the mug, looking at the screen */
  settled: {hips: DESK.seat, facing: 0, lean: 4, nod: 8, hands: [{at: [0.43, 0.79, 0.085], pole: [-0.3, -0.8, 0.5], palm: [0.1, -1, 0], fingers: [1, -0.12, -0.12], curl: 0.4}, {at: [0.37, 0.8, 0.3], pole: [-0.3, -0.8, 0.5], palm: [0, 0, -1], fingers: [1, 0, -0.3], curl: 0.6}], feet},
} as const satisfies Record<string, Plan>;
export type Sitting = keyof typeof SITTING;

/** Poses in order: [second it is reached, name, seconds the move takes] */
export type Acting = readonly (readonly [at: number, pose: Sitting, over: number])[];
export const act = (acting: Acting, t: number): Plan => {
  const breath = Math.sin(t * 1.9);
  const now = acting.slice(1).reduce<Plan>((p, [at, pose, over]) => {
    const k = ease(t, at - over, at);
    return k <= 0 ? p : between(p, SITTING[pose], k);
  }, SITTING[acting[0]![1]]);
  // Nobody sits perfectly still
  return {...now, lean: (now.lean ?? 0) + breath * 0.5, nod: (now.nod ?? 0) + Math.sin(t * 1.1 + 1) * 1.1, look: (now.look ?? 0) + Math.sin(t * 0.7) * 1.6};
};

export type DeskWords = {readonly entry: Parameters<typeof entryConfirmed>[0]; readonly month: string; readonly firstWeekday: number; readonly days: number; readonly race: number; readonly terms: readonly string[]};

/** Where the camera stands once it has come round to their face. The advice is laid out from here. */
export const FACE: Eye = {at: [2.25, 1.42, 1.55], to: [0.12, 1.16, 0], fov: 40, lift: -0.12};
/**
 * Where each sheet hangs once it has arrived, as seen from FACE: metres to the
 * right of the face, above it and towards the camera, then turn and tilt. The
 * face and the top of the frame stay clear.
 */
const CLOUD: readonly {readonly make: (w: DeskWords) => Texture; readonly size: readonly [number, number]; readonly seen: V; readonly turn: number; readonly tilt: number}[] = [
  {make: advice.spreadsheet, size: [0.36, 0.256], seen: [-0.33, 0.14, -0.1], turn: 16, tilt: -5},
  {make: advice.video, size: [0.35, 0.219], seen: [0.33, 0.2, 0], turn: -16, tilt: 5},
  {make: advice.run, size: [0.235, 0.255], seen: [0.33, -0.14, 0.22], turn: -14, tilt: -5},
  {make: advice.swim, size: [0.24, 0.24], seen: [-0.32, -0.2, 0.24], turn: 15, tilt: 5},
  {make: advice.bike, size: [0.3, 0.191], seen: [0.2, -0.38, 0.6], turn: -8, tilt: 4},
  {make: (w) => advice.terms(w.terms[0]!, 'coral'), size: [0.2, 0.088], seen: [0.0, 0.3, 0.1], turn: 4, tilt: -6},
  {make: (w) => advice.terms(w.terms[1]!, 'dark'), size: [0.17, 0.075], seen: [-0.26, -0.03, 0.42], turn: 14, tilt: 7},
  {make: (w) => advice.terms(w.terms[2]!, 'dark'), size: [0.19, 0.084], seen: [0.25, 0.03, 0.38], turn: -14, tilt: 6},
  {make: (w) => advice.terms(w.terms[3]!, 'coral'), size: [0.18, 0.08], seen: [-0.17, -0.33, 0.62], turn: 8, tilt: -5},
];

export const deskSet = (words: DeskWords) => {
  const s = studio({key: [1.5, 3.1, 2.5], at: [0.15, 0.9, 0], power: 62, spread: 30, sky: 0.7, rim: 0.8, floor: false});
  const room = new Group();
  const wall = new Mesh(new PlaneGeometry(7, 4).translate(0, 2, 0), matter({color: '#2C5F68', rough: 0.95}));
  const side = new Mesh(new PlaneGeometry(7, 4).translate(0, 2, 0), matter({color: '#27505A', rough: 0.95}));
  wall.position.set(-1.25, 0, 0);
  wall.rotation.y = Math.PI / 2;
  side.position.set(1.5, 0, -1.55);
  const floor = new Mesh(new PlaneGeometry(8, 8).rotateX(-Math.PI / 2), matter({color: '#4A4546', rough: 0.9}));
  const skirt = stuff.panel();
  // The wall the laptop stands against is behind the key light, so it carries a little light of its own
  const far = new Mesh(new PlaneGeometry(7, 4).translate(0, 2, 0), matter({color: '#2C5F68', rough: 0.95, glow: 0.34, glowColor: '#2C6A73'}));
  far.position.set(2.9, 0, 0);
  far.rotation.y = -Math.PI / 2;
  room.add(wall, side, far, floor, box([0.02, 0.1, 7], [-1.24, 0, 0], skirt), box([7, 0.1, 0.02], [1.5, 0, -1.54], skirt));
  const month = new Mesh(new PlaneGeometry(0.43, 0.5255), new MeshStandardMaterial({map: calendar(words.month, words.firstWeekday, words.days, words.race), roughness: 0.9}));
  month.position.set(-1.235, 1.5, -0.52);
  month.rotation.y = Math.PI / 2;
  const shelf = box([0.2, 0.025, 0.85], [-1.13, 1.5, 0.62], matter({color: '#6B5347', rough: 0.65}));
  const books = new Group();
  [[0.035, 0.22, '#256D76'], [0.028, 0.2, '#BAC3C9'], [0.04, 0.235, '#F0663B'], [0.03, 0.21, '#4F5960'], [0.034, 0.19, '#4CB5BA']].reduce((z, [w, h, c]) => {
    books.add(box([0.14, h as number, w as number], [-1.12, 1.525, z + (w as number) / 2], matter({color: c as string, rough: 0.8})));
    return z + (w as number) + 0.002;
  }, 0.3);
  room.add(month, shelf, books, place(makePlant(), [-1.13, 1.525, 0.86], 0, 0.85));
  const desk = place(makeDesk(0.72, 1.45), [0.56, 0, 0]);
  const laptop = makeLaptop();
  place(laptop.group, [DESK.laptop[0] + LAPTOP.d / 2 - 0.02, DESK.top, 0], -90);
  const entry = entryConfirmed(words.entry);
  laptop.show(entry, {});
  const lamp = place(makeLamp(), [0.72, DESK.top, -0.5], 125);
  s.lamp.position.set(0.63, DESK.top + 0.34, -0.38);
  s.lamp.intensity = 0.5;
  const mug = place(makeMug(), [0.46, DESK.top, 0.345], 200);
  const chair = place(makeChair(), [-0.02, 0, 0]);
  const person = makeWirePerson({heft: 0.3, curve: 0.25, feet: false, hands: true}, {width: 1.2});
  const shoes = makeTrainers();
  s.scene.add(casting(room), casting(desk), casting(laptop.group), casting(lamp), casting(mug), casting(chair), person.group, shoes.group);

  const cards = CLOUD.map((c) => {
    const card = makeCard(c.size[0], c.size[1], c.make(words), {corner: 0.014});
    casting(card.group).visible = false;
    s.scene.add(card.group);
    const towards = unit(sub(FACE.at, FACE.to));
    const right = unit(cross([0, 1, 0], towards));
    const at = along([0.12, 1.2, 0], [right, c.seen[0]], [cross(towards, right), c.seen[1]], [towards, c.seen[2]]);
    return {...c, card, at, away: along(at, [right, Math.sign(c.seen[0] || 1) * 1.1], [[0, 1, 0], 0.2]), base: (Math.atan2(towards[0], towards[2]) * 180) / Math.PI};
  });
  /** `t` is now; `come` and `go` are when each sheet starts to arrive and to leave, in seconds */
  const cloud = (t: number, come: readonly number[], go: number) =>
    cards.forEach(({card, at, away, base, turn, tilt}, i) => {
      const start = come[i % come.length]! + Math.floor(i / come.length) * 0.16;
      const k = ease(t, start, start + 0.75);
      const out = ease(t, go + i * 0.03, go + 0.65 + i * 0.03);
      card.group.visible = k > 0 && out < 1;
      if (!card.group.visible) return;
      const drift = 0.016;
      const from: V = [0.55, 0.95, at[2] * 0.3];
      const p = mix(mix(from, at, 1 - (1 - k) ** 2), away, out * out);
      card.group.position.set(p[0] + Math.sin(t * 0.8 + i) * drift, p[1] + Math.sin(t * 1.1 + i * 2.1) * drift, p[2]);
      card.group.rotation.set(0, ((base + turn + Math.sin(t * 0.6 + i * 1.7) * 3 + (1 - k) * 70 + out * 60) * Math.PI) / 180, (tilt * Math.PI) / 180, 'YXZ');
      card.group.scale.setScalar(0.25 + 0.75 * k);
    });
  return {
    ...s,
    laptop,
    person,
    entry,
    chair,
    cloud,
    pose: (p: Plan) => {
      const q = plan(p);
      person.pose(q);
      shoes.follow(q);
    },
  };
};

/** The opening: an entry goes through, then "now what?", then all the advice at once, then quiet. Times are seconds in the shot. */
export const deskShot = (words: DeskWords, when: {readonly wonder: number; readonly advice: readonly number[]; readonly clear: number}): Shot => {
  const d = deskSet(words);
  const [w, a, c] = [when.wonder, when.advice[0]!, when.clear];
  return {
    scene: d.scene,
    at: (t) => {
      d.pose(act([[0, 'pleased', 0], [w + 0.1, 'wondering', 0.75], [a + 1.5, 'overwhelmed', 1.1], [c + 0.55, 'settled', 0.7]], t));
      d.cloud(t, when.advice, c);
      // Over the shoulder to read the screen, round to the face, then slowly closer as it piles up
      const round = ease(t, 0.75, w - 0.15);
      const look = ease(t, 0.35, w * 0.62);
      const push = ease(t, w, c);
      const arc = Math.sin(Math.PI * round) * 0.55;
      const eye: Eye = {
        at: [lerp(-0.66, FACE.at[0], round) + arc * 0.2, lerp(1.42, FACE.at[1], round), lerp(0.56, FACE.at[2], round) + arc],
        to: [lerp(0.5, FACE.to[0], look), lerp(0.9, FACE.to[1], look), lerp(0.04, 0, look)],
        fov: lerp(40, FACE.fov, round) - 2.5 * push - 1.2 * Math.min(t, 1),
        focus: lerp(1.2, 2.6, round),
        aperture: lerp(20, 12, round),
        lift: lerp(-0.13, FACE.lift!, round),
      };
      return {eye, finish: {top: 0.75, coral: 1 + 0.25 * push, exposure: 1.06}};
    },
  };
};

/** The same room, ready to go: standing tall, helmet under one arm, the bike by the wall and the week's plan open on the desk */
export const readyShot = (words: DeskWords, screen: Texture): Shot => {
  const d = deskSet(words);
  d.chair.visible = false;
  d.laptop.show(screen, {glare: 0.5});
  place(d.laptop.group, [0.62, DESK.top, 0.16], 62);
  d.laptop.open(104);
  const bike = place(makeRoadBike().group, [-0.98, 0, 0.15], 90);
  const helmet = makeHelmet();
  const held = new Group();
  held.add(helmet.group);
  d.scene.add(casting(bike), held);
  const calm: Plan = {
    hips: [-0.28, 0.925, -0.3], facing: -24, lean: 0, tip: -1.5, twist: 4, nod: -3, look: -6,
    hands: [{at: [0.03, 0.99, 0.235], pole: [-0.9, 0.05, 0.7], palm: [0.2, -0.2, -1], fingers: [0.75, -0.45, -0.5], curl: 0.35}, {at: [0.12, 0.98, 0.25], pole: [-0.7, -0.2, 0.8], palm: [0.1, 0.5, -1], fingers: [1, -0.1, -0.2], curl: 0.55}],
    feet: [{at: [0.03, 0.078, 0.115], turn: 10}, {at: [-0.05, 0.078, 0.12], turn: 16}],
  };
  const a = (calm.facing * Math.PI) / 180;
  const left = along([calm.hips[0], 1.05, calm.hips[2]], [[Math.cos(a), 0, -Math.sin(a)], 0.07], [[Math.sin(a), 0, Math.cos(a)], -0.235]);
  held.position.set(...left);
  held.rotation.set(0.15, a + 0.4, 1.25, 'YXZ');
  return {
    scene: d.scene,
    at: (t) => {
      const breath = Math.sin(t * 1.7);
      const turn = ease(t, 0.1, 1.5);
      d.pose({...calm, lean: 1.5 - 2.5 * turn + breath * 0.3, nod: lerp(9, -4, turn), look: lerp(-26, -4, turn) + Math.sin(t * 0.7) * 1.2});
      const k = ease(t, 0, 4.2);
      const eye: Eye = {at: [lerp(3.15, 2.75, k), lerp(1.0, 1.08, k), lerp(0.95, 0.5, k)], to: [0.05, 1.02, -0.02], fov: 38, focus: 3.0, aperture: 10, lift: -0.16};
      return {eye, finish: {top: 0.6, teal: 1.1, exposure: 1.08}};
    },
  };
};
