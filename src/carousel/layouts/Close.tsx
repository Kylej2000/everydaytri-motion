import {AbsoluteFill} from 'remotion';
import {Divider} from '../../brand/Divider';
import {text} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {RunOutdoors} from '../../environments/RunOutdoors';
import {GAITS} from '../../motion/gait';
import {runnerPose} from '../../space/runnerPose';
import {v3, viewFrom} from '../../space/space';
import {At, Head} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

/** Someone setting off down the path, with the words beside them. */
export const Close: React.FC<{readonly slide: SlideOf<'close'>; readonly f: Format}> = ({slide, f}) => {
  const lines = (f.tall && slide.linesTall) || slide.lines;
  const width = f.right - f.left;
  const y = f.tall ? 1190 : 900;
  const view = viewFrom({target: v3(0, -560, 0), azimuth: -70, elevation: 6, distance: f.tall ? 5300 : 5700, focal: 2350, centre: {x: 800, y}});
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{maskImage: `linear-gradient(transparent ${y - 510}px, black ${y - 398}px)`}}>
        <RunOutdoors view={view} metres={212} surface="trail" trees={0.5} pose={runnerPose(GAITS.easyJog, 0.36)} load={0} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(22,30,37,0.55), rgba(22,30,37,0) 62%)', maskImage: `linear-gradient(transparent ${y - 510}px, black ${y - 398}px)`}} />
      <At x={f.left} y={f.head} width={width}>
        <Head lines={lines} size={f.tall ? 112 : 104} width={width} />
        <div style={{marginTop: f.tall ? 46 : 38}}>
          <Divider width={width} delay={-60} />
        </div>
      </At>
      <At x={f.left} y={f.tall ? 900 : 690}>
        <div style={{...text.body, fontWeight: 700, fontSize: f.tall ? 54 : 50, lineHeight: 1.1, color: color.chalk}}>{slide.lead}</div>
        <div style={{display: 'inline-block', marginTop: 40, borderRadius: 100, backgroundColor: color.coral, padding: '20px 44px 25px', boxShadow: '0 0 0 9px rgba(240,102,59,0.2)'}}>
          <span style={{...text.data, letterSpacing: '-0.045em', fontSize: 50, lineHeight: 1, color: color.chalk}}>{slide.url}</span>
        </div>
        {slide.note ? <div style={{...text.body, fontSize: 38, lineHeight: 1.2, color: color.tealLight, marginTop: 48}}>{slide.note}</div> : null}
      </At>
    </AbsoluteFill>
  );
};
