import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Divider} from '../../brand/Divider';
import {fitHeadline} from '../../brand/fit';
import {text} from '../../brand/fonts';
import {Wordmark} from '../../brand/Logo';
import {UrlButton} from '../../brand/Pills';
import {color, grid, type} from '../../brand/tokens';
import {progress} from '../../motion/ease';

export type TitleTimes = {readonly lines: readonly string[]; /** When each line rises, in seconds of the film */ readonly at: readonly number[]; readonly to: number; readonly label?: string | undefined; readonly size?: number | undefined};
const LEAVE = 5;

/** Big words in the brand's headline style. Each line rises on its own cue, and the whole title leaves quickly. Words after `*` are coral. */
export const Title: React.FC<TitleTimes> = ({lines, at, to, label, size = 118}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const first = Math.round(at[0]! * fps);
  const end = Math.round(to * fps);
  if (frame < first || frame >= end) return null;
  const out = progress(frame, end - LEAVE, LEAVE, (v) => v);
  return (
    <AbsoluteFill style={{opacity: 1 - out, translate: `0 ${-18 * out}px`}}>
      <div style={{position: 'absolute', left: grid.left, top: grid.headlineTop, width: grid.width}}>
        {label ? (
          <div style={{display: 'flex', alignItems: 'center', gap: 20, height: 46, marginBottom: 10, opacity: progress(frame, first, 10)}}>
            <div style={{width: 74 * progress(frame, first, 16), height: 10, borderRadius: 10, backgroundColor: color.coral}} />
            <span style={{...text.label, fontSize: type.label, lineHeight: 1, color: color.chalk}}>{label}</span>
          </div>
        ) : null}
        <div style={{...text.display, fontSize: fitHeadline(lines, size, grid.width), lineHeight: 0.98, color: color.chalk}}>
          {lines.map((line, i) => {
            const p = progress(frame, Math.round(at[Math.min(i, at.length - 1)]! * fps) + (at.length > 1 ? 0 : i * 3), 15);
            const [plain, accent] = line.split('*');
            return (
              <div key={line} style={{overflow: 'hidden', padding: '0.06em 0.12em 0.06em 0.03em', marginLeft: '-0.03em', marginRight: '-0.12em', marginBottom: '-0.12em'}}>
                <div style={{translate: `0 ${(1 - p) * 115}%`, whiteSpace: 'nowrap', opacity: p > 0 ? 1 : 0}}>
                  {plain}
                  <span style={{color: color.coral}}>{accent}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The wordmark above every scene with the product in it. It arrives large, then settles into its usual place and size. */
export const PromoMark: React.FC<{readonly from: number; readonly settle: number; readonly to: number}> = ({from, settle, to}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  if (t < from || t >= to) return null;
  const on = progress(frame, from * fps, 14);
  const small = progress(frame, settle * fps, 16);
  return (
    <div style={{position: 'absolute', top: grid.logoTop - 18 * (1 - small), left: grid.left, overflow: 'hidden', padding: '4px 8px 14px 2px', margin: '-4px 0 0 -2px'}}>
      <div style={{display: 'flex', translate: `0 ${(1 - on) * 130}%`}}>
        <Wordmark size={37 + 30 * (1 - small)} />
      </div>
    </div>
  );
};

/** The closing card: wordmark, divider, one promise, one thing to do */
export const PromoEnd: React.FC<{readonly lines: readonly string[]; readonly action: string; readonly url: string; readonly note: string; readonly from: number; readonly line: number}> = ({lines, action, url, note, from, line}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const f = (s: number) => Math.round(s * fps);
  if (frame < f(from)) return null;
  const logo = progress(frame, f(from) + 2, 18);
  const rise = (at: number) => ({opacity: progress(frame, at, 14), translate: `0 ${(1 - progress(frame, at, 16)) * 26}px`});
  const button = f(line) + 20;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: grid.left - 8, top: 330, opacity: Math.min(1, logo * 1.4), translate: `0 ${(1 - logo) * 40}px`}}>
        <Wordmark size={153} />
      </div>
      <div style={{position: 'absolute', left: grid.left, top: 532}}>
        <Divider delay={f(from) + 7} />
      </div>
      <Lines lines={lines} at={f(line) - 4} top={606} />
      <div style={{position: 'absolute', left: grid.left, top: 872}}>
        <div style={{...text.statement, fontSize: 48, lineHeight: 1.1, color: color.teal, whiteSpace: 'nowrap', ...rise(button - 6)}}>{action}</div>
        <div style={{marginTop: 52, ...rise(button)}}>
          <UrlButton url={url} />
        </div>
        {note ? <div style={{...text.body, marginTop: 48, fontSize: 36, color: color.mist, ...rise(button + 6)}}>{note}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

const Lines: React.FC<{readonly lines: readonly string[]; readonly at: number; readonly top: number}> = ({lines, at, top}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: grid.left, top, ...text.display, fontSize: fitHeadline(lines, 108, grid.width), lineHeight: 0.98, color: color.chalk}}>
      {lines.map((l, i) => (
        <div key={l} style={{overflow: 'hidden', padding: '0.06em 0.12em 0.06em 0.03em', marginLeft: '-0.03em', marginBottom: '-0.12em'}}>
          <div style={{translate: `0 ${(1 - progress(frame, at + i * 5, 18)) * 115}%`, whiteSpace: 'nowrap'}}>{l}</div>
        </div>
      ))}
    </div>
  );
};
