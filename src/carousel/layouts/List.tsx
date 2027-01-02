import {AbsoluteFill} from 'remotion';
import {text} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {At, Head} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

const INK = [color.teal, color.coral, color.chalk] as const;

/** A large headline and ruled lines, nothing else. */
export const List: React.FC<{readonly slide: SlideOf<'list'>; readonly f: Format}> = ({slide, f}) => {
  const lines = (f.tall && slide.linesTall) || slide.lines;
  const width = f.right - f.left;
  const top = f.head + lines.length * (f.tall ? 122 : 116) + (f.tall ? 80 : 74);
  return (
    <AbsoluteFill>
      <At x={f.left} y={f.head} width={width}>
        <Head lines={lines} size={f.tall ? 126 : 120} width={width} />
      </At>
      <div style={{position: 'absolute', left: f.left, width: f.rail - f.left, top, height: f.bottom - top, display: 'flex', flexDirection: 'column'}}>
        {slide.items.map((item, i) => (
          <div key={item} style={{flex: 1, display: 'flex', alignItems: 'center', gap: 32, borderTop: `3px solid ${color.line}`}}>
            <span style={{width: 13, height: 58, borderRadius: 13, flexShrink: 0, backgroundColor: INK[i % 3]}} />
            <span style={{...text.body, fontWeight: 700, fontSize: 45, lineHeight: 1.1, color: color.chalk}}>{item}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
