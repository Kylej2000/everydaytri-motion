import {GAITS} from '../motion/gait';
import {gaitPose, moved, plan} from '../story/people/pose';
import {makeWirePerson} from './people/wirePerson';
import {Picture} from './stage/Picture';
import {studio, type Shot} from './stage/stage';
import {rideSet, runSet, swimSet} from './sets/athletes';
import {act, deskSet} from './sets/desk';
import {lerp} from '../motion/vec';
import {ease} from '../story/form/v';

const figures = (): Shot => {
  const s = studio({key: [-2, 4.4, 3.4], spread: 34, power: 120});
  const a = makeWirePerson({heft: 0.42, curve: 0.3});
  const b = makeWirePerson({heft: 0.5, curve: 0});
  s.scene.add(a.group, b.group);
  return {
    scene: s.scene,
    at: (t) => {
      a.pose(moved(gaitPose(GAITS.easyJog, t * 1.33), [-0.5, 0, 0], 25));
      b.pose(plan({hips: [0.45, 0.93, 0], facing: -70, hands: [{at: [0.08, 1.52, 0.1], pole: [0.1, -0.2, 1], palm: [-0.4, 0.3, -1], curl: 0.2}, {at: [0.1, 0.95, 0.24]}], feet: [{at: [0, 0.078, 0.1]}, {at: [0.06, 0.078, 0.11]}]}));
      return {eye: {at: [0.3, 1.25, 4.2], to: [0, 0.95, 0], fov: 33, focus: 4.2, aperture: 10}};
    },
  };
};
/** The wireframe people, for checking a change to them */
export const PromoFigures: React.FC = () => <Picture name="figures" make={figures} from={0} />;

const desk = (): Shot => {
  const d = deskSet({entry: {title: 'You’re in!', race: 'Your first sprint triathlon', legs: [['Swim', '750 m'], ['Bike', '20 km'], ['Run', '5 km']], day: 'Race day: Sunday 13 June'}, month: 'June', firstWeekday: 1, days: 30, race: 13, terms: ['FTP?', 'CSS?', 'Brick?', 'Zone 2?']});
  return {
    scene: d.scene,
    at: (t) => {
      d.pose(act([[0, 'typing', 0], [1, 'pleased', 0.6], [2, 'wondering', 0.6], [3, 'overwhelmed', 0.8]], t));
      d.cloud(t, [2, 2.3, 2.6], 5);
      const k = ease(t, 0.4, 2);
      return {eye: {at: [lerp(-0.62, 2.25, k), lerp(1.52, 1.42, k), lerp(0.42, 1.55, k)], to: [lerp(0.6, 0.12, k), lerp(0.9, 1.16, k), 0], fov: lerp(36, 40, k), focus: lerp(1.25, 2.6, k), aperture: 16}};
    },
  };
};
/** The desk at home: over the shoulder, wondering, and in the cloud of advice */
export const PromoDesk: React.FC = () => <Picture name="desk" make={desk} from={0} />;

const athletes = (): Shot => {
  const sets = [swimSet(), rideSet(), runSet()] as const;
  const shot = {scene: sets[0].scene} as {scene: Shot['scene']};
  return Object.assign(shot, {
    at: (t: number) => {
      const i = Math.min(2, Math.floor(t / 2));
      shot.scene = sets[i]!.scene;
      sets[i]!.at(t);
      const eyes = [
        {at: [1.9, 0.72, 1.75], to: [0.18, 0.02, 0], fov: 38, focus: 2.3, aperture: 14, lift: 0},
        {at: [2.7, 1.15, 2.5], to: [0.12, 0.82, 0], fov: 33, focus: 3.5, aperture: 22, lift: 0},
        {at: [2.5, 1.0, 2.2], to: [0, 0.92, 0], fov: 34, focus: 3.3, aperture: 22, lift: 0},
      ] as const;
      return {eye: eyes[i]!};
    },
  });
};
/** Swimming, cycling and running, two seconds each */
export const PromoAthletes: React.FC = () => <Picture name="athletes" make={athletes} from={0} />;
