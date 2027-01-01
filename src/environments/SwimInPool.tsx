import {AbsoluteFill} from 'remotion';
import {color, scenery, video} from '../brand/tokens';
import {Swimmer3D} from '../space/Swimmer3D';
import {breathing} from '../space/swimmerPose';
import type {SwimmerPose} from '../space/swimmerPose';
import type {View} from '../space/space';
import {Caustics, Haze, LaneRopes, LightShafts, PoolBasin, PoolEdge, PoolHall, SurfaceAbove, SurfaceBelow} from './Pool';
import {Weave} from './Weave';
import {Bubbles, Specks, Splash, Wake, type Stroke} from './Water';

export type SwimSceneProps = {
  readonly view: View;
  /** Millimetres from the start wall to the swimmer's hips */
  readonly at: number;
  readonly pose: SwimmerPose;
  /** Null while resting */
  readonly stroke: Stroke | null;
  readonly seconds: number;
  /** 0 easy to 1 working */
  readonly load: number;
  /** Warm light along the foot of the picture, the lower half of the brand gradient */
  readonly warmth?: number;
  /** Drawn between the pool and the swimmer, such as the shade behind a headline */
  readonly shade?: React.ReactNode;
  /** Drawn over the swimmer, in the same space: technique lines, for example */
  readonly overlay?: React.ReactNode;
  /** How much of the far end is lost in the water, 0 to 1 */
  readonly haze?: number;
  /** The three brand bars on the hall wall. Turn off when words lie over them. */
  readonly stripe?: boolean;
};

const Glow: React.FC<{readonly strength: number}> = ({strength}) => (
  <AbsoluteFill style={{opacity: 0.62 * strength, background: `radial-gradient(960px 470px at 540px 1950px, ${scenery.glow}, ${scenery.glowMid}99 34%, ${scenery.glowEdge}4d 66%, transparent 96%)`}} />
);

/**
 * A swimmer in the pool from any camera. Whether the picture is above or below
 * the water follows from where the camera is, and the body is cut by the real
 * waterline in both.
 */
export const SwimInPool: React.FC<SwimSceneProps> = ({view, at, pose, stroke, seconds, load, warmth = 1, shade, overlay, haze = 1, stripe = true}) => {
  const pool = {view, at, seconds};
  const under = view.eye.y > 0;
  const lens = view.camera.focal / view.camera.distance;
  const hollow = stroke ? 46 * breathing(stroke.phase) : 0;
  const swimmer = {view, pose, phase: stroke?.phase ?? null, load, hollow};
  const svg = (children: React.ReactNode) => (
    <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
      {children}
    </svg>
  );
  return under ? (
    <AbsoluteFill style={{backgroundColor: scenery.waterMid}}>
      {svg(
        <>
          <PoolBasin {...pool} />
          <Caustics {...pool} />
          {/* What is out of the water is only a dim shape through the surface */}
          <g opacity={0.5}>
            <Swimmer3D {...swimmer} side="dry" />
          </g>
          <SurfaceBelow {...pool} opacity={0.86} />
          <Haze view={view} strength={haze} />
          <LaneRopes {...pool} which="far" under />
          <LightShafts {...pool} />
        </>,
      )}
      <Glow strength={warmth} />
      {/* Much fainter than in the bike videos: water has enough lines of its own */}
      <Weave strength={0.35} />
      {shade}
      {svg(
        <>
          <Specks view={view} at={at} seconds={seconds} />
          <Swimmer3D {...swimmer} side="wet" />
          {stroke ? <Bubbles view={view} stroke={stroke} /> : null}
          {overlay}
        </>,
      )}
    </AbsoluteFill>
  ) : (
    <AbsoluteFill style={{backgroundColor: color.base}}>
      {svg(
        <>
          <PoolHall {...pool} stripe={stripe} />
          <PoolBasin {...pool} />
          <Caustics {...pool} strength={0.8} />
          {/* The body's own shade in the water, which lifts a teal suit off a teal pool */}
          <g style={{filter: 'brightness(0.3)'}} opacity={0.42} transform={`translate(${(-34 * lens).toFixed(1)} ${(78 * lens).toFixed(1)})`}>
            <Swimmer3D {...swimmer} side="wet" />
          </g>
          <Swimmer3D {...swimmer} side="wet" />
          <SurfaceAbove {...pool} />
          <PoolEdge {...pool} />
          <LaneRopes {...pool} which="far" />
          {stroke ? <Wake view={view} stroke={stroke} /> : null}
        </>,
      )}
      <Glow strength={warmth * 0.9} />
      {/* Much fainter than in the bike videos: water has enough lines of its own */}
      <Weave strength={0.35} />
      {shade}
      {svg(
        <>
          <Swimmer3D {...swimmer} side="dry" />
          {stroke ? <Splash view={view} stroke={stroke} /> : null}
          <LaneRopes {...pool} which="near" />
          {overlay}
        </>,
      )}
    </AbsoluteFill>
  );
};
