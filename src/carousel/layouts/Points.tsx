import {AbsoluteFill} from 'remotion';
import {text} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {At, Head} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

/** Numbered points, shared out evenly down the slide. */
export const Points: React.FC<{readonly slide: SlideOf<'points'>; readonly f: Format}> = ({slide, f}) => {
  const lines = (f.tall && slide.linesTall) || slide.lines;
  const width = f.right - f.left;
  const top = f.head + lines.length * (f.tall ? 112 : 100) + 50;
  return (
    <AbsoluteFill>
      <At x={f.left} y={f.head} width={width}>
        <Head lines={lines} size={f.tall ? 112 : 104} width={width} />
      </At>
      <div style={{position: 'absolute', left: f.left, width: f.rail - f.left, top, height: f.bottom - top, display: 'flex', flexDirection: 'column'}}>
        {slide.points.map((p, i) => (
          <div key={p.title} style={{flex: 1, display: 'flex', alignItems: 'center', gap: 44, borderTop: `3px solid ${color.line}`}}>
            <span style={{...text.data, fontSize: 96, lineHeight: 1, width: 84, flexShrink: 0, color: i % 2 ? color.coral : color.teal}}>{i + 1}</span>
            <div>
              <div style={{...text.body, fontWeight: 800, fontSize: 48, lineHeight: 1.1, color: color.chalk}}>{p.title}</div>
              <div style={{...text.body, fontSize: 36, lineHeight: 1.25, color: color.mist, marginTop: 8}}>{p.text}</div>
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
