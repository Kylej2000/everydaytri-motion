import {text} from '../brand/fonts';
import {color} from '../brand/tokens';
import {pedalMuscles} from '../motion/cycling';
import {mod, polar} from '../motion/vec';

/** How hard one leg pushes round the circle, simplified: strongest just after 3 o'clock. */
export const pushShape = (deg: number) => {
  const m = pedalMuscles(deg);
  return 0.08 + 0.92 * Math.min(1, 0.62 * m.glute + 0.5 * m.quad + 0.22 * m.hamstring);
};

/** Pedal stroke as a clock face: spokes show where in the turn the push happens. */
export const PedalClock: React.FC<{readonly angle: number; readonly size: number; readonly reveal?: number}> = ({angle, size, reveal = 1}) => (
  <svg width={size} height={(size * 660) / 740} viewBox="-370 -330 740 660">
    <circle r={120} fill="none" stroke={color.line} strokeWidth={3} />
    {Array.from({length: 60}, (_, i) => {
      const a = i * 6;
      const p = polar(a - 90, 128);
      const q = polar(a - 90, 128 + 116 * pushShape(a) * reveal);
      const behind = mod(angle - a, 360);
      return <line key={a} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={color.teal} strokeWidth={7} strokeLinecap="round" opacity={0.35 + 0.65 * Math.max(0, 1 - behind / 90)} />;
    })}
    <g transform={`rotate(${angle})`}>
      <path d="M-9 0 L-6 -108 L6 -108 L9 0 Z" fill={color.mist} />
      <circle cy={-108} r={17} fill={color.chalk} />
    </g>
    <circle r={15} fill={color.carbonLight} />
    {([['Top', 0], ['Push', 90], ['Bottom', 180], ['Lift', 270]] as const).map(([name, a]) => {
      const p = polar(a - 90, a % 180 ? 318 : 282);
      return (
        <text key={name} x={p.x} y={p.y + 11} textAnchor="middle" fill={color.mist} style={{...text.body, fontSize: 44}}>
          {name}
        </text>
      );
    })}
  </svg>
);
