import {useId} from 'react';
import {text} from '../brand/fonts';
import {color, type} from '../brand/tokens';

export type Point = readonly [x: number, y: number];
export type Series = {
  readonly id: string;
  readonly points: readonly Point[];
  readonly stroke: string;
  /** Named at the end of its line, so no legend is needed */
  readonly name?: string;
  readonly area?: boolean;
};
export type Marker = {readonly x: number; readonly y: number; readonly label: string; readonly fill: string; readonly show: number; readonly dy?: number; readonly anchor?: 'start' | 'middle' | 'end'};

export const valueAt = (points: readonly Point[], x: number) => {
  const i = points.findIndex((p) => p[0] >= x);
  if (i <= 0) return points[i === 0 ? 0 : points.length - 1]![1];
  const [a, b] = [points[i - 1]!, points[i]!];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
};

/** Performance graph. One y axis only: two measures need two charts. */
export const LineChart: React.FC<{
  readonly width: number;
  readonly height: number;
  readonly x: readonly [number, number];
  readonly y: readonly [number, number];
  readonly xTicks: readonly number[];
  readonly yTicks: readonly number[];
  readonly xTitle: string;
  readonly yTitle: string;
  readonly formatX?: (v: number) => string;
  readonly series: readonly Series[];
  readonly markers?: readonly Marker[];
  /** 0-1: how much of the line is drawn */
  readonly progress: number;
  readonly children?: (scale: {px: (v: number) => number; py: (v: number) => number}) => React.ReactNode;
}> = ({width, height, x, y, xTicks, yTicks, xTitle, yTitle, formatX = String, series, markers = [], progress, children}) => {
  const id = useId();
  const pad = {top: 64, right: 24, bottom: 112, left: 70};
  const px = (v: number) => pad.left + ((v - x[0]) / (x[1] - x[0])) * (width - pad.left - pad.right);
  const py = (v: number) => height - pad.bottom - ((v - y[0]) / (y[1] - y[0])) * (height - pad.top - pad.bottom);
  const label = {...text.data, fontWeight: 500, fontSize: type.label, letterSpacing: 0} as const;
  return (
    <svg width={width} height={height} style={{display: 'block', overflow: 'visible'}}>
      <clipPath id={id}>
        <rect x={0} y={-20} width={pad.left + (width - pad.left - pad.right) * progress} height={height + 40} />
      </clipPath>
      <text x={0} y={28} fill={color.mist} style={{...text.body, fontSize: type.label}}>
        {yTitle}
      </text>
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={pad.left} x2={width - pad.right} y1={py(t)} y2={py(t)} stroke={t === y[0] ? color.slate : color.line} strokeWidth={2} />
          <text x={pad.left - 18} y={py(t) + 10} textAnchor="end" fill={color.mist} style={label}>
            {t}
          </text>
        </g>
      ))}
      {xTicks.map((t) => (
        <text key={t} x={px(t)} y={height - pad.bottom + 46} textAnchor="middle" fill={color.mist} style={label}>
          {formatX(t)}
        </text>
      ))}
      <text x={width - pad.right} y={height - 12} textAnchor="end" fill={color.mist} style={{...text.body, fontSize: type.label}}>
        {xTitle}
      </text>
      <g clipPath={`url(#${id})`}>
        {series.map((s) => {
          const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join('');
          const first = s.points[0]!;
          const last = s.points[s.points.length - 1]!;
          return (
            <g key={s.id}>
              {s.area ? <path d={`${d}L${px(last[0])} ${py(y[0])}L${px(first[0])} ${py(y[0])}Z`} fill={s.stroke} opacity={0.12} /> : null}
              <path d={d} fill="none" stroke={s.stroke} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
              {s.name ? (
                <text x={px(last[0])} y={py(last[1]) - 22} textAnchor="end" fill={color.chalk} style={{...text.body, fontSize: type.label}}>
                  {s.name}
                </text>
              ) : null}
            </g>
          );
        })}
      </g>
      {children?.({px, py})}
      {markers.map((m) => (
        <g key={m.label} opacity={m.show}>
          <line x1={px(m.x)} x2={px(m.x)} y1={py(m.y)} y2={py(y[0])} stroke={color.mist} strokeWidth={2} strokeDasharray="9 7" />
          <circle cx={px(m.x)} cy={py(m.y)} r={15 * m.show} fill={m.fill} stroke={color.deep} strokeWidth={5} />
          <text x={px(m.x)} y={py(m.y) + (m.dy ?? -36)} textAnchor={m.anchor ?? 'start'} fill={color.chalk} style={{...text.data, fontSize: 64}}>
            {m.label}
          </text>
        </g>
      ))}
    </svg>
  );
};
