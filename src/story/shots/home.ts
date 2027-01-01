import {BoxGeometry, CylinderGeometry, PlaneGeometry, Scene} from 'three';
import {color} from '../../brand/tokens';
import {DEG, lerp} from '../../motion/vec';
import {bar, box, drape, ground, group, hose, many, place, print, solid} from '../form/kit';
import {limb, sculpt, Sculpture} from '../form/sculpt';
import {add, along, ease, mix, unit, type V} from '../form/v';
import {AMA, DEV, TOM, cloth} from '../people/cast';
import {makePerson, type Look} from '../people/person';
import {between, plan, type Plan} from '../people/pose';
import {SPRING, hedge, ridges, trees} from '../places/country';
import {HOUSE, boards, sash, wall} from '../places/home';
import {SHOE_PAINT, bow, helmetStraps, KNOT, makeBike, makeGoggles, makeShoe, makeWornGoggles, turned, wear} from '../props/gear';
import {paint, type Light} from '../stage/paint';
import {makeSky} from '../stage/sky';
import type {Shot} from '../stage/stage';

/** Shots inside the house: the thought before the start. Each is made once, then asked how it looks at any second. */
type Make = (seconds: number) => Shot;

/** At home before sunrise: a soft jumper, socks, hair tied up */
export const AT_HOME: Look = {...AMA, top: {paint: cloth.oat, sleeve: 'long', loose: 1, hem: 0.1}, shoes: {upper: {...cloth.chalk, color: '#C9C5BC'}, sole: {...cloth.chalk, color: '#C9C5BC'}}};

const DAWN: Light = {
  sun: [-0.93, 0.13, 0.16], sunColor: '#FF9E62', sunPower: 0.8, sky: '#5B7086', ground: '#454A57', air: '#C79C84', airSun: '#FFC792', haze: 260, rim: 0.9, shadow: {at: [1.2, 1.2, 0], size: 3.4},
};

/** January on the wall. 1 January 2027 is a Friday. */
export const calendar = (month: string, first: number, days: number, mark: (c: CanvasRenderingContext2D, x: number, y: number, day: number) => void = () => undefined, sun = true) =>
  print(512, 720, (c) => {
    c.fillStyle = '#EDE8DD';
    c.fillRect(0, 0, 512, 720);
    c.fillStyle = color.tealDeep;
    c.fillRect(0, 0, 512, 250);
    c.fillStyle = '#4C8F92';
    c.beginPath(); c.moveTo(0, 250); c.lineTo(0, 176); c.quadraticCurveTo(140, 110, 290, 170); c.quadraticCurveTo(400, 210, 512, 150); c.lineTo(512, 250); c.fill();
    c.fillStyle = color.coralLight;
    if (sun) { c.beginPath(); c.arc(352, 96, 34, 0, 7); c.fill(); }
    c.fillStyle = color.ink;
    c.textAlign = 'center';
    c.font = "800 44px 'Sora Studio'";
    c.fillText(month, 256, 318);
    c.font = "600 24px 'Sora Studio'";
    'MTWTFSS'.split('').forEach((d, i) => { c.fillStyle = color.slate; c.fillText(d, 52 + i * 68, 372); });
    for (let d = 1; d <= days; d++) {
      const i = first + d - 1;
      const [x, y] = [52 + (i % 7) * 68, 426 + Math.floor(i / 7) * 54];
      c.fillStyle = color.ink;
      c.font = "600 27px 'Sora Studio'";
      c.textAlign = 'center';
      c.fillText(String(d), x, y);
      mark(c, x, y - 9, d);
    }
  });

/** 1. First light. Someone at a window, and a whole year outside it. */
export const windowAtDawn: Make = (d) => {
  const scene = new Scene();
  const hole = [-0.62, 0.62, 1.5, 1.72] as const;
  scene.add(
    makeSky({low: '#F0A57C', mid: '#B59BA0', high: '#4C6A86', glow: '#FFC58A', disc: 1.5, cloud: 0.9, cloudLit: '#FFB98C', cloudShade: '#77798F', spread: 0.8}),
    wall(-3, 3, 3.8, [hole], HOUSE.wall), sash(hole, HOUSE.trim, 2, 2), boards(0, 7, -2.6, 2.6),
    box([0.03, 0.17, 6], [0.015, 0, 0], HOUSE.trim),
    ridges(SPRING, [90, 170, 280], [12, 24, 38]), ground(200, 400, [-101, -3, 0], {...SPRING.near, color: '#6C7A6E', with: '#7C8472'}),
    trees(SPRING, [[-38, -3.2, 9, 1.1], [-44, -3.2, 13, 1.3], [-60, -3.2, -13, 1.2], [-31, -3.4, -9.5, 0.8]]),
  );
  // Roofs across the road
  const slate = {color: '#4D5C69', with: '#404E5A', patch: [0.6, 0.3, 0.6], chalk: 0.6} as const;
  ([[-24, 4.4, 5], [-26, -4.6, 6], [-34, 0.6, 5]] as const).forEach(([x, z, w]) => {
    const roof = solid(new CylinderGeometry(0.01, 2.6, 2.1, 4, 1).rotateY(Math.PI / 4), slate);
    roof.scale.set(0.9, 1, w / 4);
    roof.position.set(x, 0.1, z);
    scene.add(roof, box([3, 2.6, w * 0.84], [x, -3.5, z], HOUSE.brick), box([0.4, 1.2, 0.5], [x, 0.3, z + w * 0.24], HOUSE.brick));
  });
  scene.add(bar([0.2, 2.56, -1.35], [0.2, 2.56, 1.6], 0.013, cloth.charcoal));
  const cloths = [drape(0.62, 2.48, 5, {color: '#D9CDBB', with: '#C8BBA8', chalk: 0.5, thin: 0.75, patch: [0.3, 0.6, 0.3]}), drape(0.62, 2.48, 5, {color: '#D9CDBB', with: '#C8BBA8', chalk: 0.5, thin: 0.75, patch: [0.3, 0.6, 0.3]})];
  cloths.forEach((c, i) => scene.add(place(group(c.mesh), [0.2, 2.56, i ? -0.88 : 1.14], 90)));
  const ama = makePerson(AT_HOME);
  scene.add(ama.group);
  return {
    scene,
    at: (t) => {
      const k = ease(t, -0.6, d + 1.2);
      const day = ease(t, 0, d);
      cloths[0]!.move(t, 0.14);
      cloths[1]!.move(t + 2.2, 0.2);
      const breath = Math.sin(t * 1.5) * 0.004;
      ama.pose(plan({
        hips: [0.84, 0.925, 0.36], facing: 157, lean: 1.5 - breath * 60, tip: 1.6, nod: 2 - day * 4, look: 10 + day * 6, shrug: breath,
        hands: [{at: [0.3, 1.2, -0.05], pole: [-0.35, -0.8, 0.5], curl: 0.55, palm: [-1, 0, 0], fingers: [0.2, 0.5, -0.9]}, {at: [0.06, 0.83, 0.25], curl: 0.45}],
        feet: [{at: [-0.02, 0.078, 0.1], turn: 10}, {at: [0.08, 0.078, 0.12], turn: 12, pole: [1, 0, 0.3]}],
      }), 0.012);
      return {
        eye: {at: [lerp(5.35, 4.55, k), 1.5, lerp(0.02, -0.06, k)], to: [0, lerp(1.62, 1.58, k), lerp(0.1, 0.05, k)], fov: 46, focus: 4.1, aperture: 30},
        light: {...DAWN, sun: [-0.93, lerp(0.07, 0.125, day), -0.1], key: [-0.9, lerp(0.58, 0.78, day), -0.16], sunPower: lerp(0.45, 1.05, day), sky: '#4F657C', ground: '#3C4352'},
        finish: {halo: lerp(0.35, 0.7, day), top: 0.35, exposure: lerp(0.86, 1, day), contrast: 1.08},
      };
    },
  };
};

/** 2a. A pair of running shoes waiting by the front door */
export const shoesByDoor: Make = (d) => {
  const scene = new Scene();
  const door = [-1.16, 0, 0.98, 2.1] as const;
  const light = [0.02, 0.1, 0.34, 2] as const;
  scene.add(
    makeSky({low: '#FFD0A0', mid: '#D9B8A4', high: '#8EA4B4', glow: '#FFE0B4'}),
    wall(-3, 3, 3, [door, light], HOUSE.wall), sash(light, HOUSE.trim, 4, 1), boards(0, 5, -2.5, 2.5), box([0.03, 0.17, 1.4], [0.015, 0, 1.2], HOUSE.trim),
    box([0.06, 2.08, 0.96], [-0.1, 0.012, -0.67], HOUSE.door), box([0.07, 0.06, 0.3], [-0.06, 0.98, -0.67], {color: '#B49B6C', gloss: 0.5}),
    box([0.03, 0.55, 0.72], [-0.055, 0.2, -0.67], {...HOUSE.door, color: '#26626C'}), box([0.55, 0.018, 0.86], [0.42, 0, -0.66], {color: '#8A7355', with: '#715C42', patch: [0.02, 0.02, 0.02], chalk: 0.9}),
    place(makeShoe(1), [0.4, 0, -0.2], -52), place(makeShoe(-1), [0.52, 0, 0.0], -66),
  );
  // A coat and a bag on their hooks, out of focus
  scene.add(solid(sculpt([limb([0.1, 1.62, 0.7], [0.14, 0.95, 0.72], 0.1, 0.17, 0.05), limb([0.12, 1.5, 0.84], [0.15, 1.02, 0.94], 0.06, 0.05, 0.05)], 0.02), cloth.charcoal));
  return {
    scene,
    at: (t) => {
      const k = ease(t, -0.8, d + 0.8);
      return {
        eye: {at: [lerp(1.72, 1.6, k), lerp(0.4, 0.33, k), lerp(0.62, 0.36, k)], to: [0.5, lerp(0.3, 0.27, k), 0.0], fov: 38, focus: 1.15, aperture: 26},
        light: {...DAWN, sun: [-0.86, 0.34, 0.24], sunPower: 0.95, sky: '#55697E', ground: '#454653', shadow: {at: [0.8, 0.6, 0], size: 1.6}},
        finish: {halo: 0.6, top: 0.2},
      };
    },
  };
};

const STEAM = {color: '#F2E4D4', opacity: 0.1, fade: 'edges', glow: 0.7, bothSides: true} as const;

/** 2b. Goggles on the kitchen table, next to a cup of tea */
export const gogglesOnTable: Make = (d) => {
  const scene = new Scene();
  const oak = {color: '#A57F5E', with: '#8C694C', patch: [0.5, 0.2, 0.035], chalk: 0.45, gloss: 0.15} as const;
  const mug = place(group(turned([[0, 0], [0.036, 0], [0.04, 0.006], [0.041, 0.09], [0.038, 0.09], [0.037, 0.012], [0, 0.012]], {color: '#E4DED2', with: '#D2CCC1', chalk: 0.4, gloss: 0.15}), hose([[0.038, 0.075, 0], [0.066, 0.07, 0], [0.068, 0.035, 0], [0.039, 0.022, 0]], 0.0052, {color: '#E4DED2', chalk: 0.4}), solid(new CylinderGeometry(0.0375, 0.0375, 0.002, 30).translate(0, 0.076, 0), {color: '#7A4A2C', chalk: 0.2, gloss: 0.4})), [-0.175, 0.76, -0.1], 55);
  scene.add(
    makeSky({low: '#FFD0A0', mid: '#D9B8A4', high: '#8EA4B4', glow: '#FFE0B4'}),
    box([1.5, 0.04, 0.9], [0, 0.72, 0], oak), wall(-3, 3, 3, [[-0.15, 0.95, 0.7, 1.15]], HOUSE.wall), mug,
    place(makeGoggles(), [0.06, 0.76, 0.045], 205),
  );
  // The wall sits behind, and light comes through its window
  scene.children[2]!.position.set(-1.5, 0, 0);
  scene.add(place(sash([-0.15, 0.95, 0.7, 1.15], HOUSE.trim, 2, 2), [-1.5, 0, 0]));
  const steam = [0, 1, 2, 3].map(() => solid(new PlaneGeometry(0.09, 0.16), STEAM));
  steam.forEach((s) => { s.layers.set(0); scene.add(s); });
  return {
    scene,
    at: (t) => {
      const k = ease(t, -0.8, d + 0.8);
      steam.forEach((s, i) => {
        const p = (t * 0.22 + i / 4) % 1;
        s.position.set(-0.175 + Math.sin(t * 0.8 + i * 2) * 0.012 * (1 + p), 0.86 + p * 0.2, -0.1 + Math.cos(t * 0.6 + i) * 0.01);
        s.rotation.set(0, 1.1, p * 0.8 + i);
        s.scale.setScalar(0.5 + p);
        (s.material as ReturnType<typeof paint>).uniforms.uOpacity!.value = 0.2 * Math.sin(p * Math.PI);
      });
      return {
        eye: {at: [lerp(0.66, 0.6, k), lerp(1.13, 1.08, k), lerp(0.24, 0.34, k)], to: [-0.02, 0.8, lerp(0.015, 0.03, k)], fov: 35, focus: 0.72, aperture: 17},
        light: {...DAWN, sun: [-0.86, 0.36, 0.16], sunPower: 1, sky: '#5B6D80', ground: '#4B4955', shadow: {at: [0, 0.8, 0], size: 1.9}},
        finish: {halo: 0.55, top: 0.25},
      };
    },
  };
};

/** 2c. A bike in the garage, a line of morning coming under the door */
export const bikeInGarage: Make = (d) => {
  const scene = new Scene();
  const bike = makeBike();
  bike.turn(118, 0.4);
  bike.group.rotation.x = -0.09;
  bike.group.position.set(0, 0, 0.02);
  const concrete = {color: '#7C7F80', with: '#696D70', patch: [0.5, 0.3, 0.5], chalk: 0.7} as const;
  const front = wall(-3, 3.4, 3, [[-1.6, 0, 3.6, 1.34]], {color: '#566069', chalk: 0.5});
  front.position.x = -2.7;
  const card = {color: '#A98963', with: '#957651', chalk: 0.6, patch: [0.2, 0.2, 0.2]} as const;
  scene.add(
    makeSky({low: '#FFCB98', mid: '#DDBBA4', high: '#93A7B5', glow: '#FFE0B4'}), ground(8, 8, [1, 0, 0], concrete), front,
    box([9, 3, 0.1], [1, 0, -0.5], HOUSE.brick), bike.group,
    many(new BoxGeometry(0.212, 0.062, 0.02), {color: '#857168', with: '#74625B', chalk: 0.7, patch: [0.3, 0.2, 0.3]}, 800, (i, luck) => { const [c, r] = [i % 32, Math.floor(i / 32)]; return {at: [-2.6 + c * 0.222 + (r % 2) * 0.111, 0.04 + r * 0.074, -0.444 + luck('b') * 0.006]}; }),
    box([0.5, 0.36, 0.4], [-1.35, 0, -0.2], card, 8), box([0.42, 0.3, 0.36], [-1.32, 0.36, -0.22], card, -6),
    box([1.6, 0.03, 0.26], [-0.7, 1.72, -0.34], HOUSE.board),
    ...([[-1.3, '#56666F'], [-1.1, '#8C5A45'], [-0.82, '#4F7E83'], [-0.5, '#A39A8A']] as const).map(([x, c]) => solid(new CylinderGeometry(0.08, 0.08, 0.17, 24).translate(x, 1.835, -0.34), {color: c, chalk: 0.5})),
    bar([1.35, 0.02, -0.33], [1.16, 2.1, -0.42], 0.016, HOUSE.board), solid(sculpt([limb([1.16, 0.06, -0.33], [1.52, 0.03, -0.3], 0.03, 0.03, 0.02)], 0.01), HOUSE.board),
  );
  // Dust in the light
  const dust = many(new PlaneGeometry(0.008, 0.008), {color: '#FFD9AE', glow: 1, noAir: true, opacity: 0.75, fade: 'edges', bothSides: true}, 110, (_, luck) => ({at: [luck('x') * 3 - 1.3, luck('y') * 1.1 + 0.1, luck('z') * 1.2 - 0.2], turn: 50}), false);
  scene.add(dust);
  return {
    scene,
    at: (t) => {
      const k = ease(t, -0.8, d + 0.8);
      dust.position.set(Math.sin(t * 0.3) * 0.05, t * 0.02, t * 0.015);
      return {
        eye: {at: [lerp(2.5, 2.2, k), lerp(0.72, 0.84, k), lerp(1.45, 1.75, k)], to: [0.18, lerp(0.78, 0.74, k), 0], fov: 43, focus: 2.2, aperture: 24},
        light: {...DAWN, sun: [-0.92, 0.19, 0.3], sunPower: 1.15, sunColor: '#FFA468', sky: '#45586B', ground: '#3A3D48', shadow: {at: [0, 0.7, 0.3], size: 2.9}},
        finish: {halo: 0.55, top: 0.35, contrast: 1.1},
      };
    },
  };
};

/** 2d. Sitting on the stairs, shoes in front of her, not sure yet */
export const onTheStairs: Make = (d) => {
  const scene = new Scene();
  const stairs = Array.from({length: 9}, (_, i) => box([0.27, 0.19 * (i + 1), 1.05], [-0.1 - i * 0.26, 0, -0.1], i % 2 ? HOUSE.trim : HOUSE.trim));
  const runner = Array.from({length: 9}, (_, i) => [box([0.275, 0.012, 0.62], [-0.098 - i * 0.26, 0.19 * (i + 1), -0.1], {color: '#4B6B74', with: '#3F5C66', chalk: 0.8, patch: [0.04, 0.04, 0.04]}), box([0.012, 0.19, 0.62], [0.04 - i * 0.26, 0.19 * i, -0.1], {color: '#4B6B74', with: '#3F5C66', chalk: 0.8, patch: [0.04, 0.04, 0.04]})]).flat();
  const posts = Array.from({length: 8}, (_, i) => bar([-0.02 - i * 0.26, 0.19 * (i + 1), 0.5], [-0.02 - i * 0.26, 0.19 * (i + 1) + 0.84, 0.5], 0.014, HOUSE.trim));
  const door = wall(-2, 2, 3.2, [[-0.5, 0.25, 0.74, 1.85]], HOUSE.wall);
  door.position.x = 2.7;
  scene.add(
    makeSky({low: '#FFCB98', mid: '#DDBBA4', high: '#93A7B5', glow: '#FFE0B4'}), ...stairs, ...runner, ...posts.slice(1),
    bar([0.1, 0.0, 0.5], [0.1, 1.16, 0.5], 0.036, HOUSE.trim), solid(sculpt([limb([0.1, 1.2, 0.5], [0.1, 1.2, 0.5], 0.05)], 0.008), HOUSE.trim), bar([0.1, 1.1, 0.5], [-2.2, 2.78, 0.5], 0.024, HOUSE.board),
    boards(-3, 2.7, -1.2, 3), box([7, 3.6, 0.1], [0, 0, -0.72], HOUSE.wall), box([4, 0.17, 0.02], [2.1, 0, -0.66], HOUSE.trim), door,
    place(makeShoe(1), [0.9, 0, 0.04], 184), place(makeShoe(-1), [0.93, 0, -0.1], 172),
  );
  // A new calendar on the wall, nothing on it yet
  scene.add(place(solid(new PlaneGeometry(0.36, 0.506), {color: '#FFFFFF', map: calendar('JANUARY 2027', 4, 31), chalk: 0.3}), [0.72, 1.74, -0.665]));
  const ama = makePerson(AT_HOME);
  scene.add(ama.group);
  const rest: Plan = {
    hips: [-0.04, 0.5, -0.08], facing: 0, lean: 32, nod: 30, look: -4,
    hands: [{at: [0.56, 0.6, 0.03], pole: [-0.5, -0.6, 0.7], curl: 0.7, fingers: [0.5, -0.45, -0.7], palm: [-0.4, 0, -1]}, {at: [0.53, 0.59, 0.03], pole: [-0.5, -0.6, 0.7], curl: 0.7, fingers: [0.55, -0.35, -0.7], palm: [-0.4, 0, -1]}],
    feet: [{at: [0.44, 0.078, 0.12], turn: 8}, {at: [0.38, 0.078, 0.1], turn: 8}],
  };
  const look: Plan = {...rest, lean: 25, nod: 8, hands: [{...rest.hands[0], at: [0.5, 0.61, 0.03]}, {...rest.hands[1], at: [0.47, 0.6, 0.03]}]};
  return {
    scene,
    at: (t) => {
      const k = ease(t, -0.8, d + 0.8);
      const p = between(rest, look, ease(t, d * 0.38, d * 0.86));
      ama.pose(plan({...p, shrug: Math.sin(t * 1.6) * 0.005}), 0.011);
      return {
        eye: {at: [lerp(1.35, 1.1, k), lerp(0.98, 0.94, k), lerp(3.5, 3.2, k)], to: [lerp(0.36, 0.34, k), lerp(0.98, 0.94, k), 0], fov: 39, focus: 3.25, aperture: 34},
        light: {...DAWN, sun: [0.9, 0.3, 0.13], sunPower: 1.05, sunColor: '#FFA873', sky: '#53677C', ground: '#454653', shadow: {at: [0.4, 0.9, 0], size: 3}},
        finish: {halo: 0.45, top: 0.25, contrast: 1.08},
      };
    },
  };
};

/** 3a. The laces */
export const tyingLaces: Make = (d) => {
  const scene = new Scene();
  const ama = makePerson({...AMA, shoes: null, noFeet: true, socks: cloth.chalk});
  const shoe = makeShoe(1, SHOE_PAINT, false);
  const lace = new Sculpture();
  const knot = solid(lace.geometry, SHOE_PAINT.lace);
  knot.frustumCulled = false;
  shoe.add(knot);
  // A padded collar, close round the ankle
  shoe.add(hose(Array.from({length: 18}, (_, i): V => { const a = (i / 18) * Math.PI * 2; const x = -0.02 + 0.055 * Math.cos(a); return [x, 0.107 - 0.16 * (x + 0.02), 0.0345 * Math.sin(a)]; }), 0.0095, SHOE_PAINT.lining, true, 60));
  const at: V = [0.3, 0.19, 0.1];
  place(shoe, at, 0);
  const front = wall(-2, 2, 3.2, [[-0.6, 0, 1.0, 2.1]], HOUSE.wall);
  front.position.x = 1.9;
  scene.add(
    makeSky({low: '#FFDDB0', mid: '#E6C6AC', high: '#A2B2BC', glow: '#FFE8C4'}), ama.group, shoe, boards(-3, 1.9, -2, 2),
    box([0.62, 0.19, 1.3], [0.42, 0, 0], HOUSE.board), front, box([7, 3.4, 0.1], [-1, 0, -1.3], HOUSE.wall), box([0.1, 3.4, 4], [-2.4, 0, 0], HOUSE.wall),
  );
  return {
    scene,
    at: (t) => {
      const k = ease(t, -0.4, d + 0.6);
      const pull = ease(t, 0.15, d * 0.62);
      const done = ease(t, d * 0.78, d + 0.25);
      const ends = ([1, -1] as const).map((s): V => along(KNOT, [[0, 0, 1], s * (0.046 + 0.034 * pull)], [[0, 1, 0], 0.01 + 0.016 * pull], [[1, 0, 0], 0.006 - 0.006 * pull])) as [V, V];
      const loose = ([1, -1] as const).map((s): V => along(KNOT, [[0, 0, 1], s * 0.052], [[0, 1, 0], -0.008], [[1, 0, 0], 0.014])) as [V, V];
      lace.shape(bow(pull * (1 - done * 0.6), [mix(ends[0], loose[0], done), mix(ends[1], loose[1], done)]), 0.0022);
      const hand = (s: 1 | -1) => {
        const e = add(at, ends[s === 1 ? 0 : 1]);
        // Wrists sit behind and outside the fingertips that hold each loop
        const u = unit([0.5, -0.5, -0.66]);
        const r = 0.118 + done * 0.05;
        return {at: [e[0] + 0.26 - u[0] * r, e[1] - u[1] * r + 0.03 + done * 0.03, s * e[2] - u[2] * r] as V, pole: [-0.5, 0.2, 0.8] as V, fingers: u, palm: [-0.5, -0.8, 0.2] as V, curl: 0.45, pinch: 1 - done * 0.6};
      };
      ama.pose(plan({hips: [-0.26, 0.44, 0], facing: 0, lean: 47, nod: 40, hands: [hand(1), hand(-1)], feet: [{at: [0.56, 0.268, 0.1], turn: 0, pole: [0.5, 1, 0.1]}, {at: [-0.32, 0.09, 0.13], pitch: 62, pole: [1, -0.3, 0.1]}]}), 0.0068);
      return {
        eye: {at: [lerp(0.98, 0.93, k), lerp(0.44, 0.5, k), lerp(0.62, 0.5, k)], to: [0.3, lerp(0.315, 0.325, k), 0.07], fov: 37, focus: 0.84, aperture: 16},
        light: {...DAWN, sun: [0.75, 0.42, -0.36], sunColor: '#FFB27C', sunPower: 1.05, sky: '#6F7F8E', ground: '#5C5A60', shadow: {at: [0.2, 0.4, 0], size: 1.7}, rim: 0.7},
        finish: {halo: 0.5, top: 0.2},
      };
    },
  };
};

const TILE = {color: '#8FB9BC', with: '#7FAAAF', patch: [0.4, 0.4, 0.4], chalk: 0.35, gloss: 0.2} as const;

/** 3b. Goggles pulled on at the pool */
export const gogglesOn: Make = (d) => {
  const scene = new Scene();
  const dev = makePerson({...DEV, hair: {style: 'cap', paint: {color: color.teal, with: '#3C979E', chalk: 0.35, gloss: 0.25}}, top: null, bottom: {paint: cloth.navy, leg: 'brief'}, shoes: null, heft: 0.3});
  const goggles = makeWornGoggles();
  const windows = wall(-9, 9, 6, [-5.4, -3.2, -1, 1.2, 3.4].map((z) => [z, 1.5, 1.5, 3.3] as const), {color: '#C9D2D0', with: '#B4C2C2', patch: [1, 1, 1], chalk: 0.4});
  windows.position.x = -9;
  scene.add(
    makeSky({low: '#FFE3BC', mid: '#E4D5C4', high: '#AEC3CB', glow: '#FFEBCB'}), dev.group, goggles, windows,
    ground(9, 18, [-4.5, 0.72, 0], {color: '#3F949B', with: '#5FB0B3', patch: [0.5, 1, 0.16], chalk: 0.3, gloss: 0.25, rim: 0.1}), box([5, 0.2, 18], [2.4, 0.62, 0], TILE),
  );
  return {
    scene,
    at: (t) => {
      const k = ease(t, -0.4, d + 0.4);
      const on = ease(t, 0.05, d * 0.7);
      const p = plan({
        hips: [0, 0.93, 0], facing: 108, lean: 2, nod: lerp(14, 2, on), look: 0,
        hands: [{at: [lerp(0.16, 0.03, on), 1.625, lerp(0.15, 0.128, on)], pole: [-0.1, -0.35, 1], fingers: [-0.6, 0.35, -0.6], palm: [-0.3, -0.1, -1], curl: 0.55, pinch: 0.8}, {at: [lerp(0.16, 0.03, on), 1.625, lerp(0.15, 0.128, on)], pole: [-0.1, -0.35, 1], fingers: [-0.6, 0.35, -0.6], palm: [-0.3, -0.1, -1], curl: 0.55, pinch: 0.8}],
        feet: [{at: [0, 0.078, 0.1]}, {at: [0, 0.078, 0.1]}],
      });
      dev.pose(p, 0.0075);
      wear(goggles, p);
      return {
        eye: {at: [lerp(1.3, 1.22, k), 1.58, lerp(0.2, 0.34, k)], to: [-0.02, 1.5, -0.03], fov: 37, focus: 1.25, aperture: 26},
        light: {sun: [-0.8, 0.42, 0.42], sunColor: '#FFC994', sunPower: 0.95, sky: '#7E9CA6', ground: '#4C6B73', air: '#CFD3CB', haze: 60, rim: 0.9, shadow: {at: [0, 1.4, 0], size: 2}},
        finish: {halo: 0.6, darks: '#06222A'},
      };
    },
  };
};

/** 3c. A helmet strap clicked shut, outside in the sun */
export const helmetOn: Make = (d) => {
  const scene = new Scene();
  const tom = makePerson({...TOM, hair: {style: 'helmet', paint: {color: '#E8E4DB', with: '#D5D1C8', chalk: 0.3, gloss: 0.25, patch: [0.1, 0.1, 0.1]}}});
  const straps = new Sculpture();
  const strap = group(solid(straps.geometry, {color: '#2B363E', chalk: 0.3}));
  strap.children[0]!.frustumCulled = false;
  const y = () => 0;
  scene.add(makeSky({low: '#F6D3A8', mid: '#CFCABC', high: '#86A6B5', glow: '#FFE2B2', cloud: 0.7, cloudLit: '#FFE8CB', cloudShade: '#B9B6B5'}), tom.group, strap, ground(200, 200, [-80, 0, 0], SPRING.near), hedge(SPRING, [-9, 0, -12], [-9, 0, 14], 1.5, y), trees(SPRING, [[-20, 0, -7, 1], [-26, 0, 6, 1.2], [-30, 0, 13, 1.1]]), ridges(SPRING, [90, 180], [13, 26]));
  return {
    scene,
    at: (t) => {
      const k = ease(t, -0.4, d + 0.4);
      const shut = ease(t, 0.1, d * 0.55);
      const p = plan({
        hips: [0, 0.93, 0], facing: 98, lean: 2, nod: lerp(-7, -2, shut), look: 4,
        hands: [{at: [0.19, lerp(1.43, 1.435, shut), lerp(0.115, 0.088, shut)], pole: [0, -0.6, 0.9], fingers: [-0.45, 0.5, -0.7], palm: [-0.6, 0.1, -0.5], curl: 0.5, pinch: 1}, {at: [0.2, lerp(1.43, 1.435, shut), lerp(0.11, 0.085, shut)], pole: [0, -0.6, 0.9], fingers: [-0.45, 0.5, -0.7], palm: [-0.6, 0.1, -0.5], curl: 0.5, pinch: 1}],
        feet: [{at: [0, 0.078, 0.1]}, {at: [0, 0.078, 0.1]}],
      });
      tom.pose(p, 0.0075);
      straps.shape(helmetStraps(1 - shut), 0.0026);
      wear(strap, p);
      return {
        eye: {at: [lerp(1.24, 1.16, k), lerp(1.46, 1.49, k), lerp(0.3, 0.14, k)], to: [-0.02, 1.52, -0.03], fov: 36, focus: 1.2, aperture: 28},
        light: {sun: [-0.62, 0.42, -0.6], sunColor: '#FFC48C', sunPower: 1, sky: '#93A6B0', ground: '#6C6A58', air: '#E2CDB0', airSun: '#FFE0B2', haze: 170, rim: 0.9, shadow: {at: [0, 1.4, 0], size: 2}},
        finish: {halo: 0.55},
      };
    },
  };
};

/** 3d. The door opens */
export const doorOpens: Make = (d) => {
  const scene = new Scene();
  const hole = [-0.5, 0, 1.0, 2.12] as const;
  const leaf = group(box([0.05, 2.09, 0.97], [0, 0.015, 0.485], HOUSE.door), box([0.06, 0.55, 0.72], [0.006, 0.2, 0.485], {...HOUSE.door, color: '#245C66'}), box([0.06, 0.95, 0.72], [0.006, 0.95, 0.485], {...HOUSE.door, color: '#245C66'}), bar([0.05, 1.03, 0.9], [0.07, 1.03, 0.82], 0.012, {color: '#B49B6C', gloss: 0.5}));
  leaf.position.set(-0.16, 0, -0.485);
  const y = () => -0.12;
  scene.add(
    makeSky({low: '#FFD9A6', mid: '#F0CDAE', high: '#9DB3BE', glow: '#FFE9C2', disc: 1.9, cloud: 0.7, cloudLit: '#FFEBCF', cloudShade: '#CDB9B0', spread: 1.2}), leaf,
    wall(-3, 3, 3.6, [hole], HOUSE.wall), box([0.07, 2.2, 0.1], [0.01, 0, 0.55], HOUSE.trim), box([0.07, 2.2, 0.1], [0.01, 0, -0.55], HOUSE.trim), box([0.07, 0.1, 1.2], [0.01, 2.12, 0], HOUSE.trim),
    boards(0, 6, -1.1, 1.1), box([6, 3.6, 0.1], [3, 0, -1.1], HOUSE.wall), box([6, 3.6, 0.1], [3, 0, 1.1], HOUSE.wall), box([6, 0.17, 0.03], [3, 0, -1.04], HOUSE.trim), box([6, 0.17, 0.03], [3, 0, 1.04], HOUSE.trim),
    box([6, 0.12, 1.3], [-3.2, -0.12, 0], {color: '#B9A58C', with: '#A4907A', patch: [0.3, 0.1, 0.3], chalk: 0.6, rim: 0.12}), ground(300, 300, [-150, -0.13, 0], SPRING.near),
    hedge(SPRING, [-6, 0, 1.6], [-6, 0, 12], 1.25, y), hedge(SPRING, [-6, 0, -1.6], [-6, 0, -12], 1.25, y, 1), trees(SPRING, [[-16, -0.2, 4.4, 0.95], [-22, -0.2, -5.6, 1.1], [-34, -0.2, 2.5, 1]]), ridges(SPRING, [90, 180], [10, 22]),
  );
  const ama = makePerson(AMA);
  scene.add(ama.group);
  const stand: Plan = {hips: [1.55, 0.93, 0.02], facing: 180, lean: 2, nod: 9, hands: [{at: [0.07, 0.83, 0.25]}, {at: [0.07, 0.83, 0.25]}], feet: [{at: [0, 0.078, 0.1]}, {at: [0, 0.078, 0.1]}]};
  return {
    scene,
    at: (t) => {
      const open = ease(t, 0.1, d * 0.5);
      // Two unhurried steps into the light
      const go = Math.max(0, t - d * 0.42);
      const phase = go * 0.82;
      const on = ease(t, d * 0.42, d * 0.42 + 0.5);
      const s = Math.sin(phase * Math.PI * 2);
      const step = (q: number) => { const w = ((q % 1) + 1) % 1; const swing = w > 0.6 ? (w - 0.6) / 0.4 : 0; const x = w <= 0.6 ? 0.29 - (w / 0.6) * 0.58 : -0.29 + ease(swing) * 0.58; return {x: x * on, y: 0.078 + Math.sin(Math.PI * swing) * 0.07 * on, pitch: (w > 0.42 && w <= 0.6 ? ((w - 0.42) / 0.18) * 34 : w > 0.6 ? 34 * (1 - swing * 1.5) : -14 * Math.max(0, 1 - w * 9)) * on}; };
      const [a, b] = [step(phase + 0.3), step(phase + 0.8)];
      const travel = go * on * 0.95;
      leaf.rotation.y = -open * 112 * DEG;
      ama.pose(plan({...stand, hips: [1.55 - travel, 0.925 - Math.abs(Math.cos(phase * Math.PI * 2)) * 0.016 * on, 0.02], nod: lerp(9, -2, open), twist: s * 5 * on,
        hands: [{at: [0.06 + s * 0.16 * on, 0.84 + Math.abs(s) * 0.025, 0.24], curl: 0.5}, {at: [0.06 - s * 0.16 * on, 0.84 + Math.abs(s) * 0.025, 0.24], curl: 0.5}],
        feet: [{at: [a.x, a.y, 0.075], pitch: a.pitch}, {at: [b.x, b.y, 0.075], pitch: b.pitch}]}), 0.011);
      const k = ease(t, 0, d + 0.6);
      return {
        eye: {at: [lerp(4.9, 4.1, k), 1.42, lerp(-0.1, 0.03, k)], to: [0, lerp(1.5, 1.44, k), 0], fov: 43, focus: 3.3, aperture: 24},
        light: {...DAWN, sun: [-0.93, 0.27, -0.1], sunColor: '#FFC083', sunPower: lerp(0.9, 1.25, open), sky: '#5F7180', ground: '#575259', air: '#F0CFAB', airSun: '#FFE6BE', haze: 120, shadow: {at: [1.4, 1, 0], size: 3.2}, rim: 1.1},
        finish: {halo: lerp(0.3, 1.05, open), top: 0.3, exposure: lerp(0.82, 1.04, open), haloColor: '#FFC796'},
      };
    },
  };
};
