import {Scene} from 'three';
import {AbsoluteFill} from 'remotion';
import {text} from '../brand/fonts';
import {Wordmark} from '../brand/Logo';
import {Divider} from '../brand/Divider';
import {color} from '../brand/tokens';
import {box, ground, group, place} from '../story/form/kit';
import type {V} from '../story/form/v';
import type {Pose} from '../story/people/pose';
import {makeBike, makeGoggles} from '../story/props/gear';
import {Picture} from '../story/stage/Picture';
import type {Light} from '../story/stage/paint';
import {makeSky} from '../story/stage/sky';
import {casting, type Shot} from '../story/stage/stage';
import {makeWater} from '../story/stage/water';
import {blink, FEELING, type Expression, type Feeling} from './face';
import {JESSICA, makeJessica, type Outfit} from './jessica';
import {alive, bounce, MOOD, MOVING, STANCE, type Stance} from './poses';
import {held, makeChair, makeLaptop, makePhone, makeTable} from './props';

const PAPER = '#E9DFD0';
const STUDIO: Light = {sun: [0.75, 0.5, 0.55], sunColor: '#FFD9B4', sunPower: 0.56, sky: '#A3ABAE', ground: '#94806F', air: PAPER, haze: 22, rim: 0.4, shadow: {at: [0, 0.9, 0], size: 1.5}};
const paper = () => {
  const s = new Scene();
  s.add(makeSky({low: PAPER, mid: PAPER, high: PAPER, glow: PAPER, disc: 0}), ground(60, 60, [0, 0, 0], {color: '#F4E9D9', with: '#EEE2D0', patch: [1, 1, 1], rim: 0}));
  return s;
};
const LOOK = {grain: 0.045, vignette: 0, halo: 0.1};
type View = {readonly name: string; readonly make: () => Shot};

const person = (name: string, outfit: Outfit, turn: number, stance: Stance, feeling: Feeling, eye: {at: V; to: V; fov: number}, cell = 0.0105): View => ({name, make: () => {
  const scene = paper();
  const j = makeJessica(outfit);
  scene.add(j.group);
  return {scene, at: (t) => { const e = FEELING[feeling]; j.pose(alive({...STANCE[stance], facing: turn}, t), {...e, lids: e.lids * blink(t + 1)}, cell); return {eye, light: STUDIO, finish: LOOK}; }};
}});
const FULL = {at: [5.4, 1.15, 0] as V, to: [0, 0.815, 0] as V, fov: 21};
const HEAD = {at: [1.5, 1.57, 0] as V, to: [0, 1.55, 0] as V, fov: 18};

/** Something she does, with the things it needs */
const doing = (name: string, outfit: Outfit, eye: {at: V; to: V; fov: number}, build: (s: Scene, j: ReturnType<typeof makeJessica>) => (t: number) => void, light: Partial<Light> = {}): View => ({name, make: () => {
  const scene = paper();
  const j = makeJessica(outfit);
  scene.add(j.group);
  const step = build(scene, j);
  return {scene, at: (t) => { step(t); return {eye, light: {...STUDIO, ...light}, finish: LOOK}; }};
}});
const open = (e: Expression, t: number): Expression => ({...e, lids: e.lids * blink(t + 1)});
const moving = (f: (t: number) => Pose, e: Feeling, sway = 1) => (_: Scene, j: ReturnType<typeof makeJessica>) => (t: number) => j.pose(f(t), open(FEELING[e], t), 0.0105, bounce(t * 1.2, sway));

const DESK = {at: [2.5, 1.35, 2.1] as V, to: [0.2, 0.83, 0] as V, fov: 31};
const DOING: readonly View[] = [
  ...(['atLaptop', 'headInHands'] as const).map((s) => doing(s === 'atLaptop' ? 'At her laptop' : 'Overwhelmed', 'home', DESK, (scene, j) => {
    const laptop = makeLaptop();
    scene.add(place(makeTable(0.7, 1.2), [0.62, 0, 0]), makeChair(), place(casting(laptop.group), [0.66, 0.74, 0], -90));
    return (t) => j.pose(alive(STANCE[s], t), open(FEELING[MOOD[s]], t), 0.0095);
  })),
  doing('On her phone', 'everyday', {at: [3.6, 1.4, 1.5], to: [0.05, 1.12, 0], fov: 21}, (scene, j) => {
    const phone = makePhone();
    scene.add(casting(phone.group));
    return (t) => { const p = alive({...STANCE.phone, facing: 0}, t); j.pose(p, open(FEELING.content, t), 0.0095); held(phone.group, p.arms[0]); };
  }),
  doing('Not sure', 'everyday', {at: [4, 1.35, 1], to: [0, 1.12, 0], fov: 21}, (_, j) => (t) => j.pose(alive(STANCE.unsure, t), open(FEELING.unsure, t), 0.0095)),
  doing('Excited', 'home', {at: [4, 1.35, 1], to: [0, 1.12, 0], fov: 21}, (_, j) => (t) => j.pose(alive(STANCE.excited, t), open(FEELING.excited, t), 0.0095)),
  doing('Relieved', 'lounge', {at: [4, 1.35, 1], to: [0, 1.12, 0], fov: 21}, (_, j) => (t) => j.pose(alive(STANCE.relieved, t), open(FEELING.relieved, t), 0.0095)),
  doing('Getting ready', 'run', {at: [3.3, 0.95, 2.4], to: [0.1, 0.52, 0], fov: 25}, (_, j) => (t) => j.pose(alive(STANCE.laces, t, 0.5), open(FEELING.concentrating, t), 0.0095)),
  doing('Goggles', 'poolside', {at: [3.6, 1.4, 1.5], to: [0.05, 1.12, 0], fov: 21}, (scene, j) => {
    const g = casting(makeGoggles());
    scene.add(g);
    return (t) => { const p = alive(STANCE.holding, t); j.pose(p, open(FEELING.calm, t), 0.0095); const [a, b] = p.arms; g.position.set((a.wrist[0] + b.wrist[0]) / 2 + 0.11, a.wrist[1] + 0.045, 0); };
  }),
  doing('Walking', 'everyday', {at: [1.2, 1.15, 5.2], to: [0, 0.87, 0], fov: 20.5}, moving((t) => MOVING.walk(0.12 + t * 0.9), 'content', 0.5)),
  doing('Running', 'run', {at: [1.6, 1.1, 5], to: [0, 0.9, 0], fov: 21}, moving((t) => MOVING.jog(0.34 + t * 1.3), 'happy')),
  doing('Cycling', 'ride', {at: [1.5, 1.15, 5], to: [0.16, 0.76, 0], fov: 22}, (scene, j) => {
    const bike = makeBike();
    scene.add(bike.group);
    return (t) => { bike.turn(70 + t * 380, t * 17); j.pose(MOVING.ride(70 + t * 380), open(FEELING.content, t), 0.0105, [-0.02, 0, 0]); };
  }),
  doing('Swimming', 'swim', {at: [1.5, 1.7, 3.6], to: [0.1, -0.05, 0], fov: 32}, (scene, j) => {
    const water = group(makeWater(40, 40, {deep: '#57AEB4', shallow: '#A9DEDC', far: PAPER, above: '#BFDCDA', glint: '#FFF2DC', ripple: 0.42, chop: 0.16, clear: 0.82, flow: 0.45}), box([40, 0.1, 40], [0, -1.5, 0], {color: '#8CC7C8', rim: 0}));
    scene.children[1]!.visible = false;
    scene.add(water);
    return (t) => { const p = MOVING.swim(0.2 + t * 0.5); j.pose({...p, ...lower(p, -0.07)}, FEELING.calm, 0.0105); };
  }, {haze: 30, shadow: {at: [0, 0, 0], size: 2}}),
];
function lower(p: Pose, y: number): Pose {
  const d = (v: V): V => [v[0], v[1] + y, v[2]];
  return {...p, hips: d(p.hips), chest: d(p.chest), head: {...p.head, ear: d(p.head.ear)}, arms: p.arms.map((a) => ({...a, shoulder: d(a.shoulder), elbow: d(a.elbow), wrist: d(a.wrist)})) as unknown as Pose['arms'], legs: p.legs.map((l) => ({...l, hip: d(l.hip), knee: d(l.knee), ankle: d(l.ankle)})) as unknown as Pose['legs']};
}

const title = (s: string) => s.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
const TURNS: readonly View[] = ([['Front', 0], ['Three-quarter', 38], ['Side', 90], ['Back', 180]] as const).map(([n, a]) => person(n, 'home', a, 'stand', 'content', FULL, 0.009));
const FACES: readonly View[] = (Object.keys(FEELING) as Feeling[]).map((f, i) => person(title(f), 'home', i % 2 ? -14 : 16, 'stand', f, HEAD, 0.011));
const CLOTHES: readonly View[] = ([['At home', 'home'], ['Evening', 'lounge'], ['Everyday', 'everyday'], ['Work', 'work'], ['Swim', 'swim'], ['Bike', 'ride'], ['Run', 'run']] as const).map(([n, o], i) => person(n, o, i % 2 ? -20 : 22, i > 3 ? 'ready' : 'stand', i > 3 ? 'confident' : 'content', FULL));

const Row: React.FC<{readonly heading: string; readonly of: readonly View[]; readonly across: number; readonly height: number}> = ({heading, of, across, height}) => {
  const width = Math.floor(2040 / across);
  return (
    <div>
      <div style={{...text.label, fontSize: 30, color: '#37474F', margin: '0 0 6px 8px'}}>{heading}</div>
      <div style={{display: 'flex', flexWrap: 'wrap'}}>
        {of.map((v) => (
          <div key={v.name} style={{position: 'relative', width, height, overflow: 'hidden'}}>
            <Picture name={`sheet ${heading} ${v.name}`} make={v.make} from={0} width={width} height={height} />
            <div style={{position: 'absolute', bottom: 8, left: 0, right: 0, textAlign: 'center', textShadow: '0 0 6px #EFE3CF, 0 0 6px #EFE3CF, 0 0 10px #EFE3CF, 0 0 10px #EFE3CF', ...text.body, fontWeight: 600, fontSize: 25, color: '#37474F'}}>{v.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

/** Jessica from every side: the page to check against whenever she is drawn */
export const JessicaSheet: React.FC<{readonly only?: 'turns' | 'faces' | 'clothes' | 'doing'}> = ({only}) => (
  <AbsoluteFill style={{backgroundColor: PAPER, padding: '64px 60px', display: 'flex', flexDirection: 'column', gap: 26}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', height: 210}}>
      <div>
        <div style={{...text.display, fontSize: 132, lineHeight: 1, color: color.ink}}>JESSICA</div>
        <div style={{...text.body, fontSize: 34, color: '#37474F', marginTop: 10}}>Early thirties. Works full time. Has never done a triathlon. Fictional.</div>
      </div>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 22}}>
        <div style={{backgroundColor: color.ink, borderRadius: 22, padding: '18px 30px'}}><Wordmark size={46} /></div>
        <div style={{display: 'flex', gap: 14, alignItems: 'center'}}>
          {[JESSICA.skin.color, JESSICA.hair.color, JESSICA.face.eye, color.coral, color.teal].map((c) => <div key={c} style={{width: 46, height: 46, borderRadius: 23, backgroundColor: c}} />)}
        </div>
      </div>
    </div>
    <Divider delay={-60} />
    {!only || only === 'turns' ? <Row heading="From every side" of={TURNS} across={4} height={880} /> : null}
    {!only || only === 'faces' ? <Row heading="What she feels" of={FACES} across={6} height={330} /> : null}
    {!only || only === 'clothes' ? <Row heading="What she wears" of={CLOTHES} across={7} height={620} /> : null}
    {!only || only === 'doing' ? <Row heading="What she does" of={DOING} across={4} height={470} /> : null}
  </AbsoluteFill>
);
