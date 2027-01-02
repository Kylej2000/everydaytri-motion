import {Group, Matrix4, Mesh, type Object3D} from 'three';
import {color} from '../brand/tokens';
import {solid} from '../story/form/kit';
import {egg, Sculpture, sculpt} from '../story/form/sculpt';
import {dot, len, sub, unit, type V} from '../story/form/v';
import {cloth, TRAINERS} from '../story/people/cast';
import {hairSolids as headwear, makePerson, type Look} from '../story/people/person';
import type {Pose} from '../story/people/pose';
import {helmetStraps, makeWornGoggles} from '../story/props/gear';
import {paint, type Paint} from '../story/stage/paint';
import {casting} from '../story/stage/stage';
import {FACE_AREA, FEELING, headSolids, makeFace, type Expression} from './face';
import {hairSolids, scrunchie, type HairStyle} from './hair';

/**
 * Jessica. Everything that makes her herself is here: change it and she changes
 * in every film. Early thirties, ordinary build, chestnut hair parted on her
 * left, freckles, hazel eyes, and a coral scrunchie that is always with her.
 */
export const JESSICA = {
  build: {heft: 0.3, curve: 1},
  /** Her head is a touch larger than life, so a small smile still reads on a phone */
  headSize: 1.13,
  skin: {color: '#E6B598', with: '#DDA487', chalk: 0.34, patch: [0.09, 0.09, 0.09], patchAmount: 0.5, gloss: 0.05},
  hair: {color: '#74452D', with: '#502B1C', chalk: 0.5, patchAmount: 0.7, patch: [0.008, 0.06, 0.0045], gloss: 0.16, own: true},
  band: {color: color.coral, with: '#DB5329', chalk: 0.5, patch: [0.01, 0.01, 0.01], own: true},
  face: {eye: '#7C7B45', eyeDark: '#3F3F26', brow: '#6A3A26', lash: '#33201A', lip: '#CC7668', lipDark: '#B45F54', blush: '#E07A62', lid: '#A8654F', freckle: '#A9603F'},
} as const;

const denim: Paint = {color: '#4C6480', with: '#3D5470', chalk: 0.7, patch: [0.05, 0.2, 0.05]};
const knit: Paint = {color: '#CF6A4C', with: '#B9573B', chalk: 0.75, patch: [0.012, 0.05, 0.012], patchAmount: 0.45};
const slipper: Paint = {color: '#B9A58F', with: '#A08C76', chalk: 0.7};
const swimsuit: Paint = {color: '#2A4A5A', with: '#213C4A', chalk: 0.4, patch: [0.2, 0.3, 0.2], gloss: 0.12};
const leggings: Paint = {...cloth.charcoal, color: '#323E49', gloss: 0.06};

type Wear = Pick<Look, 'top' | 'bottom' | 'shoes'> & Partial<Pick<Look, 'socks' | 'over'>> & {readonly hair: HairStyle; readonly on?: 'cap' | 'helmet'; readonly goggles?: 'eyes' | 'brow'};
/** Her wardrobe. Ordinary clothes she would own, with coral or teal only where it is natural. */
export const WARDROBE = {
  /** Home: a warm coral jumper, jeans, hair down */
  home: {hair: 'loose', top: {paint: knit, sleeve: 'long', loose: 0.45, hem: 0.035}, bottom: {paint: denim, leg: 'long', loose: 0.25}, shoes: {upper: slipper, sole: slipper}},
  /** Slow evenings and early mornings */
  lounge: {hair: 'tucked', top: {paint: {...cloth.teal, color: '#5E9A9B', with: '#4A8588'}, sleeve: 'long', loose: 0.6, hem: 0.05}, bottom: {paint: {...cloth.oat, color: '#9A948E', with: '#87817C'}, leg: 'long', loose: 0.45}, shoes: {upper: {...cloth.chalk}, sole: {...cloth.chalk}}},
  /** Out and about */
  everyday: {hair: 'loose', top: {paint: cloth.chalk, sleeve: 'short', loose: 0.3, hem: 0.03}, over: {paint: {color: '#C98B4A', with: '#B3773A', chalk: 0.6, patch: [0.1, 0.2, 0.1]}, loose: 0.5, hem: 0.06, open: 0.062}, bottom: {paint: denim, leg: 'long', loose: 0.2}, shoes: {upper: {color: '#E9E4DA', with: '#D2CCC0', chalk: 0.4}, sole: {color: '#CFC4B2', chalk: 0.4}}},
  work: {hair: 'tucked', top: {paint: cloth.chalk, sleeve: 'short', loose: 0.3, hem: 0.05}, over: {paint: {color: '#3A4D5E', with: '#2E3F4E', chalk: 0.5, patch: [0.2, 0.3, 0.2]}, loose: 0.2, hem: 0.065, open: 0.05}, bottom: {paint: {color: '#2D363F', with: '#242C34', chalk: 0.5}, leg: 'long', loose: 0.4}, shoes: {upper: {color: '#4A342A', with: '#3A2820', chalk: 0.4, gloss: 0.2}, sole: {color: '#2A201C', chalk: 0.4}}},
  swim: {hair: 'tucked', on: 'cap', goggles: 'eyes', top: {paint: swimsuit, sleeve: 'none', loose: 0}, bottom: {paint: swimsuit, leg: 'brief'}, shoes: null},
  /** At the side of the pool, before the goggles go on */
  poolside: {hair: 'tucked', on: 'cap', top: {paint: swimsuit, sleeve: 'none', loose: 0}, bottom: {paint: swimsuit, leg: 'brief'}, shoes: null},
  ride: {hair: 'tail', on: 'helmet', top: {paint: cloth.coral, sleeve: 'short', loose: 0, hem: 0.015}, bottom: {paint: leggings, leg: 'long', loose: 0}, shoes: TRAINERS},
  run: {hair: 'tail', top: {paint: {...cloth.teal}, sleeve: 'short', loose: 0.3, hem: 0.045}, bottom: {paint: leggings, leg: 'long', loose: 0}, shoes: TRAINERS},
} as const satisfies Record<string, Wear>;
export type Outfit = keyof typeof WARDROBE;

const AT_REST: Pick<Pose, 'head'> = {head: {ear: [0, 0, 0], face: [1, 0, 0], crown: [0, 1, 0], right: [0, 0, 1]}};
const CAP: Paint = {color: color.coral, with: '#DB5C36', chalk: 0.3, gloss: 0.32, patch: [0.1, 0.1, 0.1], own: true};
const SHELL: Paint = {color: '#EFEBE2', with: '#DCD8CF', chalk: 0.3, gloss: 0.25, patch: [0.1, 0.1, 0.1], own: true};

/** A swimming cap: over her ears, low on her forehead, with her bun under the back of it */
const swimCap = {
  solids: [egg([-0.012, 0.042, 0], [[1, 0, 0], 0.111], [[0, 1, 0], 0.1], [[0, 0, 1], 0.0895], 0.02), egg([-0.088, 0.028, 0], [[1, 0, 0], 0.046], [[0, 1, 0], 0.046], [[0, 0, 1], 0.046], 0.04)],
  cuts: [{at: [0.095, 0.064, 0] as V, out: unit([0.64, -0.77, 0])}],
};

export type Jessica = {
  readonly group: Group;
  /** Moves her to a pose with an expression. `cell` is the body's detail in metres, as for everyone else. `swing` moves loose hair. */
  readonly pose: (p: Pose, e?: Expression, cell?: number, swing?: V) => void;
  /** Her head on its own: a place to add things she wears */
  readonly head: Group;
};

export const makeJessica = (outfit: Outfit, change: Partial<Wear> & {readonly noFeet?: boolean} = {}): Jessica => {
  const wear: Wear & {readonly noFeet?: boolean} = {...WARDROBE[outfit], ...change};
  const body = makePerson({...JESSICA.build, skin: JESSICA.skin, hair: {style: 'bald', paint: JESSICA.hair}, top: wear.top, bottom: wear.bottom, shoes: wear.shoes, noHead: true, ...(wear.noFeet ? {noFeet: true} : {}), ...(wear.socks ? {socks: wear.socks} : {}), ...(wear.over ? {over: wear.over} : {})});
  const painted = makeFace(JESSICA.face);
  const skull = new Sculpture();
  const hair = new Sculpture();
  const keep = (m: Mesh) => { m.frustumCulled = false; return m; };
  const head = new Group();
  head.matrixAutoUpdate = false;
  const add = (...o: Object3D[]) => head.add(...o);
  add(keep(solid(skull.geometry, paint({...JESSICA.skin, own: true, front: {map: painted.texture, size: FACE_AREA.size, middle: FACE_AREA.middle}}))), keep(solid(hair.geometry, paint(JESSICA.hair))));
  const band = new Sculpture();
  if (wear.hair === 'tail') add(keep(solid(band.geometry, paint(JESSICA.band))));
  if (wear.on) {
    const {solids, cuts} = wear.on === 'cap' ? swimCap : headwear(AT_REST, {hair: {style: wear.on, paint: CAP}});
    add(solid(sculpt(solids, 0.005, cuts), paint(wear.on === 'cap' ? CAP : SHELL)));
    if (wear.on === 'helmet') add(solid(sculpt(helmetStraps(0), 0.0026), paint({color: '#2B363E', chalk: 0.3})));
  }
  if (wear.goggles) { const g = makeWornGoggles(); if (wear.goggles === 'brow') { g.rotation.z = 0.5; g.position.set(-0.012, 0.03, 0); } add(g); }
  casting(head);
  const group = new Group();
  group.add(body.group, head);

  let cheeks = -1;
  let fell: V = [9, 9, 9];
  return {
    group, head,
    pose: (p, e = FEELING.calm, cell = 0.011, swing = [0, 0, 0]) => {
      body.pose(p, cell);
      const {ear, face, crown, right} = p.head;
      const s = JESSICA.headSize;
      head.matrix = new Matrix4().makeBasis(...([face, crown, right].map((v) => { const m = new Mesh().position; m.set(v[0] * s, v[1] * s, v[2] * s); return m; }) as unknown as [Mesh['position'], Mesh['position'], Mesh['position']])).setPosition(...ear);
      head.matrixWorldNeedsUpdate = true;
      const smile = Math.round(Math.max(0, e.smile) * 8) / 8;
      if (smile !== cheeks) { cheeks = smile; skull.shape(headSolids(smile), 0.0034); }
      painted.draw(e);
      // Loose hair hangs straight down whichever way she looks, but not through her shoulders
      const down = unit([dot([0, -1, 0], face), dot([0, -1, 0], crown) - 0.45, dot([0, -1, 0], right)]);
      const blown: V = [down[0] + swing[0] * 9, down[1] + swing[1] * 9, down[2] + swing[2] * 9];
      if (len(sub(blown, fell)) > 0.004) {
        fell = blown;
        if (wear.on === 'cap') hair.shape([], 0.01);
        else {
          const h = hairSolids(wear.hair, down, swing);
          // A helmet sits on flat hair
          hair.shape(h.solids, 0.0042, wear.on === 'helmet' ? [{at: [0, 0.062, 0], out: [0, 1, 0]}, ...h.cuts] : h.cuts);
          if (h.band) band.shape(scrunchie(h.band), 0.003);
        }
      }
    },
  };
};
