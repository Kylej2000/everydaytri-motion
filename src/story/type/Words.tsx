import {useCurrentFrame, useVideoConfig} from 'remotion';
import {text} from '../../brand/fonts';
import {fitHeadline} from '../../brand/fit';
import {color, grid, safe, video} from '../../brand/tokens';
import {ease} from '../form/v';

/** Width words may use: inside the margins, and clear of the buttons on the right */
const WIDTH = video.width - grid.left - safe.right;
export const fitStory = (lines: readonly string[], size: number) => fitHeadline(lines.map((l) => l.replace('’', "'")), size, WIDTH);

/** One or more lines that arrive like breath on glass: each fades up softly, holds, and goes. Words after `*` are coral. */
export const Words: React.FC<{
  readonly lines: readonly string[];
  /** Seconds each line arrives, or one time for all */
  readonly from: number | readonly number[];
  readonly to: number;
  readonly size?: number;
  readonly top?: number;
  /** Softens the picture behind the words, 0-1 */
  readonly rest?: number;
  /** 1 is unhurried. 2 arrives twice as fast, for an opening line. */
  readonly pace?: number;
}> = ({lines, from, to, size = 84, top = 256, rest = 0.3, pace = 1}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const at = (i: number) => (typeof from === 'number' ? from + (i * 0.38) / pace : (from[i] ?? 0));
  if (t < at(0) || t > to) return null;
  const px = fitStory(lines, size);
  const leave = 1 - ease(t, to - 0.45, to);
  return (
    <div style={{position: 'absolute', left: grid.left, top, opacity: leave, filter: `drop-shadow(0 2px 22px rgba(22, 30, 37, ${rest}))`}}>
      {lines.map((line, i) => {
        const k = ease(t, at(i), at(i) + 0.9 / pace);
        const [plain, accent] = line.split('*') as [string, string | undefined];
        return (
          <div key={line} style={{...text.display, fontSize: px, lineHeight: 1.07, color: color.chalk, whiteSpace: 'pre', opacity: k, translate: `0 ${(1 - k) * 16}px`}}>
            {plain}
            {accent ? <span style={{color: color.coral}}>{accent}</span> : null}
          </div>
        );
      })}
    </div>
  );
};
