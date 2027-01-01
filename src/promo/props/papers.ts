import type {Texture} from 'three';
import {fontFamily} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {asTexture} from '../stage/pictures';

/**
 * Printed and on-screen things that belong to the story, not to EverydayTri:
 * an entry confirmation, a wall calendar, and the pile of advice a beginner
 * finds. They are drawn here. EverydayTri's own screens never are: those come
 * from real pictures, in public/product.
 */
type Pen = CanvasRenderingContext2D;
const sheet = (w: number, h: number, draw: (c: Pen) => void): Texture => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const c = canvas.getContext('2d')!;
  c.textBaseline = 'alphabetic';
  draw(c);
  return asTexture(canvas);
};
const fill = (c: Pen, x: number, y: number, w: number, h: number, r: number, paint: string) => {
  c.fillStyle = paint;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const say = (c: Pen, words: string, x: number, y: number, size: number, paint: string, o: {weight?: number; align?: CanvasTextAlign; track?: number} = {}) => {
  c.font = `${o.weight ?? 700} ${size}px "${fontFamily}"`;
  c.letterSpacing = `${(o.track ?? -0.02) * size}px`;
  c.textAlign = o.align ?? 'left';
  c.fillStyle = paint;
  c.fillText(words, x, y);
};
const line = (c: Pen, pts: readonly (readonly [number, number])[], width: number, paint: string) => {
  c.strokeStyle = paint;
  c.lineWidth = width;
  c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
const INK = color.base;
const PAPER = color.chalk;

/** The moment after entering a race. No event, person or price is named. */
export const entryConfirmed = (words: {title: string; race: string; legs: readonly [string, string][]; day: string}) =>
  sheet(1520, 980, (c) => {
    c.fillStyle = PAPER;
    c.fillRect(0, 0, 1520, 980);
    c.fillStyle = '#DDE4E6';
    c.fillRect(0, 0, 1520, 92);
    [0, 1, 2].forEach((i) => fill(c, 44 + i * 44, 34, 24, 24, 12, '#B3BFC5'));
    fill(c, 330, 22, 860, 48, 24, PAPER);
    fill(c, 690, 158, 140, 140, 70, color.teal);
    line(c, [[728, 230], [752, 254], [796, 204]], 15, PAPER);
    say(c, words.title, 760, 424, 104, INK, {weight: 800, align: 'center', track: -0.05});
    say(c, words.race, 760, 496, 46, color.tealDeep, {align: 'center'});
    words.legs.forEach(([a, b], i) => {
      const x = 180 + i * 400;
      fill(c, x, 556, 360, 170, 28, '#E3E9EC');
      say(c, a, x + 180, 618, 32, '#5D6B74', {align: 'center'});
      say(c, b, x + 180, 688, 58, INK, {weight: 800, align: 'center', track: -0.04});
    });
    fill(c, 180, 764, 1160, 138, 34, color.coral);
    say(c, words.day, 760, 854, 62, PAPER, {weight: 800, align: 'center', track: -0.03});
  });

/** One month on a wall, with one day circled. `ring` 0-1 draws the circle. */
export const calendar = (month: string, firstWeekday: number, days: number, race: number, ring = 1) =>
  sheet(900, 1100, (c) => {
    c.fillStyle = PAPER;
    c.fillRect(0, 0, 900, 1100);
    c.fillStyle = color.tealDeep;
    c.fillRect(0, 0, 900, 232);
    say(c, month, 64, 156, 112, PAPER, {weight: 800, track: -0.05});
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => say(c, d, 106 + i * 115, 314, 36, '#7A8790', {align: 'center'}));
    for (let d = 1; d <= days; d++) {
      const n = d - 1 + firstWeekday;
      const [x, y] = [106 + (n % 7) * 115, 420 + Math.floor(n / 7) * 124];
      const on = d === race;
      say(c, String(d), x, y, 50, on ? color.coral : INK, {weight: on ? 800 : 600, align: 'center'});
      if (!on || ring <= 0) continue;
      c.strokeStyle = color.coral;
      c.lineWidth = 11;
      c.lineCap = 'round';
      c.beginPath();
      c.ellipse(x, y - 18, 56, 50, -0.2, -1.2, -1.2 + Math.PI * 2.12 * ring);
      c.stroke();
    }
  });

/** Six kinds of advice, each fair enough alone. Together they are a lot. */
export const advice = {
  spreadsheet: () =>
    sheet(900, 640, (c) => {
      c.fillStyle = PAPER;
      c.fillRect(0, 0, 900, 640);
      c.fillStyle = color.tealDeep;
      c.fillRect(0, 0, 900, 78);
      say(c, 'plan_v7_FINAL', 34, 53, 36, PAPER);
      const load = [3, 5, 2, 6, 4, 7, 1, 4, 6, 3, 7, 5, 2, 6, 5, 3, 8, 4, 6, 2, 7, 5, 3, 6, 4, 8, 2, 5, 7, 3, 6, 4, 5, 8, 2];
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 7; x++) {
          const v = load[(y * 7 + x) % load.length]!;
          const [px, py] = [14 + x * 125, 92 + y * 77];
          fill(c, px, py, 119, 71, 5, y === 0 || x === 0 ? '#D5DDE1' : v > 6 ? color.coralLight : v > 4 ? '#BFE1E3' : '#EBEFF1');
          say(c, y === 0 ? ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x]! : x === 0 ? `Wk ${y}` : `${v * 10}'`, px + 60, py + 47, 30, INK, {align: 'center', weight: 600});
        }
    }),
  video: () =>
    sheet(960, 600, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 600);
      g.addColorStop(0, '#2B727B');
      g.addColorStop(1, '#1B3740');
      c.fillStyle = g;
      c.fillRect(0, 0, 960, 600);
      [0, 1, 2, 3].forEach((i) => line(c, Array.from({length: 33}, (_, k) => [k * 30, 340 + i * 58 + Math.sin(k * 0.6 + i) * 12] as const), 7, 'rgba(154,221,224,0.35)'));
      fill(c, 390, 200, 180, 180, 90, color.coral);
      c.fillStyle = PAPER;
      c.beginPath();
      c.moveTo(452, 240);
      c.lineTo(452, 340);
      c.lineTo(532, 290);
      c.fill();
      fill(c, 48, 536, 864, 12, 6, 'rgba(242,245,248,0.35)');
      fill(c, 48, 536, 250, 12, 6, color.coral);
      say(c, '27 swim fixes', 48, 100, 62, PAPER, {weight: 800, track: -0.04});
    }),
  swim: () =>
    sheet(640, 640, (c) => {
      c.fillStyle = color.teal;
      c.fillRect(0, 0, 640, 640);
      say(c, 'Swim drills', 48, 110, 64, INK, {weight: 800, track: -0.04});
      ['Catch-up', 'Fists', 'Sculling', '6-3-6', 'Pull buoy'].forEach((t, i) => {
        fill(c, 48, 160 + i * 88, 544, 72, 20, 'rgba(242,245,248,0.92)');
        say(c, t, 78, 209 + i * 88, 38, INK);
        say(c, `${[8, 6, 4, 8, 10][i]} × 50`, 562, 209 + i * 88, 38, color.tealDeep, {align: 'right'});
      });
    }),
  bike: () =>
    sheet(880, 560, (c) => {
      c.fillStyle = color.panel;
      c.fillRect(0, 0, 880, 560);
      say(c, 'Bike intervals', 46, 92, 56, PAPER, {weight: 800, track: -0.04});
      [0.35, 0.45, 0.9, 0.4, 0.95, 0.4, 1, 0.4, 0.92, 0.38, 0.6, 0.3].forEach((h, i) => fill(c, 46 + i * 66, 500 - h * 340, 56, h * 340, 10, h > 0.8 ? color.coral : color.teal));
    }),
  run: () =>
    sheet(700, 760, (c) => {
      c.fillStyle = PAPER;
      c.fillRect(0, 0, 700, 760);
      say(c, 'Run schedule', 46, 100, 60, INK, {weight: 800, track: -0.04});
      ['Easy 30', 'Tempo 20', 'Hills × 8', 'Rest?', 'Strides', 'Long 75', 'Rest?'].forEach((t, i) => {
        say(c, 'MTWTFSS'[i]!, 46, 196 + i * 82, 42, color.coral, {weight: 800});
        say(c, t, 130, 196 + i * 82, 42, INK, {weight: 600});
        fill(c, 46, 218 + i * 82, 608, 3, 1, '#CDD6DB');
      });
    }),
  terms: (word: string, tone: 'coral' | 'dark') =>
    sheet(520, 230, (c) => {
      c.fillStyle = tone === 'coral' ? color.coral : color.panel;
      c.fillRect(0, 0, 520, 230);
      say(c, word, 260, 153, word.length > 5 ? 92 : 128, PAPER, {weight: 800, align: 'center', track: -0.045});
    }),
} as const;
