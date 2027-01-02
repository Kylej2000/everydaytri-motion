import {AbsoluteFill} from 'remotion';
import {text} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {SwimInPool} from '../../environments/SwimInPool';
import {v3, viewFrom} from '../../space/space';
import {crawl} from '../../space/swimmerPose';
import {At, FootShade, Head} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

/** Slow enough that the rings from the last hand entry have faded */
const STROKE = {phase: 4.2, rate: 0.15, speed: 950, seconds: 8.91} as const;

/** Huge words, and a swimmer gliding by below, seen from above. */
export const Hello: React.FC<{readonly slide: SlideOf<'hello'>; readonly f: Format}> = ({slide, f}) => {
  const lines = (f.tall && slide.linesTall) || slide.lines;
  const width = f.right - f.left;
  const y = f.tall ? 1250 : 1040;
  const view = viewFrom({target: v3(200, 60, 0), azimuth: 0, elevation: 74, distance: 6000, focal: 2260, centre: {x: 540, y}});
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{maskImage: `linear-gradient(transparent ${y - 330}px, black ${y - 130}px)`}}>
        <SwimInPool view={view} at={11000} pose={crawl(STROKE.phase)} stroke={STROKE} seconds={STROKE.seconds} load={0} warmth={0.9} />
      </AbsoluteFill>
      <FootShade f={f} from={f.foot - 90} />
      <At x={f.left} y={f.head} width={width}>
        <Head lines={lines} size={f.tall ? 272 : 252} width={width} />
        <div style={{...text.body, fontSize: 46, lineHeight: 1.1, color: color.chalk, marginTop: f.tall ? 52 : 40, whiteSpace: 'nowrap'}}>{slide.lead}</div>
        {slide.note ? <div style={{...text.body, fontSize: f.tall ? 40 : 38, lineHeight: 1.1, color: color.tealLight, marginTop: 20}}>{slide.note}</div> : null}
      </At>
    </AbsoluteFill>
  );
};
