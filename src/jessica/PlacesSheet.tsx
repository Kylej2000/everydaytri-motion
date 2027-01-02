import {Scene} from 'three';
import {AbsoluteFill} from 'remotion';
import {text} from '../brand/fonts';
import {color} from '../brand/tokens';
import {place} from '../story/form/kit';
import type {V} from '../story/form/v';
import {moved, type Plan, type Pose} from '../story/people/pose';
import {makeBike} from '../story/props/gear';
import {Picture} from '../story/stage/Picture';
import {casting, type Eye, type Shot} from '../story/stage/stage';
import {FEELING, type Feeling} from './face';
import {makeJessica, type Outfit} from './jessica';
import {PLACES, type PlaceName} from './places';
import {alive, MOVING, STANCE} from './poses';
import {makeLaptop} from './props';

type Card = {readonly at: PlaceName; readonly name: string; readonly wears: Outfit; readonly feels: Feeling; readonly pose: (t: number) => Pose; readonly eye: Eye; readonly laptop?: boolean; readonly bike?: V; readonly turn?: number};
const sit = (p: Plan, by: Partial<Plan> = {}) => (t: number) => alive({...p, ...by}, t);
const CARDS: readonly Card[] = [
  {at: 'kitchen', name: 'Kitchen', wears: 'home', feels: 'content', pose: sit(STANCE.leanBack), laptop: true, eye: {at: [3.1, 1.42, 1.15], to: [-0.2, 1.06, -0.05], fov: 43, focus: 3.2, aperture: 14}},
  {at: 'livingRoom', name: 'Living room', wears: 'lounge', feels: 'relieved', pose: sit(STANCE.leanBack, {hips: [-0.1, 0.53, 0], lean: -9, hands: [{at: [0.33, 0.66, 0.1], palm: [0, -1, 0], curl: 0.4}, {at: [0.33, 0.66, 0.1], palm: [0, -1, 0], curl: 0.4}], feet: [{at: [0.45, 0.078, 0.1]}, {at: [0.38, 0.078, 0.11]}]}), eye: {at: [3.9, 1.3, 1.1], to: [-0.2, 0.96, 0.05], fov: 43, focus: 4, aperture: 12}},
  {at: 'homeOffice', name: 'Home office', wears: 'home', feels: 'concentrating', pose: sit(STANCE.atLaptop), laptop: true, eye: {at: [3.0, 1.5, 1.3], to: [-0.1, 1.05, 0], fov: 43, focus: 3.2, aperture: 12}},
  {at: 'bedroom', name: 'Bedroom', wears: 'lounge', feels: 'tired', pose: sit(STANCE.stand, {hips: [0.3, 0.93, 0.45], facing: 10}), eye: {at: [4.1, 1.4, 1.3], to: [-0.3, 1.0, -0.15], fov: 44, focus: 3.9, aperture: 12}},
  {at: 'garage', name: 'Garage', wears: 'everyday', feels: 'puzzled', pose: sit(STANCE.unsure, {hips: [-0.38, 0.93, 0.25], facing: 0}), bike: [0.1, 0, 0], turn: 90, eye: {at: [4.5, 1.35, 1.0], to: [0, 0.98, 0], fov: 42, focus: 3.5, aperture: 10}},
  {at: 'hallway', name: 'Hallway', wears: 'run', feels: 'confident', pose: sit(STANCE.ready, {hips: [0.75, 0.93, 0.1]}), eye: {at: [4.4, 1.35, 0.9], to: [0.2, 1.05, -0.1], fov: 42, focus: 3.8, aperture: 12}},
  {at: 'frontDoor', name: 'Front door', wears: 'run', feels: 'happy', pose: sit(STANCE.stand, {hips: [-0.2, 0.93, 0]}), eye: {at: [3.9, 1.4, 1.5], to: [-0.3, 1.12, 0], fov: 43, focus: 4, aperture: 12}},
  {at: 'poolside', name: 'Pool', wears: 'poolside', feels: 'nervous', pose: sit(STANCE.stand, {hips: [0.1, 0.93, 0]}), eye: {at: [4.3, 1.2, 1.4], to: [0, 1.0, 0], fov: 42, focus: 4.4, aperture: 12}},
  {at: 'countryRoad', name: 'Country road', wears: 'ride', feels: 'happy', pose: (t) => moved(MOVING.ride(60 + t * 380), [0, 0, 0]), bike: [0, 0, 0], eye: {at: [2.6, 1, 3.6], to: [0.1, 1.1, 0], fov: 45, focus: 4.2, aperture: 20}},
  {at: 'parkPath', name: 'Park', wears: 'run', feels: 'content', pose: (t) => MOVING.jog(0.34 + t * 1.3), eye: {at: [3, 1.15, 3.6], to: [0.1, 1.05, 0], fov: 42, focus: 4.5, aperture: 20}},
  {at: 'workplace', name: 'Work', wears: 'work', feels: 'content', pose: sit(STANCE.phone, {hips: [0.2, 0.93, 0.1]}), eye: {at: [3.6, 1.45, 1.1], to: [0, 1.1, 0], fov: 42, focus: 3.5, aperture: 14}},
  {at: 'eventMorning', name: 'Event morning', wears: 'everyday', feels: 'excited', pose: sit(STANCE.excited), eye: {at: [4.4, 1.25, 0.1], to: [0, 1.3, 0.1], fov: 52, focus: 4, aperture: 14}},
];
const build = (c: Card) => (): Shot => {
  const scene = new Scene();
  const p = PLACES[c.at]();
  const j = makeJessica(c.wears);
  scene.add(...p.things, j.group);
  if (c.laptop) scene.add(place(casting(makeLaptop().group), [0.68, 0.74, 0], -90));
  if (c.bike) { const b = makeBike(); b.turn(60, 0); b.group.position.set(...c.bike); b.group.rotation.y = ((c.turn ?? 0) * Math.PI) / 180; scene.add(b.group); }
  return {scene, at: (t) => { p.move?.(t); j.pose(c.pose(t), FEELING[c.feels], 0.0115); return {eye: c.eye, light: p.light, ...(p.finish ? {finish: p.finish} : {})}; }};
};

/** Every place in her life, with her in it */
export const JessicaPlaces: React.FC<{readonly only?: readonly PlaceName[]}> = ({only}) => (
  <AbsoluteFill style={{backgroundColor: color.ink, display: 'flex', flexDirection: 'row', flexWrap: 'wrap'}}>
    {CARDS.filter((c) => !only || only.includes(c.at)).map((c) => (
      <div key={c.at} style={{position: 'relative', width: 540, height: 960}}>
        <Picture name={`place ${c.at}`} make={build(c)} from={0} width={540} height={960} />
        <div style={{position: 'absolute', left: 28, bottom: 24, ...text.label, fontSize: 27, color: color.chalk}}>{c.name}</div>
      </div>
    ))}
  </AbsoluteFill>
);
