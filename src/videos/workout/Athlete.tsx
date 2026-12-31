import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cyclist} from '../../athletes/Cyclist';
import {Landscape} from '../../athletes/Landscape';
import {Runner} from '../../athletes/Runner';
import {Swimmer} from '../../athletes/Swimmer';
import {video} from '../../brand/tokens';
import type {Workout} from '../../data/workout';
import {BIKE, crankDegrees, wheelDegrees} from '../../motion/cycling';
import {drive, progress, settle} from '../../motion/ease';
import {SWIM} from '../../motion/swimming';
import {lerp} from '../../motion/vec';
import {SCENES, loadAt} from './timeline';

const GROUND = 1512;
const EASY_KMH = 24;
/** Between the graph and the words beside the athlete, so the surface never crosses text */
const WATERLINE = 1040;

/** Where the athlete stands in each scene: x in pixels, and size. */
const SHOTS = {
  hook: {x: 506, scale: 0.405},
  steady: {x: 640, scale: 0.332},
  main: {x: 672, scale: 0.28},
} as const;

const useShot = () => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, 44], [-330, 0], {easing: settle, extrapolateRight: 'clamp'});
  const toWarmUp = progress(frame, SCENES.warmUp.from - 14, 30, drive);
  const toMain = progress(frame, SCENES.main.from - 14, 30, drive);
  const toCoolDown = progress(frame, SCENES.coolDown.from - 14, 30, drive);
  const leave = progress(frame, SCENES.summary.from - 16, 26, drive);
  const mix = (k: 'x' | 'scale') => lerp(lerp(lerp(SHOTS.hook[k], SHOTS.steady[k], toWarmUp), SHOTS.main[k], toMain), SHOTS.steady[k], toCoolDown);
  // A slow creep forward, so no shot is ever still
  const creep = 10 * Math.sin((frame / 30) * 0.7);
  return {x: mix('x') + enter + creep + leave * 900, scale: mix('scale'), leave};
};

/**
 * One continuous athlete for the whole workout. Rhythm and speed stay the same
 * throughout on purpose: harder means more effort, not a set cadence. Effort
 * shows in the muscles and, on the bike, in a slightly lower position.
 */
export const AthleteStage: React.FC<{readonly workout: Workout}> = ({workout}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const {x, scale, leave} = useShot();
  if (leave >= 1) return null;
  const load = loadAt(workout, frame);
  const metres = (t * EASY_KMH) / 3.6;
  const fade = 1 - leave;
  if (workout.sport === 'swim') {
    return (
      <AbsoluteFill style={{opacity: fade}}>
        <svg width={video.width} height={video.height}>
          <g transform={`translate(${x} ${WATERLINE - SWIM.surface * scale}) scale(${scale})`}>
            <Swimmer phase={t * 0.55} seconds={t} water={3200} />
          </g>
        </svg>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <Landscape ground={GROUND} metres={workout.sport === 'bike' ? metres : metres * 0.4} scale={scale} opacity={fade} />
      <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
        {workout.sport === 'bike' ? (
          <g transform={`translate(${x} ${GROUND - BIKE.ground * scale}) scale(${scale})`}>
            <Cyclist position="road" crank={crankDegrees(82, t, 30)} wheel={wheelDegrees(EASY_KMH, t)} wheelBlur={wheelDegrees(EASY_KMH, 1 / fps)} load={load} />
          </g>
        ) : (
          <g transform={`translate(${x} ${GROUND}) scale(${scale * 0.94})`}>
            <Runner phase={(t * 166) / 120} load={load} />
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
