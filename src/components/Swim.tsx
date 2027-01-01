import {text} from '../brand/fonts';
import {color, type} from '../brand/tokens';
import {clamp, mod} from '../motion/vec';

/** "SWIM SERIES / 01", level with the wordmark, in the same place in every episode. */
export const SeriesTag: React.FC<{readonly name: string; readonly episode: number; readonly size?: number}> = ({name, episode, size = 28}) => (
  <span style={{...text.label, letterSpacing: '0.1em', fontSize: size, lineHeight: 1, color: color.chalk, whiteSpace: 'nowrap'}}>
    {name} <span style={{color: color.teal}}>/</span> <span style={{color: color.coral}}>{String(episode).padStart(2, '0')}</span>
  </span>
);

/** Which length this is and how far that makes it: "Length 3 of 8" and "75 m". */
export const LengthCounter: React.FC<{readonly done: number; readonly of: number; readonly pool: number; readonly width: number; readonly ink?: string}> = ({done, of, pool, width, ink = color.coral}) => {
  const now = clamp(Math.ceil(done - 1e-6), 1, of);
  return (
    <div style={{...text.data, letterSpacing: '-0.02em', fontSize: type.body, lineHeight: 1, width, display: 'flex', justifyContent: 'space-between', color: color.chalk, whiteSpace: 'nowrap'}}>
      <span>
        Length <span style={{color: ink}}>{now}</span> of {of}
      </span>
      <span>{Math.round((done * pool) / 5) * 5} m</span>
    </div>
  );
};

/**
 * One length of the pool seen from above: wall to wall, with the swimmer as a
 * dot. `along` is 0 at the start wall and 1 at the far one. `rest` (0-1) rings
 * the dot, for the pause at the wall.
 */
export const PoolLength: React.FC<{readonly along: number; readonly rest: number; readonly metres: number; readonly width: number; readonly seconds: number; readonly draw?: number}> = ({along, rest, metres, width, seconds, draw = 1}) => {
  const h = 78;
  const wall = 14;
  const inner = (width - 2 * wall) * draw;
  const x = wall + clamp(along, 0, 1) * (inner - h) + h / 2;
  const pulse = mod(seconds / 1.4, 1);
  return (
    <svg width={width} height={h + 62} style={{display: 'block', overflow: 'visible'}}>
      <rect x={wall} width={inner} height={h} fill={color.tealInk} opacity={0.92} />
      <rect x={wall} width={Math.max(0, x - wall)} height={h} fill={color.teal} opacity={0.5} />
      <line x1={wall + 40} x2={wall + inner - 40} y1={h / 2} y2={h / 2} stroke={color.chalk} strokeWidth={3} strokeDasharray="20 16" opacity={0.35} />
      {[0, 1].map((side) => (
        <rect key={side} x={side ? wall + inner : 0} y={-9} width={wall} height={h + 18} rx={5} fill={color.chalk} />
      ))}
      {rest > 0 ? <circle cx={x} cy={h / 2} r={22 + 22 * pulse} fill="none" stroke={color.coralLight} strokeWidth={5} opacity={rest * (1 - pulse)} /> : null}
      <circle cx={x} cy={h / 2} r={20} fill={color.coral} />
      <text x={wall + inner / 2} y={h + 48} textAnchor="middle" fill={color.chalk} opacity={draw} style={{...text.body, fontSize: type.label + 2}}>
        {metres} metres = 1 length
      </text>
    </svg>
  );
};
