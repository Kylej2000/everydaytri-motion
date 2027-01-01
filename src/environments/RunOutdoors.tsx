import type {ReactNode} from 'react';
import {AbsoluteFill} from 'remotion';
import {color, video} from '../brand/tokens';
import {Runner3D, RunnerShadow, type WatchScreen} from '../space/Runner3D';
import type {RunnerPose} from '../space/runnerPose';
import {PathFront, RunningPath, type PathPlace} from './RunningPath';
import {Weave} from './Weave';

export type RunSceneProps = PathPlace & {
  readonly pose: RunnerPose;
  /** 0 easy to 1 working */
  readonly load: number;
  readonly screen?: WatchScreen;
  /** Drawn between the place and the runner, such as the shade behind a headline */
  readonly shade?: ReactNode;
  /** Drawn on the ground beneath the runner, and over them, in the same space */
  readonly under?: ReactNode;
  readonly over?: ReactNode;
  /** Over everything, such as the shade a close-up needs behind its words */
  readonly front?: ReactNode;
};

const Layer: React.FC<{readonly children: ReactNode}> = ({children}) => (
  <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
    {children}
  </svg>
);

/** The runner on a lane or a path, from any camera, with everything painted in the right order. */
export const RunOutdoors: React.FC<RunSceneProps> = ({pose, load, screen, shade, under, over, front, ...place}) => (
  <AbsoluteFill style={{backgroundColor: color.base}}>
    <Layer>
      <RunningPath {...place} />
    </Layer>
    {/* As faint as in the swim videos: leaves and grass have enough lines of their own */}
    <Weave strength={0.35} />
    {shade}
    <Layer>
      <RunnerShadow view={place.view} pose={pose} />
      {under}
      <Runner3D view={place.view} pose={pose} load={load} screen={screen} />
      {over}
      <PathFront {...place} />
    </Layer>
    {front}
  </AbsoluteFill>
);
