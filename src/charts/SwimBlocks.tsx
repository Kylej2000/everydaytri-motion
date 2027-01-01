import {text} from '../brand/fonts';
import {color} from '../brand/tokens';
import {SWIM_PARTS, lengthList, setLengths, type SwimPart, type SwimWorkout} from '../data/swim';
import {clamp} from '../motion/vec';

/** Teal is easy, coral is the main work, as in every EverydayTri graph. */
export const partColor: Record<SwimPart, string> = {warmUp: color.teal, main: color.coral, coolDown: color.teal};

/**
 * A swim session with one block for every length. Height is effort. Blocks are
 * faint until `done` lengths have been swum. Leave `part` out for the whole session.
 */
export const SwimBlocks: React.FC<{
  readonly workout: SwimWorkout;
  readonly width: number;
  readonly height: number;
  /** Lengths finished, counted from the first block shown. Parts of a length fill part of a block. */
  readonly done: number;
  /** 0-1 arrival of each block */
  readonly grow: (index: number) => number;
  readonly part?: SwimPart;
  /** Names and counts under each part */
  readonly names?: number;
  readonly fontSize?: number;
}> = ({workout, width, height, done, grow, part, names = 0, fontSize = 30}) => {
  const list = lengthList(workout).filter((l) => !part || l.part === part);
  const gap = part ? 14 : 8;
  // A wider space where one part ends and the next begins
  const between = part ? 0 : 20;
  const breaks = (i: number) => list.slice(0, i + 1).reduce((n, l, k) => n + (k > 0 && l.part !== list[k - 1]!.part ? 1 : 0), 0);
  const wide = (width - gap * (list.length - 1) - between * breaks(list.length - 1)) / list.length;
  const x = (i: number) => i * (wide + gap) + between * breaks(i);
  const peak = Math.max(...list.map((l) => l.effort));
  const tall = (effort: number) => (part ? height : height * (0.34 + (0.66 * effort) / peak));
  const r = Math.min(12, wide / 4);
  let first = 0;
  return (
    <svg width={width} height={height} style={{display: 'block', overflow: 'visible'}}>
      {list.map((l, i) => {
        const g = clamp(grow(i), 0, 1.2);
        if (g <= 0) return null;
        const h = tall(l.effort) * g;
        const full = clamp(done - i, 0, 1);
        return (
          <g key={i}>
            <rect x={x(i)} y={height - h} width={wide} height={h} rx={r} fill={color.ink} opacity={0.5} />
            <rect x={x(i)} y={height - h} width={wide} height={h} rx={r} fill={partColor[l.part]} opacity={0.34} />
            {full > 0 ? <rect x={x(i)} y={height - h} width={Math.max(r * 2, wide * full)} height={h} rx={r} fill={partColor[l.part]} /> : null}
          </g>
        );
      })}
      {names > 0
        ? SWIM_PARTS.filter((p) => !part || p === part).map((p) => {
            const count = setLengths(workout[p], workout.pool);
            const middle = (x(first) + x(first + count - 1) + wide) / 2;
            first += count;
            return (
              <text key={p} x={middle} y={height + fontSize * 1.4} textAnchor="middle" fill={color.chalk} opacity={names} style={{...text.body, letterSpacing: '-0.01em', fontSize}}>
                {workout[p].name}
              </text>
            );
          })
        : null}
    </svg>
  );
};
