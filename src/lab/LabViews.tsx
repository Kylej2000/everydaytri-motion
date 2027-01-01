import {useCallback, useMemo} from 'react';
import {AbsoluteFill} from 'remotion';
import {GAITS} from '../motion/gait';
import {runnerPose} from '../space/runnerPose';
import {GrainCanvas} from './grains/GrainCanvas';
import {paint, type Plate} from './grains/cloud';
import {makeFigure} from './grains/figure';
import {Room} from './stage/Room';
import {lensFrom} from './stage/lens';

/** Every reusable part of the Lab, to look at while building an episode */
export const LabViews: React.FC = () => {
  const figure = useMemo(() => makeFigure(16000), []);
  const draw = useCallback(
    (to: Plate, t: number) => {
      const gait = t < 2 ? GAITS.easyJog : t < 4 ? GAITS.fastRun : GAITS.relaxedWalk;
      const at = (s: number) => {
        const lens = lensFrom({target: [0, 0.9, 0], orbit: 12 + s * 14, height: 4, distance: 4.9, fov: 30, lift: 120});
        return figure.draw(figure.skinAt(runnerPose(gait, 0.05 + (s * gait.cadence) / 120)), lens, {heat: t < 2 ? 0 : t < 4 ? 1 : 0, shed: t < 4 && t > 2 ? 1 : 0, seconds: s});
      };
      paint(to, at(t), at(t - 1 / 90));
    },
    [figure],
  );
  return (
    <AbsoluteFill>
      <Room />
      <GrainCanvas draw={draw} />
    </AbsoluteFill>
  );
};
