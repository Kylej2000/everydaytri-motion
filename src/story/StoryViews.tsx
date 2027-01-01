import {Mesh, PlaneGeometry, Scene} from 'three';
import {AbsoluteFill} from 'remotion';
import {GAITS} from '../motion/gait';
import {AMA, DEV, JOAN, TOM} from './people/cast';
import {makePerson} from './people/person';
import {gaitPose, moved, plan, ridePose} from './people/pose';
import {ground, place} from './form/kit';
import {makeBike, makeGoggles, makeShoe} from './props/gear';
import {paint} from './stage/paint';
import {Picture} from './stage/Picture';
import {makeSky} from './stage/sky';
import {casting, type Shot} from './stage/stage';

const cast = (): Shot => {
  const scene = new Scene();
  scene.add(makeSky({low: '#F2C7A0', mid: '#B9B7B4', high: '#6F8EA0', glow: '#FFD9A8', cloud: 0.6}));
  const floor = casting(new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), paint({color: '#8C8478', with: '#7B7468', patch: [1.2, 1, 0.4]})));
  scene.add(floor);
  const people = [AMA, TOM, JOAN, DEV].map(makePerson);
  people.forEach((p) => scene.add(p.group));
  return {
    scene,
    at: (t) => {
      const turn = t * 60;
      const [a, b, c, d] = people as [(typeof people)[0], (typeof people)[0], (typeof people)[0], (typeof people)[0]];
      a.pose(plan({hips: [0, 0.93, -0.9], facing: turn, hands: [{at: [0.06, 0.82, 0.26]}, {at: [0.1, 0.84, 0.25]}], feet: [{at: [0, 0.078, 0.1]}, {at: [0.06, 0.078, 0.1]}]}));
      b.pose(moved(gaitPose(GAITS.easyJog, t * 0.9), [0, 0, 0.9], turn));
      c.pose(moved(gaitPose(GAITS.relaxedWalk, t * 0.9), [-2.2, 0, -0.9], turn));
      d.pose(moved(gaitPose(GAITS.steadyRun, t * 0.9), [-2.2, 0, 0.9], turn));
      return {
        eye: {at: [6.2, 1.9, 0], to: [-1, 0.95, 0], fov: 38},
        light: {sun: [0.25, 0.5, 0.9], sunColor: '#FFC58E', sunPower: 0.85, sky: '#8FA0AC', ground: '#6A5E58', air: '#D9C3AC', haze: 60, rim: 0.5, shadow: {at: [-1, 0.9, 0], size: 3.5}},
      };
    },
  };
};

const SUNNY = {sun: [0.25, 0.5, 0.9], sunColor: '#FFC58E', sunPower: 0.85, sky: '#8FA0AC', ground: '#6A5E58', air: '#D9C3AC', haze: 60, rim: 0.5} as const;
const gear = (): Shot => {
  const scene = new Scene();
  scene.add(makeSky({low: '#F2C7A0', mid: '#B9B7B4', high: '#6F8EA0', glow: '#FFD9A8', cloud: 0.6}), ground(20, 20, [0, 0, 0], {color: '#8C8478', with: '#7B7468', patch: [1.2, 1, 0.4]}));
  const bike = makeBike();
  const rider = makePerson({...TOM, top: {...TOM.top!, hem: 0.0}, hair: {style: 'helmet', paint: {color: '#E6E2DA', with: '#CFCBC4', chalk: 0.3, gloss: 0.3}}});
  scene.add(bike.group, rider.group);
  const shoe = place(makeShoe(1), [0.5, 0, 1.2], 20, 2);
  const shoe2 = place(makeShoe(-1), [0.5, 0, 0.9], 20, 2);
  const goggles = place(makeGoggles(), [-0.3, 0, 1.3], 30, 2.4);
  scene.add(shoe, shoe2, goggles);
  return {
    scene,
    at: (t) => {
      bike.turn(t * 200, t * 9);
      rider.pose(ridePose(t * 200, 0.3), 0.011);
      return {eye: {at: [1.2 - t * 0.3, 1.4, 3.6], to: [0.15, 0.72, 0.2], fov: 42}, light: {...SUNNY, sun: [0.5, 0.6, 0.7], shadow: {at: [0, 0.7, 0.5], size: 2}}};
    },
  };
};

/** Equipment on its own, and ridden */
export const StoryGear: React.FC = () => (
  <AbsoluteFill>
    <Picture name="gear" make={gear} from={0} />
  </AbsoluteFill>
);

/** The story cast, turned round, to check bodies and clothes from every side */
export const StoryViews: React.FC = () => (
  <AbsoluteFill>
    <Picture name="cast" make={cast} from={0} />
  </AbsoluteFill>
);
