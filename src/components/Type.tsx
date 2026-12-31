import {useCurrentFrame} from 'remotion';
import {fitHeadline} from '../brand/fit';
import {text} from '../brand/fonts';
import {color, grid, type} from '../brand/tokens';
import {progress} from '../motion/ease';

/** Uppercase headline that rises line by line from behind a mask, and shrinks if a line is too long.
 * Words after a * are coral: '*All of it' or '1. *This part'. */
export const Headline: React.FC<{
  readonly lines: readonly string[];
  readonly size?: number;
  readonly delay?: number;
  readonly stagger?: number;
  readonly width?: number;
}> = ({lines, size = type.title, delay = 0, stagger = 4, width = grid.width}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{...text.display, fontSize: fitHeadline(lines, size, width), lineHeight: 0.98, color: color.chalk}}>
      {lines.map((line, i) => {
        const p = progress(frame, delay + i * stagger, 18);
        const [plain, accent] = line.split('*');
        return (
          <div key={line} style={{overflow: 'hidden', padding: '0.06em 0.12em 0.06em 0.03em', marginLeft: '-0.03em', marginRight: '-0.12em', marginBottom: '-0.12em'}}>
            <div style={{translate: `0 ${(1 - p) * 115}%`, whiteSpace: 'nowrap'}}>
              {plain}
              <span style={{color: color.coral}}>{accent}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Uppercase line under a headline, teal unless told otherwise. */
export const Statement: React.FC<{readonly children: React.ReactNode; readonly delay?: number; readonly size?: number; readonly ink?: string}> = ({children, delay = 0, size = type.statement, ink = color.teal}) => {
  const p = progress(useCurrentFrame(), delay, 18);
  return (
    <div style={{overflow: 'hidden', paddingBottom: '0.08em', marginBottom: '-0.08em'}}>
      <div style={{...text.statement, fontSize: size, lineHeight: 1.1, color: ink, whiteSpace: 'nowrap', translate: `0 ${(1 - p) * 115}%`}}>{children}</div>
    </div>
  );
};

/** Supporting sentence. Wrap words in *stars* to set them in coral. */
export const Copy: React.FC<{
  readonly children: string;
  readonly delay?: number;
  readonly size?: number;
  readonly tone?: 'chalk' | 'mist';
}> = ({children, delay = 0, size = type.body, tone = 'mist'}) => {
  const p = progress(useCurrentFrame(), delay, 18);
  return (
    <div style={{...text.body, fontSize: size, lineHeight: 1.24, color: color[tone], opacity: p, translate: `0 ${(1 - p) * 18}px`, textWrap: 'balance'}}>
      {children.split('*').map((part, i) => (
        <span key={i} style={i % 2 ? {color: color.coral, fontWeight: 700} : undefined}>
          {part}
        </span>
      ))}
    </div>
  );
};

/** First-second hook: headline plus one line that says what the viewer gets. */
export const Hook: React.FC<{readonly lines: readonly string[]; readonly promise: readonly string[]; readonly size?: number}> = ({lines, promise, size = type.hero}) => (
  <div>
    {/* Fully set from the first frame: it doubles as the cover image, and viewers decide in under a second */}
    <Headline lines={lines} size={size} delay={-60} />
    <div style={{height: 34}} />
    {promise.map((line) => (
      <Statement key={line} delay={-60} size={56}>
        {line}
      </Statement>
    ))}
  </div>
);
