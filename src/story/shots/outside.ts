import {CylinderGeometry, PlaneGeometry, Scene, SphereGeometry, type Group} from 'three';
import {color} from '../../brand/tokens';
import {GAITS, gaitSpeed, type Gait} from '../../motion/gait';
import {lerp} from '../../motion/vec';
import {bar, box, group, land, many, place, roll, solid} from '../form/kit';
import {limb, sculpt, Sculpture} from '../form/sculpt';
import {ease, type V} from '../form/v';
import {AMA, DEV, JOAN, TOM, cloth} from '../people/cast';
import {makePerson, type Look} from '../people/person';
import {between, gaitPose, moved, plan, reaching, ridePose, swimPose, type Plan} from '../people/pose';
import {SPRING, SUMMER, fence, hedge, meadow, ridges, trees, type Country} from '../places/country';
import {arch, bunting, crowd, rails, welcome} from '../places/finish';
import {HOUSE, boards, sash, wall} from '../places/home';
import {pool} from '../places/pool';
import {helmetStraps, makeBike, wear} from '../props/gear';
import {type paint, type Light, type Paint} from '../stage/paint';
import {makeSky} from '../stage/sky';
import type {Shot} from '../stage/stage';
import {makeWater} from '../stage/water';
import {AT_HOME, calendar} from './home';

/** Shots outside: the months of trying, the finish line someone imagines, and the morning it starts */
type Make = (seconds: number) => Shot;

/** Country on both sides of a way that runs along x, with hills behind it at -z */
const lane = (c: Country, way: Paint, half: number, hills: readonly number[], seed = 0) => {
  const y = (x: number, z: number) => {
    const off = Math.max(0, Math.abs(z) - half);
    return (roll(x, z, 9, seed) * 0.35 + 0.12) * Math.min(1, off / 5) + (z < 0 ? off * off * 0.0012 : 0);
  };
  const back: Group = ridges(c, hills, hills.map((h) => h * 0.13), 420, seed);
  back.rotation.y = -Math.PI / 2;
  return {y, parts: [land(150, 90, 150, 90, [0, -0.02, 0], y, c.near), land(150, half * 2, 75, 6, [0, 0.005, 0], (x, z) => roll(x * 6, z * 6, 2, seed) * 0.012, way), back]};
};
const TRACK: Paint = {color: '#B79F80', with: '#9E8869', patch: [0.7, 1, 0.16], chalk: 0.8, rim: 0.12};
const ROAD: Paint = {color: '#73787C', with: '#666B71', patch: [1.4, 1, 0.2], chalk: 0.7, rim: 0.12};

/** Where a walker or runner is and what their body is doing at a time */
const going = (g: Gait, t: number, start = 0) => ({x: gaitSpeed(g) * t, phase: start + (t * g.cadence) / 120});

/** 4a. One step: shoes on a path on a cold, misty morning */
export const firstSteps: Make = () => {
  const scene = new Scene();
  const {y, parts} = lane(SPRING, TRACK, 0.75, [60, 120], 2);
  const ama = makePerson(AMA);
  scene.add(
    makeSky({low: '#E9C3A6', mid: '#A9B0B4', high: '#6C8798', glow: '#FFD9AE', disc: 1.7, cloud: 0.8, cloudLit: '#F6D6BC', cloudShade: '#8E98A2', spread: 0.6}), ...parts, ama.group,
    meadow(SPRING, 5200, [-4, 16, -6, 2.4], 0.26, y, (_, z) => z < -0.72 || z > 1.5),
    trees(SPRING, [[9, 0, -15, 0.9], [14, 0, -19, 1.1], [22, 0, -14, 1], [30, 0, -22, 1.2], [37, 0, -12, 0.9]]), fence(-4, 40, -5, y, HOUSE.board),
  );
  return {
    scene,
    at: (t) => {
      const {x, phase} = going(GAITS.briskWalk, t, 0.1);
      ama.pose(moved(gaitPose(GAITS.briskWalk, phase), [x, 0, 0]), 0.011);
      return {
        eye: {at: [x - 1.7 + t * 0.15, 0.24, 0.85], to: [x + 0.4, 0.36, -0.1], fov: 39, focus: 1.8, aperture: 22},
        light: {sun: [0.72, 0.17, -0.5], key: [0.72, 0.3, -0.5], sunColor: '#FFBE86', sunPower: 1, sky: '#788E9D', ground: '#53565A', air: '#BFC0BE', airSun: '#FFDDB8', haze: 38, mist: 5, rim: 0.9, shadow: {at: [x + 0.6, 0.5, 0], size: 2.6}},
        finish: {halo: 0.55, top: 0.2, vignette: 0.16},
      };
    },
  };
};

const SWIMMER: Look = {...JOAN, heft: 0.62, hair: {style: 'cap', paint: {color: color.coral, with: '#DB5329', chalk: 0.35, gloss: 0.25}}, top: {paint: cloth.navy, sleeve: 'none', loose: 0}, bottom: {paint: cloth.navy, leg: 'brief'}, shoes: null};
/** 4b. One length of a quiet pool, from above */
export const oneLength: Make = (d) => {
  const scene = new Scene();
  const joan = makePerson(SWIMMER);
  scene.add(makeSky({low: '#F3E0C4', mid: '#DCE0DA', high: '#B5CDD2', glow: '#FFE9C4'}), pool(40), joan.group);
  return {
    scene,
    at: (t) => {
      const x = t * 0.95 - 0.35;
      joan.pose(moved(swimPose(0.08 + t * 0.5), [x, -0.075, 0]), 0.012);
      const k = t / d;
      return {
        eye: {at: [lerp(-1.2, -0.3, k), lerp(5.5, 5.1, k), lerp(0.5, 0.25, k)], to: [lerp(0.35, 1.1, k), 0, lerp(0.05, 0, k)], fov: 45, roll: lerp(-7, -3, k)},
        light: {sun: [0.5, 0.62, -0.55], sunColor: '#FFDDB0', sunPower: 0.72, sky: '#A9C3C6', ground: '#6FA4A8', air: '#CFE0DC', haze: 200, rim: 0.25, shadow: {at: [0.5, -0.5, 0], size: 4}},
        finish: {halo: 0.3, darks: '#04222B', contrast: 1.1, top: 0.35, vignette: 0.18, exposure: 0.95},
      };
    },
  };
};

/** 4b, after the length. Arms on the side, getting her breath back. Everyone who swims knows this wall. */
export const atTheWall: Make = (d) => {
  const scene = new Scene();
  const joan = makePerson(SWIMMER);
  const tile: Paint = {color: '#D5D6CC', with: '#C3C8C1', patch: [0.3, 0.3, 0.3], chalk: 0.5, gloss: 0.25, rim: 0.15};
  scene.add(
    makeSky({low: '#E9D9C2', mid: '#B9CBCB', high: '#8FAEB6', glow: '#FFE2B8', spread: 0.8}), pool(40), joan.group,
    box([6, 1.5, 12], [-3.06, -1.4, 0], tile), box([0.3, 0.05, 12], [-0.15, 0.1, 0], {color: '#4FA9AB', with: '#449A9F', patch: [0.2, 0.2, 0.2], chalk: 0.5, gloss: 0.3}),
    ...[-3.2, -1.1, 1, 3.1].map((x) => box([0.35, 5, 0.3], [x + 3.4, 0, -6.2], {color: '#6F8E96', with: '#64838C', chalk: 0.6})),
  );
  return {
    scene,
    at: (t) => {
      const breath = Math.sin(t * 5.2 + 0.6) * lerp(1, 0.55, t / d);
      const up = ease(t, d * 0.45, d * 0.98);
      joan.pose(plan({
        hips: [0.4, -0.27 + breath * 0.008, 0], facing: 180, lean: 24, nod: lerp(44, 2, up) + breath * 2, look: lerp(6, -4, up), cock: lerp(7, 2, up), shrug: 0.012 + breath * 0.014,
        hands: [{at: [0.5, 0.185, 0.0], pole: [0.05, -0.1, 1], fingers: [0.1, 0, -1], palm: [0, -1, 0], curl: 0.35}, {at: [0.43, 0.2, 0.02], pole: [0.05, -0.1, 1], fingers: [0.1, 0, -1], palm: [0, -1, 0], curl: 0.35}],
        feet: [{at: [-0.3, -1.22, 0.1], pitch: 50}, {at: [-0.15, -1.25, 0.12], pitch: 40}],
      }), 0.0088);
      const k = t / d;
      return {
        eye: {at: [lerp(-1.5, -1.4, k), lerp(0.6, 0.56, k), lerp(1.5, 1.4, k)], to: [0.14, 0.5, -0.04], fov: 42, focus: 2.1, aperture: 30},
        light: {sun: [0.55, 0.34, -0.72], sunColor: '#FFD3A0', sunPower: 0.95, sky: '#9AA9AA', ground: '#B0937F', air: '#CBD9D5', haze: 90, rim: 0.9, shadow: {at: [0, 0, 0], size: 2.4}},
        finish: {halo: 0.45, top: 0.32, vignette: 0.24, contrast: 1.08},
      };
    },
  };
};

/** 4c. An open road, and a bike that only needed its tyres pumping up */
export const openRoad: Make = (d) => {
  const scene = new Scene();
  const {y, parts} = lane(SPRING, ROAD, 2.6, [45, 95, 170], 5);
  const bike = makeBike();
  const tom = makePerson({...TOM, top: {...TOM.top!, paint: cloth.coral, hem: 0}, hair: {style: 'helmet', paint: {color: '#E8E4DB', with: '#D5D1C8', chalk: 0.3, gloss: 0.25}}});
  const straps = group(solid(sculpt(helmetStraps(0), 0.003), {color: '#2B363E', chalk: 0.3}));
  const chalkLine: Paint = {color: '#DAD6CB', with: '#B9B8B2', patch: [0.3, 0.3, 0.1], chalk: 0.8, rim: 0};
  scene.add(
    makeSky({low: '#F1DDBE', mid: '#A5C0C8', high: '#4F8299', glow: '#FFE8C0', cloud: 1, cloudLit: '#FFF3DF', cloudShade: '#AEBBC2'}), ...parts, bike.group, tom.group, straps,
    ...[-2.3, 2.3].map((z) => box([150, 0.012, 0.1], [0, 0.01, z], chalkLine)),
    hedge(SPRING, [-20, 0, -7.5], [75, 0, -7.5], 1.1, y), fence(-10, 74, 4.6, y, HOUSE.board),
    meadow(SPRING, 5000, [-6, 30, 2.5, 7], 0.36, y, () => true, 1), meadow(SPRING, 3500, [-6, 40, -7, -2.7], 0.34, y, () => true, 2),
    trees(SPRING, Array.from({length: 12}, (_, i) => [-10 + i * 7 + Math.sin(i * 5) * 2, 0.3, -12 - ((i * 37) % 11), 0.9 + ((i * 13) % 5) * 0.1] as const)),
  );
  return {
    scene,
    at: (t) => {
      const x = t * 6.4;
      const crank = t * 400 + 60;
      bike.turn(crank, x / 0.338);
      bike.group.position.x = x;
      const p = moved(ridePose(crank, 0.25), [x, 0, 0]);
      tom.pose(p, 0.012);
      wear(straps, p);
      const k = t / d;
      return {
        eye: {at: [x + lerp(3.1, 2.3, k), lerp(0.75, 0.95, k), lerp(3.5, 3.7, k)], to: [x + 0.1, 1.2, 0], fov: 47, focus: 4.2, aperture: 30},
        light: {sun: [0.5, 0.5, 0.62], sunColor: '#FFD6A0', sunPower: 0.9, sky: '#8CA5B0', ground: '#6E6F58', air: '#CBD3CC', airSun: '#FFE6C0', haze: 150, rim: 0.5, shadow: {at: [x, 0.8, 0], size: 4.5}},
        finish: {halo: 0.35, vignette: 0.14, top: 0.15},
      };
    },
  };
};

/** 4d. Running through long grass, late sun */
export const longGrass: Make = () => {
  const scene = new Scene();
  const {y, parts} = lane(SUMMER, TRACK, 0.7, [55, 110, 190], 8);
  const dev = makePerson(DEV);
  scene.add(
    makeSky({low: '#FFCB8E', mid: '#D9AB98', high: '#6F869C', glow: '#FFD79A', disc: 2, cloud: 0.8, cloudLit: '#FFD9A6', cloudShade: '#A58E96', spread: 0.6}), ...parts, dev.group,
    meadow(SUMMER, 9000, [-6, 15, -9, 2.9], 0.62, y, (_, z) => Math.abs(z) > 0.68, 3),
    trees(SUMMER, [[-3, 0, -24, 1.2], [6, 0, -30, 1.1], [11, 0, -21, 1], [21, 0, -28, 1.3], [-12, 0, -33, 1.2]]),
  );
  return {
    scene,
    at: (t) => {
      const {x, phase} = going(GAITS.steadyRun, t, 0.3);
      dev.pose(moved(gaitPose(GAITS.steadyRun, phase), [x, 0, 0]), 0.0085);
      return {
        eye: {at: [x + 0.55 - t * 0.25, 0.85, 4.1], to: [x + 0.25, 1.22, 0], fov: 41, focus: 4.1, aperture: 42},
        light: {sun: [-0.34, 0.25, -0.9], sunColor: '#FFC07A', sunPower: 1.05, sky: '#8E97A0', ground: '#7A6A4E', air: '#F0CDA2', airSun: '#FFE0A8', haze: 85, rim: 1.1, shadow: {at: [x, 0.7, 0.5], size: 3.4}},
        finish: {halo: 0.7, top: 0.12, vignette: 0.14},
      };
    },
  };
};

/** 4d. The day it nearly stopped. Drizzle, hands on knees, and then she looks up. Nobody is pushing her. */
export const catchingBreath: Make = (d) => {
  const scene = new Scene();
  const wet: Paint = {...TRACK, color: '#7C7468', with: '#6A655D', gloss: 0.35};
  const grey: Country = {...SPRING, near: {...SPRING.near, color: '#66735F', with: '#5B695C'}, grass: {...SPRING.grass, color: '#7C8A62', with: '#697A5C'}};
  const {y, parts} = lane(grey, wet, 0.85, [55, 110], 21);
  const ama = makePerson(AMA);
  // Two sheets of drizzle falling one after the other
  const drop = new CylinderGeometry(0.0016, 0.0016, 0.16, 4);
  const sheets = [0, 1].map(() => many(drop, {color: '#C9D5DA', chalk: 0, thin: 0.8, rim: 0}, 380, (_, luck) => ({at: [(luck('rx') - 0.5) * 6, luck('ry') * 4, (luck('rz') - 0.62) * 6.5], tilt: 5}), false));
  scene.add(
    makeSky({low: '#B7BDBB', mid: '#8796A0', high: '#56687A', glow: '#D9CDBB', cloud: 1, cloudLit: '#B9BEC0', cloudShade: '#64727F', spread: 0.9, disc: 0}), ...parts, ama.group, ...sheets,
    meadow(grey, 4200, [-5, 9, -6, 3], 0.3, y, (_, z) => z < -0.8 || z > 1.3, 7), fence(-16, 20, -3.6, y, HOUSE.board),
    trees(grey, [[-5, 0, -13, 1], [3.4, 0, -16, 1.2], [8, 0, -12, 0.9], [-11, 0, -17, 1.1]]),
  );
  const low: Plan = {
    hips: [-0.1, 0.84, 0], facing: 0, lean: 58, nod: 34, hands: [{at: [0.27, 0.585, 0.15], pole: [-0.35, 0.3, 1], fingers: [0.25, -1, -0.2], palm: [-1, -0.2, 0], curl: 0.35}, {at: [0.3, 0.58, 0.15], pole: [-0.35, 0.3, 1], fingers: [0.25, -1, -0.2], palm: [-1, -0.2, 0], curl: 0.35}],
    feet: [{at: [0.06, 0.078, 0.15], turn: 12}, {at: [0.16, 0.078, 0.15], turn: 12}],
  };
  const tall: Plan = {...low, hips: [0.03, 0.915, 0], lean: 7, nod: 0, hands: [{at: [0.1, 0.83, 0.23], curl: 0.45}, {at: [0.14, 0.84, 0.23], curl: 0.45}]};
  return {
    scene,
    at: (t) => {
      const breath = Math.sin(t * 5.6);
      const up = ease(t, d * 0.36, d * 1.02);
      const p = between(low, tall, up);
      ama.pose(plan({...p, lean: p.lean! + breath * lerp(2.4, 1, up), shrug: breath * 0.012}), 0.0095);
      sheets.forEach((s, i) => { s.position.y = ((i * 4 - t * 6.5) % 8 + 8) % 8 - 4; });
      const k = t / d;
      return {
        eye: {at: [lerp(-0.35, -0.15, k), lerp(0.98, 1.1, k), lerp(3.75, 3.5, k)], to: [0.16, lerp(1.08, 1.3, ease(k)), 0], fov: 40, focus: 3.6, aperture: 34},
        light: {sun: [0.5, 0.42, -0.75], sunColor: '#D9D2C4', sunPower: lerp(0.5, 0.72, up), sky: '#7B8D9B', ground: '#4E5657', air: '#A3ADB1', airSun: '#CFCDC2', haze: 30, mist: 6, rim: 0.85, shadow: {at: [0, 0.6, 0], size: 2.6}},
        finish: {halo: 0.35, top: 0.34, vignette: 0.26, darks: '#0C1B26'},
      };
    },
  };
};

/** 4e. Walking for a while, with company. This counts too. */
export const walkingBreak: Make = () => {
  const scene = new Scene();
  const {y, parts} = lane(SUMMER, TRACK, 1.15, [60, 120], 11);
  const [joan, tom] = [makePerson(JOAN), makePerson(TOM)];
  const hills = ridges(SUMMER, [70, 130, 220], [9, 20, 34], 420, 4);
  hills.rotation.y = Math.PI;
  scene.add(
    makeSky({low: '#F3E3C8', mid: '#A3C4CC', high: '#4E8AA2', glow: '#FFF0CF', cloud: 1, cloudLit: '#FFF6E6', cloudShade: '#A9BEC6', spread: 0.45}), ...parts, joan.group, tom.group, hills,
    meadow(SUMMER, 9000, [-4, 24, -7, 7], 0.5, y, (_, z) => Math.abs(z) > 1.15, 5), fence(-6, 60, -3.4, y, HOUSE.board),
    trees(SUMMER, [[16, 0, 6.5, 1], [22, 0, 8.5, 1.15], [30, 0, 7, 1], [27, 0, -8, 1.1], [40, 0, -7, 1.2]]),
  );
  return {
    scene,
    at: (t) => {
      const g = GAITS.relaxedWalk;
      const {x, phase} = going(g, t);
      // Joan catches her breath, one hand on her hip
      const a = moved(gaitPose(g, phase + 0.2), [x, 0, 0.42]);
      joan.pose(reaching(a, 0.9, [{at: [-0.02, 0.985, 0.17], pole: [-0.45, 0, 1], curl: 0.5}, {at: [0.06, 0.86, 0.25], curl: 0.5}]), 0.0115);
      const b = moved(gaitPose(g, phase * 0.97 + 0.62), [x + 0.1, 0, -0.42]);
      tom.pose(b, 0.0115);
      return {
        eye: {at: [x - 3.7 + t * 0.2, 1.25, 0.75], to: [x + 1, 1.28, 0], fov: 42, focus: 3.9, aperture: 34},
        light: {sun: [0.62, 0.52, -0.5], sunColor: '#FFDDAE', sunPower: 0.95, sky: '#8CA4AE', ground: '#756F58', air: '#D3DAD2', airSun: '#FFEFCF', haze: 130, rim: 0.7, shadow: {at: [x, 0.7, 0], size: 3.6}},
        finish: {halo: 0.4, vignette: 0.14, top: 0.15},
      };
    },
  };
};

/** Some days happened and some didn't. Nobody minds. */
const DID = [3, 5, 8, 10, 11, 18, 20, 23];
/** 4f. The calendar again, months later, and a bag over one shoulder */
export const anotherDay: Make = (d) => {
  const scene = new Scene();
  const ring = (c: CanvasRenderingContext2D, x: number, y: number, w = 1) => { c.strokeStyle = color.coral; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 26 * w; i++) { const a = -1.2 + i * 0.26; const r = 25 + Math.sin(i * 0.9 + x) * 1.6 - i * 0.08; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r * 0.92); } c.stroke(); };
  const page = (today: number) => calendar('MAY 2027', 5, 31, (c, x, y, day) => { if (DID.includes(day)) ring(c, x, y); if (day === 25 && today) ring(c, x, y, today); }, false);
  const frames = [0, 0.25, 0.5, 0.75, 1].map(page);
  const sheet = solid(new PlaneGeometry(0.5, 0.703), {color: '#FFFFFF', map: frames[0]!, chalk: 0.3});
  const ama = makePerson({...AMA, top: {...AMA.top!, paint: cloth.teal}});
  const pen = new Sculpture();
  const pencil = solid(pen.geometry, {color: color.coral, chalk: 0.3});
  pencil.frustumCulled = false;
  const side = group(wall(-3, 3, 3.4, [[-0.35, 1.1, 1.35, 1.85]], HOUSE.wall), sash([-0.35, 1.1, 1.35, 1.85], HOUSE.trim, 2, 2));
  side.position.set(-2.4, 0, 1.2);
  scene.add(
    makeSky({low: '#FFE0B0', mid: '#E6D5BE', high: '#9FBAC4', glow: '#FFEBC4'}), box([8, 3.4, 0.1], [0, 0, -0.05], HOUSE.wall), place(sheet, [0, 1.52, 0.006]), ama.group, pencil, side, boards(-3, 3, 0, 4),
  );
  return {
    scene,
    at: (t) => {
      const go = ease(t, d * 0.08, d * 0.72);
      const i = Math.min(4, Math.floor(go * 4.99));
      (sheet.material as ReturnType<typeof paint>).uniforms.uMap!.value = frames[i]!;
      // The 25th is a Tuesday in the fourth full week: where its number sits on the page
      const a = -1.2 + go * 6.7;
      const tip: V = [(52 + 68 - 256 + Math.cos(a) * 25) * (0.5 / 512), 1.52 + 0.3515 - (426 + 4 * 54 - 9 + Math.sin(a) * 23) * (0.703 / 720), 0.012];
      const hips: V = [0.1, 0.93, 0.56];
      const wrist: V = [tip[0] + 0.145, tip[1] - 0.018, tip[2] + 0.14];
      const p = plan({
        hips, facing: 100, lean: 2, nod: 12, look: 14,
        hands: [{at: [hips[2] - wrist[2], wrist[1], wrist[0] - hips[0]], pole: [-0.3, -1, 0.35], fingers: [0.75, 0.55, -0.3], palm: [0.2, -0.5, -0.9], curl: 0.6, pinch: 1}, {at: [0.1, 1.05, 0.24], pole: [-0.6, -0.6, 0.5], curl: 0.8}],
        feet: [{at: [0, 0.078, 0.1]}, {at: [0.05, 0.078, 0.1]}],
      });
      ama.pose(p, 0.0085);
      pen.shape([limb(tip, [tip[0] + 0.075, tip[1] + 0.035, tip[2] + 0.12], 0.0038, 0.0044, 0.001)], 0.0016);
      return {
        eye: {at: [lerp(-0.78, -0.68, t / d), 1.62, lerp(1.5, 1.38, t / d)], to: [0.06, 1.5, 0.1], fov: 40, focus: 1.6, aperture: 20},
        light: {sun: [-0.78, 0.21, 0.55], sunColor: '#FFCF98', sunPower: 0.85, sky: '#8C9CA6', ground: '#66605F', air: '#E6D2B8', haze: 300, rim: 0.5, shadow: {at: [0, 1.4, 0.3], size: 2}},
        finish: {halo: 0.35, vignette: 0.16, top: 0.15},
      };
    },
  };
};

/** The evening in August that someone pictures */
const EVENING = {low: '#FFB87C', mid: '#C08A8C', high: '#4E6788', glow: '#FFCF92', disc: 2.5, cloud: 1, cloudLit: '#FFCFA0', cloudShade: '#98809A', spread: 0.62} as const;
const GOLD: Light = {sun: [0.95, 0.2, -0.16], key: [0.95, 0.33, -0.16], sunColor: '#FFBB74', sunPower: 1.15, sky: '#8A8F9F', ground: '#7D684F', air: '#F3C397', airSun: '#FFDFA4', haze: 75, rim: 1.25, shadow: null};
const FINISHER: Look = {...AMA, top: {...AMA.top!, loose: 0.25}, bottom: {paint: cloth.charcoal, leg: 'shorts', loose: 0.1}, socks: cloth.chalk};

const finishPlace = (near: boolean) => {
  const scene = new Scene();
  const {y, parts} = lane(SUMMER, {...TRACK, color: '#C0A888'}, 2.1, [60, 120], 14);
  const hills = ridges(SUMMER, [80, 150, 240], [10, 22, 36], 420, 6);
  hills.rotation.y = Math.PI;
  const people: [number, number, number][] = [];
  for (let i = 0; i < 11; i++) { people.push([near ? 3.2 + i * 0.95 : 2.5 + i * 1.35, -2.75 - (i % 2) * 0.5, -90 + ((i * 23) % 40) - 10]); if (!near) people.push([3 + i * 1.3, 2.75 + (i % 2) * 0.5, 90 + ((i * 17) % 40) - 25]); }
  const watching = crowd(near ? [] : people);
  const welcoming = welcome(near ? people.map(([x, , ], i) => [x + Math.sin(i * 4.1) * 0.16, -2.72 - (i % 3) * 0.24] as const) : [], 2);
  const flags = [bunting([8.9, 3.1, 2.5], [0, 2.7, 3.1], 0.35, 20), bunting([8.9, 3.1, -2.5], [0, 2.7, -3.1], 0.35, 20), bunting([9.1, 3.1, -2.5], [17, 2.7, -3.1], 0.35, 18)];
  scene.add(
    makeSky(EVENING), ...parts, hills, place(arch(2.25, 3.35, near ? [-1] : [1, -1]), [9, 0, 0]), rails(-3, 19, -2.35), ...(near ? [] : [rails(-3, 9, 2.35)]), watching.group, welcoming.group, ...flags.map((f) => f.group),
    ...[[0, 3.1], [0, -3.1], [17, -3.1]].map(([x, z]) => bar([x!, 0, z!], [x!, 2.75, z!], 0.03, cloth.chalk)),
    meadow(SUMMER, 4200, [-4, 26, -9, 9], 0.3, y, (_, z) => Math.abs(z) > 3.4, 9), trees(SUMMER, [[26, 0, 9, 1.1], [33, 0, 11, 1.2], [30, 0, -10, 1.2], [21, 0, -13, 1], [12, 0, -16, 1.1], [5, 0, -18, 1], [42, 0, -9, 1.2]]),
  );
  return {scene, watching, welcoming, flags};
};

/** 5a. The last stretch */
export const lastStretch: Make = (d) => {
  const {scene, watching, flags} = finishPlace(false);
  const ama = makePerson(FINISHER);
  scene.add(ama.group);
  return {
    scene,
    at: (t) => {
      // Slowed down a little, as it is remembered
      const {x, phase} = going(GAITS.easyJog, t * 0.72 - t * t * 0.03, 0.2);
      ama.pose(moved(gaitPose(GAITS.easyJog, phase), [x - 0.6, 0, 0]), 0.0115);
      watching.move(t * 0.8, 1);
      flags.forEach((f) => f.move(t * 0.8));
      const k = ease(t, -0.5, d + 0.5);
      return {
        eye: {at: [x - 4.5 + k * 0.35, lerp(1.32, 1.2, k), lerp(0.7, 0.35, k)], to: [x + 2, lerp(1.72, 1.78, k), 0.05], fov: 46, focus: 4.1, aperture: 30},
        light: {...GOLD, shadow: {at: [x + 2, 1, 0], size: 6}},
        finish: {halo: 0.75, top: 0.15, haloColor: '#FFC58C', vignette: 0.16},
      };
    },
  };
};

/** When she crosses, in seconds into the shot. The music and the crowd both wait for it. */
export const CROSSING = 1.25;
/** 5b. Over the line, slower than life. Arms come up before she knows it. */
export const overTheLine: Make = (d) => {
  const {scene, welcoming, flags} = finishPlace(true);
  const ama = makePerson(FINISHER);
  // Pollen and dust in the last of the sun
  const motes = many(new SphereGeometry(0.0075, 6, 5), {color: '#FFE3B0', chalk: 0, thin: 1, rim: 1}, 120, (_, luck) => ({at: [6 + luck('mx') * 9, 0.3 + luck('my') * 2.9, -2.2 + luck('mz') * 4.6], size: [0.5 + luck('ms'), 0.5 + luck('ms'), 0.5 + luck('ms')]}), false);
  scene.add(ama.group, motes);
  // Time itself eases from a jog into slow motion as she reaches the line
  const slow = (t: number) => 0.34 * t + 0.34 * (1 - Math.exp(-t * 1.5)) / 1.5;
  const start = 9 - gaitSpeed(GAITS.easyJog) * slow(CROSSING);
  return {
    scene,
    at: (t) => {
      const {x: run, phase} = going(GAITS.easyJog, slow(t), 0.05);
      const x = start + run;
      const up = ease(t, CROSSING - 0.5, CROSSING + 1.1);
      const p = moved(gaitPose(GAITS.easyJog, phase), [x, 0, 0]);
      const lift = Math.sin(t * 1.1) * 0.015;
      const look = ease(t, CROSSING - 0.1, CROSSING + 1.9) * 0.36;
      const tipped = {...p, head: {...p.head, face: [Math.cos(look - 0.1), Math.sin(look - 0.1), 0] as V, crown: [-Math.sin(look - 0.1), Math.cos(look - 0.1), 0] as V, right: [0, 0, 1] as V}};
      ama.pose(reaching(tipped, up, [{at: [0.16, 1.84 + lift, 0.44], pole: [0.1, -0.5, 1], curl: 0.35, palm: [1, 0, -0.3]}, {at: [0.2, 1.87 - lift, 0.42], pole: [0.1, -0.5, 1], curl: 0.35, palm: [1, 0, -0.3]}]), 0.0098);
      const k = ease(t, -0.7, CROSSING + 0.1);
      const near = ease(t, 0, d + 0.8);
      const eyeX = x + lerp(0.15, 1.3, k);
      welcoming.move(t, x, CROSSING, [eyeX - 2.9, eyeX + 2.6]);
      flags.forEach((f) => f.move(slow(t) * 1.4));
      motes.position.set(-t * 0.1, Math.sin(t * 0.5) * 0.06, 0);
      const warm = ease(t, CROSSING - 0.6, CROSSING + 1.2);
      return {
        eye: {at: [eyeX, lerp(0.95, 0.8, near), lerp(4.7, 3.85, near)], to: [x + 0.18, lerp(1.62, 1.74, near), 0], fov: 46, focus: lerp(4.5, 3.8, near), aperture: 50},
        light: {...GOLD, sun: [0.34, 0.2, -0.92], key: [0.62, 0.36, -0.5], sunColor: '#FFB368', sunPower: lerp(1.1, 1.3, warm), sky: '#7F839A', rim: lerp(1.5, 1.9, warm), shadow: {at: [x, 1, 0], size: 4.5}},
        finish: {halo: lerp(0.85, 1.15, warm), haloColor: '#FFBE82', vignette: 0.24, top: 0.36, contrast: 1.09},
      };
    },
  };
};

/** 6 and 7. The morning itself. Someone on a headland, and then only sky. */
export const headland = (ask: number, end: number): Shot => {
  const scene = new Scene();
  const top = (x: number, z: number) => 0.05 * roll(x, z, 2.2, 3) - Math.max(0, x - 0.7) ** 2 * 0.16 - Math.max(0, Math.abs(z + 0.4) - 2.2) ** 2 * 0.03;
  const c: Country = {...SPRING, near: {...SPRING.near, color: '#6F7B4E', with: '#85864F'}, grass: {...SPRING.grass, color: '#8A8F55', with: '#B09E62'}};
  const sea = makeWater(700, 900, {deep: '#3E6E80', shallow: '#5D8C98', far: '#F0B48C', above: '#7C97A6', glint: '#D9A06E', ripple: 5, chop: 0.22, flow: 0.16});
  sea.position.set(345, -14, 0);
  const coast = ridges(c, [130, 210], [13, 20], 180, 9);
  coast.rotation.y = Math.PI;
  coast.position.set(40, -14, -150);
  const ama = makePerson({...AT_HOME, shoes: AMA.shoes, top: {...AT_HOME.top!, paint: cloth.coral, loose: 0.5}});
  ama.pose(plan({hips: [0, 0.918, 0.02], facing: 12, lean: 1, tip: -2.2, nod: -3, look: -16, cock: 3, hands: [{at: [0.0, 0.84, 0.235], curl: 0.5}, {at: [0.09, 0.85, 0.225], curl: 0.6}], feet: [{at: [-0.02, 0.085, 0.045], turn: 8}, {at: [0.1, 0.085, 0.17], turn: 22}]}), 0.011);
  // A few loose hairs and the hem of her jumper are all that move; the grass does the rest
  scene.add(
    makeSky({low: '#F5A67C', mid: '#85798F', high: '#2F4B69', glow: '#FFC88F', disc: 1.9, cloud: 1, cloudLit: '#FFBE92', cloudShade: '#6B6A86', spread: 0.58, drift: 0.01}), sea, coast,
    land(14, 24, 70, 90, [-3.2, 0, 0], top, c.near), meadow(c, 9000, [-5.5, 2.6, -7, 7], 0.34, top, (x, z) => Math.hypot(x, z) > 0.22, 12), ama.group,
  );
  return {
    scene,
    at: (t) => {
      const k = ease(t, -1.5, end + 1);
      const tilt = ease(t, end - 1.1, end + 2.6);
      const night = ease(t, end - 0.6, end + 3);
      return {
        eye: {at: [lerp(-4.9, -5.9, k), lerp(0.85, 1.75, k), lerp(0.55, 0.15, k)], to: [0, lerp(1.72, 1.9, k) + tilt * 4.6, 0], fov: lerp(44, 42, ease(t, 0, ask)), focus: 5.4, aperture: 22},
        light: {sun: [0.97, lerp(0.07, 0.15, k), 0.13], key: [0.97, 0.3, 0.13], sunColor: '#FFB57A', sunPower: 1.05, sky: '#5F7183', ground: '#56555A', air: '#E3AE92', airSun: '#FFD9A2', haze: 420, rim: 1.3, shadow: {at: [0, 0.6, 0], size: 5}},
        finish: {vignette: 0.18, halo: lerp(0.7, 0.45, night), haloColor: '#FFC08C', exposure: lerp(1, 0.55, night), top: lerp(0.38, 0.4, night), darks: '#0A1A26'},
      };
    },
  };
};

