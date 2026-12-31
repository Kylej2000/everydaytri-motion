import {useLayoutEffect, useRef} from 'react';
import {color} from '../brand/tokens';
import {curve, type Key} from '../../../../motion/curves';
import {mod} from '../../../../motion/vec';

/** Top of rider and bike, front wheel to rear, in millimetres. Air bends around this. */
const PROFILE: readonly Key[] = [
  [-2200, -330], [-1300, -480], [-800, -700], [-420, -900], [-150, -985], [150, -1085], [420, -1150], [620, -1060], [800, -760], [980, -480], [1300, -330], [2200, -300],
];

type Props = {
  readonly seconds: number;
  readonly width: number;
  readonly height: number;
  /** Pixels per millimetre and the pixel position of the bottom bracket: match these to the athlete. */
  readonly scale: number;
  readonly originX: number;
  readonly originY: number;
  readonly lines?: number;
  readonly opacity?: number;
};

/** Wind-tunnel streamlines over a rider, drawn on Canvas because there are hundreds of short strokes. */
export const Airflow: React.FC<Props> = ({seconds, width, height, scale, originX, originY, lines = 13, opacity = 1}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'butt';
    const left = (0 - originX) / scale - 100;
    const right = (width - originX) / scale + 100;
    for (let k = 0; k < lines; k++) {
      const lift = 40 + k * 58 + k * k * 3;
      const bend = Math.exp(-k * 0.16);
      const y = (x: number) => {
        const flat = -560 - lift;
        const over = curve(PROFILE, x) - lift;
        const wake = x < -350 ? Math.sin(x / 90 + seconds * 9 + k) * Math.min(26, (-350 - x) / 22) * bend : 0;
        return flat + (over - flat) * bend + wake;
      };
      const gap = 620;
      const dash = 250 + 90 * Math.sin(k * 2.4);
      const shift = seconds * (1500 + 260 * Math.sin(k * 1.7)) + k * 263;
      for (let start = right + gap; start > left - gap; start -= gap) {
        const head = start - mod(shift, gap);
        const steps = 12;
        for (let s = 0; s < steps; s++) {
          const x1 = head + (dash * s) / steps;
          const x2 = head + (dash * (s + 1)) / steps;
          ctx.globalAlpha = opacity * (1 - k / (lines + 3)) * 0.62 * Math.sin(((s + 0.5) / steps) * Math.PI);
          ctx.strokeStyle = k % 4 === 0 ? color.tealLight : color.slate;
          ctx.lineWidth = k % 4 === 0 ? 3 : 2;
          ctx.beginPath();
          ctx.moveTo(originX + x1 * scale, originY + y(x1) * scale);
          ctx.lineTo(originX + x2 * scale, originY + y(x2) * scale);
          ctx.stroke();
        }
      }
    }
  });
  return <canvas ref={ref} width={width} height={height} style={{position: 'absolute', inset: 0}} />;
};
