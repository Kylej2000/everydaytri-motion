import {color} from './tokens';
import {text} from './fonts';

/**
 * The Splits mark: three bars, one per leg of a triathlon (swim shortest, bike
 * longest, run between), leaning into the direction of travel and stacked as an E.
 */
export const SPLITS = [
  {id: 'swim', length: 58},
  {id: 'bike', length: 100},
  {id: 'run', length: 76},
] as const;

const BAR = 22;
const GAP = 11;
const LEAN = 0.32;
export const MARK_HEIGHT = BAR * 3 + GAP * 2;

/** Corners of one bar inside the 0-100 wide mark: top-left, top-right, bottom-right, bottom-left. */
export const splitBar = (index: number, grow = 1): [number, number][] => {
  const y = index * (BAR + GAP);
  const lean = (yy: number) => (MARK_HEIGHT - yy) * LEAN;
  const w = SPLITS[index]!.length * grow;
  return [
    [lean(y), y],
    [lean(y) + w, y],
    [lean(y + BAR) + w, y + BAR],
    [lean(y + BAR), y + BAR],
  ];
};

export const MARK_WIDTH = 100 + (MARK_HEIGHT - BAR - GAP) * LEAN;

export const Mark: React.FC<{
  readonly width: number;
  readonly fill?: string;
  /** 0-1 per bar, for drawing the mark on */
  readonly grow?: readonly [number, number, number];
}> = ({width, fill = color.teal, grow = [1, 1, 1]}) => (
  <svg width={width} height={(width * MARK_HEIGHT) / MARK_WIDTH} viewBox={`0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`} style={{display: 'block'}}>
    {SPLITS.map((s, i) => (
      <polygon key={s.id} points={splitBar(i, grow[i]).map((p) => p.join(',')).join(' ')} fill={fill} />
    ))}
  </svg>
);

export const Wordmark: React.FC<{readonly size: number}> = ({size}) => (
  <span style={{...text.display, fontSize: size, lineHeight: 1, color: color.chalk, whiteSpace: 'nowrap'}}>
    Everyday<span style={{color: color.tealLight}}>Tri</span>
  </span>
);

/** Small signature for the top of every scene. */
export const BrandBug: React.FC = () => (
  <div style={{position: 'absolute', top: 150, left: 80, display: 'flex', alignItems: 'center', gap: 18}}>
    <Mark width={50} />
    <Wordmark size={34} />
  </div>
);
