import {useId} from 'react';
import {moveColor} from '../data/run';
import type {Workout} from '../data/workout';
import {clamp} from '../motion/vec';

const BETWEEN = 18;
const INSIDE = 5;

/**
 * The main set as rounds: each is one block of work and one of recovery, as
 * wide as they are long. They stand as faint outlines and fill as `minute` passes.
 */
export const RoundBlocks: React.FC<{readonly workout: Workout; readonly width: number; readonly height: number; /** Minutes of the main set done */ readonly minute: number; /** 0-1 growth of each round */ readonly grow: (round: number) => number}> = ({workout, width, height, minute, grow}) => {
  const id = useId();
  const {rounds, work, recover} = workout;
  const length = work.minutes + recover.minutes;
  const each = (width - BETWEEN * (rounds - 1)) / rounds;
  const unit = (each - INSIDE) / length;
  const blocks = Array.from({length: rounds}, (_, r) => {
    const x = r * (each + BETWEEN);
    return [
      {key: `${r}w`, r, x, w: work.minutes * unit, from: r * length, minutes: work.minutes, h: height, fill: moveColor(work.effort)},
      {key: `${r}r`, r, x: x + work.minutes * unit + INSIDE, w: recover.minutes * unit, from: r * length + work.minutes, minutes: recover.minutes, h: height * 0.62, fill: moveColor(recover.effort)},
    ];
  }).flat();
  return (
    <svg width={width} height={height} style={{display: 'block', overflow: 'visible'}}>
      {blocks.map((b) => {
        const h = b.h * grow(b.r);
        const shape = {x: b.x, y: height - h, width: b.w, height: h, rx: Math.min(8, b.w / 3, h / 2)};
        return (
          <g key={b.key}>
            <clipPath id={`${id}${b.key}`}>
              <rect x={b.x} y={0} width={b.w * clamp((minute - b.from) / b.minutes, 0, 1)} height={height} />
            </clipPath>
            <rect {...shape} fill={b.fill} opacity={0.28} />
            <rect {...shape} fill={b.fill} clipPath={`url(#${id}${b.key})`} />
          </g>
        );
      })}
    </svg>
  );
};
