import {Group, Mesh, MeshStandardMaterial, PlaneGeometry, type Texture} from 'three';
import {ease, mix, type V} from '../../story/form/v';
import {between, plan, type Plan} from '../../story/people/pose';
import {LAPTOP, makeCard, makeLaptop} from '../devices/device';
import {makeWirePerson} from '../people/wirePerson';
import {box, makeChair, makeDesk, makeLamp, makeMug, makePlant, makeTrainers, place} from '../props/kit';
import {advice, calendar, entryConfirmed} from '../props/papers';
import {matter, stuff} from '../stage/materials';
import {casting, studio} from '../stage/stage';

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

/** Where each sheet of advice hangs round the person once it has arrived: place, turn, tilt and size */
const CLOUD: readonly {readonly make: (w: DeskWords) => Texture; readonly size: readonly [number, number]; readonly at: V; readonly turn: number; readonly tilt: number}[] = [
  {make: advice.spreadsheet, size: [0.45, 0.32], at: [0.3, 1.52, -0.52], turn: 62, tilt: -5},
  {make: advice.video, size: [0.42, 0.2625], at: [0.46, 1.58, 0.36], turn: 52, tilt: 6},
  {make: advice.swim, size: [0.29, 0.29], at: [0.62, 1.2, -0.62], turn: 66, tilt: 5},
  {make: advice.bike, size: [0.38, 0.242], at: [0.1, 1.86, -0.1], turn: 56, tilt: 3},
  {make: advice.run, size: [0.26, 0.282], at: [0.7, 1.16, 0.5], turn: 46, tilt: -6},
  {make: (w) => advice.terms(w.terms[0]!, 'coral'), size: [0.25, 0.11], at: [0.72, 1.44, -0.14], turn: 58, tilt: -8},
  {make: (w) => advice.terms(w.terms[1]!, 'dark'), size: [0.22, 0.097], at: [-0.1, 1.4, 0.58], turn: 48, tilt: 7},
  {make: (w) => advice.terms(w.terms[2]!, 'dark'), size: [0.27, 0.119], at: [-0.05, 1.63, -0.66], turn: 64, tilt: 6},
  {make: (w) => advice.terms(w.terms[3]!, 'coral'), size: [0.23, 0.102], at: [0.34, 1.98, 0.3], turn: 50, tilt: -4},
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
  const far = new Mesh(new PlaneGeometry(7, 4).translate(0, 2, 0), matter({color: '#2C5F68', rough: 0.95}));
  far.position.set(2.9, 0, 0);
  far.rotation.y = -Math.PI / 2;
  room.add(wall, side, far, floor, box([0.02, 0.1, 7], [-1.24, 0, 0], skirt), box([7, 0.1, 0.02], [1.5, 0, -1.54], skirt));
  const month = new Mesh(new PlaneGeometry(0.43, 0.5255), new MeshStandardMaterial({map: calendar(words.month, words.firstWeekday, words.days, words.race), roughness: 0.9}));
  month.position.set(-1.235, 1.62, -0.52);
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
    return {...c, card};
  });
  /** `t` is now; `come` and `go` are when each sheet starts to arrive and to leave, in seconds */
  const cloud = (t: number, come: readonly number[], go: number) =>
    cards.forEach(({card, at, turn, tilt}, i) => {
      const start = come[i % come.length]! + Math.floor(i / come.length) * 0.16;
      const k = ease(t, start, start + 0.75);
      const out = ease(t, go + i * 0.03, go + 0.65 + i * 0.03);
      card.group.visible = k > 0 && out < 1;
      if (!card.group.visible) return;
      const drift = 0.016;
      const from: V = [0.55, 0.95, at[2] * 0.3];
      const away: V = [at[0] * 1.2, at[1] + 0.25, at[2] * 3.4 + Math.sign(at[2] || 1) * 0.9];
      const p = mix(mix(from, at, 1 - (1 - k) ** 2), away, out * out);
      card.group.position.set(p[0] + Math.sin(t * 0.8 + i) * drift, p[1] + Math.sin(t * 1.1 + i * 2.1) * drift, p[2]);
      card.group.rotation.set(0, ((turn + Math.sin(t * 0.6 + i * 1.7) * 4 + (1 - k) * 70 + out * 60) * Math.PI) / 180, (tilt * Math.PI) / 180, 'YXZ');
      card.group.scale.setScalar(0.25 + 0.75 * k);
    });
  return {
    ...s,
    laptop,
    person,
    entry,
    cloud,
    pose: (p: Plan) => {
      const q = plan(p);
      person.pose(q);
      shoes.follow(q);
    },
  };
};
