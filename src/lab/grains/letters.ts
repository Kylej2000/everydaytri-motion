import {random} from 'remotion';
import {fontFamily} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {blend, cloud, put, rgb, type Cloud} from './cloud';

/** A word written in grains, in the brand typeface. Denser at the edges, so it reads as type and not as fog. */
export const makeLetters = (n: number, word: string, {x, y, size, tracking = -0.05}: {readonly x: number; /** Baseline */ readonly y: number; readonly size: number; readonly tracking?: number}): Cloud => {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = Math.ceil(size * 1.3);
  const ctx = canvas.getContext('2d', {willReadFrequently: true})!;
  ctx.font = `800 ${size}px "${fontFamily}"`;
  ctx.letterSpacing = `${tracking * size}px`;
  ctx.fillStyle = '#fff';
  const base = size;
  ctx.fillText(word, x, base);
  const {data, width, height} = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const inside = (px: number, py: number) => px >= 0 && py >= 0 && px < width && py < height && data[(Math.floor(py) * width + Math.floor(px)) * 4 + 3]! > 128;
  const [edge, fill]: [number, number][][] = [[], []];
  for (let py = 0; py < height; py += 2)
    for (let px = 0; px < width; px += 2)
      if (inside(px, py)) (inside(px - 7, py) && inside(px + 7, py) && inside(px, py - 7) && inside(px, py + 7) ? fill : edge)!.push([px, py]);
  const [teal, chalk, coral] = [rgb(color.teal), rgb(color.chalk), rgb(color.coral)];
  const out = cloud(n);
  for (let i = 0; i < n; i++) {
    const rim = i % 6 === 0;
    const list = (rim ? edge : fill)!;
    const [px, py] = list[Math.floor(random(`lt${i}`) * list.length)] ?? [0, 0];
    const l = random(`ll${i}`);
    // Lit from the upper right, like the runner
    const lamp = 0.5 + 0.5 * ((px - x) / 900) + 0.35 * (1 - py / base);
    const tint = l > 0.985 ? coral : blend(teal, chalk, Math.min(1, Math.max(0, lamp * 0.7 + (l - 0.5) * 0.24)));
    put(out, i, px + (l - 0.5) * 3, py - base + y + (random(`lm${i}`) - 0.5) * 3, 2.8 + 2.8 * l, (rim ? 0.85 : 0.5 + 0.5 * l), tint);
  }
  return out;
};
