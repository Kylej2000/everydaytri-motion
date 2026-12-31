import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Divider} from '../brand/Divider';
import {Wordmark} from '../brand/Logo';
import {UrlButton} from '../brand/Pills';
import {grid, type} from '../brand/tokens';
import {progress} from '../motion/ease';
import {Headline, Statement} from './Type';

/** Closing scene from the brand reference: wordmark, divider, what to do, web address. Sits on the shared Backdrop. */
export const EndCard: React.FC<{readonly action: readonly string[]; readonly line: readonly string[]; readonly url: string}> = ({action, line, url}) => {
  const frame = useCurrentFrame();
  const logo = progress(frame, 0, 18);
  const button = progress(frame, 30, 18);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: grid.left - 8, top: 400, opacity: Math.min(1, logo * 1.4), translate: `0 ${(1 - logo) * 40}px`}}>
        <Wordmark size={153} />
      </div>
      <div style={{position: 'absolute', left: grid.left, top: 612}}>
        <Divider delay={6} />
      </div>
      <div style={{position: 'absolute', left: grid.left, top: 694}}>
        <Headline lines={action} size={82} delay={14} />
        <div style={{height: 44}} />
        {line.map((l, i) => (
          <Statement key={l} size={type.lead} delay={21 + i * 3}>
            {l}
          </Statement>
        ))}
        <div style={{height: 76}} />
        <div style={{opacity: button, translate: `0 ${(1 - button) * 24}px`}}>
          <UrlButton url={url} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
