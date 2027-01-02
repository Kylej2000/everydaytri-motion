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
import {At, Head} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

type Sport = SlideOf<'strips'>['sports'][number];
const X = 690;

/** Each sport close up, drawn so that the part worth seeing is at x 690 and `y`. */
const SCENE: Record<Sport, {readonly ink: string; readonly word: string; readonly draw: (y: number) => React.ReactNode}> = {
  swim: {
    ink: color.teal,
    word: 'Swim',
    draw: (y) => (
      <SwimInPool view={viewFrom({target: v3(130, 0, 0), azimuth: 0, elevation: 52, distance: 6400, focal: 2350, centre: {x: X, y}})} at={11000} pose={crawl(0.1)} stroke={null} seconds={2} load={0} warmth={0} />
    ),
  },
  bike: {
    ink: color.coral,
    word: 'Bike',
    draw: (y) => {
      const view = viewFrom({target: v3(180, -1050, 0), azimuth: 24, elevation: 3, distance: 9200, focal: 2350, centre: {x: X, y}});
      return (
        <AbsoluteFill style={{backgroundColor: color.base}}>
          <OpenRoad view={view} metres={131} mood={{sun: -20, warmth: 1}} clear={400} />
          <svg width={1080} height={1920} style={{position: 'absolute'}}>
            <CyclistInSpace view={view} crank={62} wheel={20} blur={0} load={0} />
          </svg>
        </AbsoluteFill>
      );
    },
  },
  run: {
    ink: color.chalk,
    word: 'Run',
    draw: (y) => (
      <RunOutdoors view={viewFrom({target: v3(0, -1180, 0), azimuth: 42, elevation: 2, distance: 8200, focal: 2350, centre: {x: X, y}})} metres={212} surface="trail" trees={0} fence={false} pose={runnerPose(GAITS.easyJog, 0.36)} load={0} />
    ),
  },
};

/** The answer first, then a wide strip for each sport, running off the right edge. */
export const Strips: React.FC<{readonly slide: SlideOf<'strips'>; readonly f: Format}> = ({slide, f}) => {
  const lines = (f.tall && slide.linesTall) || slide.lines;
  const width = f.right - f.left;
  const top = f.tall ? 836 : 640;
  const gap = 16;
  const h = (f.bottom - top - gap * (slide.sports.length - 1)) / slide.sports.length;
  return (
    <AbsoluteFill>
      <At x={f.left} y={f.head} width={width}>
        <Head lines={lines} size={f.tall ? 136 : 126} width={width} />
        <div style={{...text.body, fontSize: f.tall ? 47 : 44, lineHeight: 1.24, color: color.chalk, marginTop: f.tall ? 36 : 24, textWrap: 'balance'}}>{slide.lead}</div>
      </At>
      {slide.sports.map((sport, i) => {
        const {ink, word, draw} = SCENE[sport];
        return (
          <div key={sport} style={{position: 'absolute', left: f.left, right: 0, top: top + i * (h + gap), height: h, overflow: 'hidden'}}>
            <div style={{position: 'absolute', left: -f.left, top: 0, width: 1080, height: 1920}}>{draw(h / 2)}</div>
            <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(22,30,37,0.82), rgba(22,30,37,0.35) 30%, rgba(22,30,37,0) 48%)'}} />
            <div style={{position: 'absolute', left: 0, top: 0, width: 13, height: h, backgroundColor: ink}} />
            <div style={{...text.label, position: 'absolute', left: 48, top: h / 2 - 17, fontSize: 34, lineHeight: 1, color: color.chalk}}>{word}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
