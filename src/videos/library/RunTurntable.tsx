import {AbsoluteFill} from 'remotion';
import {Backdrop} from '../../brand/Backdrop';
import {text} from '../../brand/fonts';
import {color, video} from '../../brand/tokens';
import {GAITS, type GaitName} from '../../motion/gait';
import {Runner3D, RunnerShadow} from '../../space/Runner3D';
import {RUNNER, runnerPose} from '../../space/runnerPose';
import {v3, viewFrom} from '../../space/space';

const ANGLES = [0, 42, 84, -52, -88, 180] as const;

/** Every gait through one cycle, then the runner from six angles. */
export const RunTurntable: React.FC = () => (
  <AbsoluteFill>
    <Backdrop />
    <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
      {(Object.keys(GAITS) as GaitName[]).flatMap((name, row) =>
        Array.from({length: 8}, (_, i) => {
          const view = viewFrom({target: v3(0, -560, 0), azimuth: 0, elevation: 0, distance: 9000, focal: 1260, centre: {x: 90 + i * 130, y: 150 + row * 262}});
          const pose = runnerPose(GAITS[name], i / 8);
          return (
            <g key={`${name}${i}`}>
              <RunnerShadow view={view} pose={pose} />
              <Runner3D view={view} pose={pose} load={0.5} />
              {i === 0 ? (
                <text x={20} y={30 + row * 262} fill={color.mist} style={{...text.body, fontSize: 22}}>
                  {name}
                </text>
              ) : null}
            </g>
          );
        }),
      )}
      {ANGLES.map((azimuth, i) => {
        const view = viewFrom({target: v3(0, -560, 0), azimuth, elevation: 5, distance: 5200, focal: 1420, centre: {x: 110 + i * 172, y: 1560}});
        const pose = runnerPose(GAITS[i % 2 ? 'briskWalk' : 'easyJog'], 0.12 + i * 0.13);
        return (
          <g key={azimuth}>
            <RunnerShadow view={view} pose={pose} />
            <Runner3D view={view} pose={pose} load={0.5} />
          </g>
        );
      })}
      <line x1={0} x2={video.width} y1={1560 + ((RUNNER.ground + 560) * 1420) / 5200 + 40} y2={1560 + ((RUNNER.ground + 560) * 1420) / 5200 + 40} stroke={color.line} />
    </svg>
  </AbsoluteFill>
);
