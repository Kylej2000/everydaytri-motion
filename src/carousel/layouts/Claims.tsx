import {AbsoluteFill} from 'remotion';
import {text} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {At, Head, headSize} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

/** Type and nothing else: each claim is set as large as it goes, and the last stands on coral. */
export const Claims: React.FC<{readonly slide: SlideOf<'claims'>; readonly f: Format}> = ({slide, f}) => {
  const width = f.right - f.left;
  const last = slide.claims.length - 1;
  const size = Math.min(...slide.claims.map((c) => headSize(c, f.tall ? 124 : 112, width)));
  const pad = f.tall ? 50 : 44;
  return (
    <AbsoluteFill>
      <At x={0} y={f.tall ? 360 : 168} width={f.width}>
        {slide.claims.map((c, i) => (
          <div
            key={i}
            style={{
              padding: `${pad}px ${f.width - f.right}px ${pad + 4}px ${f.left}px`,
              ...(i === last ? {background: color.coral} : {borderBottom: i < last - 1 ? `3px solid ${color.line}` : undefined}),
            }}
          >
            <Head lines={i === last ? c.map((l) => l.replace('*', '')) : c} size={size} width={width} />
          </div>
        ))}
        <div style={{...text.body, fontSize: f.tall ? 48 : 44, lineHeight: 1.2, color: color.chalk, margin: `${f.tall ? 48 : 38}px ${f.width - f.rail}px 0 ${f.left}px`, textWrap: 'balance'}}>{slide.lead}</div>
      </At>
    </AbsoluteFill>
  );
};
