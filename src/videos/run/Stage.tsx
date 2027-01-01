import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {DividerWipe} from '../../components/DividerWipe';
import {clock, moveColor} from '../../data/run';
import type {Workout} from '../../data/workout';
import {FootContacts} from '../../diagrams/RunTechnique';
import {RunOutdoors} from '../../environments/RunOutdoors';
import type {Surface} from '../../environments/RunningPath';
import {Shade, ShadeOver} from '../../environments/Shade';
import {watchCamera} from '../../environments/runCameras';
import {runShare} from '../../motion/gait';
import {clamp, lerp} from '../../motion/vec';
import {runnerPose} from '../../space/runnerPose';
import {viewFrom} from '../../space/space';
import {cameraFor} from './shots';
import {START, WIPE, type RunPlace, type RunTimeline, type Trips} from './timeline';

type Look = {readonly surface: Surface; readonly trees: number; readonly fence?: boolean; readonly sun: number; readonly warmth: number; readonly shade: number; readonly reach?: number};
/** Where each part of the session happens. The light settles as the effort does. */
const LOOK: Record<RunPlace, Look> = {
  hook: {surface: 'road', trees: 0.12, fence: true, sun: 24, warmth: 1.15, shade: 1},
  ease: {surface: 'trail', trees: 0.9, sun: 10, warmth: 1, shade: 1.25},
  warm: {surface: 'road', trees: 0.2, fence: true, sun: -20, warmth: 1, shade: 1.1, reach: 1.1},
  main: {surface: 'trail', trees: 1, sun: -30, warmth: 1.1, shade: 1.75, reach: 1.28},
  watch: {surface: 'trail', trees: 1, sun: 90, warmth: 1, shade: 0.7},
  effort: {surface: 'trail', trees: 0.75, sun: -30, warmth: 1.1, shade: 1.3},
  cool: {surface: 'road', trees: 0.45, sun: 80, warmth: 0.75, shade: 1.3, reach: 1.1},
  card: {surface: 'road', trees: 0.15, fence: true, sun: -12, warmth: 1.1, shade: 0.9},
};
type Shared = {readonly line: RunTimeline; readonly trips: Trips; readonly workout: Workout};

const Scene: React.FC<Shared & {readonly place: RunPlace}> = ({place, line, trips, workout}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const trip = trips[place];
  const gait = trip.gait(t);
  const pose = runnerPose(gait, trip.phase(t), place === 'watch' ? 1 : 0);
  const view = viewFrom(place === 'watch' ? watchCamera(pose) : cameraFor(line, place, t));
  const {surface, trees, fence, sun, warmth, shade, reach} = LOOK[place];
  // Time left in this minute of running: the only number the runner needs
  const left = 0.7 * 60 * workout.work.minutes - (t - line.shot.watch);
  const opening = place === 'main' ? clamp((line.cue.run + 0.3 - t) / 0.4, 0, 1) : 0;
  return (
    <RunOutdoors
      view={view}
      metres={START[place] + trip.travel(t) / 1000}
      surface={surface}
      trees={trees}
      fence={fence}
      mood={{sun, warmth}}
      pose={pose}
      load={lerp(0.12, 0.62, runShare(gait))}
      screen={{label: workout.work.effort.split(' ').pop()!, value: clock(left), share: 1 - left / (60 * workout.work.minutes), ink: moveColor(workout.work.effort)}}
      shade={<Shade strength={shade} reach={reach} />}
      under={opening > 0 ? <FootContacts view={view} trip={trip} seconds={t} track={gait.track} opacity={opening} /> : null}
      front={opening > 0 ? <ShadeOver strength={opening} /> : null}
    />
  );
};

/** Plays the places in order, each change a branded wipe. Looking at the watch, and up again, is a straight cut on the movement. */
export const Stage: React.FC<Shared> = (shared) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const {shot} = shared.line;
  const on = (from: number, to: number) => t >= from - 1e-6 && t < to - 1e-6;
  const wiped = (place: RunPlace, to: number) =>
    on(shot[place], to) ? (
      <DividerWipe progress={place === 'hook' ? 1 : (t - shot[place]) / WIPE}>
        <Scene place={place} {...shared} />
      </DividerWipe>
    ) : null;
  return (
    <AbsoluteFill>
      {wiped('hook', shot.ease + WIPE)}
      {wiped('ease', shot.warm + WIPE)}
      {wiped('warm', shot.main + WIPE)}
      {wiped('main', shot.watch)}
      {on(shot.watch, shot.effort) ? <Scene place="watch" {...shared} /> : null}
      {on(shot.effort, shot.cool + WIPE) ? <Scene place="effort" {...shared} /> : null}
      {wiped('cool', shot.card + WIPE)}
      {wiped('card', Infinity)}
    </AbsoluteFill>
  );
};
