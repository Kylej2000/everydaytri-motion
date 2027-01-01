import {fontFamily} from '../../../../src/brand/fonts';
import {color, grid} from '../../../../src/brand/tokens';
import {clamp} from '../../../../src/motion/vec';

const [TOP, BOTTOM] = [470, 1130];
const DECADES = {from: 0.6, to: -6.2} as const;
const unit = (metres: number) => (metres >= 1 ? `${metres.toFixed(1)} m` : metres >= 0.01 ? `${Math.round(metres * 100)} cm` : metres >= 0.001 ? `${Math.round(metres * 1000)} mm` : `${metres * 1e6 >= 10 ? Math.round(metres * 1e6) : (metres * 1e6).toFixed(1)} µm`);

/** How wide the picture really is, on a rule where each long tick is ten times smaller than the one above. */
export const Scale: React.FC<{readonly metres: number; readonly opacity: number}> = ({metres, opacity}) => {
  const y = (power: number) => TOP + ((DECADES.from - power) / (DECADES.from - DECADES.to)) * (BOTTOM - TOP);
  const now = y(Math.log10(metres));
  return opacity <= 0 ? null : (
    <svg width={1080} height={1920} style={{position: 'absolute', opacity}}>
      {Array.from({length: 7}, (_, d) => -d).flatMap((d) =>
        [1, 5, 2.5].map((k) => {
          const at = y(d + Math.log10(k / (k === 1 ? 1 : 10)));
          const near = clamp(1 - Math.abs(at - now) / 120, 0, 1);
          return at > BOTTOM ? null : <path key={`${d}${k}`} d={`M${grid.left} ${at}h${(k === 1 ? 26 : 13) + near * 10}`} stroke={color.chalk} strokeWidth={3} strokeLinecap="round" opacity={0.3 + 0.55 * near} />;
        }),
      )}
      <path d={`M${grid.left} ${now}h46`} stroke={color.coral} strokeWidth={6} strokeLinecap="round" />
      <text x={grid.left + 62} y={now + 11} fill={color.chalk} style={{fontFamily, fontWeight: 600, fontSize: 32, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums'}}>{unit(metres)}</text>
    </svg>
  );
};
