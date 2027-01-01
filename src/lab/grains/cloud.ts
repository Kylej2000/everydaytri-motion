import {random} from 'remotion';
import {clamp} from '../../motion/vec';

/**
 * Grains: the small points that Lab pictures can be made of. A `Cloud` is one
 * picture, described as a list of grains. Because every cloud has the same
 * number of grains in the same order, any picture can become any other.
 */
export type Cloud = {
  readonly n: number;
  /** Screen pixels */
  readonly x: Float32Array;
  readonly y: Float32Array;
  /** Diameter in pixels */
  readonly size: Float32Array;
  readonly alpha: Float32Array;
  /** Colour, 0 to 255 */
  readonly r: Float32Array;
  readonly g: Float32Array;
  readonly b: Float32Array;
  /** Pixels of softness, for depth of field */
  readonly blur: Float32Array;
};

export const cloud = (n: number): Cloud => ({
  n,
  x: new Float32Array(n),
  y: new Float32Array(n),
  size: new Float32Array(n),
  alpha: new Float32Array(n),
  r: new Float32Array(n),
  g: new Float32Array(n),
  b: new Float32Array(n),
  blur: new Float32Array(n),
});

export type Rgb = readonly [number, number, number];
export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
export const blend = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Writes one grain */
export const put = (c: Cloud, i: number, x: number, y: number, size: number, alpha: number, tint: Rgb, blur = 0) => {
  c.x[i] = x;
  c.y[i] = y;
  c.size[i] = size;
  c.alpha[i] = alpha;
  c.r[i] = tint[0];
  c.g[i] = tint[1];
  c.b[i] = tint[2];
  c.blur[i] = blur;
};

/** The same random numbers in every frame and on every machine */
export const scatter = (key: string, n: number): Float32Array => Float32Array.from({length: n}, (_, i) => random(`${key}${i}`));

export const smooth = (t: number) => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};
export const smoother = (t: number) => {
  const k = clamp(t, 0, 1);
  return k * k * k * (k * (k * 6 - 15) + 10);
};

/**
 * One picture on its way to another. Each grain leaves at its own moment
 * (`share`, 0 to 1 for grain i) and travels along a curl, so a change looks
 * like a flock turning and not like a cross-fade.
 */
export const travel = (a: Cloud, b: Cloud, share: (i: number) => number, curl = 0.22): Cloud => {
  const out = cloud(a.n);
  for (let i = 0; i < a.n; i++) {
    const t = smoother(share(i));
    const [dx, dy] = [b.x[i]! - a.x[i]!, b.y[i]! - a.y[i]!];
    const arc = Math.sin(Math.PI * t) * curl * Math.sin(i * 12.9898);
    const drift = Math.sin(Math.PI * t) * 16;
    out.x[i] = a.x[i]! + dx * t - dy * arc + Math.sin(i * 7.1) * drift;
    out.y[i] = a.y[i]! + dy * t + dx * arc + Math.cos(i * 5.3) * drift;
    for (const k of ['size', 'alpha', 'r', 'g', 'b', 'blur'] as const) out[k][i] = a[k][i]! + (b[k][i]! - a[k][i]!) * t;
    // A hidden grain that is on its way is seen while it travels
    out.alpha[i] = Math.max(out.alpha[i]!, 0.5 * Math.sin(Math.PI * t) * Math.max(a.alpha[i]!, b.alpha[i]!));
  }
  return out;
};

/**
 * A picture that grains are pressed into, pixel by pixel. Writing the discs
 * ourselves is several times faster than asking a canvas for forty thousand
 * circles, and gives the same pixels on every machine.
 */
export type Plate = {readonly w: number; readonly h: number; /** Red, green, blue and cover for each pixel, already multiplied by the cover */ readonly data: Float32Array};
export const plate = (w: number, h: number): Plate => ({w, h, data: new Float32Array(w * h * 4)});

/** Presses a cloud into a plate. `before` is the same cloud a moment earlier: fast grains then leave a short streak. */
export const paint = ({w, h, data}: Plate, c: Cloud, before?: Cloud, opacity = 1) => {
  for (let i = 0; i < c.n; i++) {
    let a = Math.min(1, c.alpha[i]! * opacity);
    const s = c.size[i]!;
    const [x, y] = [c.x[i]!, c.y[i]!];
    if (a < 0.02 || s < 0.2 || x < -60 || x > w + 60 || y < -60 || y > h + 60) continue;
    const [r, g, b] = [c.r[i]!, c.g[i]!, c.b[i]!];
    const soft = c.blur[i]!;
    let [dx, dy, reach, feather] = [0, 0, s / 2, 1];
    if (soft > 1.2) {
      // Out of focus: the same light spread over a larger, softer disc
      const d = s + soft * 2;
      a = Math.min(1, a * Math.max(0.16, (s / d) * 1.5));
      reach = d * 0.36;
      feather = d * 0.52;
    } else if (before && before.alpha[i]! > 0.05) {
      // A grain that was hidden a moment ago has just started again somewhere else, so it leaves no streak
      const [gx, gy] = [before.x[i]! - x, before.y[i]! - y];
      const gone = Math.hypot(gx, gy);
      if (gone > 1.5 && gone < 260) {
        [dx, dy] = [gx, gy];
        a *= clamp(1.12 - gone / 130, 0.35, 1);
      }
    }
    const out = reach + feather / 2;
    const long = dx * dx + dy * dy;
    const [x0, x1] = [Math.max(0, Math.ceil(x + Math.min(0, dx) - out)), Math.min(w - 1, Math.floor(x + Math.max(0, dx) + out))];
    const [y0, y1] = [Math.max(0, Math.ceil(y + Math.min(0, dy) - out)), Math.min(h - 1, Math.floor(y + Math.max(0, dy) + out))];
    for (let py = y0; py <= y1; py++) {
      const v = py - y;
      for (let px = x0; px <= x1; px++) {
        const u = px - x;
        // Distance to the grain, or to the line it has just travelled
        const t = long ? Math.min(1, Math.max(0, (u * dx + v * dy) / long)) : 0;
        const [ex, ey] = [u - t * dx, v - t * dy];
        const near = ex * ex + ey * ey;
        if (near >= out * out) continue;
        const cover = Math.min(1, (out - Math.sqrt(near)) / feather) * a;
        const k = (py * w + px) * 4;
        const rest = 1 - cover;
        data[k] = data[k]! * rest + r * cover;
        data[k + 1] = data[k + 1]! * rest + g * cover;
        data[k + 2] = data[k + 2]! * rest + b * cover;
        data[k + 3] = data[k + 3]! * rest + cover;
      }
    }
  }
};

/** Turns a plate into an image a canvas can show */
export const develop = ({data}: Plate, image: ImageData) => {
  const to = image.data;
  for (let k = 0; k < data.length; k += 4) {
    const cover = data[k + 3]!;
    if (cover <= 0.002) {
      to[k + 3] = 0;
      continue;
    }
    to[k] = data[k]! / cover;
    to[k + 1] = data[k + 1]! / cover;
    to[k + 2] = data[k + 2]! / cover;
    to[k + 3] = cover * 255;
  }
};
