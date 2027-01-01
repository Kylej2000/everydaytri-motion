import {Mesh, PlaneGeometry, type Texture} from 'three';
import {lerp} from '../../motion/vec';
import {settle} from '../../motion/ease';
import {ease, type V} from '../../story/form/v';
import {PHONE, makeLaptop, makePhone} from '../devices/device';
import {makeHelmet, makeMug, makeSwimGoggles, makeTrainers, place} from '../props/kit';
import {matter} from '../stage/materials';
import {casting, studio, type Eye} from '../stage/stage';
import {gaitPose} from '../../story/people/pose';
import {GAITS} from '../../motion/gait';
import {Group} from 'three';

/** A wooden top with the three sports lying on it, for a phone or a laptop to stand in front of */
export const stillLife = () => {
  const s = studio({key: [-0.9, 1.9, 1.5], at: [0, 0.08, -0.1], power: 26, spread: 36, sky: 1, rim: 1.2, floor: false});
  s.key.shadow.camera.near = 0.3;
  const top = new Mesh(new PlaneGeometry(5, 1.9).rotateX(-Math.PI / 2), matter({color: '#6B5347', rough: 0.55}));
  top.position.z = -0.35;
  top.receiveShadow = true;
  const shoes = makeTrainers();
  // Shoes are fitted to feet, so an unseen pair of feet sets them down side by side
  const standing = gaitPose(GAITS.relaxedWalk, 0);
  shoes.follow({...standing, legs: standing.legs.map((l) => ({...l, ankle: [0, 0.082, l.side * 0.062], toe: [1, 0, 0], top: [0, 1, 0]})) as unknown as typeof standing.legs});
  const helmet = makeHelmet();
  const goggles = makeSwimGoggles();
  const kit = new Group();
  const wrap = (o: Group, at: V, turn: number, tip = 0) => {
    const g = new Group();
    o.matrixAutoUpdate = true;
    g.add(o);
    g.position.set(...at);
    g.rotation.set(tip, (turn * Math.PI) / 180, 0, 'YXZ');
    kit.add(g);
    return g;
  };
  const parts = {
    shoes: wrap(shoes.group, [0.15, 0, -0.27], -62),
    helmet: wrap(helmet.group, [-0.17, 0.0, -0.34], -35),
    goggles: wrap(goggles.group, [-0.115, 0.0, -0.1], -75),
  };
  helmet.group.position.y = -0.045;
  goggles.group.position.y = 0.0;
  s.scene.add(top, casting(kit));
  return {...s, top, kit, parts};
};

/** What a phone shows, one after another. Times are seconds in the shot; `top` is in pixels of the picture. */
export type Screen = {
  readonly at: number;
  readonly picture: Texture;
  readonly top: number;
  /** Scrolls here, arriving after this many seconds */
  readonly to?: number;
  readonly over?: number;
  /** Waits this long before it scrolls */
  readonly wait?: number;
  /** Where a finger touches, as shares of the screen, and when, counted from `at` */
  readonly tap?: readonly [x: number, y: number, after: number];
  /** How the phone is held: share of the frame's width it fills, where its top edge is in pixels, and its turn in degrees */
  readonly width: number;
  readonly edge: number;
  readonly turn: number;
};
const FOV = 30;
const ACROSS = 2 * Math.tan((FOV / 2) * (Math.PI / 180)) * (1080 / 1920);

/** A phone in front of the kit, moving smoothly from one screen to the next. It arrives edge-on, catching the light. */
export const phoneSet = (screens: readonly Screen[]) => {
  const s = stillLife();
  const phone = makePhone();
  const laptop = makeLaptop();
  s.scene.add(casting(phone.group));
  laptop.group.visible = false;
  const middle = 0.135;
  const heightOf = (p: Texture) => (p.image as {height: number}).height;
  return {
    scene: s.scene,
    at: (t: number) => {
      const i = Math.max(0, screens.findLastIndex((x) => t >= x.at));
      const [now, before] = [screens[i]!, screens[i - 1] ?? screens[i]!];
      const local = t - now.at;
      const k = i === 0 ? 1 : settle(Math.min(1, local / 0.95));
      const scroll = (x: Screen, at: number) => lerp(x.top, x.to ?? x.top, ease(at, x.wait ?? 0, (x.wait ?? 0) + (x.over ?? 1))) / heightOf(x.picture);
      // A change of picture is a quick fade, as an app does it. The same picture just goes on scrolling.
      const swap = i === 0 || before.picture === now.picture ? 1 : ease(local, 0, 0.24);
      const tap = now.tap ? ([now.tap[0], now.tap[1], (local - now.tap[2]) / 0.5] as const) : undefined;
      phone.show(swap < 1 ? before.picture : now.picture, {top: swap < 1 ? scroll(before, now.at - before.at) : scroll(now, local), next: swap, nextTop: scroll(now, local), glare: 1, ...(tap ? {tap} : {})}, swap < 1 ? now.picture : null);
      const arrive = settle(Math.min(1, t / 1.25));
      const turn = lerp(before.turn, now.turn, k);
      const press = tap ? Math.sin(Math.PI * Math.min(1, Math.max(0, (local - now.tap![2] + 0.08) / 0.32))) : 0;
      phone.group.position.set(0, middle + 0.0016 * Math.sin(t * 1.3), lerp(-0.05, 0, arrive) - press * 0.004);
      phone.group.rotation.set(((-3 + 1.2 * Math.sin(t * 0.8)) * Math.PI) / 180 - press * 0.02, ((lerp(-104, turn, arrive) + 2.2 * Math.sin(t * 0.9)) * Math.PI) / 180, (lerp(9, 0, arrive) * Math.PI) / 180);
      // A slow push in all the time, and a clear step closer at each new screen
      const width = lerp(before.width, now.width, k) * (1 + 0.012 * Math.min(local, 4)) * lerp(0.86, 1, arrive);
      const edge = lerp(before.edge, now.edge, k);
      const d = PHONE.w / (width * ACROSS);
      const tall = (width * 1080 * PHONE.h) / PHONE.w;
      const eye: Eye = {at: [0.02 * Math.sin(t * 0.5), middle + 0.035, d], to: [0, middle, 0], fov: FOV, focus: d, aperture: 5, lift: -(edge + tall / 2 - 960) / 1920};
      return {eye, finish: {top: 0.55, vignette: 0.35}};
    },
  };
};

/** The laptop on the same table: whole at first, then close enough to read. `x` and `y` are where the camera ends, as shares of the screen. */
export const laptopSet = (picture: Texture, seconds: number, o: {readonly x?: number; readonly y?: number} = {}) => {
  const s = stillLife();
  const laptop = makeLaptop();
  laptop.open(106);
  laptop.show(picture, {glare: 0.5});
  s.parts.helmet.position.set(-0.27, 0, -0.3);
  s.parts.shoes.position.set(0.27, 0, -0.34);
  s.parts.goggles.position.set(-0.26, 0, 0.1);
  s.scene.add(casting(place(laptop.group, [0, 0, -0.1])), place(casting(makeMug()), [0.245, 0, 0.02], 30));
  const [w, h] = laptop.display;
  return {
    scene: s.scene,
    at: (t: number) => {
      const k = ease(t, 0.15, seconds * 0.85);
      const target: V = [lerp(0, ((o.x ?? 0.5) - 0.5) * w, k), lerp(0.118, 0.012 + h * (1 - (o.y ?? 0.5)), k), -0.13];
      const d = lerp(1.04, 0.92, k);
      const eye: Eye = {at: [target[0] + lerp(-0.4, 0.12, k), target[1] + lerp(0.24, 0.12, k), target[2] + d], to: target, fov: 32, focus: d * 1.02, aperture: 4, lift: lerp(-0.12, -0.1, k)};
      return {eye, finish: {top: 0.55, vignette: 0.35}};
    },
  };
};

/** The kit alone, low in the frame, behind the closing words */
export const kitSet = () => {
  const s = stillLife();
  s.parts.shoes.position.set(0.13, 0, -0.1);
  s.parts.helmet.position.set(-0.17, 0, -0.16);
  s.parts.goggles.position.set(-0.02, 0, 0.08);
  return {
    scene: s.scene,
    at: (t: number) => {
      const a = -0.16 + t * 0.022;
      const eye: Eye = {at: [Math.sin(a) * 1.05, 0.3, Math.cos(a) * 1.05], to: [0, 0.08, 0], fov: 46, focus: 1.1, aperture: 6, lift: -0.36};
      return {eye, finish: {vignette: 0.35, exposure: lerp(0.35, 0.82, ease(t, 0, 0.9))}};
    },
  };
};
