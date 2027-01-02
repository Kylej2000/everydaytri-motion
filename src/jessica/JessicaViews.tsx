import {Scene} from 'three';
import {AbsoluteFill} from 'remotion';
import {ground} from '../story/form/kit';
import {plan} from '../story/people/pose';
import {Picture} from '../story/stage/Picture';
import type {Light} from '../story/stage/paint';
import {makeSky} from '../story/stage/sky';
import type {Shot} from '../story/stage/stage';
import {FEELING, type Feeling} from './face';
import {makeJessica, type Outfit} from './jessica';

const STUDIO: Light = {sun: [0.75, 0.5, 0.55], sunColor: '#FFD2A6', sunPower: 0.66, sky: '#9AA6AC', ground: '#8A7466', air: '#D8CDBE', haze: 60, rim: 0.45, shadow: {at: [0, 1, 0], size: 1.6}};
const wall = () => { const s = new Scene(); s.add(makeSky({low: '#E7DCCB', mid: '#DDD2C2', high: '#D2C8BA', glow: '#F4E6D2', disc: 0}), ground(20, 20, [0, 0, 0], {color: '#D3C6B4', with: '#C8BAA7', patch: [1, 1, 1]})); return s; };

/** Her head from one side with one feeling */
export const portrait = (outfit: Outfit, feeling: Feeling, turn: number, near = 1): Shot => {
  const scene = wall();
  const j = makeJessica(outfit);
  scene.add(j.group);
  return {scene, at: () => {
    j.pose(plan({hips: [0, 0.93, 0], facing: turn, lean: 2, nod: 2, hands: [{at: [0.06, 0.82, 0.25]}, {at: [0.06, 0.82, 0.25]}], feet: [{at: [0, 0.078, 0.1]}, {at: [0.03, 0.078, 0.1]}]}), FEELING[feeling], 0.008);
    return {eye: {at: [1.5 * near, 1.58, 0], to: [0, 1.54, 0], fov: 22}, light: STUDIO, finish: {grain: 0.05, vignette: 0.1}};
  }};
};

const Cells: React.FC<{readonly of: readonly (readonly [Outfit, Feeling, number])[]; readonly across: number}> = ({of, across}) => (
  <AbsoluteFill style={{display: 'grid', gridTemplateColumns: `repeat(${across}, 540px)`}}>
    {of.map(([o, f, t]) => <div key={`${o}${f}${t}`} style={{position: 'relative', width: 540, height: 540}}><Picture name={`${o}${f}${t}`} make={() => portrait(o, f, t)} from={0} width={540} height={540} /></div>)}
  </AbsoluteFill>
);
export const JessicaFace: React.FC = () => <Cells across={4} of={[['home', 'calm', 0], ['home', 'content', 40], ['home', 'calm', 90], ['home', 'calm', 180], ['home', 'happy', -35], ['home', 'nervous', 10], ['home', 'overwhelmed', -15], ['home', 'puzzled', 20]]} />;
