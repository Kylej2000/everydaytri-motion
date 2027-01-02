import {AbsoluteFill} from 'remotion';
import {Divider} from '../../brand/Divider';
import {text} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {OpenRoad} from '../../environments/OpenRoad';
import {CyclistInSpace} from '../../space/CyclistInSpace';
import {v3, viewFrom} from '../../space/space';
import {At, Head, Marked, headSize} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

/** The date as large as the slide allows, over first light on the road. */
export const Announce: React.FC<{readonly slide: SlideOf<'announce'>; readonly f: Format}> = ({slide, f}) => {
  const lines = (f.tall && slide.linesTall) || slide.lines;
  const width = f.right - f.left;
  const view = viewFrom({target: v3(90, -480, 0), azimuth: 24, elevation: 4, distance: 9000, focal: 2350, centre: f.tall ? {x: 790, y: 1530} : {x: 800, y: 1078}});
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{maskImage: `linear-gradient(transparent ${f.tall ? 50 : 46}%, black ${f.tall ? 64 : 62}%)`}}>
        <OpenRoad view={view} metres={131} clear={400} mood={{sun: -27, warmth: 1.35}} />
        <svg width={1080} height={1920} style={{position: 'absolute'}}>
          <CyclistInSpace view={view} crank={62} wheel={20} blur={0} load={0} />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(900px 300px at 50% 102%, rgba(168,82,55,0.75), rgba(150,75,54,0.4) 45%, transparent)'}} />
      <At x={f.left} y={f.head} width={width}>
        <Head lines={lines} size={f.tall ? 126 : 104} width={width} />
        <div style={{margin: `${f.tall ? 44 : 32}px 0 ${f.tall ? 40 : 28}px`}}>
          <Divider width={width} delay={-60} />
        </div>
        <div style={{...text.statement, fontSize: f.tall ? 66 : 58, lineHeight: 1.06, color: color.teal}}>
          {slide.news.map((l) => (
            <div key={l}>
              <Marked>{l}</Marked>
            </div>
          ))}
        </div>
        <div style={{...text.data, fontVariantNumeric: 'normal', fontSize: headSize([slide.date], 190, width - 8), lineHeight: 1, color: color.chalk, marginTop: f.tall ? 30 : 14, marginLeft: '-0.05em', whiteSpace: 'nowrap'}}>{slide.date}</div>
      </At>
      <At x={f.left} y={f.tall ? 1196 : 1040}>
        <div style={{...text.body, fontSize: 42, lineHeight: 1.2, color: color.chalk}}>
          {slide.lead.map((l) => (
            <div key={l}>{l}</div>
          ))}
        </div>
        <div style={{display: 'inline-block', marginTop: 30, borderRadius: 100, backgroundColor: color.coral, padding: '20px 44px 25px', boxShadow: '0 0 0 9px rgba(240,102,59,0.2)'}}>
          <span style={{...text.data, letterSpacing: '-0.045em', fontSize: 50, lineHeight: 1, color: color.chalk}}>{slide.url}</span>
        </div>
      </At>
    </AbsoluteFill>
  );
};
