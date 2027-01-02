import {useCurrentFrame, useVideoConfig} from 'remotion';
import {fitHeadline} from '../brand/fit';
import {text} from '../brand/fonts';
import {color, grid, type} from '../brand/tokens';
import {ease} from '../story/form/v';

export type StoryTitleTimes = {readonly lines: readonly string[]; /** When each line arrives, in seconds of the film */ readonly at: readonly number[]; readonly to: number; readonly label?: string | undefined; readonly size?: number | undefined};

/** Words over a painted picture: they arrive softly, hold, and go. Words after `*` are coral. */
export const StoryTitle: React.FC<StoryTitleTimes> = ({lines, at, to, label, size = 108}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const first = at[0]!;
  if (t < first || t >= to) return null;
  const out = ease(t, to - 0.2, to);
  const on = (i: number) => ease(t, at[Math.min(i, at.length - 1)]! + (at.length > 1 ? 0 : i * 0.09), at[Math.min(i, at.length - 1)]! + (at.length > 1 ? 0 : i * 0.09) + 0.42);
  return (
    <div style={{position: 'absolute', left: grid.left, top: grid.headlineTop, width: grid.width, opacity: 1 - out, filter: 'drop-shadow(0 2px 5px rgba(18, 26, 32, 0.34)) drop-shadow(0 4px 34px rgba(18, 26, 32, 0.5))'}}>
      {label ? (
        <div style={{display: 'flex', alignItems: 'center', gap: 20, height: 46, marginBottom: 14, opacity: on(0)}}>
          <div style={{width: 74, height: 10, borderRadius: 10, backgroundColor: color.coral}} />
          <span style={{...text.label, fontSize: type.label, lineHeight: 1, color: color.chalk}}>{label}</span>
        </div>
      ) : null}
      {lines.map((line, i) => {
        const [plain, accent] = line.split('*') as [string, string | undefined];
        return (
          <div key={line} style={{...text.display, fontSize: fitHeadline(lines.map((l) => l.replace('*', '')), size, grid.width), lineHeight: 1.04, color: color.chalk, whiteSpace: 'pre', marginTop: lines.length === 4 && i === 2 ? 20 : 0, opacity: on(i), translate: `0 ${(1 - on(i)) * 26}px`}}>
            {plain}
            {accent ? <span style={{color: color.coral}}>{accent}</span> : null}
          </div>
        );
      })}
    </div>
  );
};

/** The quiet line that says Jessica is made up. It stays long enough to read. */
export const Fictional: React.FC<{readonly children: string; readonly from: number; readonly to: number}> = ({children, from, to}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  if (t < from || t > to) return null;
  return <div style={{position: 'absolute', left: grid.left, top: grid.headlineTop - 58, ...text.body, fontSize: 34, color: color.chalk, opacity: 0.95 * ease(t, from, from + 0.4) * (1 - ease(t, to - 0.3, to)), filter: 'drop-shadow(0 1px 4px rgba(18, 26, 32, 0.75))'}}>{children}</div>;
};
