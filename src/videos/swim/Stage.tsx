import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {DividerWipe} from '../../components/DividerWipe';
import {SurfaceWipe} from '../../components/SurfaceWipe';
import {BreathArc, HandPath} from '../../diagrams/SwimTechnique';
import {Shade} from '../../environments/Shade';
import {SwimInPool} from '../../environments/SwimInPool';
import {clamp} from '../../motion/vec';
import {viewFrom} from '../../space/space';
import {breathing} from '../../space/swimmerPose';
import {cameraFor} from './shots';
import {WIPE, loadAt, phaseAt, poseAt, positionAt, strokeAt, type SwimPlace, type SwimTimeline} from './timeline';

const SHADE: Record<SwimPlace, number> = {hook: 1, wall: 1.15, warm: 1.05, main: 1.75, pull: 1.05, cool: 1.2, card: 0.9};

const Scene: React.FC<{readonly place: SwimPlace; readonly line: SwimTimeline}> = ({place, line}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const view = viewFrom(cameraFor(line, place, t));
  const pose = poseAt(line, place, t);
  const phase = phaseAt(line, place, t);
  const {cue, shot} = line;
  const show = (from: number, to = Infinity) => clamp((t - from) / 0.3, 0, 1) * clamp((to - t) / 0.3, 0, 1);
  return (
    <SwimInPool
      view={view}
      at={positionAt(line, place, t)}
      pose={pose}
      stroke={strokeAt(line, place, t)}
      seconds={t}
      load={loadAt(line, place, t)}
      stripe={place !== 'main'}
      warmth={place === 'card' ? 1.2 : 1}
      shade={<Shade strength={SHADE[place]} reach={place === 'main' ? 1.28 : 1} />}
      overlay={
        place === 'main' ? (
          <BreathArc view={view} pose={pose} turn={breathing(phase)} opacity={show(cue.focus + 0.55)} />
        ) : place === 'pull' ? (
          <HandPath view={view} phase={phase} opacity={show(shot.pull + 0.35)} />
        ) : null
      }
    />
  );
};

/** Plays the places in order. Going under or coming up crosses the waterline; the other changes are branded wipes. */
export const Stage: React.FC<{readonly line: SwimTimeline}> = ({line}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const {shot} = line;
  const on = (from: number, to: number) => t >= from - 1e-6 && t < to - 1e-6;
  const through = (from: number) => (t - from) / WIPE;
  return (
    <AbsoluteFill>
      {on(0, shot.wall + WIPE) ? <Scene place="hook" line={line} /> : null}
      {on(shot.wall, shot.warm + WIPE) ? (
        <SurfaceWipe way="surface" progress={through(shot.wall)}>
          <Scene place="wall" line={line} />
        </SurfaceWipe>
      ) : null}
      {on(shot.warm, shot.main + WIPE) ? (
        <SurfaceWipe way="dive" progress={through(shot.warm)}>
          <Scene place="warm" line={line} />
        </SurfaceWipe>
      ) : null}
      {on(shot.main, shot.pull + WIPE) ? (
        <DividerWipe progress={through(shot.main)}>
          <Scene place="main" line={line} />
        </DividerWipe>
      ) : null}
      {on(shot.pull, shot.cool + WIPE) ? (
        <SurfaceWipe way="dive" progress={through(shot.pull)}>
          <Scene place="pull" line={line} />
        </SurfaceWipe>
      ) : null}
      {on(shot.cool, shot.card + WIPE) ? (
        <SurfaceWipe way="surface" progress={through(shot.cool)}>
          <Scene place="cool" line={line} />
        </SurfaceWipe>
      ) : null}
      {t >= shot.card ? (
        <DividerWipe progress={through(shot.card)}>
          <Scene place="card" line={line} />
        </DividerWipe>
      ) : null}
    </AbsoluteFill>
  );
};
