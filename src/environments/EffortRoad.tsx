import {useId} from 'react';
import {interpolateColors} from 'remotion';
import {text} from '../brand/fonts';
import {color, scenery, video} from '../brand/tokens';
import {phaseColor} from '../charts/WorkoutGraph';
import {segments, type Segment, type Workout} from '../data/workout';
import {BIKE} from '../motion/cycling';
import {clamp, lerp} from '../motion/vec';
import {pathOf, v3, type View} from '../space/space';
import {EFFORT_ROAD, roadHeight} from './effort';
import {GroundLight, Hills, Horizon, type Mood} from './OpenRoad';

/**
 * The session as a landscape you ride across. Each block of the workout is a
 * stretch of road: coral where the effort rises, teal where it eases. `minute`
 * is where the rider is; they stay at x = 0 while the ground moves beneath.
 */
export const EffortRoad: React.FC<{
  readonly view: View;
  readonly workout: Workout;
  readonly minute: number;
  readonly mood?: Mood;
  /** 0-1: how lit each block is. Blocks start dim and light up as they are named. */
  readonly lit: (segment: Segment, index: number) => number;
  /** 0-1: the minutes and effort written on each block */
  readonly labels: (segment: Segment, index: number) => number;
  /** 0-1: the round number standing on each work block */
  readonly rounds?: (round: number) => number;
}> = ({view, workout, minute, lit, labels, rounds, mood = {sun: 10, warmth: 1}}) => {
  const id = useId();
  const {minute: M, half} = EFFORT_ROAD;
  const at = (m: number, z: number, lift = 0) => view.project(v3((m - minute) * M, BIKE.ground + roadHeight(workout, m) + lift, z));
  const list = segments(workout);
  const edge = (from: number, to: number, z: number, lift = 0) => {
    const steps = Math.max(2, Math.ceil((to - from) * 14));
    return Array.from({length: steps + 1}, (_, i) => at(lerp(from, to, i / steps), z, lift));
  };
  /** The point on the near edge of the road above a screen column */
  const atX = (x: number, from: number, to: number) => {
    let [a, b] = [from, to];
    for (let i = 0; i < 14; i++) {
      const m = (a + b) / 2;
      if (at(m, half).x < x) a = m;
      else b = m;
    }
    return at((a + b) / 2, half);
  };
  const foot = video.height + 60;
  // Painted from the far end towards the camera, so a rise hides the dip behind it
  const order = list.map((s, i) => ({s, i}));
  const towards = view.forward.x < 0;
  if (!towards) order.reverse();
  const slices = (from: number, to: number) => {
    const count = Math.ceil((to - from) * 5);
    const parts = Array.from({length: count}, (_, n) => [lerp(from, to, n / count), lerp(from, to, Math.min(1, (n + 1.12) / count))] as const);
    return towards ? parts : parts.reverse();
  };
  return (
    <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
      <Horizon view={view} mood={mood} id={id} />
      <Hills view={view} metres={(minute * M) / 1000} id={id} />
      <defs>
        {[color.teal, color.coral].map((c, i) => (
          <linearGradient key={c} id={`${id}-b${i}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={c} />
            <stop offset="0.42" stopColor={c} stopOpacity={0.82} />
            <stop offset="1" stopColor={c} stopOpacity={0.12} />
          </linearGradient>
        ))}
      </defs>
      {order.map(({s, i}) => {
        const from = i === 0 ? s.start - 6 : s.start;
        const to = i === list.length - 1 ? s.start + s.minutes + 6 : s.start + s.minutes;
        const [x0, x1] = [at(from, half).x, at(to, half).x];
        if (x1 < -40 || x0 > video.width + 40) return null;
        const top = edge(from, to, half);
        const on = lit(s, i);
        const ink = phaseColor[s.phase];
        const wall = `${pathOf(top, false)}L${x1.toFixed(1)} ${foot}L${x0.toFixed(1)} ${foot}Z`;
        const work = s.phase === 'work';
        // Words sit in the middle of whatever part of the block is on screen
        const [left, right] = [Math.max(x0, 30), Math.min(x1, video.width - 30)];
        const label = atX((left + right) / 2, from, to);
        const size = clamp((right - left) * 0.135, 0, 92);
        return (
          <g key={s.start}>
            {/* Road surface on top */}
            <g fill={interpolateColors(on, [0, 1], [scenery.deck, scenery.deckLit])}>
              {slices(from, to).map(([a, b]) => (
                <path key={a} d={pathOf([at(a, half), at(b, half), at(b, -half), at(a, -half)])} />
              ))}
            </g>
            <path d={wall} fill={color.panel} />
            <path d={wall} fill={`url(#${id}-b${work ? 1 : 0})`} opacity={0.24 + 0.76 * on} />
            <path d={pathOf([...edge(from, to, half), ...edge(from, to, half, 34).reverse()])} fill={ink} opacity={0.5 + 0.5 * on} />
            <path d={pathOf([...edge(from, to, half - 90), ...edge(from, to, half - 130).reverse()])} fill={color.chalk} opacity={0.45} />
            {/* One tick for every minute */}
            <path
              d={Array.from({length: Math.ceil(to - from) - 1}, (_, n) => pathOf([at(from + n + 1, half, 60), at(from + n + 1, half, 250)], false)).join('')}
              stroke={work ? color.chalk : color.ink}
              strokeWidth={Math.max(1.5, 16 * label.k)}
              strokeLinecap="round"
              opacity={0.34 * on}
            />
            <line x1={x1} x2={x1} y1={top[top.length - 1]!.y} y2={foot} stroke={color.base} strokeWidth={Math.max(2, 40 * label.k)} opacity={0.55} />
            {size > 12 ? (
              <g opacity={labels(s, i)} textAnchor="middle" fill={work ? color.chalk : color.ink}>
                <text x={label.x} y={label.y + 290 * label.k + size * 1.25} style={{...text.statement, fontSize: size * 1.25}}>
                  {s.minutes} min
                </text>
                <text x={label.x} y={label.y + 290 * label.k + size * 2.3} style={{...text.statement, fontSize: size * 0.82}}>
                  {blockOf(workout, s).effort}
                </text>
              </g>
            ) : null}
          </g>
        );
      })}
      {list.map((s) => {
        const show = rounds && s.round && s.phase === 'work' ? rounds(s.round) : 0;
        if (show <= 0) return null;
        const p = at(s.start + s.minutes / 2, 0, -260);
        const size = clamp(p.k * 1500, 84, 220);
        return (
          <text key={s.start} x={p.x} y={p.y + 30 * (1 - show)} opacity={show} textAnchor="middle" style={{...text.display, fontSize: size}} fill={color.chalk}>
            {s.round}
          </text>
        );
      })}
      <GroundLight id={id} strength={0.55 * mood.warmth} />
    </svg>
  );
};

const blockOf = (workout: Workout, s: Segment) => ({warmUp: workout.warmUp, work: workout.work, recover: workout.recover, coolDown: workout.coolDown})[s.phase];
