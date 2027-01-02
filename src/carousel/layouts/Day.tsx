import {AbsoluteFill} from 'remotion';
import {Divider} from '../../brand/Divider';
import {text} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {OpenRoad} from '../../environments/OpenRoad';
import {CyclistInSpace} from '../../space/CyclistInSpace';
import {v3, viewFrom} from '../../space/space';
import {At, Head, headSize} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

/** First light over the hills, one small rider, and the date. */
export const Day: React.FC<{readonly slide: SlideOf<'day'>; readonly f: Format}> = ({slide, f}) => {
  const lines = (f.tall && slide.linesTall) || slide.lines;
  const width = f.right - f.left;
  const y = f.tall ? 1330 : 1080;
  const view = viewFrom({target: v3(0, -480, 0), azimuth: -14, elevation: 3, distance: 15500, focal: 2350, centre: {x: 300, y}});
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{maskImage: `linear-gradient(transparent ${y - 420}px, black ${y - 200}px)`}}>
        <OpenRoad view={view} metres={157.5} mood={{sun: 18, warmth: 1.6}} clear={400} />
        <svg width={1080} height={1920} style={{position: 'absolute'}}>
          <CyclistInSpace view={view} crank={62} wheel={20} blur={0} load={0} />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(900px 300px at 50% 102%, rgba(168,82,55,0.6), rgba(150,75,54,0.3) 45%, transparent)'}} />
      <At x={f.left} y={f.head} width={width}>
        <Head lines={lines} size={f.tall ? 158 : 150} width={width} />
        <div style={{...text.body, fontSize: f.tall ? 48 : 44, lineHeight: 1.2, color: color.chalk, margin: `${f.tall ? 40 : 30}px 0 ${f.tall ? 60 : 40}px`, textWrap: 'balance'}}>{slide.lead}</div>
        <Divider width={width} delay={-60} />
        <div style={{...text.data, fontVariantNumeric: 'normal', fontSize: headSize([slide.date], 150, width), lineHeight: 1, color: color.chalk, marginTop: f.tall ? 40 : 26, marginLeft: '-0.05em'}}>{slide.date}</div>
      </At>
    </AbsoluteFill>
  );
};
