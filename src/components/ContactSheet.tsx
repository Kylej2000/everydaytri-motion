import {AbsoluteFill, Freeze} from 'remotion';
import {text} from '../brand/fonts';
import {color, video} from '../brand/tokens';

export const SHEET_COLUMNS = 5;
const CELL = 360;
const ROW = CELL * (16 / 9) + 56;

export const sheetSize = (count: number) => ({
  width: SHEET_COLUMNS * (CELL + 16) + 16,
  height: Math.ceil(count / SHEET_COLUMNS) * ROW + 16,
});

/** One image showing a whole video: the fastest way to check it on a phone. */
export const ContactSheet: React.FC<{readonly frames: readonly number[]; readonly children: React.ReactNode}> = ({frames, children}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    {frames.map((frame, i) => (
      <div key={frame} style={{position: 'absolute', left: 16 + (i % SHEET_COLUMNS) * (CELL + 16), top: 16 + Math.floor(i / SHEET_COLUMNS) * ROW}}>
        <div style={{position: 'relative', width: CELL, height: CELL * (16 / 9), overflow: 'hidden'}}>
          <div style={{position: 'absolute', width: video.width, height: video.height, scale: String(CELL / video.width), transformOrigin: '0 0'}}>
            <Freeze frame={frame}>{children}</Freeze>
          </div>
        </div>
        <div style={{...text.data, fontSize: 28, color: color.mist, lineHeight: '40px'}}>{(frame / video.fps).toFixed(1)}s</div>
      </div>
    ))}
  </AbsoluteFill>
);
