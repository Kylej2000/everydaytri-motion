import {color} from '../brand/tokens';
import {mod} from '../../../../motion/vec';

/** Ground line with marks passing at the athlete's real speed. Units are millimetres. */
export const Road: React.FC<{readonly y: number; readonly metres: number; readonly from: number; readonly to: number}> = ({y, metres, from, to}) => {
  const gap = 900;
  const count = Math.ceil((to - from) / gap) + 1;
  const shift = mod(metres * 1000, gap);
  return (
    <g>
      <line x1={from} x2={to} y1={y} y2={y} stroke={color.slate} strokeWidth={5} />
      {Array.from({length: count}, (_, i) => {
        const x = from + i * gap - shift + gap;
        return <path key={i} d={`M${x} ${y + 34}h330l-14 14h-330z`} fill={color.line} />;
      })}
    </g>
  );
};
