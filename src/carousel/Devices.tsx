import {Img, staticFile} from 'remotion';
import {color} from '../brand/tokens';

const SHADOW = '0 60px 90px rgba(10,15,19,0.55), 0 18px 30px rgba(10,15,19,0.4)';
type Screen = {readonly picture: string; readonly top: number};

/** The real picture, full width, scrolled to `top` pixels of the original. Never drawn on. */
const Picture: React.FC<{readonly screen: Screen; readonly width: number; readonly of: number}> = ({screen, width, of}) => (
  <Img src={staticFile(`product/${screen.picture}.webp`)} style={{display: 'block', width, height: 'auto', marginTop: (-screen.top * width) / of}} />
);

/** A plain, unbranded laptop, seen from the front. `width` is the lid. */
export const Laptop: React.FC<{readonly screen: Screen; readonly width: number; /** Width of the picture file */ readonly of: number}> = ({screen, width, of}) => {
  const bezel = Math.round(width * 0.018);
  const inner = width - bezel * 2;
  const base = width * 1.16;
  return (
    <div style={{width: base, filter: 'drop-shadow(0 40px 50px rgba(10,15,19,0.5))'}}>
      <div style={{width, marginLeft: (base - width) / 2, boxSizing: 'border-box', padding: bezel, borderRadius: `${width * 0.026}px ${width * 0.026}px 0 0`, background: color.carbon, boxShadow: `inset 0 0 0 2px ${color.carbonLight}`}}>
        <div style={{width: inner, height: inner * 0.6875, overflow: 'hidden', borderRadius: 6}}>
          <Picture screen={screen} width={inner} of={of} />
        </div>
      </div>
      <div style={{height: width * 0.03, borderRadius: `4px 4px ${width * 0.03}px ${width * 0.03}px`, background: `linear-gradient(${color.frameLight}, ${color.frame} 30%, ${color.panel})`, position: 'relative'}}>
        <div style={{position: 'absolute', left: '43%', width: '14%', height: '34%', borderRadius: '0 0 12px 12px', background: color.frame}} />
      </div>
    </div>
  );
};

/** A plain, unbranded phone. */
export const Phone: React.FC<{readonly screen: Screen; readonly width: number; readonly of: number}> = ({screen, width, of}) => {
  const bezel = Math.round(width * 0.036);
  const inner = width - bezel * 2;
  return (
    <div style={{width, boxSizing: 'border-box', padding: bezel, borderRadius: width * 0.15, background: color.carbon, boxShadow: `inset 0 0 0 3px ${color.carbonLight}, ${SHADOW}`}}>
      <div style={{width: inner, height: inner * 2.05, overflow: 'hidden', borderRadius: width * 0.118, backgroundColor: color.chalk}}>
        <Picture screen={screen} width={inner} of={of} />
      </div>
    </div>
  );
};
