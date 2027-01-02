import {PlaneGeometry, Scene, SphereGeometry} from 'three';
import {color} from '../brand/tokens';
import {settle} from '../motion/ease';
import {GAITS, gaitSpeed} from '../motion/gait';
import {DEG, lerp} from '../motion/vec';
import {PHONE} from '../promo/devices/device';
import {bar, box, ground, group, hose, place, print, solid} from '../story/form/kit';
import {add, along, cross, ease, mix, unit, type V} from '../story/form/v';
import {moved, plan, type Hand, type Plan} from '../story/people/pose';
import {SPRING, hedge, ridges, trees} from '../story/places/country';
import {HOUSE, boards, wall} from '../story/places/home';
import {pool} from '../story/places/pool';
import {makeBike, makeShoe} from '../story/props/gear';
import type {Light} from '../story/stage/paint';
import {makeSky} from '../story/stage/sky';
import {casting, type Shot} from '../story/stage/stage';
import {acts, feels, glide} from './act';
import {makeJessica, type Outfit} from './jessica';
import {PLACES, type PlaceName} from './places';
import {bounce, MOVING, STANCE} from './poses';
import {drawn, held, makeLaptop, makeMug, makePhone, screenshot} from './props';

/**
 * Jessica's shots. Each is made once and then asked how it looks at any second.
 * `seconds` is how long it is on screen; `beats` are moments inside it, worked
 * out from the narrated words the episode names.
 */
export type Screen = {
  /** Seconds into the shot */
  readonly at: number;
  /** A file in public/product */
  readonly picture: string;
  /** Scroll position in pixels of the picture, and where it goes: after `wait` seconds, taking `over` */
  readonly top: number;
  readonly to?: number | undefined;
  readonly wait?: number | undefined;
  readonly over?: number | undefined;
  /** A touch: across and down as shares of the screen, and seconds after this screen appears */
  readonly tap?: readonly [number, number, number] | undefined;
  /** Share of the picture's width the phone fills, its top edge in pixels, and how far the camera goes round it in degrees */
  readonly width: number;
  readonly edge: number;
  readonly turn: number;
};
export type Brief = {readonly seconds: number; readonly beats: readonly number[]; readonly screens: readonly Screen[]; /** A product picture */ readonly picture?: string | undefined; /** Words written on things in the scene */ readonly words: readonly string[]};
type Make = (b: Brief) => Shot;

const set = (where: PlaceName, wears: Outfit, change?: Parameters<typeof makeJessica>[1]) => {
  const scene = new Scene();
  const p = PLACES[where]();
  const her = makeJessica(wears, change);
  scene.add(...p.things, her.group);
  return {scene, her, light: p.light, finish: p.finish ?? {}, move: p.move ?? (() => undefined)};
};
const LAPTOP_AT: V = [0.68, 0.74, 0];
const laptopOn = (scene: Scene) => {
  const l = makeLaptop();
  scene.add(place(casting(l.group), LAPTOP_AT, -90));
  return l;
};
/** How close her body is carved. Finer for close-ups. */
const CLOSE = 0.0085;
/** Less grain where there is small print to read */
const CLEAR = 0.03;
const MEDIUM = 0.0105;

// ---- At the kitchen table

/** Meeting her. She reads something good on the laptop, then looks up. */
const atTheTable: Make = ({seconds: d, beats: [up = 0.5]}) => {
  const s = set('kitchen', 'home');
  laptopOn(s.scene);
  s.scene.add(place(casting(makeMug()), [0.5, 0.74, 0.36], 40));
  const reading: Plan = {...STANCE.atLaptop, nod: 15};
  const hello: Plan = {...STANCE.atLaptop, lean: 7, nod: 3, look: -24, cock: 4};
  return {
    scene: s.scene,
    at: (t) => {
      s.her.pose(acts(t, [[0, reading], [up, hello]], 0.75), feels(t, [[0, 'happy'], [up + 0.1, ['happy', {gaze: [-0.2, 0.05], open: 0.2}]]], 2), CLOSE);
      return {eye: {at: [glide(t, d, 2.25, 1.95), 1.36, glide(t, d, 1.3, 1.08)], to: [0.02, 1.33, glide(t, d, -0.02, 0)], fov: 38, focus: glide(t, d, 2.5, 2.2), aperture: 20}, light: s.light, finish: {...s.finish, top: 0.45}};
    },
  };
};

/** The same seat a moment later: a grin, and then the thought that comes after it */
const firstNerves: Make = ({seconds: d, beats: [gulp = 0.8]}) => {
  const s = set('kitchen', 'home');
  laptopOn(s.scene);
  s.scene.add(place(casting(makeMug()), [0.5, 0.74, 0.36], 40));
  const fists: Hand = {at: [0.2, 1.0, 0.07], pole: [-0.3, -0.8, 0.6], fingers: [0.1, 0.8, -0.6], palm: [-0.55, 0.1, -0.8], curl: 0.6};
  const glad: Plan = {...STANCE.leanBack, lean: 1, nod: 2, shrug: 0.02, hands: [fists, fists]};
  return {
    scene: s.scene,
    at: (t) => {
      s.her.pose(acts(t, [[0, glad], [gulp + 0.1, {...glad, nod: 9, look: 9, shrug: 0.034, cock: 3}]], 0.45), feels(t, [[0, 'excited'], [gulp, ['nervous', {gaze: [0.35, -0.05], lids: 1.12}]]], 5), CLOSE);
      return {eye: {at: [glide(t, d, 1.72, 1.6), 1.35, glide(t, d, 0.72, 0.62)], to: [0.02, 1.27, 0.01], fov: 36, focus: 1.75, aperture: 17}, light: s.light, finish: {...s.finish, top: 0.48}};
    },
  };
};

/** A race entry. Drawn, because it is not the product: it names no event and nobody. */
const entryPage = (w: readonly string[]) =>
  drawn(1600, 1040, (c) => {
    c.fillStyle = '#F3F0E9'; c.fillRect(0, 0, 1600, 1040);
    c.fillStyle = color.tealDeep; c.fillRect(0, 0, 1600, 92);
    c.fillStyle = color.teal; c.beginPath(); c.arc(800, 268, 84, 0, 7); c.fill();
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 20; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(762, 270); c.lineTo(790, 300); c.lineTo(842, 240); c.stroke();
    c.textAlign = 'center'; c.fillStyle = color.ink;
    c.font = "800 128px 'Sora Studio'"; c.fillText(w[0] ?? '', 800, 510);
    c.font = "600 56px 'Sora Studio'"; c.fillStyle = color.slate; c.fillText(w[1] ?? '', 800, 606);
    w.slice(2, 5).forEach((x, i) => {
      const [a, b] = x.split('|') as [string, string | undefined];
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(200 + i * 410, 680, 380, 200, 26); c.fill();
      c.fillStyle = [color.tealDeep, color.coral, color.ink][i]!; c.font = "800 52px 'Sora Studio'"; c.fillText(a, 390 + i * 410, 766);
      c.fillStyle = color.slate; c.font = "600 44px 'Sora Studio'"; c.fillText(b ?? '', 390 + i * 410, 836);
    });
  });

/** Over her shoulder. Everything she sees on the laptop is seen from here. */
const overShoulder = (o: {readonly from: readonly [V, V]; readonly to: readonly [V, V]; readonly look: Plan; readonly show: (l: ReturnType<typeof makeLaptop>, t: number) => void; readonly seconds: number; readonly quick?: number; readonly fov?: number; readonly lift?: number}): Shot => {
  const s = set('kitchenAcross', 'home');
  const laptop = laptopOn(s.scene);
  s.scene.add(place(casting(makeMug()), [0.52, 0.74, -0.33], 200));
  return {
    scene: s.scene,
    at: (t) => {
      o.show(laptop, t);
      s.her.pose(acts(t, [[0, o.look]], 1, 0.6), feels(t, [[0, 'calm']]), MEDIUM);
      const k = o.quick ? settle(Math.min(1, t / o.quick)) * 0.9 + 0.1 * (t / o.seconds) : ease(t, -0.3, o.seconds + 0.4);
      const eye = mix(o.from[0], o.to[0], k);
      const to = mix(o.from[1], o.to[1], k);
      return {eye: {at: eye, to, fov: o.fov ?? 36, focus: Math.hypot(...(add(eye, [-to[0], -to[1], -to[2]]))), aperture: 15, lift: (o.lift ?? 0) * k}, light: s.light, finish: {...s.finish, top: 0.4, grain: CLEAR}};
    },
  };
};

const entryOnScreen: Make = ({seconds, words}) =>
  overShoulder({seconds, from: [[-0.46, 1.34, 0.46], [0.72, 0.99, -0.03]], to: [[-0.28, 1.26, 0.36], [0.72, 0.97, -0.01]], look: {...STANCE.atLaptop, lean: 6}, show: (l) => l.show(entryPage(words), {})});

/** A search, typed a letter at a time. The suggestions are the ones a beginner would hope for. */
const searching: Make = ({seconds, words}) => {
  const page = document.createElement('canvas');
  [page.width, page.height] = [1600, 1040];
  const texture = print(1600, 1040, () => undefined);
  const c = (texture.image as HTMLCanvasElement).getContext('2d')!;
  let shown = -1;
  const query = words[0] ?? '';
  const draw = (n: number, rows: number) => {
    c.fillStyle = '#F3F0E9'; c.fillRect(0, 0, 1600, 1040);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(150, 180, 1300, 150 + rows * 118 + (rows ? 20 : 0), 60); c.fill();
    c.strokeStyle = '#D5CFC2'; c.lineWidth = 4; c.stroke();
    c.strokeStyle = color.tealDeep; c.lineWidth = 11; c.beginPath(); c.arc(236, 250, 24, 0, 7); c.moveTo(254, 268); c.lineTo(274, 288); c.stroke();
    c.textAlign = 'left'; c.fillStyle = color.ink; c.font = "600 60px 'Sora Studio'"; c.fillText(query.slice(0, n), 318, 275);
    const x = 318 + c.measureText(query.slice(0, n)).width + 8;
    c.fillStyle = color.coral; c.fillRect(x, 218, 6, 72);
    words.slice(1, 1 + rows).forEach((w, i) => { c.fillStyle = color.slate; c.font = "600 52px 'Sora Studio'"; c.fillText(w, 318, 418 + i * 118); });
    texture.needsUpdate = true;
  };
  return overShoulder({
    seconds, fov: 32, from: [[-0.34, 1.26, 0.4], [0.72, 0.985, -0.03]], to: [[-0.2, 1.2, 0.32], [0.72, 0.965, -0.02]], look: STANCE.atLaptop,
    show: (l, t) => {
      const n = Math.min(query.length, Math.floor(ease(t, -0.35, seconds * 0.5) * (query.length + 1)));
      const rows = Math.min(words.length - 1, Math.max(0, Math.floor((t - seconds * 0.42) / 0.11)));
      if (n * 100 + rows !== shown) { shown = n * 100 + rows; draw(n, rows); }
      l.show(texture, {});
    },
  });
};

// Sheets of advice: plain, ordinary and too many
const PAPER = '#F6F2E8';
const sheet = (w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, paper = PAPER) => print(w, h, (c) => { c.fillStyle = paper; c.fillRect(0, 0, w, h); draw(c, w, h); });
const table = (title: string) => sheet(760, 560, (c, w, h) => {
  c.fillStyle = color.tealDeep; c.fillRect(0, 0, w, 84);
  c.fillStyle = '#FFFFFF'; c.font = "800 40px 'Sora Studio'"; c.fillText(title, 28, 56);
  for (let r = 0; r < 7; r++) for (let k = 0; k < 7; k++) {
    c.fillStyle = (r * 7 + k * 5) % 6 === 0 ? '#F3B59B' : (r * 3 + k * 4) % 5 === 0 ? '#A5D2D2' : (r + k) % 2 ? '#E6E0D2' : '#EFEADF';
    c.fillRect(24 + k * 102, 104 + r * 62, 96, 56);
    c.fillStyle = '#8A8F8F'; c.fillRect(38 + k * 102, 128 + r * 62, 28 + ((r * 11 + k * 7) % 5) * 9, 8);
  }
  c.strokeStyle = '#D8D0C0'; c.strokeRect(0, 0, w, h);
});
const video = (title: string) => sheet(760, 520, (c, w) => {
  const g = c.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#8FB7BC'); g.addColorStop(1, '#3F7B83');
  c.fillStyle = g; c.fillRect(0, 0, w, 404);
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w / 2, 202, 74, 0, 7); c.fill();
  c.fillStyle = color.coral; c.beginPath(); c.moveTo(w / 2 - 24, 162); c.lineTo(w / 2 + 44, 202); c.lineTo(w / 2 - 24, 242); c.fill();
  c.fillStyle = '#00000044'; c.fillRect(0, 388, w, 16); c.fillStyle = color.coral; c.fillRect(0, 388, w * 0.28, 16);
  c.fillStyle = color.ink; c.font = "800 44px 'Sora Studio'"; c.fillText(title, 28, 476);
});
const note = (words: string, paper: string) => sheet(520, 420, (c, w, h) => {
  c.fillStyle = color.ink; c.textAlign = 'center';
  const lines = words.split('|');
  c.font = `800 ${lines.length > 1 ? 66 : 96}px 'Sora Studio'`;
  lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + 28 + (i - (lines.length - 1) / 2) * 82));
}, paper);
const CARDS: readonly {readonly size: readonly [number, number]; readonly at: readonly [right: number, up: number, near: number]; readonly turn: number; readonly tip: number; readonly make: (w: readonly string[]) => ReturnType<typeof print>}[] = [
  {size: [0.3, 0.221], at: [-0.235, 0.14, 0], turn: 14, tip: 4, make: (w) => table(w[0] ?? '')},
  {size: [0.27, 0.185], at: [0.24, 0.13, -0.02], turn: -16, tip: -5, make: (w) => video(w[1] ?? '')},
  {size: [0.155, 0.125], at: [-0.215, -0.13, 0.36], turn: 18, tip: -7, make: (w) => note(w[2] ?? '', '#F0B79E')},
  {size: [0.155, 0.125], at: [0.215, -0.1, 0.36], turn: -14, tip: 6, make: (w) => note(w[3] ?? '', '#A9D4D2')},
  {size: [0.13, 0.105], at: [0.1, 0.255, 0.02], turn: -8, tip: -8, make: (w) => note(w[4] ?? '', '#F3DDA6')},
  {size: [0.13, 0.105], at: [-0.05, 0.262, -0.05], turn: 9, tip: 7, make: (w) => note(w[5] ?? '', '#F6F2E8')},
];

/** Too much advice, then room to think. Beats: each wave of sheets arriving, then when they go. */
const tooMuch: Make = ({seconds: d, beats, words}) => {
  const clear = beats.at(-1) ?? d;
  const come = beats.slice(0, -1);
  const s = set('kitchen', 'home');
  laptopOn(s.scene);
  s.scene.add(place(casting(makeMug()), [0.5, 0.74, 0.36], 40));
  const eye0: V = [2.3, 1.36, 0.66];
  const to0: V = [0.05, 1.33, 0.02];
  const near = unit(add(eye0, [-to0[0], -to0[1], -to0[2]]));
  const right = unit(cross([0, 1, 0], near));
  const up = cross(near, right);
  const cards = CARDS.map((c) => {
    const [w, h] = c.size;
    const face = solid(new PlaneGeometry(w, h, 1, 1), {color: '#FFFFFF', map: c.make(words), chalk: 0.25, bothSides: true});
    const g = group(face);
    s.scene.add(g);
    return {...c, g, home: along([0.15, 1.17, 0.02], [right, c.at[0]], [up, c.at[1]], [near, c.at[2]])};
  });
  const face = (Math.atan2(near[0], near[2]) * 180) / Math.PI;
  const warm = {...s.light, sunColor: '#FFC27F', sunPower: 1.02, sky: '#9C9A95', ground: '#86705F'};
  const busy = {...s.light, sunColor: '#E9C9A8', sunPower: 0.6, sky: '#858A8C', ground: '#7C6357'};
  return {
    scene: s.scene,
    at: (t) => {
      cards.forEach((c, i) => {
        const start = (come[i % Math.max(1, come.length)] ?? 0) + Math.floor(i / Math.max(1, come.length)) * 0.2 - 0.12;
        const k = settle(Math.min(1, Math.max(0, (t - start) / 0.8)));
        const gone = ease(t, clear - 0.35 + i * 0.05, clear + 0.35 + i * 0.05);
        c.g.visible = k > 0.001 && gone < 1;
        const from = add(c.home, [0, 0.5, 0]);
        const p = along(mix(from, c.home, k), [up, gone * gone * 0.9 + 0.008 * Math.sin(t * 1.1 + i * 2)], [right, Math.sign(c.at[0]) * gone * 0.35 + 0.006 * Math.sin(t * 0.8 + i)]);
        c.g.position.set(...p);
        c.g.rotation.set(0, (face + c.turn + 2.5 * Math.sin(t * 0.7 + i * 1.7) + (1 - k) * 24) * DEG, (c.tip + (1 - k) * 12) * DEG, 'YXZ');
      });
      const calm = ease(t, clear - 0.2, clear + 0.7);
      const light: Light = {...busy, sunColor: blendInk(busy.sunColor, warm.sunColor, calm), sunPower: lerp(busy.sunPower, warm.sunPower, calm), sky: blendInk(busy.sky, warm.sky, calm), ground: blendInk(busy.ground, warm.ground, calm)};
      s.her.pose(
        acts(t, [[0, STANCE.chinOnHand], [(come[1] ?? 1) - 0.1, STANCE.headInHands], [clear - 0.25, {...STANCE.atLaptop, nod: 12, lean: 8, hands: STANCE.leanBack.hands}]], 0.7),
        feels(t, [[0, 'puzzled'], [(come[1] ?? 1) - 0.1, 'overwhelmed'], [clear - 0.3, 'unsure'], [clear + 0.25, ['content', {browIn: 0.35, browOut: 0.3, lids: 1.1}]]], 5),
        CLOSE,
      );
      return {eye: {at: [glide(t, d, eye0[0], 2.02), glide(t, d, eye0[1], 1.34), glide(t, d, eye0[2], 0.52)], to: to0, fov: 37, focus: 2.1, aperture: 13}, light, finish: {...s.finish, top: 0.52, vignette: lerp(0.36, 0.22, calm), halo: lerp(0.15, 0.4, calm)}};
    },
  };
};
/** Between two colours written as #RRGGBB */
const blendInk = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('')}`;

/** The real website, or the real dashboard, on her laptop. The camera goes from the room into the screen. */
const onHerLaptop: Make = ({seconds, picture}) =>
  overShoulder({seconds, quick: 1.5, fov: 46, lift: 0.07, from: [[-0.42, 1.4, 0.56], [0.72, 1.06, -0.02]], to: [[0.1, 1.13, 0.17], [0.72, 1.03, 0]], look: {...STANCE.atLaptop, lean: 6}, show: (l) => l.show(screenshot(picture ?? ''), {glare: 0.5})});

/** Sitting back with a warm mug, now that she knows what to do */
const atEase: Make = ({seconds: d}) => {
  const s = set('kitchen', 'home');
  laptopOn(s.scene);
  const mug = casting(makeMug());
  s.scene.add(mug);
  const hug: Hand = {at: [0.27, 0.98, 0.055], pole: [-0.35, -0.8, 0.6], fingers: [0.5, 0.35, -0.8], palm: [-0.15, 0, -1], curl: 0.55};
  const back: Plan = {...STANCE.leanBack, lean: -5, nod: 4, look: -10, hands: [hug, hug]};
  return {
    scene: s.scene,
    at: (t) => {
      const p = acts(t, [[0, {...back, nod: 9, look: -2}], [0.35, back]], 0.9);
      const [a, b] = p.arms;
      const middle = mix(along(a.wrist, [a.fingers, 0.085], [a.palm, 0.035]), along(b.wrist, [b.fingers, 0.085], [b.palm, 0.035]), 0.5);
      place(mug, [middle[0], middle[1] - 0.05, middle[2]], 90);
      s.her.pose(p, feels(t, [[0, 'relieved'], [0.5, 'happy']], 4), CLOSE);
      return {eye: {at: [glide(t, d, 2.1, 2.25), 1.34, glide(t, d, 0.75, 0.95)], to: [0.02, 1.3, 0], fov: 38, focus: 2.25, aperture: 20}, light: {...s.light, sunColor: '#FFC588', sunPower: 0.95, sky: '#9A9A98'}, finish: {...s.finish, top: 0.5, halo: 0.42}};
    },
  };
};

/** Her phone in her hand at the kitchen table, close enough to read. It moves smoothly from one screen to the next. */
const handset = (screens: readonly Screen[], wears: Outfit, seated: boolean): Shot => {
  const s = set('kitchenAcross', wears);
  const phone = makePhone();
  const laptop = laptopOn(s.scene);
  laptop.open(14);
  s.scene.add(casting(phone.group), place(casting(makeMug()), [0.74, 0.74, -0.27], 200));
  const hold: Hand = {at: [0.285, 1.0, 0.09], pole: [-0.35, -0.8, 0.5], fingers: [0.4, 0.8, -0.42], palm: [-0.74, 0.66, -0.05], curl: 0.1};
  s.her.head.visible = false; // The camera looks from where her eyes are
  const p = plan({...(seated ? STANCE.leanBack : STANCE.stand), lean: -5, nod: 24, hands: [(seated ? STANCE.leanBack : STANCE.stand).hands[0], hold]});
  s.her.pose(p, FEEL_READING, 0.0052);
  const a = p.arms[1];
  // The phone lies along her fingers, a little upright, and the camera looks straight at it
  const front = unit(a.palm);
  const upright = unit(add([0, 1, 0], along([0, 0, 0], [front, -front[1]])));
  const middle = along(a.wrist, [a.fingers, 0.082], [front, 0.036]);
  held(phone.group, {...a, fingers: upright}, [0, 0, 0]);
  phone.group.matrix.setPosition(...middle);
  const side = unit(cross(upright, front));
  const FOV = 30;
  const across = 2 * Math.tan((FOV / 2) * DEG) * (1080 / 1920);
  const pictures = screens.map((x) => screenshot(x.picture));
  const tall = (i: number) => (pictures[i]!.image as {height: number}).height;
  return {
    scene: s.scene,
    at: (t) => {
      const i = Math.max(0, screens.findLastIndex((x) => t >= x.at));
      const j = Math.max(0, i - 1);
      const [now, before] = [screens[i]!, screens[j]!];
      const local = t - now.at;
      const k = i === 0 ? 1 : settle(Math.min(1, local / 0.95));
      const scroll = (n: number, at: number) => { const x = screens[n]!; return lerp(x.top, x.to ?? x.top, ease(at, x.wait ?? 0, (x.wait ?? 0) + (x.over ?? 1))) / tall(n); };
      const swap = i === 0 || before.picture === now.picture ? 1 : ease(local, 0, 0.24);
      const tap = now.tap ? ([now.tap[0], now.tap[1], (local - now.tap[2]) / 0.5] as const) : undefined;
      phone.show(pictures[swap < 1 ? j : i]!, {top: swap < 1 ? scroll(j, now.at - before.at) : scroll(i, local), next: swap, nextTop: scroll(i, local), glare: 0.6, ...(tap ? {tap} : {})}, swap < 1 ? pictures[i]! : null);
      const arrive = settle(Math.min(1, t / 1.1));
      const turn = (lerp(lerp(before.turn, now.turn, k) + 26, lerp(before.turn, now.turn, k), arrive) + 1.6 * Math.sin(t * 0.9)) * DEG;
      const width = lerp(before.width, now.width, k) * (1 + 0.012 * Math.min(local, 4)) * lerp(0.8, 1, arrive);
      const edge = lerp(before.edge, now.edge, k);
      const far = PHONE.w / (width * across);
      const from = along(middle, [front, far * Math.cos(turn)], [side, far * Math.sin(turn)], [upright, 0.004 * Math.sin(t * 1.3)]);
      return {eye: {at: from, to: middle, fov: FOV, focus: far, aperture: 7, lift: -(edge + (width * 1080 * PHONE.h) / PHONE.w / 2 - 960) / 1920}, light: s.light, finish: {...s.finish, top: 0.45, grain: CLEAR}};
    },
  };
};
const FEEL_READING = feels(0, [[0, 'content']]);
const inHerHand: Make = ({screens}) => handset(screens, 'home', true);
/** Checking what today is, already in her kit */
const todaysSession: Make = ({picture}) => handset([{at: 0, picture: picture ?? '', top: 0, width: 0.7, edge: 680, turn: 5}], 'run', false);

// ---- What she has signed up for

/** The edge of a very long pool */
const poolEdge: Make = ({seconds: d, beats: [gulp = 1]}) => {
  const s = set('poolside', 'poolside', {goggles: 'brow'});
  const wait: Plan = {...STANCE.stand, hips: [0.36, 0.93, 0], nod: 10, hands: [{at: [0.19, 1.13, -0.1], pole: [-0.3, -0.7, 0.8], fingers: [0.05, 0.3, -1], palm: [-1, 0, 0], curl: 0.35}, {at: [0.04, 0.84, 0.235], curl: 0.5}]};
  const look: Plan = {...wait, nod: 26, lean: 9, shrug: 0.012, tip: 1};
  return {
    scene: s.scene,
    at: (t) => {
      s.her.pose(acts(t, [[0, wait], [gulp - 0.5, look], [gulp + 0.55, {...wait, lean: -2, shrug: 0.022, nod: 4, look: -12}]], 0.6), feels(t, [[0, ['calm', {gaze: [0, 0.1], browIn: 0.3}]], [gulp - 0.5, ['unsure', {gaze: [0, -0.4]}]], [gulp + 0.5, 'nervous']], 1), MEDIUM);
      return {eye: {at: [glide(t, d, 3.9, 3.5), 0.16, glide(t, d, 1.0, 0.8)], to: [0.1, glide(t, d, 1.2, 1.2), 0], fov: 45, focus: 3.3, aperture: 12, lift: -0.1}, light: s.light, finish: {...s.finish, top: 0.3}};
    },
  };
};

/** Her own bike, with last month's fairy lights still on it */
const bikeInTheGarage: Make = ({seconds: d, beats: [shrug = 1]}) => {
  const s = set('garage', 'everyday');
  const bike = makeBike();
  bike.turn(118, 0.4);
  bike.group.rotation.y = 90 * DEG;
  // A string of lights looped along the top of the frame. Forward is -z.
  const way: V[] = [[0.02, 1.0, 0.25], [0.05, 0.8, 0.12], [-0.03, 0.88, -0.06], [0.05, 0.76, -0.2], [0.04, 0.93, -0.36], [0.2, 0.98, -0.5], [0.14, 0.78, -0.55], [-0.06, 0.95, -0.5], [-0.17, 0.86, -0.54], [-0.1, 0.72, -0.48]];
  const string = hose(way, 0.0028, {color: '#3B5B45', chalk: 0.4}, false, 120);
  const curve = (string.geometry as unknown as {parameters: {path: {getPointAt: (u: number) => {x: number; y: number; z: number}}}}).parameters.path;
  const bulbs = Array.from({length: 22}, (_, i) => { const q = curve.getPointAt((i + 0.5) / 22); return solid(new SphereGeometry(0.0115, 10, 8).translate(q.x, q.y - 0.011, q.z), {color: [color.coralLight, '#F6D58C', '#8CCFCB'][i % 3]!, glow: 0.85}); });
  s.scene.add(bike.group, string, ...bulbs);
  const at: Plan = {...STANCE.stand, hips: [-0.43, 0.93, 0.02], nod: 24, lean: 7, look: 6, hands: [{at: [0.4, 0.985, 0.17], pole: [-0.4, -0.5, 0.8], fingers: [0.9, -0.25, 0.1], palm: [0, -1, 0], curl: 0.35}, {at: [0.06, 1.0, 0.2], pole: [-0.35, 0, 1], fingers: [0.8, -0.35, -0.5], palm: [-0.3, 0, -1], curl: 0.45}]};
  return {
    scene: s.scene,
    at: (t) => {
      s.her.pose(acts(t, [[0, at], [shrug, {...at, lean: 2, nod: 3, look: -14, cock: 7, shrug: 0.03}]], 0.5), feels(t, [[0, 'puzzled'], [shrug, ['content', {skew: 0.8, browIn: 0.55, browOut: 0.35, smile: 0.5}]]], 3), MEDIUM);
      return {eye: {at: [glide(t, d, 3.3, 3.1), 1.18, glide(t, d, 0.95, 0.7)], to: [-0.1, 1.2, -0.06], fov: 42, focus: 3.3, aperture: 12}, light: {...s.light, shadow: {at: [0, 0.9, 0], size: 2.7}}, finish: {...s.finish, top: 0.3}};
    },
  };
};

/** A stand-off with a new pair of shoes */
const shoesByTheDoor: Make = ({seconds: d}) => {
  const s = set('hallway', 'everyday');
  s.scene.add(place(makeShoe(1), [1.28, 0, 0.16], 158), place(makeShoe(-1), [1.3, 0, -0.01], 192));
  const look: Plan = {...STANCE.stand, hips: [0.36, 0.93, 0.02], nod: 33, lean: 5, hands: STANCE.ready.hands};
  return {
    scene: s.scene,
    at: (t) => {
      s.her.pose(acts(t, [[0, look], [0.55, {...look, cock: 11, tip: 4}]], 0.6), feels(t, [[0, 'unsure'], [0.5, 'puzzled']], 2), MEDIUM);
      return {eye: {at: [glide(t, d, 2.95, 2.85), 0.34, glide(t, d, 0.55, 0.45)], to: [0.4, glide(t, d, 0.84, 0.85), 0], fov: 62, focus: 1.9, aperture: 10, lift: -0.095}, light: s.light, finish: {...s.finish, top: 0.45}};
    },
  };
};

// ---- Her training

/** Goggles down, and a breath */
const gogglesDown: Make = ({seconds: d}) => {
  const s = set('poolside', 'poolside', {goggles: 'eyes'});
  const goggles = s.her.head.children.at(-1)!;
  const hand = (on: number): Hand => ({at: [lerp(0.13, 0.06, on), lerp(1.69, 1.625, on), lerp(0.14, 0.128, on)], pole: [-0.1, -0.35, 1], fingers: [-0.6, 0.35, -0.6], palm: [-0.3, -0.1, -1], curl: 0.55, pinch: 0.8});
  return {
    scene: s.scene,
    at: (t) => {
      const on = ease(t, 0, d * 0.6);
      const off = ease(t, d * 0.72, d + 0.2);
      goggles.rotation.z = lerp(0.5, 0, on);
      goggles.position.set(lerp(-0.012, 0, on), lerp(0.034, 0, on), 0);
      const h = hand(on);
      const away: Hand = {...h, at: [0.16, 1.4, 0.24]};
      const mid: Hand = {...h, at: mix(h.at, away.at, off)};
      s.her.pose(plan({...STANCE.stand, hips: [0, 0.93, 0], nod: lerp(9, 0, on), hands: [mid, mid]}), feels(t, [[0, 'concentrating'], [d * 0.55, 'confident']], 0), 0.0075);
      return {eye: {at: [glide(t, d, 1.35, 1.25), 1.54, glide(t, d, 0.62, 0.5)], to: [0, 1.5, 0], fov: 38, focus: 1.35, aperture: 20}, light: s.light, finish: {...s.finish, top: 0.4}};
    },
  };
};

/** One easy length, seen from above */
const easyLength: Make = ({seconds: d}) => {
  const scene = new Scene();
  const her = makeJessica('swim');
  scene.add(makeSky({low: '#F3E0C4', mid: '#DCE0DA', high: '#B5CDD2', glow: '#FFE9C4'}), pool(40), her.group);
  return {
    scene,
    at: (t) => {
      const x = t * 0.85 - 0.3;
      her.pose(moved(MOVING.swim(0.1 + t * 0.44), [x, -0.075, 0]), feels(0.2, [[0, 'calm']]), 0.011);
      return {
        eye: {at: [glide(t, d, -1.15, -0.35), glide(t, d, 5.0, 4.6), glide(t, d, 0.9, 0.6)], to: [glide(t, d, 0.45, 0.95), 0, glide(t, d, -0.5, -0.42)], fov: 45, roll: glide(t, d, -7, -3)},
        light: {sun: [0.5, 0.62, -0.55], sunColor: '#FFDDB0', sunPower: 0.72, sky: '#A9C3C6', ground: '#6FA4A8', air: '#CFE0DC', haze: 200, rim: 0.25, shadow: {at: [0.5, -0.5, 0], size: 4}},
        finish: {halo: 0.3, darks: '#04222B', contrast: 1.1, top: 0.35, vignette: 0.18, exposure: 0.95},
      };
    },
  };
};

/** A quiet road on the bike she already had */
const easyRide: Make = ({seconds: d}) => {
  const s = set('countryRoad', 'ride');
  const bike = makeBike();
  s.scene.add(bike.group);
  return {
    scene: s.scene,
    at: (t) => {
      const x = t * 5.2;
      const crank = 60 + t * 390;
      bike.turn(crank, x / 0.338);
      bike.group.position.x = x;
      s.her.pose(moved(MOVING.ride(crank), [x, 0, 0]), feels(t, [[0, 'happy']], 4), 0.0105, [-0.03, 0.006 * Math.sin(t * 9), 0]);
      return {eye: {at: [x + glide(t, d, 3.1, 2.5), glide(t, d, 0.9, 1.05), glide(t, d, 3.3, 3.5)], to: [x + 0.05, 1.28, 0], fov: 45, focus: 4.1, aperture: 24}, light: {...s.light, shadow: {at: [x, 0.8, 0], size: 4}}, finish: {...s.finish, top: 0.3}};
    },
  };
};

/** An easy run, slow enough to talk */
const easyRun: Make = ({seconds: d}) => {
  const s = set('parkPath', 'run');
  return {
    scene: s.scene,
    at: (t) => {
      const x = gaitSpeed(GAITS.easyJog) * t;
      const phase = 0.2 + (t * GAITS.easyJog.cadence) / 120;
      s.her.pose(moved(MOVING.jog(phase), [x, 0, 0]), feels(t, [[0, ['happy', {open: 0.3}]]], 2), MEDIUM, bounce(phase));
      return {eye: {at: [x + glide(t, d, 2.7, 2.5), 1.15, glide(t, d, 2.5, 2.3)], to: [x + 0.02, 1.33, 0], fov: 42, focus: 3.5, aperture: 20}, light: {...s.light, shadow: {at: [x, 0.8, 0], size: 3.4}}, finish: {...s.finish, top: 0.35}};
    },
  };
};

// ---- Out of the door

/** One unhurried walking step after another. `phase` counts steps in pairs, and `on` is how much she is walking. */
const walking = (phase: number, on: number) => {
  const step = (q: number) => { const w = ((q % 1) + 1) % 1; const swing = w > 0.6 ? (w - 0.6) / 0.4 : 0; const x = w <= 0.6 ? 0.29 - (w / 0.6) * 0.58 : -0.29 + ease(swing) * 0.58; return {x: x * on, y: 0.078 + Math.sin(Math.PI * swing) * 0.07 * on, pitch: (w > 0.42 && w <= 0.6 ? ((w - 0.42) / 0.18) * 34 : w > 0.6 ? 34 * (1 - swing * 1.5) : -14 * Math.max(0, 1 - w * 9)) * on}; };
  const sway = Math.sin(phase * Math.PI * 2);
  const [a, b] = [step(phase + 0.3), step(phase + 0.8)];
  return {
    drop: Math.abs(Math.cos(phase * Math.PI * 2)) * 0.016 * on, twist: sway * 5 * on,
    hands: [{at: [0.06 + sway * 0.16 * on, 0.84 + Math.abs(sway) * 0.025, 0.24], curl: 0.5}, {at: [0.06 - sway * 0.16 * on, 0.84 + Math.abs(sway) * 0.025, 0.24], curl: 0.5}] as Plan['hands'],
    feet: [{at: [a.x, a.y, 0.075], pitch: a.pitch}, {at: [b.x, b.y, 0.075], pitch: b.pitch}] as Plan['feet'],
  };
};

/** The front door opens and the morning comes in */
const outOfTheDoor: Make = ({seconds: d}) => {
  const scene = new Scene();
  const hole = [-0.5, 0, 1.0, 2.12] as const;
  const SAGE = {color: '#8C9F95', with: '#7F9389', patch: [1.6, 2, 1.6], patchAmount: 0.45, chalk: 0.5} as const;
  const DOOR = {color: '#C96E4B', with: '#B96141', chalk: 0.4, gloss: 0.1, patch: [0.4, 0.8, 0.4]} as const;
  const leaf = group(box([0.05, 2.09, 0.97], [0, 0.015, 0.485], DOOR), ...[0.2, 0.95].map((y) => box([0.06, y > 0.5 ? 0.95 : 0.55, 0.72], [0.006, y, 0.485], {...DOOR, color: '#BE6645'})), bar([0.05, 1.03, 0.9], [0.07, 1.03, 0.82], 0.012, {color: '#B8965E', gloss: 0.5}));
  leaf.position.set(-0.16, 0, -0.485);
  const y = () => -0.12;
  scene.add(
    makeSky({low: '#FFD9A6', mid: '#F0CDAE', high: '#9DB3BE', glow: '#FFE9C2', disc: 1.9, cloud: 0.7, cloudLit: '#FFEBCF', cloudShade: '#CDB9B0', spread: 1.2}), leaf,
    wall(-3, 3, 4.4, [hole], SAGE), box([0.07, 2.2, 0.1], [0.01, 0, 0.55], HOUSE.trim), box([0.07, 2.2, 0.1], [0.01, 0, -0.55], HOUSE.trim), box([0.07, 0.1, 1.2], [0.01, 2.12, 0], HOUSE.trim),
    boards(0, 6, -1.1, 1.1), ground(6, 2.2, [3, -0.004, 0], HOUSE.board), box([6, 4.4, 0.1], [3, 0, -1.1], SAGE), box([6, 4.4, 0.1], [3, 0, 1.1], SAGE), box([6, 0.17, 0.03], [3, 0, -1.04], HOUSE.trim), box([6, 0.17, 0.03], [3, 0, 1.04], HOUSE.trim),
    box([6, 0.12, 1.3], [-3.2, -0.12, 0], {color: '#B9A58C', with: '#A4907A', patch: [0.3, 0.1, 0.3], chalk: 0.6, rim: 0.12}), ground(300, 300, [-150, -0.13, 0], SPRING.near),
    hedge(SPRING, [-6, 0, 1.6], [-6, 0, 12], 1.25, y), hedge(SPRING, [-6, 0, -1.6], [-6, 0, -12], 1.25, y, 1), trees(SPRING, [[-16, -0.2, 4.4, 0.95], [-22, -0.2, -5.6, 1.1], [-34, -0.2, 2.5, 1]]), ridges(SPRING, [90, 180], [10, 22]),
  );
  const her = makeJessica('run');
  scene.add(her.group);
  return {
    scene,
    at: (t) => {
      const open = ease(t, 0.05, d * 0.46);
      const go = Math.max(0, t - d * 0.38);
      const on = ease(t, d * 0.38, d * 0.38 + 0.5);
      const w = walking(go * 0.82, on);
      leaf.rotation.y = -open * 112 * DEG;
      her.pose(plan({hips: [1.55 - go * on * 0.95, 0.925 - w.drop, 0.02], facing: 180, lean: 2, nod: lerp(9, -2, open), twist: w.twist, hands: w.hands, feet: w.feet}), feels(t, [[0, 'content']]), MEDIUM, bounce(go * 0.82, 0.6 * on));
      const k = glide(t, d, 0, 1);
      return {
        eye: {at: [lerp(4.9, 4.2, k), 1.42, lerp(-0.1, 0.03, k)], to: [0, lerp(1.6, 1.55, k), 0], fov: 43, focus: 3.3, aperture: 24},
        light: {sun: [-0.93, 0.27, -0.1], sunColor: '#FFC083', sunPower: lerp(0.9, 1.25, open), sky: '#6F7F88', ground: '#67605C', air: '#F0CFAB', airSun: '#FFE6BE', haze: 120, shadow: {at: [1.4, 1, 0], size: 3.2}, rim: 1.1},
        finish: {halo: lerp(0.3, 1, open), top: 0.35, exposure: lerp(0.9, 1.06, open), haloColor: '#FFC796'},
      };
    },
  };
};

/** On the front step, sun on her face, ready to find out */
const morningLight: Make = ({seconds: d, beats: [smile = 0.8]}) => {
  const s = set('frontDoor', 'run');
  const stop = 0.75;
  return {
    scene: s.scene,
    at: (t) => {
      // Her last two steps, slowing to a stop
      const k = Math.min(1, t / stop);
      const gone = (1 - (1 - k) ** 2) * 0.42;
      const on = 1 - ease(t, stop * 0.45, stop + 0.25);
      const w = walking(0.55 + gone * 1.1, on);
      const look = ease(t, smile - 0.5, smile + 0.5);
      s.her.pose(plan({...STANCE.stand, hips: [-0.5 + gone, 0.93 - w.drop, 0], lean: 2 + 0.4 * Math.sin(t * 1.5), twist: w.twist, nod: lerp(5, -7, look), look: lerp(4, 12, look), facing: -10, cock: lerp(0, 4, look), shrug: 0.006 * Math.sin(t * 1.5), hands: w.hands, feet: w.feet}), feels(t, [[0, 'calm'], [smile - 0.3, 'confident'], [smile + 0.5, 'happy']], 2), 0.0095, bounce(0.55 + gone, on * 0.6));
      return {eye: {at: [glide(t, d, 2.3, 1.75), glide(t, d, 1.42, 1.5), glide(t, d, 0.95, 0.72)], to: [-0.08, glide(t, d, 1.45, 1.5), 0], fov: 39, focus: glide(t, d, 2.6, 1.95), aperture: 20, lift: -0.07}, light: {...s.light, sun: [0.22, 0.4, 0.88], sunPower: 0.84, sky: '#7F8F9A'}, finish: {...s.finish, top: 0.4}};
    },
  };
};

/** Off down the path. Quiet and dim, so the closing words can sit on it. */
const offSheGoes: Make = ({seconds: d}) => {
  const s = set('parkPath', 'run');
  return {
    scene: s.scene,
    at: (t) => {
      const x = gaitSpeed(GAITS.easyJog) * t;
      const phase = 0.1 + (t * GAITS.easyJog.cadence) / 120;
      s.her.pose(moved(MOVING.jog(phase), [x, 0, 0]), feels(t, [[0, 'content']]), 0.012, bounce(phase));
      return {
        eye: {at: [x * 0.62 - 4.4, 1.25, 1.0], to: [x * 0.9 + 6, 1.35, -0.25], fov: 46, focus: 5.5, aperture: 10, lift: -0.23},
        light: {...s.light, sun: [0.8, 0.28, -0.46], sunColor: '#FFBE80', sunPower: 1, sky: '#7E93A0', ground: '#5E5D52', air: '#E0C7A8', airSun: '#FFDDAE', haze: 90, rim: 1, shadow: {at: [x, 0.8, 0], size: 4}},
        finish: {halo: 0.55, top: 0.55, vignette: 0.35, exposure: lerp(0.66, 0.5, ease(t, 0, Math.min(1.2, d)))},
      };
    },
  };
};

/** Every shot by name. An episode's content file picks from these. */
export const SHOTS = {
  atTheTable, entryOnScreen, firstNerves, searching, tooMuch, onHerLaptop, atEase, inHerHand,
  poolEdge, bikeInTheGarage, shoesByTheDoor,
  gogglesDown, easyLength, easyRide, easyRun, todaysSession,
  outOfTheDoor, morningLight, offSheGoes,
} as const satisfies Record<string, Make>;
export type ShotName = keyof typeof SHOTS;
