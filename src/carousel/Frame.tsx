import {AbsoluteFill} from 'remotion';
import {headlineEm} from '../brand/fit';
import {text} from '../brand/fonts';
import {Wordmark} from '../brand/Logo';
import {color} from '../brand/tokens';
import type {Format} from './format';

const two = (n: number) => String(n).padStart(2, '0');

/** Wordmark on the left, slide number on the right, the same on every slide. */
export const Top: React.FC<{readonly f: Format; readonly index: number; readonly of: number}> = ({f, index, of}) => (
  <div style={{position: 'absolute', left: f.left, width: f.right - f.left, top: f.top, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
    <Wordmark size={40} />
    <span style={{...text.data, letterSpacing: '0.04em', fontSize: 30, lineHeight: 1, color: color.chalk}}>
      {two(index + 1)}
      <span style={{color: color.mist}}>/{two(of)}</span>
    </span>
  </div>
);

/** A quiet hint that there is more. */
export const Foot: React.FC<{readonly f: Format}> = ({f}) => (
  <div style={{position: 'absolute', right: f.width - f.rail, top: f.foot, display: 'flex', alignItems: 'center', gap: 18, color: color.chalk}}>
    <span style={{...text.label, fontSize: 24, lineHeight: 1}}>Swipe</span>
    <svg width={62} height={24} fill="none" stroke={color.coral} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12H58M48 3L58 12L48 21" />
    </svg>
  </div>
);

const em = (line: string) => headlineEm(line.replaceAll('’', "'"));

/** The size at which a headline fits. */
export const headSize = (lines: readonly string[], size: number, width: number) => Math.min(size, Math.floor(width / Math.max(...lines.map(em))));

/** Words after a * in coral */
export const Marked: React.FC<{readonly children: string}> = ({children}) => {
  const [plain, accent] = children.split('*');
  return (
    <>
      {plain}
      {accent ? <span style={{color: color.coral}}>{accent}</span> : null}
    </>
  );
};

/** A headline, set as a block. With `fill`, every line is as wide as the block, like a poster. */
export const Head: React.FC<{readonly lines: readonly string[]; readonly size: number; readonly width: number; readonly fill?: boolean; readonly ink?: string}> = ({lines, size, width, fill = false, ink = color.chalk}) => {
  const shared = headSize(lines, size, width);
  return (
    <div style={{color: ink}}>
      {lines.map((l) => (
        <div key={l} style={{...text.display, fontSize: fill ? headSize([l], size, width) : shared, lineHeight: 0.98, whiteSpace: 'nowrap', marginLeft: '-0.03em'}}>
          <Marked>{l}</Marked>
        </div>
      ))}
    </div>
  );
};

/** Somewhere on the slide, in pixels */
export const At: React.FC<{readonly x: number; readonly y: number; readonly width?: number; readonly children: React.ReactNode}> = ({x, y, width, children}) => (
  <div style={{position: 'absolute', left: x, top: y, width}}>{children}</div>
);

/** Darkens the foot of a picture so the swipe hint can be read over it */
export const FootShade: React.FC<{readonly f: Format; readonly from: number}> = ({f, from}) => (
  <AbsoluteFill style={{top: from, height: f.height - from, background: 'linear-gradient(rgba(22,30,37,0), rgba(22,30,37,0.78) 62%, rgba(22,30,37,0.9))'}} />
);
