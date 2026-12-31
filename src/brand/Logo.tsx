import {color, grid} from './tokens';
import {fontFamily} from './fonts';

/** The EveryDayTri wordmark: EveryDay in white, Tri in coral. There is no separate symbol. */
export const Wordmark: React.FC<{readonly size: number}> = ({size}) => (
  <span
    style={{
      fontFamily,
      fontWeight: 800,
      fontSize: size,
      // Tight when large, natural when small, as in the reference
      letterSpacing: size > 80 ? '-0.055em' : '-0.005em',
      lineHeight: 1,
      color: color.chalk,
      whiteSpace: 'nowrap',
    }}
  >
    EveryDay<span style={{color: color.coral}}>Tri</span>
  </span>
);

/** The wordmark in its fixed place at the top left of every scene. */
export const BrandBug: React.FC<{readonly opacity?: number}> = ({opacity = 1}) => (
  <div style={{position: 'absolute', top: grid.logoTop, left: grid.left, opacity, display: 'flex'}}>
    <Wordmark size={37} />
  </div>
);
