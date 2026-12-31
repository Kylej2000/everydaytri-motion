import {useCurrentFrame} from 'remotion';
import {progress} from '../motion/ease';
import {color, grid} from './tokens';

const GAP = 13;

/** Signature divider: teal, coral and white bars that draw on from the left, one after another. */
export const Divider: React.FC<{readonly width?: number; readonly delay?: number; readonly height?: number}> = ({width = grid.width, delay = 0, height = 13}) => {
  const frame = useCurrentFrame();
  const bar = (width - GAP * 2) / 3;
  return (
    <div style={{display: 'flex', gap: GAP, height}}>
      {[color.teal, color.coral, color.chalk].map((fill, i) => {
        const p = progress(frame, delay + i * 3, 16);
        return (
          <div key={fill} style={{width: bar}}>
            {p > 0 ? <div style={{height, width: Math.max(height, bar * p), borderRadius: height, backgroundColor: fill}} /> : null}
          </div>
        );
      })}
    </div>
  );
};
