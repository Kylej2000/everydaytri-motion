import {getStaticFiles, staticFile} from 'remotion';
import {Group, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PlaneGeometry, Texture, type Object3D} from 'three';
import {color} from '../brand/tokens';
import {slab, LAPTOP, PHONE, type Device} from '../promo/devices/device';
import {screenMaterial} from '../promo/stage/materials';
import {bar, box, group, hose, many, place, solid, vec} from '../story/form/kit';
import {limb, sculpt} from '../story/form/sculpt';
import {along, cross, square, unit, type V} from '../story/form/v';
import type {Arm} from '../story/people/pose';
import {turned} from '../story/props/gear';
import {ink, type Paint} from '../story/stage/paint';
import {casting} from '../story/stage/stage';

/** Ordinary things Jessica owns, in gouache. The pictures on her screens are photographs of the real website. */
const pictures = new Map<string, Texture>();
let ready: Promise<void> | null = null;
const flatTexture = (image: HTMLImageElement | HTMLCanvasElement) => {
  const t = new Texture(image);
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};
export const readyScreens = () =>
  (ready ??= Promise.all([
    document.fonts.ready,
    ...getStaticFiles().filter((f) => f.name.startsWith('product/') && /\.(png|jpe?g|webp)$/.test(f.name)).map(async (f) => {
      const image = new Image();
      image.src = staticFile(f.name);
      await image.decode();
      pictures.set(f.name.slice(8).replace(/\.\w+$/, ''), flatTexture(image));
    }),
  ]).then(() => undefined));
/** A real picture of the product by file name. A missing one stops the render: a screen is never invented. */
export const screenshot = (name: string): Texture => {
  const t = pictures.get(name);
  if (!t) throw new Error(`There is no product picture called "${name}" in public/product`);
  return t;
};
/** Something drawn by hand for a screen that is not the product, such as a page of search results */
export const drawn = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): Texture => {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  draw(c.getContext('2d')!);
  return flatTexture(c);
};

const SHELL: Paint = {color: '#7C878D', with: '#6A757C', chalk: 0.3, gloss: 0.25, patch: [0.3, 0.3, 0.3]};
const BLACK: Paint = {color: '#1B2227', chalk: 0.25, gloss: 0.2};
/** The story films keep colours as they are, so the two fixed colours of the display are set the same way */
const display = (shape: number, corner: number) => {
  const s = screenMaterial(shape, corner);
  s.material.uniforms.uCoral!.value = ink(color.coral);
  s.material.uniforms.uOff!.value = ink('#0E1419');
  return s;
};

/** Stands upright, facing +z, its middle at the origin */
export const makePhone = (): Device => {
  const [w, h] = [PHONE.w - PHONE.edge * 2, PHONE.h - PHONE.edge * 2];
  const s = display(h / w, 0.0098 / w);
  const face = new Mesh(new PlaneGeometry(w, h).translate(0, 0, PHONE.d / 2 + 0.0008), s.material);
  const g = group(solid(slab(PHONE.w, PHONE.h, PHONE.d, 0.0125, 0.0018), {...SHELL, color: '#3A464E', with: '#323D45'}), solid(slab(PHONE.w - 0.0022, PHONE.h - 0.0022, 0.0006, 0.0115, 0.0002).translate(0, 0, PHONE.d / 2), BLACK), face);
  return {group: g, show: s.show, display: [w, h]};
};

/** Stands on y = 0, hinge at the origin, keyboard towards +z */
export const makeLaptop = (): Device & {readonly open: (deg: number) => void} => {
  const keys = many(slab(0.0158, 0.0158, 0.0016, 0.0022, 0.0004).rotateX(-Math.PI / 2), BLACK, 70, (i) => {
    const [row, col] = [Math.floor(i / 14), i % 14];
    if (row === 4 && col > 3 && col < 10) return col === 4 ? {at: [0, LAPTOP.h + 0.001, 0.112], size: [6.9, 1, 1]} : null;
    return {at: [(col - 6.5) * 0.0192, LAPTOP.h + 0.001, 0.034 + row * 0.0195]};
  });
  const H = 0.212;
  const [w, h] = [LAPTOP.w - 0.014, H - 0.016];
  const s = display(h / w, 0.0055 / w);
  const face = new Mesh(new PlaneGeometry(w, h).translate(0, H / 2 + 0.001, 0.0012), s.material);
  const lid = group(solid(slab(LAPTOP.w, H, 0.0062, 0.011, 0.0016).translate(0, H / 2, -0.0031), SHELL), solid(slab(LAPTOP.w - 0.004, H - 0.004, 0.0005, 0.0095, 0.0002).translate(0, H / 2, 0.0002), BLACK), face);
  lid.position.set(0, LAPTOP.h * 0.75, 0.003);
  const g = group(solid(slab(LAPTOP.w, LAPTOP.d, LAPTOP.h, 0.011, 0.002).rotateX(-Math.PI / 2).translate(0, LAPTOP.h / 2, LAPTOP.d / 2), SHELL), keys, solid(slab(0.118, 0.07, 0.0006, 0.005, 0.0002).rotateX(-Math.PI / 2).translate(0, LAPTOP.h + 0.0004, 0.173), {...SHELL, color: '#6C777E'}), lid);
  const open = (deg: number) => void (lid.rotation.x = ((90 - deg) * Math.PI) / 180);
  open(112);
  return {group: g, show: s.show, display: [w, h], open};
};

/** Puts something in a hand: `up` runs towards the fingertips, its front faces out of the palm. `tilt` turns it towards her. */
export const held = (o: Object3D, a: Arm, move: V = [0.075, 0.03, 0], spin = 0) => {
  const out = a.palm;
  const thumb = unit(cross(a.fingers, out));
  const up = unit(along([0, 0, 0], [a.fingers, Math.cos(spin)], [thumb, Math.sin(spin)]));
  const right = unit(cross(up, out));
  const front = square(out, up);
  const at = along(a.wrist, [a.fingers, move[0]], [out, move[1]], [thumb, move[2]]);
  o.matrixAutoUpdate = false;
  o.matrix = new Matrix4().makeBasis(vec(right), vec(up), vec(front)).setPosition(vec(at));
  o.matrixWorldNeedsUpdate = true;
};

const OAK: Paint = {color: '#B98E66', with: '#A37A54', patch: [0.5, 0.2, 0.035], chalk: 0.45, gloss: 0.12};
export const WOOD = OAK;
/** A table along z, its top at 0.74 m. Her side is at -x. */
export const makeTable = (d: number, w: number, p: Paint = OAK): Group => {
  const legs: [number, number][] = [[d / 2 - 0.07, w / 2 - 0.09], [d / 2 - 0.07, -w / 2 + 0.09], [-d / 2 + 0.07, w / 2 - 0.09], [-d / 2 + 0.07, -w / 2 + 0.09]];
  return group(box([d, 0.032, w], [0, 0.708, 0], p), box([d - 0.16, 0.07, w - 0.2], [0, 0.638, 0], p), ...legs.map(([x, z]) => bar([x, 0.7, z], [x * 1.04, 0, z * 1.02], 0.028, p, 0.018)));
};
/** A wooden chair facing +x, its seat at 0.45 m */
export const makeChair = (p: Paint = {color: '#8A6A4D', with: '#76583F', patch: [0.3, 0.2, 0.03], chalk: 0.45}): Group => {
  const curve = (y: number, r: number, bow = 0.05) => hose([[-0.2, y, -0.19], [-0.2 - bow, y, 0], [-0.2, y, 0.19]], r, p);
  return group(
    solid(slab(0.42, 0.42, 0.03, 0.06, 0.008).rotateX(-Math.PI / 2).translate(0, 0.437, 0), p),
    ...([[0.16, 0.15], [0.16, -0.15], [-0.16, 0.15], [-0.16, -0.15]] as const).map(([x, z]) => bar([x, 0.43, z], [x * 1.25, 0, z * 1.25], 0.017, p, 0.012)),
    ...[-0.17, 0.17].map((z) => bar([-0.17, 0.44, z], [-0.215, 0.87, z * 1.12], 0.013, p)), ...[-0.06, 0.06].map((z) => bar([-0.185, 0.44, z], [-0.245, 0.83, z * 1.1], 0.008, p)),
    curve(0.84, 0.021), curve(0.87, 0.015),
  );
};

export const makeMug = (p: Paint = {color: color.teal, with: '#3C979E', chalk: 0.4, gloss: 0.2}): Group =>
  group(
    turned([[0, 0], [0.036, 0], [0.041, 0.006], [0.042, 0.09], [0.0385, 0.09], [0.037, 0.012], [0, 0.012]], p),
    hose([[0.038, 0.075, 0], [0.066, 0.07, 0], [0.068, 0.035, 0], [0.039, 0.022, 0]], 0.0055, p),
    place(solid(slab(0.072, 0.072, 0.002, 0.0355, 0.0004).rotateX(-Math.PI / 2), {color: '#7A4A2C', chalk: 0.2, gloss: 0.4}), [0, 0.078, 0]),
  );

/** A plant in a pot: a handful of broad leaves, `tall` metres high */
export const makePlant = (tall: number, pot: Paint = {color: '#C9B8A2', with: '#B5A28B', chalk: 0.5}): Group => {
  const leaves = Array.from({length: 13}, (_, i) => {
    const a = i * 2.4;
    const h = tall * (0.45 + ((i * 7) % 11) / 20);
    const r = tall * (0.16 + ((i * 5) % 7) / 30);
    const root: V = [0, tall * 0.2, 0];
    const mid: V = [Math.cos(a) * r * 0.5, h * 0.8, Math.sin(a) * r * 0.5];
    const tip: V = [Math.cos(a) * r * 1.5, h, Math.sin(a) * r * 1.5];
    const side = unit(cross([0, 1, 0], [Math.cos(a), 0, Math.sin(a)]));
    return [limb(root, mid, tall * 0.006, tall * 0.008, 0.002), limb(mid, tip, tall * 0.022, tall * 0.006, 0.004, {flat: {dir: side, by: 3.1}})];
  }).flat();
  return group(casting(solid(sculpt(leaves, tall * 0.014), {color: '#5F7F55', with: '#4C6B4A', chalk: 0.6, thin: 0.25, patch: [0.1, 0.2, 0.1]})), turned([[0, 0], [tall * 0.14, 0], [tall * 0.19, tall * 0.25], [tall * 0.165, tall * 0.25], [0, tall * 0.22]], pot));
};
