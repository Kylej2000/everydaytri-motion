import {CanvasTexture, LinearFilter, LinearMipmapLinearFilter} from 'three';
import {clamp, lerp} from '../motion/vec';
import {egg, limb, type Solid} from '../story/form/sculpt';
import {unit, type V} from '../story/form/v';

/**
 * Jessica's face. The head is sculpted once and never changes, so she is always
 * the same person. Eyes, brows, mouth, freckles and blush are painted on it
 * and redrawn for every frame, from the numbers below.
 */
export type Expression = {
  /** Corners of the mouth: -1 down, 0 resting, 1 a full smile */
  readonly smile: number;
  /** Mouth open, 0-1 */
  readonly open: number;
  /** Mouth narrower (-1) or wider (1) */
  readonly wide: number;
  /** One side smiles more than the other, -1 to 1: positive is her left */
  readonly skew: number;
  /** Lower lip drawn in, as if thinking, 0-1 */
  readonly bite: number;
  /** Eyelids: 0 closed, 1 resting, 1.3 wide */
  readonly lids: number;
  /** Lower lids pushed up by a real smile, 0-1 */
  readonly squint: number;
  /** Brows up (1) or down (-1), at the inner and outer ends */
  readonly browIn: number;
  readonly browOut: number;
  /** Her left brow on its own, added to the others */
  readonly browLeft: number;
  /** Where she looks without turning her head: to her left, and up. -1 to 1 */
  readonly gaze: readonly [left: number, up: number];
  /** Colour in the cheeks, 0-1 */
  readonly blush: number;
};

const calm: Expression = {smile: 0.26, open: 0, wide: 0, skew: 0, bite: 0, lids: 1, squint: 0, browIn: 0, browOut: 0, browLeft: 0, gaze: [0, 0], blush: 0.45};
const face = (e: Partial<Expression>): Expression => ({...calm, ...e});
/** Her range. Understated on purpose: small changes read as real ones. */
export const FEELING = {
  calm,
  content: face({smile: 0.42, squint: 0.2, browOut: 0.1}),
  happy: face({smile: 0.9, open: 0.36, squint: 0.55, browOut: 0.25, browIn: 0.15, blush: 0.75, wide: 0.3}),
  laughing: face({smile: 1, open: 0.72, squint: 0.85, browIn: 0.35, browOut: 0.3, blush: 0.85, wide: 0.45}),
  excited: face({smile: 0.85, open: 0.46, squint: 0.15, lids: 1.16, browIn: 0.6, browOut: 0.55, blush: 0.8, wide: 0.25}),
  nervous: face({smile: 0.3, skew: 0.75, bite: 0.55, browIn: 0.75, browOut: -0.1, lids: 1.05, wide: -0.1, blush: 0.6}),
  unsure: face({smile: -0.34, skew: -0.5, browIn: 0.65, browOut: -0.25, browLeft: 0.25, wide: -0.25, lids: 0.98}),
  puzzled: face({smile: -0.1, skew: 0.6, browIn: -0.45, browOut: 0.05, browLeft: 0.95, lids: 0.94, wide: -0.2}),
  overwhelmed: face({smile: -0.4, open: 0.24, browIn: 0.95, browOut: 0.15, lids: 1.22, wide: -0.15, blush: 0.55}),
  concentrating: face({smile: -0.02, browIn: -0.4, browOut: -0.05, lids: 0.82, bite: 0.25, wide: -0.1}),
  relieved: face({smile: 0.62, squint: 0.45, lids: 0.72, browIn: 0.4, browOut: 0, blush: 0.6}),
  confident: face({smile: 0.55, skew: 0.3, squint: 0.25, browOut: 0.12, browIn: -0.05, blush: 0.6}),
  tired: face({smile: -0.12, lids: 0.66, browIn: 0.35, browOut: -0.3, blush: 0.3}),
  puffed: face({smile: 0.12, open: 0.34, wide: -0.2, browIn: 0.3, lids: 0.85, blush: 1}),
  /** A grin she cannot hold back */
  beaming: face({smile: 1, open: 0.72, squint: 0.6, lids: 1.08, browIn: 0.45, browOut: 0.45, blush: 0.85, wide: 1}),
  /** "What have I done?" Teeth, wide eyes, brows up in the middle */
  eek: face({smile: 0.06, open: 0.42, wide: 1, lids: 1.28, browIn: 1, browOut: -0.15, blush: 0.75}),
  /** One brow, half a smile: she sees the funny side */
  wry: face({smile: 0.42, skew: 0.95, squint: 0.2, browIn: 0.25, browOut: 0.05, browLeft: 0.8, wide: 0.1, blush: 0.6}),
  /** The long breath out when something turns out to be easy */
  exhale: face({smile: 0.22, open: 0.26, wide: -0.55, lids: 0.34, browIn: 0.55, browOut: 0.1, blush: 0.55}),
} as const satisfies Record<string, Expression>;
export type Feeling = keyof typeof FEELING;

export const blend = (a: Expression, b: Expression, t: number): Expression => {
  const k = clamp(t, 0, 1);
  const out: Record<string, unknown> = {gaze: [lerp(a.gaze[0], b.gaze[0], k), lerp(a.gaze[1], b.gaze[1], k)]};
  (Object.keys(a) as (keyof Expression)[]).forEach((n) => { if (n !== 'gaze') out[n] = lerp(a[n], b[n], k); });
  return out as Expression;
};
/** A blink every few seconds, never in step with anything. 1 is open. */
export const blink = (t: number, seed = 0) => {
  const turn = 3.1 + (seed % 3) * 0.37;
  const at = (t + seed * 1.3) % turn;
  const second = Math.floor((t + seed * 1.3) / turn) % 3 === 1 ? 0.34 : -9;
  const dip = (c: number) => Math.max(0, 1 - Math.abs(at - c) / 0.1);
  return 1 - Math.min(1, Math.max(dip(0.9), dip(0.9 + second)) * 1.25);
};

// ---- Sculpture. Metres in head space: x ahead, y up, z to her right, from between the ears.
const H = (x: number, y: number, z: number): V => [x / 1000, y / 1000, z / 1000];
const ball = (x: number, y: number, z: number, r: readonly [number, number, number], melt: number, turn = 0, extra: Partial<Solid> = {}): Solid =>
  egg(H(x, y, z), [unit([1, 0, turn]), r[0] / 1000], [[0, 1, 0], r[1] / 1000], [unit([-turn, 0, 1]), r[2] / 1000], melt / 1000, extra);
const rod = (a: readonly [number, number, number], b: readonly [number, number, number], ra: number, rb: number, melt: number, extra: Partial<Solid> = {}) => limb(H(...a), H(...b), ra / 1000, rb / 1000, melt / 1000, extra);
const both = (f: (s: 1 | -1) => Solid[]): Solid[] => [...f(1), ...f(-1)];

/** Her head without hair. `smile` lifts the cheeks. */
export const headSolids = (smile: number): Solid[] => [
  ball(-14, 46, 0, [97, 88, 76], 30),
  ball(36, 42, 0, [55, 50, 62], 40),
  ball(28, -11, 0, [60, 69, 55], 40),
  // Cheekbones, and softer cheeks below them
  ...both((s) => [ball(50, 0, s * 42, [26, 18, 20], 30, s * 0.5), ball(56 + smile * 2.5, -26 + smile * 5, s * 29, [26, 25, 23], 26, s * 0.4)]),
  ...both((s) => [rod([4, -36, s * 45], [57, -72, s * 11], 15, 14.5, 30)]),
  rod([68, -73, -4], [68, -73, 4], 15, 15, 24),
  // Brow, then a soft hollow for each eye with the lid rounding out of it
  ...both((s) => [rod([82, 35, s * 12], [68, 37, s * 46], 9, 8, 16)]),
  ...both((s) => [ball(99, 18, s * 32, [17, 11, 20], 16, s * 0.35, {carve: true})]),
  ...both((s) => [ball(72.5, 18.5, s * 31.5, [15.5, 14, 17.5], 5, s * 0.3)]),
  // A short nose, a little turned up
  rod([86, 27, 0], [103, -5, 0], 6.5, 8.5, 13),
  ball(104.5, -9.5, 0, [9, 8, 9], 9),
  ...both((s) => [ball(95, -12.5, s * 10.5, [8.5, 5.5, 5], 7)]),
  // Lips
  ball(79, -43, 0, [12, 16, 24], 20),
  ...both((s) => [rod([90, -39.5, s * 3], [81.5, -42.5, s * 20], 4.6, 2.6, 7)]),
  rod([87.5, -49, -9], [87.5, -49, 9], 5.8, 5.8, 9),
  ...both((s) => [ball(-1, -2, s * 76, [17, 29, 9], 8, s * -0.25), ball(5, -3, s * 84, [8, 17, 6], 6, 0, {carve: true})]),
  // Neck, down to where her body begins
  rod([-20, -40, 0], [-30, -120, 0], 40, 41, 34),
];

// ---- Painting. Millimetres again: across is towards her left (our right when she faces us), up is up.
const SIZE = 1024;
export const FACE_AREA = {size: [0.16, 0.18] as const, middle: [-0.018, 0] as const};
const PX = SIZE / 160;
const PY = SIZE / 180;

export type Colours = {readonly eye: string; readonly eyeDark: string; readonly brow: string; readonly lash: string; readonly lip: string; readonly lipDark: string; readonly blush: string; readonly lid: string; readonly freckle: string};

export const makeFace = (c: Colours): {texture: CanvasTexture; draw: (e: Expression) => void} => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  texture.premultiplyAlpha = true;
  const X = (x: number) => 80 + x;
  const Y = (y: number) => 72 - y;
  const soft = (x: number, y: number, rx: number, ry: number, colour: string, alpha: number) => {
    g.save();
    g.translate(X(x), Y(y));
    g.scale(rx, ry);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, colour + Math.round(alpha * 255).toString(16).padStart(2, '0'));
    r.addColorStop(1, colour + '00');
    g.fillStyle = r;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  /** A brush stroke that swells in the middle */
  const stroke = (pts: readonly (readonly [number, number, number])[], colour: string) => {
    g.fillStyle = colour;
    g.beginPath();
    const n = 26;
    const at = (t: number) => {
      const f = t * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(f));
      const k = f - i;
      const p = (j: number) => pts[clamp(j, 0, pts.length - 1)]!;
      const cr = (d: 0 | 1 | 2) => { const [a, b, q, r] = [p(i - 1)[d], p(i)[d], p(i + 1)[d], p(i + 2)[d]]; return 0.5 * (2 * b + (q - a) * k + (2 * a - 5 * b + 4 * q - r) * k * k + (3 * b - a - 3 * q + r) * k ** 3); };
      return [cr(0), cr(1), Math.max(0, cr(2))] as const;
    };
    const edge = (side: 1 | -1, i: number) => {
      const [x, y, w] = at(i / n);
      const [x0, y0] = at(Math.max(0, i / n - 0.02));
      const [x1, y1] = at(Math.min(1, i / n + 0.02));
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      return [X(x - ((y1 - y0) / l) * w * 0.5 * side), Y(y + ((x1 - x0) / l) * w * 0.5 * side)] as const;
    };
    for (let i = 0; i <= n; i++) g.lineTo(...edge(1, i));
    for (let i = n; i >= 0; i--) g.lineTo(...edge(-1, i));
    g.fill();
  };

  const eye = (s: 1 | -1, e: Expression) => {
    // A little larger than life: eyes carry most of what she feels
    g.save();
    g.translate(X(s * 31.5), Y(18.5));
    g.scale(1.14, 1.14);
    g.translate(-X(s * 31.5), -Y(18.5));
    // `s` 1 is her left eye. Everything is drawn for that one and mirrored.
    const [cx, cy] = [31.5, 18.5];
    const px = (x: number) => s * (cx + x);
    const open = clamp(e.lids, 0, 1.35);
    const up = 8.1 * open;
    const low = lerp(5.6, 2.6, e.squint) * clamp(open * 1.6, 0, 1);
    const top = (x: number) => { const k = (x + 13.6) / 27.2; return lerp(-1, 1.9, k) + up * Math.sin(Math.PI * Math.pow(clamp(k, 0, 1), 0.88)) - (1 - clamp(open, 0, 1)) * 2.8 * Math.sin(Math.PI * k); };
    const bottom = (x: number) => { const k = (x + 13.6) / 27.2; return lerp(-1, 1.9, k) - low * Math.sin(Math.PI * Math.pow(clamp(k, 0, 1), 1.12)) - (1 - clamp(open, 0, 1)) * 2.8 * Math.sin(Math.PI * k); };
    const xs = Array.from({length: 21}, (_, i) => -13.6 + (i * 27.2) / 20);
    // Soft shade in the socket and on the lid
    soft(s * (cx - 1), cy + 6, 19, 11, c.lid, 0.34);
    if (open > 0.06) {
      g.save();
      g.beginPath();
      xs.forEach((x) => g.lineTo(X(px(x)), Y(cy + top(x))));
      [...xs].reverse().forEach((x) => g.lineTo(X(px(x)), Y(cy + bottom(x))));
      g.closePath();
      g.clip();
      g.fillStyle = '#EFE6DC';
      g.fillRect(0, 0, 160, 180);
      const [ix, iy] = [X(s * (cx - 0.4) + e.gaze[0] * 5.6), Y(cy + 0.9 + e.gaze[1] * 4)];
      const disc = (r: number, colour: string, dx = 0, dy = 0) => { g.fillStyle = colour; g.beginPath(); g.ellipse(ix + dx, iy + dy, r, r * 1.04, 0, 0, 7); g.fill(); };
      disc(8, c.eyeDark);
      disc(6.9, c.eye);
      g.globalAlpha = 0.5;
      disc(5, '#B59A5E', 0, 1.5);
      g.globalAlpha = 1;
      disc(3.7, '#1D1512');
      // The lid throws a shadow on the eye
      const shade = g.createLinearGradient(0, Y(cy + up + 1), 0, Y(cy + up - 7));
      shade.addColorStop(0, 'rgba(58,34,30,.62)');
      shade.addColorStop(1, 'rgba(58,34,30,0)');
      g.fillStyle = shade;
      g.fillRect(0, 0, 160, 180);
      disc(2, '#FFFAF2', 2.5, -3.1);
      disc(0.8, 'rgba(255,250,242,.6)', -2.4, 2.6);
      g.restore();
    }
    const line = (f: (x: number) => number, w: (k: number) => number, colour: string, dy = 0, from = -13.6, to = 13.6) => stroke(Array.from({length: 9}, (_, i) => { const k = i / 8; const x = lerp(from, to, k); return [px(x), cy + f(x) + dy, w(k)] as const; }), colour);
    line(bottom, (k) => 0.35 + 0.75 * k, c.lash + 'B0');
    line(top, (k) => 1.1 + 2.3 * Math.pow(k, 0.8) * (1 - k * 0.25), c.lash);
    // Lashes gather at the outer corner
    stroke([[px(10.5), cy + top(10.5) + 0.2, 2.2], [px(14), cy + 2.7 + up * 0.08, 1.7], [px(17.2), cy + 4.9 + up * 0.14, 0.2]], c.lash);
    if (open > 0.3) line((x) => top(x) + 3.1 + 0.9 * Math.sin(((x + 13.6) / 27.2) * Math.PI), (k) => 0.9 * Math.sin(Math.PI * k), c.lid + 'C8', 0, -11, 13);
    if (e.squint > 0.1) line(bottom, (k) => 1.1 * e.squint * Math.sin(Math.PI * k), c.lid + 'A0', -3.1, -9, 11);
    // Brow
    const lift = (k: number) => lerp(e.browIn, e.browOut, k) * 6.4 + (s === 1 ? e.browLeft * 5 : 0) * Math.sin(Math.PI * (0.25 + k * 0.6));
    const brow = (k: number, dy: number) => [s * lerp(14.5, 51, k), 32.5 + 5.6 * Math.sin(Math.PI * Math.pow(k, 1.25) * 0.86) - k * 2.6 + lift(k) + dy] as const;
    stroke([0, 0.2, 0.45, 0.7, 1].map((k, i) => [...brow(k, 0), [3.2, 5, 4.5, 3, 0.4][i]!] as const), c.brow);
    // A few hairs, so it is not a sticker
    for (let i = 0; i < 9; i++) { const k = 0.02 + i * 0.085; const [x, y] = brow(k, -1.4); stroke([[x, y, 0.3], [x + s * 1.9, y + 2.3, 0.9], [x + s * (3.4 + k * 2), y + 4, 0.1]], c.brow); }
    g.restore();
  };

  const mouth = (e: Expression) => {
    const half = 22 + e.wide * 3.4 + Math.max(0, e.smile) * 6.5;
    const cy = -44.6;
    const corner = (s: 1 | -1) => e.smile * (1 + s * e.skew * 0.75) * (e.smile < 0 ? 7 : 10) - (e.smile < 0 ? 0 : 1);
    const gap = e.open * 11;
    // The line between the lips, from her right to her left
    const mid = (k: number) => { const u = k * 2 - 1; const a = Math.abs(u); return corner(u < 0 ? -1 : 1) * Math.pow(a, 1.9) + 0.9 * Math.exp(-(u * u) / 0.03) * -1 + 0.7 * Math.exp(-((a - 0.3) ** 2) / 0.03); };
    const at = (k: number) => lerp(-half, half, k);
    const ks = Array.from({length: 33}, (_, i) => i / 32);
    const arch = (k: number) => Math.pow(Math.sin(Math.PI * k), 0.75);
    const upper = (k: number) => { const u = k * 2 - 1; return mid(k) + arch(k) * (4.9 - Math.max(0, e.smile) * 1.1) - 1.5 * Math.exp(-(u * u) / 0.018) + 0.5; };
    const under = (k: number) => mid(k) - gap * arch(k);
    const lower = (k: number) => under(k) - arch(k) * (7 - e.bite * 3.6 - Math.max(0, e.smile) * 1.2);
    const shape = (a: (k: number) => number, b: (k: number) => number, colour: string) => { g.fillStyle = colour; g.beginPath(); ks.forEach((k) => g.lineTo(X(at(k)), Y(cy + a(k)))); [...ks].reverse().forEach((k) => g.lineTo(X(at(k)), Y(cy + b(k)))); g.fill(); };
    soft(0, cy - 11, 15, 4.5, c.lid, 0.4);
    shape(upper, mid, c.lipDark);
    shape(under, lower, c.lip);
    soft(0, cy + lower(0.5) + 3.4, 7.5, 2, '#FFE2D2', 0.34 * (1 - e.bite));
    if (gap > 0.6) {
      g.save();
      g.beginPath();
      ks.forEach((k) => g.lineTo(X(at(k)), Y(cy + mid(k))));
      [...ks].reverse().forEach((k) => g.lineTo(X(at(k)), Y(cy + under(k))));
      g.clip();
      g.fillStyle = '#4A201C';
      g.fillRect(0, 0, 160, 180);
      g.fillStyle = '#F3ECE2';
      g.beginPath();
      ks.forEach((k) => g.lineTo(X(at(k)), Y(cy + mid(k) + 1)));
      [...ks].reverse().forEach((k) => g.lineTo(X(at(k)), Y(cy + mid(k) - Math.min(gap * 0.62, 4.6) * Math.pow(Math.sin(Math.PI * k), 0.4))));
      g.fill();
      soft(0, cy + under(0.5) + 0.5, 11, 3.4, '#B4605A', 0.85);
      g.restore();
    } else if (e.bite > 0.3) {
      shape((k) => mid(k) - 0.3, (k) => mid(k) - 2.1 * e.bite * Math.exp(-((k * 2 - 1) ** 2) / 0.1), '#F0E6DB');
    }
    stroke([0, 0.12, 0.3, 0.5, 0.7, 0.88, 1].map((k, i) => [at(k) * 1.03, cy + mid(k), [0.9, 1.5, 1.25, 1.45, 1.25, 1.5, 0.9][i]!] as const), '#6B2F29');
    // Corners tuck in, and a smile folds the cheek
    ([1, -1] as const).forEach((s) => {
      const k = clamp(e.smile * (1 + s * e.skew * 0.75), -1, 1.5);
      soft(s * (half + 1.5), cy + corner(s), 4, 3.4, '#8A4436', 0.42);
      if (k > 0.3) stroke([[s * (half + 3), cy + corner(s) + 11, 0], [s * (half + 6.6), cy + corner(s) + 4.5, 1.3 * k], [s * (half + 5.8), cy + corner(s) - 3.5, 0]], c.lid + 'B8');
    });
  };

  const draw = (e: Expression) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, SIZE, SIZE);
    g.setTransform(PX, 0, 0, PY, 0, 0);
    ([1, -1] as const).forEach((s) => soft(s * 38, -14 + e.smile * 3, 24, 17, c.blush, 0.2 + e.blush * 0.5));
    soft(0, -6, 11, 9, c.blush, 0.1 + e.blush * 0.3);
    // Freckles across the nose and cheeks: always the same ones
    g.fillStyle = c.freckle;
    for (let i = 0; i < 64; i++) {
      const r = (n: number) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); };
      const x = (r(1) - 0.5) * 86;
      const y = 6 - r(2) * 24 + Math.abs(x) * 0.06;
      if (Math.abs(x) > 15 && y > 4) continue;
      g.globalAlpha = 0.2 + r(3) * 0.4;
      g.beginPath();
      g.ellipse(X(x), Y(y), 0.55 + r(4) * 0.65, 0.5 + r(5) * 0.55, 0, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    // Under the nose
    ([1, -1] as const).forEach((s) => stroke([[s * 2.8, -17.4, 0.2], [s * 5.2, -16.6, 1.5], [s * 7.8, -17.4, 0.2]], '#A05E4A'));
    soft(0, -19, 11, 4, c.lid, 0.45);
    eye(1, e);
    eye(-1, e);
    mouth(e);
    texture.needsUpdate = true;
  };
  return {texture, draw};
};
