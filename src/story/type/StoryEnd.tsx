import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Divider} from '../../brand/Divider';
import {Wordmark} from '../../brand/Logo';
import {text} from '../../brand/fonts';
import {color, grid} from '../../brand/tokens';
import {ease} from '../form/v';
import {fitStory} from './Words';

/** The quiet ending: the wordmark over the last of the sky, one line, and the address. Times in seconds. */
export const StoryEnd: React.FC<{readonly lines: readonly string[]; readonly url: string; readonly mark: number; readonly line: number}> = ({lines, url, mark, line}) => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  if (t < mark) return null;
  const on = (at: number, over = 1) => ({opacity: ease(t, at, at + over), translate: `0 ${(1 - ease(t, at, at + over)) * 14}px`});
  return (
    <div style={{position: 'absolute', left: grid.left, top: 700, width: 870}}>
      <div style={on(mark, 1.1)}><Wordmark size={142} /></div>
      <div style={{marginTop: 44}}><Divider width={870} height={9} delay={Math.round((mark + 0.5) * fps)} /></div>
      <div style={{...text.statement, fontSize: Math.min(64, fitStory(lines, 64)), lineHeight: 1.2, color: color.chalk, marginTop: 52, whiteSpace: 'pre', ...on(line)}}>{lines.join('\n')}</div>
      <div style={{...text.body, fontSize: 42, color: color.mist, marginTop: 40, ...on(line + 1.1)}}>{url}</div>
    </div>
  );
};
