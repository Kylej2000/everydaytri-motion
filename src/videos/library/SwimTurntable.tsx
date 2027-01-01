import {AbsoluteFill} from 'remotion';
import {Backdrop} from '../../brand/Backdrop';
import {video} from '../../brand/tokens';
import {v3, viewFrom} from '../../space/space';
import {crawl, restPlan, solvePose} from '../../space/swimmerPose';
import {Swimmer3D} from '../../space/Swimmer3D';

const ANGLES: readonly (readonly [azimuth: number, elevation: number])[] = [[0, 0], [25, -12], [50, -8], [75, 4], [-35, 12], [-70, 14], [-90, 82], [0, 40], [180, 0], [40, 8]];

/** The swimmer from nine angles at nine moments of the stroke, and resting at the wall. */
export const SwimTurntable: React.FC = () => (
  <AbsoluteFill>
    <Backdrop />
    <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
      {ANGLES.map(([azimuth, elevation], i) => {
        const phase = i * 0.11;
        const resting = i === 9;
        const view = viewFrom({target: resting ? v3(0, 250, 60) : v3(160, 150, 0), azimuth, elevation, distance: 6000, focal: resting ? 1300 : 1150, centre: {x: 270 + (i % 2) * 540, y: 200 + Math.floor(i / 2) * 380}});
        return <Swimmer3D key={i} view={view} pose={resting ? solvePose(restPlan(400, 0, 1400)) : crawl(phase)} phase={resting ? null : phase} load={i % 2} />;
      })}
    </svg>
  </AbsoluteFill>
);
