import {useId} from 'react';
import {text} from '../brand/fonts';
import {color} from '../brand/tokens';
import {mainSetMinutes, segments, totalMinutes, type Phase, type Segment, type Workout} from '../data/workout';
import {clamp} from '../motion/vec';

/** Teal is easy, coral is work. */
export const phaseColor: Record<Phase, string> = {warmUp: color.teal, work: color.coral, recover: color.teal, coolDown: color.teal};

const GAP = 6;

/** Bar with rounded corners whose top may slope. */
const barPath = (x: number, w: number, left: number, right: number, base: number) => {
  const r = Math.min(9, w / 3, left / 2, right / 2);
  const slope = (right - left) / w;
  const top = (at: number) => base - left - slope * at;
  return [
    `M${x} ${base - r}V${top(0) + r}`,
    `Q${x} ${top(0)} ${x + r} ${top(r)}`,
    `L${x + w - r} ${top(w - r)}`,
    `Q${x + w} ${top(w)} ${x + w} ${top(w) + r}`,
    `V${base - r}Q${x + w} ${base} ${x + w - r} ${base}H${x + r}Q${x} ${base} ${x} ${base - r}Z`,
  ].join('');
};

/**
 * A whole session as bars: width is time, height is effort (RPE).
 * Bars stand as faint outlines of the plan and fill as `minute` passes them.
 */
export const WorkoutGraph: React.FC<{
  readonly workout: Workout;
  readonly width: number;
  /** Height of the bar area. Labels sit above and below it. */
  readonly height: number;
  /** Minutes completed. Use the total for a finished graph. */
  readonly minute: number;
  /** 0-1 growth of each bar */
  readonly grow: (segment: Segment, index: number) => number;
  /** 0-1 visibility of the section names below, and of the minutes above the work bars */
  readonly names?: number;
  readonly details?: number;
  readonly playhead?: number;
  readonly fontSize?: number;
}> = ({workout, width, height, minute, grow, names = 1, details = 1, playhead = 0, fontSize = 30}) => {
  const id = useId();
  const list = segments(workout);
  const total = totalMinutes(workout);
  const perMinute = (width + GAP) / total;
  const ceiling = Math.max(...list.map((s) => Math.max(s.from, s.to)));
  const y = (rpe: number) => (rpe / ceiling) * height;
  const px = (m: number) => m * perMinute;
  const label = {...text.body, letterSpacing: '-0.01em', fontSize} as const;
  const sections = [
    {id: 'warmUp', name: 'Warm-up', minutes: workout.warmUp.minutes, from: 0},
    {id: 'main', name: 'Main set', minutes: mainSetMinutes(workout), from: workout.warmUp.minutes},
    {id: 'coolDown', name: 'Cool-down', minutes: workout.coolDown.minutes, from: total - workout.coolDown.minutes},
  ] as const;
  const at = clamp(px(minute), 0, width);
  const now = list.find((s) => minute < s.start + s.minutes) ?? list[list.length - 1]!;
  const nowTop = height - y(now.from + ((now.to - now.from) * clamp(minute - now.start, 0, now.minutes)) / now.minutes);
  return (
    <svg width={width} height={height} style={{display: 'block', overflow: 'visible'}}>
      <clipPath id={id}>
        <rect x={-10} y={-height} width={at + 10} height={height * 3} />
      </clipPath>
      {list.map((s, i) => {
        const g = grow(s, i);
        if (g <= 0) return null;
        const d = barPath(px(s.start), s.minutes * perMinute - GAP, y(s.from) * g, y(s.to) * g, height);
        return (
          <g key={s.start}>
            <path d={d} fill={phaseColor[s.phase]} opacity={0.26} />
            <path d={d} fill={phaseColor[s.phase]} clipPath={`url(#${id})`} />
            {s.phase === 'work' ? (
              <text x={px(s.start) + (s.minutes * perMinute - GAP) / 2} y={height - y(s.from) * g - 24} textAnchor="middle" fill={color.chalk} opacity={details * g} style={label}>
                {s.minutes} min
              </text>
            ) : null}
          </g>
        );
      })}
      {playhead > 0 ? (
        <g opacity={playhead} transform={`translate(${at} 0)`}>
          <line y1={nowTop} y2={height + 8} stroke={color.chalk} strokeWidth={4} />
          <circle cy={nowTop} r={11} fill={color.chalk} />
        </g>
      ) : null}
      {sections.map((s) => {
        const middle = px(s.from + s.minutes / 2) - GAP / 2;
        return (
          <g key={s.id} opacity={names} textAnchor="middle">
            <text x={middle} y={height + fontSize * 1.45} fill={color.chalk} style={label}>
              {s.name}
            </text>
            <text x={middle} y={height + fontSize * 2.7} fill={color.mist} style={label}>
              {s.minutes} min
            </text>
          </g>
        );
      })}
    </svg>
  );
};
