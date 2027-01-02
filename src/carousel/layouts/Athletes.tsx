import {AbsoluteFill} from 'remotion';
import {text} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {OpenRoad} from '../../environments/OpenRoad';
import {RunOutdoors} from '../../environments/RunOutdoors';
import {SwimInPool} from '../../environments/SwimInPool';
import {GAITS} from '../../motion/gait';
import {CyclistInSpace} from '../../space/CyclistInSpace';
import {runnerPose} from '../../space/runnerPose';
import {v3, viewFrom} from '../../space/space';
import {crawl} from '../../space/swimmerPose';
import {At, FootShade, Head} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

const BAR = [color.teal, color.coral, color.chalk] as const;
type Sport = 'swim' | 'bike' | 'run';

/** The athletes of the workout series, each in their own place. Drawn on the videos' 1080 x 1920 stage around x 540 and `y`. */
const SCENE: Record<Sport, (y: number) => React.ReactNode> = {
  swim: (y) => {
    const view = viewFrom({target: v3(160, 60, 0), azimuth: -90, elevation: 80, distance: 6000, focal: 2350, centre: {x: 540, y}});
        return <SwimInPool view={view} at={11000} pose={crawl(0.1)} stroke={null} seconds={2} load={0} warmth={0.5} />;
  },
  bike: (y) => {
    const view = viewFrom({target: v3(120, -500, 0), azimuth: 66, elevation: 5, distance: 5200, focal: 2350, centre: {x: 540, y}});
    return (
      <AbsoluteFill style={{backgroundColor: color.base}}>
        <OpenRoad view={view} metres={120} mood={{sun: -62, warmth: 1}} />
        <svg width={1080} height={1920} style={{position: 'absolute'}}>
          <CyclistInSpace view={view} crank={62} wheel={20} blur={0} load={0} />
        </svg>
      </AbsoluteFill>
    );
  },
  run: (y) => {
    const view = viewFrom({target: v3(0, -600, 0), azimuth: 50, elevation: 1, distance: 4700, focal: 2350, centre: {x: 540, y}});
    return <RunOutdoors view={view} metres={212} surface="trail" trees={0.6} fence={false} pose={runnerPose(GAITS.easyJog, 0.36)} load={0} />;
  },
};
const ZOOM: Record<Sport, number> = {swim: 0.82, bike: 0.66, run: 0.72};

/** A tall window on one athlete. `aim` is how far down it the middle of the athlete sits. */
const Window: React.FC<{readonly sport: Sport; readonly width: number; readonly height: number; readonly aim: number; readonly zoom: number}> = ({sport, width, height, aim, zoom}) => {
  const s = ZOOM[sport] * zoom;
  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden'}}>
      <div style={{position: 'absolute', width: 1080, height: 1920, left: width / 2 - 540 * s, top: 0, scale: String(s), transformOrigin: '0 0'}}>{SCENE[sport]((height * aim) / s)}</div>
    </div>
  );
};

/** Three sports hang from the three bars of the divider. */
export const Athletes: React.FC<{readonly slide: SlideOf<'athletes'>; readonly f: Format}> = ({slide, f}) => {
  const lines = (f.tall && slide.linesTall) || slide.lines;
  const width = f.right - f.left;
  const top = f.tall ? 820 : 600;
  const edge = 36;
  const gap = 13;
  const w = (f.width - edge * 2 - gap * 2) / 3;
  return (
    <AbsoluteFill>
      <At x={f.left} y={f.head} width={width}>
        <Head lines={lines} size={f.tall ? 118 : 108} width={width} />
        <div style={{...text.body, fontSize: f.tall ? 50 : 46, lineHeight: 1.1, color: color.chalk, marginTop: f.tall ? 34 : 28}}>{slide.lead}</div>
      </At>
      <div style={{position: 'absolute', left: edge, top, display: 'flex', gap}}>
        {slide.sports.map((sport, i) => (
          <div key={i} style={{width: w}}>
            <div style={{height: 13, borderRadius: 13, backgroundColor: BAR[i]}} />
            <div style={{marginTop: 10}}>
              <Window sport={sport} width={w} height={f.height - top - 23} aim={f.tall ? 0.275 : 0.415} zoom={f.tall ? 0.86 : 0.87} />
            </div>
          </div>
        ))}
      </div>
      <FootShade f={f} from={f.tall ? 1330 : 1140} />
    </AbsoluteFill>
  );
};
