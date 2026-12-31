import {text} from '../brand/fonts';
import {color, type} from '../brand/tokens';

/** Leader line and label pointing at part of a figure. Place inside an SVG; `k` converts pixels to that SVG's units. */
export const Callout: React.FC<{
  readonly at: readonly [number, number];
  readonly to: readonly [number, number];
  readonly label: string;
  readonly show: number;
  readonly k?: number;
}> = ({at, to, label, show, k = 1}) => {
  const right = to[0] >= at[0];
  const end = to[0] + (right ? 60 : -60) * k;
  const length = Math.hypot(to[0] - at[0], to[1] - at[1]) + 60 * k;
  return (
    <g>
      <circle cx={at[0]} cy={at[1]} r={9 * k * show} fill={color.chalk} />
      <path d={`M${at[0]} ${at[1]}L${to[0]} ${to[1]}L${end} ${to[1]}`} fill="none" stroke={color.chalk} strokeWidth={3 * k} strokeDasharray={length} strokeDashoffset={length * (1 - show)} />
      <text x={end + (right ? 14 : -14) * k} y={to[1] + 12 * k} textAnchor={right ? 'start' : 'end'} fill={color.chalk} opacity={Math.max(0, show * 2 - 1)} style={{...text.body, fontSize: type.label * k}}>
        {label}
      </text>
    </g>
  );
};
