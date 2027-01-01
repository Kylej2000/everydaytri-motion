import {lerp} from '../motion/vec';

/** A repeatable "random" number from 0 to 1 for a whole number. Same input, same frame, same picture. */
export const hash = (i: number, seed = 0) => {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Straight-edged heights, 0 to 1: reads as rock. */
export const crags = (x: number, seed = 0, octaves = 4) => {
  let sum = 0;
  let size = 0;
  for (let o = 0; o < octaves; o++) {
    const f = 2 ** o;
    const at = x * f;
    const i = Math.floor(at);
    sum += lerp(hash(i, seed + o), hash(i + 1, seed + o), at - i) / f ** 1.15;
    size += 1 / f ** 1.15;
  }
  // Averages gather round the middle, so stretch them back out into peaks and passes
  return Math.min(1, Math.max(0, (sum / size - 0.5) * 1.7 + 0.5));
};

/** Long soft heights, 0 to 1: reads as grass hills. */
export const downs = (x: number, seed = 0) => 0.5 + 0.28 * Math.sin(x + seed) + 0.15 * Math.sin(2.3 * x + seed * 2.3) + 0.07 * Math.sin(5.1 * x + seed * 3.1);
