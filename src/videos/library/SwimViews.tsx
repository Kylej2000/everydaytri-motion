import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Shade} from '../../environments/Shade';
import {SwimInPool} from '../../environments/SwimInPool';
import {SWIM_CAMERAS} from '../../environments/swimCameras';
import {breathe, viewFrom} from '../../space/space';
import {crawl} from '../../space/swimmerPose';

/** Every swimming camera in turn, two seconds each: the quickest way to check the pool and the stroke. */
export const SwimViews: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const list = Object.values(SWIM_CAMERAS);
  const camera = list[Math.floor(t / 2) % list.length]!;
  const stroke = {phase: t * 0.46 + 0.1, rate: 0.46, speed: 950, seconds: t};
  return (
    <AbsoluteFill>
      <SwimInPool view={viewFrom(breathe(camera, t))} at={9000 + t * 950} pose={crawl(stroke.phase)} stroke={stroke} seconds={t} load={0.4} shade={<Shade strength={0.8} />} />
    </AbsoluteFill>
  );
};
