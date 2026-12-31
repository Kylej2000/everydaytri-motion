import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {Word} from '../../../../audio/manifest';
import {text} from '../brand/fonts';
import {color, safe} from '../brand/tokens';

/** Groups words into short lines that a viewer can read at a glance. */
export const toLines = (words: readonly Word[], maxChars = 24): Word[][] => {
  const lines: Word[][] = [];
  for (const word of words) {
    const line = lines[lines.length - 1];
    const length = line ? line.reduce((n, w) => n + w.text.length + 1, 0) : 0;
    const ended = line && /[.!?]$/.test(line[line.length - 1]!.text);
    if (!line || ended || length + word.text.length > maxChars) lines.push([word]);
    else line.push(word);
  }
  return lines;
};

/** Word-timed subtitles. Times are seconds from the start of the video. */
export const Subtitles: React.FC<{readonly words: readonly Word[]; readonly bottom?: number}> = ({words, bottom = safe.bottom + 20}) => {
  const {fps} = useVideoConfig();
  const now = useCurrentFrame() / fps;
  const lines = toLines(words);
  const line = lines.find((l, i) => {
    const end = l[l.length - 1]!.end;
    const next = lines[i + 1]?.[0]!.start ?? Infinity;
    return now >= l[0]!.start && now < Math.min(next, end + 0.6);
  });
  if (!line) return null;
  return (
    <div style={{position: 'absolute', left: safe.left, right: safe.right, bottom, display: 'flex', justifyContent: 'center'}}>
      <div style={{...text.body, fontWeight: 700, fontSize: 56, lineHeight: 1.15, padding: '14px 28px 18px', backgroundColor: color.ink, textAlign: 'center'}}>
        {line.map((w, i) => (
          <span key={`${w.text}-${w.start}`} style={{color: now >= w.start ? color.chalk : color.slate}}>
            {i > 0 ? ' ' : ''}
            {w.text}
          </span>
        ))}
      </div>
    </div>
  );
};
