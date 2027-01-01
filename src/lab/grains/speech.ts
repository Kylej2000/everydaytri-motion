import {color} from '../../brand/tokens';
import type {Word} from '../../audio/manifest';
import {clamp} from '../../motion/vec';
import {blend, cloud, put, rgb, scatter, smooth, type Cloud} from './cloud';

const [CHALK, CORAL, TEAL] = [rgb(color.chalk), rgb(color.coral), rgb(color.tealLight)];

/** How much the narrator is speaking at a moment, 0 to 1, from the recorded word times */
export const speaking = (words: readonly Word[], t: number) => words.reduce((most, w) => Math.max(most, smooth((t - w.start + 0.07) / 0.1) * smooth((w.end + 0.12 - t) / 0.14)), 0);

type Dot = readonly [number, number];
/** Points round a speech bubble. The tail leaves the left side and stops just short of the mouth. */
const outline = (b: Bubble, r: number, mouth: Dot): readonly Dot[] => {
  const [x0, x1, y0, y1] = [b.x - b.w / 2, b.x + b.w / 2, b.y - b.h / 2, b.y + b.h / 2];
  const arc = (cx: number, cy: number, from: number, to: number) => Array.from({length: 13}, (_, i): Dot => {
    const a = ((from + ((to - from) * i) / 12) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
  const away = Math.hypot(mouth[0] - x0, mouth[1] - b.y) || 1;
  const tip: Dot = [mouth[0] + ((x0 - mouth[0]) / away) * 20, mouth[1] + ((b.y - mouth[1]) / away) * 12];
  const start: Dot = [x0 + r, y1];
  return [start, ...arc(x0 + r, y1 - r, 90, 180), tip, [x0, y0 + r + 4], ...arc(x0 + r, y0 + r, 180, 270), ...arc(x1 - r, y0 + r, 270, 360), ...arc(x1 - r, y1 - r, 0, 90), start];
};

export type Bubble = {readonly x: number; readonly y: number; readonly w: number; readonly h: number};
/**
 * A speech bubble made of grains, with a voice moving through it. The voice is
 * the narrator's own timing. `from` is the mouth, where every grain starts.
 */
export const makeSpeech = (n: number) => {
  const [luck, side, lane] = [scatter('bl', n), scatter('bs', n), scatter('bq', n)];
  const BARS = 25;
  return (b: Bubble, mouth: readonly [number, number], open: number, t: number, words: readonly Word[]): Cloud => {
    const out = cloud(n);
    const radius = b.h * 0.36;
    const path = outline(b, radius, mouth);
    const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i]![0], p[1] - path[i]![1]));
    const total = lengths.reduce((sum, d) => sum + d, 0);
    for (let i = 0; i < n; i++) {
      const l = luck[i]!;
      let [x, y, size, alpha] = [0, 0, 3.2 + 2.6 * l, 0.9];
      let tint = blend(TEAL, CHALK, side[i]!);
      if (i < n * 0.5) {
        // The outline, walked round once, with a tail that points at the mouth
        const s = ((i / (n * 0.5) + t * 0.012) % 1) * total;
        let [left, k] = [s, 0];
        while (k < path.length - 2 && left > lengths[k]!) left -= lengths[k++]!;
        const [p, q] = [path[k]!, path[k + 1]!];
        const u = left / (lengths[k]! || 1);
        const wander = (lane[i]! + side[i]! - 1) * 5;
        x = p[0] + (q[0] - p[0]) * u + wander;
        y = p[1] + (q[1] - p[1]) * u + wander * Math.cos(i);
      } else {
        const bar = i % BARS;
        const u = bar / (BARS - 1);
        // Each bar shows the voice a little earlier than the one before it
        const loud = speaking(words, t - u * 0.55) * (0.35 + 0.65 * Math.abs(Math.sin(bar * 1.9 + t * 7) * Math.cos(bar * 0.7 - t * 5)));
        const tall = (0.07 + 0.93 * loud) * b.h * 0.3 * (0.45 + 0.55 * Math.sin(Math.PI * clamp(u, 0.06, 0.94)));
        x = b.x + (u - 0.5) * (b.w - radius * 1.2) + (lane[i]! - 0.5) * 7;
        y = b.y + (side[i]! * 2 - 1) * tall;
        size = 3.6 + 2 * l;
        tint = blend(CORAL, CHALK, 0.25 * l);
        alpha = 0.95;
      }
      const go = smooth(open * 1.7 - l * 0.7);
      put(out, i, mouth[0] + (x - mouth[0]) * go, mouth[1] + (y - mouth[1]) * go + Math.sin(go * Math.PI) * (l - 0.5) * 120, size, alpha * smooth(go * 3), tint);
    }
    return out;
  };
};
