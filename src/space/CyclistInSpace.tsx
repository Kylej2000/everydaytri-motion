import {Fragment, type ReactNode} from 'react';
import {color} from '../brand/tokens';
import {BIKE} from '../motion/cycling';
import {bikePieces, type BikeMotion} from './Bike3D';
import {paintOrder} from './order';
import {riderPieces} from './Rider3D';
import {face, v3, type View} from './space';

export type CyclistInSpaceProps = BikeMotion & {
  readonly view: View;
  /** 0 easy to 1 working */
  readonly load: number;
  /** Drawn behind and in front of the rear wheel: a turbo trainer, for example */
  readonly behindRear?: ReactNode;
  readonly beforeRear?: ReactNode;
  /** Strength of the contact shadow, 0 to hide it */
  readonly shade?: number;
};

/** Soft shadow where the bike meets the ground. */
const Shadow: React.FC<{readonly view: View; readonly strength: number}> = ({view, strength}) => (
  <g fill={color.carbon}>
    {[1, 0.82, 0.64, 0.46].map((s) => (
      <path
        key={s}
        opacity={0.2 * strength}
        d={face(view, Array.from({length: 40}, (_, i) => v3(90 + Math.cos((i / 20) * Math.PI) * 930 * s, BIKE.ground, -60 + Math.sin((i / 20) * Math.PI) * 210 * s)))}
      />
    ))}
  </g>
);

/**
 * The EverydayTri rider and bike seen through a camera. Origin is the bottom
 * bracket. Works from any angle, so a shot can orbit, push in or cut close.
 */
export const CyclistInSpace: React.FC<CyclistInSpaceProps> = ({view, load, behindRear, beforeRear, shade = 1, ...bike}) => {
  const pieces = {...bikePieces(view, bike), ...riderPieces(view, bike.crank, load)};
  return (
    <g>
      {shade > 0 ? <Shadow view={view} strength={shade} /> : null}
      {paintOrder(view).map((key) => (
        <Fragment key={key}>
          {key === 'rear' ? behindRear : null}
          {pieces[key]}
          {key === 'rear' ? beforeRear : null}
        </Fragment>
      ))}
    </g>
  );
};
