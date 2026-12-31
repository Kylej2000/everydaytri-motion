import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {drive, progress} from '../../../../motion/ease';
import {color} from './tokens';

export const WIPE_FRAMES = 28;

/** Brand transition: three lanes sweep across and cover the frame at the halfway point. */
export const SplitWipe: React.FC = () => {
  const frame = useCurrentFrame();
  const lanes = [
    {fill: color.tealDeep, enter: 3, leave: 13},
    {fill: color.teal, enter: 0, leave: 16},
    {fill: color.tealInk, enter: 2, leave: 14},
  ];
  return (
    <AbsoluteFill>
      {lanes.map((lane, i) => {
        const cover = progress(frame, lane.enter, 10, drive);
        const clear = progress(frame, lane.leave, 12, drive);
        // Lanes overlap by a pixel so no seam shows while the frame is covered
        return (
          <div
            key={lane.fill}
            style={{
              position: 'absolute',
              top: i * 640 - 1,
              height: 642,
              left: -260,
              width: 1600,
              backgroundColor: lane.fill,
              transform: `translateX(${(cover - 1 + clear) * 1640}px) skewX(-17.7deg)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
