import {useCurrentFrame} from 'remotion';
import {text} from '../brand/fonts';
import {color, type} from '../brand/tokens';
import {progress} from '../../../../motion/ease';

/** Headline that rises line by line from behind a mask. Prefix a line with * to set it in teal. */
export const Headline: React.FC<{
  readonly lines: readonly string[];
  readonly size?: number;
  readonly delay?: number;
  readonly stagger?: number;
}> = ({lines, size = type.title, delay = 0, stagger = 4}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{...text.display, fontSize: size, lineHeight: 0.98, color: color.chalk}}>
      {lines.map((line, i) => {
        const p = progress(frame, delay + i * stagger, 18);
        const accent = line.startsWith('*');
        return (
          <div key={line} style={{overflow: 'hidden', padding: '0.06em 0.08em 0.16em 0', marginBottom: '-0.2em'}}>
            <div style={{translate: `0 ${(1 - p) * 115}%`, color: accent ? color.tealLight : undefined, whiteSpace: 'nowrap'}}>
              {accent ? line.slice(1) : line}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Supporting sentence. */
export const Copy: React.FC<{
  readonly children: React.ReactNode;
  readonly delay?: number;
  readonly size?: number;
  readonly tone?: 'chalk' | 'mist';
}> = ({children, delay = 0, size = type.body, tone = 'mist'}) => {
  const p = progress(useCurrentFrame(), delay, 18);
  return (
    <div style={{...text.body, fontSize: size, lineHeight: 1.22, color: color[tone], opacity: p, translate: `0 ${(1 - p) * 18}px`, textWrap: 'balance'}}>
      {children}
    </div>
  );
};

/** First-second hook: a very large headline plus one line that says what the viewer will learn. */
export const Hook: React.FC<{readonly lines: readonly string[]; readonly promise: string; readonly size?: number}> = ({lines, promise, size = 142}) => (
  <div>
    {/* Fully set from the first frame: it doubles as the cover image, and viewers decide in under a second */}
    <Headline lines={lines} size={size} delay={-60} />
    <div style={{height: 30}} />
    <Copy delay={-60} size={50} tone="chalk">
      {promise}
    </Copy>
  </div>
);
