import {mod} from './vec';

export type Key = readonly [at: number, value: number, slope?: number];

const hermite = (a: Key, b: Key, ma: number, mb: number, x: number) => {
  const h = b[0] - a[0];
  const t = (x - a[0]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * a[1] +
    (t3 - 2 * t2 + t) * h * ma +
    (-2 * t3 + 3 * t2) * b[1] +
    (t3 - t2) * h * mb
  );
};

/** Smooth curve through keys. A key may pin its own slope; the rest are inferred. */
export const curve = (keys: readonly Key[], x: number): number => {
  const first = keys[0]!;
  const last = keys[keys.length - 1]!;
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  const i = keys.findIndex((_, n) => n < keys.length - 1 && x < keys[n + 1]![0]);
  const slope = (n: number) => {
    const k = keys[n]!;
    if (k[2] !== undefined) return k[2];
    const p = keys[n - 1] ?? k;
    const q = keys[n + 1] ?? k;
    return (q[1] - p[1]) / (q[0] - p[0]);
  };
  return hermite(keys[i]!, keys[i + 1]!, slope(i), slope(i + 1), x);
};

/** Seamless loop through keys at phases 0-1. `wrap` is the gain per cycle (360 for a full turn). */
export const loop = (keys: readonly Key[], phase: number, wrap = 0): number => {
  const p = mod(phase, 1);
  const n = keys.length;
  const at = (i: number): Key => {
    const k = keys[mod(i, n)]!;
    const turns = Math.floor(i / n);
    return [k[0] + turns, k[1] + turns * wrap, k[2]];
  };
  let i = -1;
  while (at(i + 1)[0] <= p) i++;
  const slope = (j: number) => at(j)[2] ?? (at(j + 1)[1] - at(j - 1)[1]) / (at(j + 1)[0] - at(j - 1)[0]);
  return hermite(at(i), at(i + 1), slope(i), slope(i + 1), p);
};

/** A repeating 0-1 burst: how hard a muscle works through one cycle. */
export const burst = (phase: number, peak: number, width: number) => {
  const d = mod(phase - peak + 0.5, 1) - 0.5;
  return Math.exp(-((d / width) ** 2));
};
