import {AbsoluteFill} from 'remotion';
import {text} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {Laptop, Phone} from '../Devices';
import {At, Head} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

/** Pictures of the website are taken 1600 px wide for a laptop and 1179 px for a phone */
const WIDE = 1600;
const NARROW = 1179;
const DOT = [color.teal, color.coral, color.chalk] as const;

/** The laptop with the phone in front. Short shape: devices, then points. Tall: points, then larger devices, clear of TikTok's caption. */
export const Product: React.FC<{readonly slide: SlideOf<'product'>; readonly f: Format}> = ({slide, f}) => {
  const lines = (f.tall && slide.linesTall) || slide.lines;
  const width = f.right - f.left;
  return (
    <AbsoluteFill>
      <At x={f.tall ? -40 : -38} y={f.tall ? 842 : 436}>
        <Laptop screen={slide.laptop} width={f.tall ? 800 : 762} of={WIDE} />
      </At>
      <At x={f.tall ? 684 : 722} y={f.tall ? 810 : 420}>
        <Phone screen={slide.phone} width={f.tall ? 308 : 286} of={NARROW} />
      </At>
      <At x={f.left} y={f.head} width={width}>
        <Head lines={lines} size={150} width={width} fill />
      </At>
      <At x={f.left} y={f.tall ? 578 : 1026} width={width}>
        {slide.points.map((p, i) => (
          <div key={p} style={{display: 'flex', alignItems: 'center', gap: 22, height: 66}}>
            <span style={{width: 34, height: 10, borderRadius: 10, backgroundColor: DOT[i]}} />
            <span style={{...text.body, fontSize: 40, lineHeight: 1, color: color.chalk}}>{p}</span>
          </div>
        ))}
      </At>
    </AbsoluteFill>
  );
};
