import {interpolateRgb} from 'd3-interpolate';
import {AbsoluteFill, Easing, useCurrentFrame} from 'remotion';
import {fontFamily} from '../../../../src/brand/fonts';
import {color} from '../../../../src/brand/tokens';
import {progress} from '../../../../src/motion/ease';
import {gaitSpeed, type Gait} from '../../../../src/motion/gait';
import {clamp, lerp, mod} from '../../../../src/motion/vec';
import {Runner3D, RunnerShadow} from '../../../../src/space/Runner3D';
import {runnerPose, type RunnerPose} from '../../../../src/space/runnerPose';
import {add3, face, pathOf, v3, viewFrom, type Vec3, type View} from '../../../../src/space/space';
import {LabMark, Note, Say, SignOff, Stage} from '../identity/Lab';
import {LabSound} from '../identity/Sound';
import {C, EASY, GROUND, HARD, LANE, MAX_HEART, WEEK, WEEKS, cameraOn, heartRate} from './space';

/**
 * Prototype C. The look comes from chronophotography, the 1880s technique of
 * photographing a moving athlete many times on one plate, which is where sports
 * science began. One camera move: one runner, two efforts, one week, eight weeks.
 */
export const C_FRAMES = Math.round(C.total * 30);
const io = Easing.inOut(Easing.cubic);
/** Everything in the film runs at this share of real speed, so strides can be read */
const SLOW = 0.62;

type Kind = 'easy' | 'hard';
const KIND = {
  easy: {gait: EASY, z: LANE.easy, ink: color.teal, light: color.tealLight, deep: color.tealDeep, load: 0.25, start: 0.06},
  hard: {gait: HARD, z: LANE.hard, ink: color.coral, light: color.coralLight, deep: color.coralDeep, load: 1, start: 0.3},
} as const;

const phaseAt = (g: Gait, seconds: number, start: number) => start + (g.cadence * SLOW * seconds) / 120;
/** Millimetres the ground has moved since a moment */
const gone = (g: Gait, seconds: number) => gaitSpeed(g) * 1000 * SLOW * seconds;

/** The same runner, moved into a lane */
const laneView = (view: View, x: number, z: number): View => {
  const move = v3(x, 0, z);
  return {...view, eye: v3(view.eye.x - x, view.eye.y, view.eye.z - z), project: (p) => view.project(add3(p, move)), toEye: (p) => view.toEye(add3(p, move))};
};

/** The joints that draw the famous curves: ankle, knee, hip, wrist and head */
const JOINTS: readonly {readonly of: (p: RunnerPose) => Vec3; readonly weight: number}[] = [
  {of: (p) => p.legs[0].ankle, weight: 1},
  {of: (p) => p.legs[0].knee, weight: 0.85},
  {of: (p) => p.hips, weight: 0.6},
  {of: (p) => p.arms[0].wrist, weight: 0.6},
  {of: (p) => add3(p.head.ear, v3(0, -60, 0)), weight: 0.6},
];

const FLASH = 0.3;
const Plate: React.FC<{readonly view: View; readonly kind: Kind; readonly seconds: number; readonly opacity: number; readonly ghosts: number; readonly z?: number}> = ({view, kind, seconds, opacity, ghosts, z = KIND[kind].z}) => {
  const {gait, load, start, light, ink} = KIND[kind];
  if (opacity <= 0.01) return null;
  const pose = (s: number) => runnerPose(gait, phaseAt(gait, s, start));
  // Flashes go off at fixed times and stay where they happened as the ground moves on
  const latest = Math.floor(seconds / FLASH);
  const flashes = Array.from({length: 7}, (_, i) => (latest - 6 + i) * FLASH);
  const trail = Array.from({length: 54}, (_, i) => seconds - 1.9 + (i / 53) * 1.9);
  const lane = laneView(view, 0, z);
  return (
    <g opacity={opacity}>
      <RunnerShadow view={lane} pose={pose(seconds)} strength={0.9} />
      {flashes.map((at) => {
        const age = (seconds - at) / FLASH;
        const strength = clamp(1 - age / 7, 0, 1) ** 1.5 * 0.34 * ghosts * clamp(age / 0.5, 0, 1);
        return strength < 0.015 ? null : (
          <g key={at} opacity={strength}>
            <Runner3D view={laneView(view, -gone(gait, seconds - at), z)} pose={pose(at)} load={0} />
          </g>
        );
      })}
      {JOINTS.map(({of, weight}, j) => {
        const pts = trail.map((s) => lane.project(add3(of(pose(s)), v3(-gone(gait, seconds - s), 0, 0))));
        return (
          <g key={j} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <path key={k} d={pathOf(pts.slice(k * 9, k * 9 + 10), false)} stroke={k > 3 ? light : ink} strokeWidth={lerp(2, 4.5, k / 5)} opacity={weight * lerp(0.08, 0.95, k / 5) * ghosts} />
            ))}
          </g>
        );
      })}
      <Runner3D view={lane} pose={pose(seconds)} load={load} />
      {JOINTS.map(({of}, j) => {
        const p = lane.project(of(pose(seconds)));
        return <circle key={j} cx={p.x} cy={p.y} r={Math.max(4, 19 * p.k)} fill={color.chalk} stroke={ink} strokeWidth={3} opacity={ghosts} />;
      })}
    </g>
  );
};

/** A measured lane: edges, and a tick every half metre that passes at that runner's own speed */
const Lane: React.FC<{readonly view: View; readonly kind: Kind; readonly seconds: number; readonly opacity: number}> = ({view, kind, seconds, opacity}) => {
  const {gait, z, ink} = KIND[kind];
  if (opacity <= 0.01) return null;
  const [back, front] = [-3600, 2200];
  const shift = mod(gone(gait, seconds), 2000);
  const at = (x: number, dz: number) => v3(x, GROUND, z + dz);
  const fade = (x: number) => clamp(Math.min(x - back, front - x) / 900, 0, 1);
  const edge = (dz: number) => Array.from({length: 24}, (_, i) => lerp(back, front, i / 24)).map((x) => <path key={`${dz}${x}`} d={face(view, [at(x, dz), at(x + (front - back) / 24 + 4, dz), at(x + (front - back) / 24 + 4, dz + 14), at(x, dz + 14)])} opacity={fade(x)} />);
  return (
    <g opacity={opacity}>
      <g fill={ink}>{edge(-LANE.half)}{edge(LANE.half)}</g>
      <g fill={color.mist}>
        {Array.from({length: 14}, (_, i) => {
          const x = front + 400 - shift - i * 500;
          const long = i % 4 === 0;
          return x < back ? null : <path key={i} d={face(view, [at(x, LANE.half), at(x + 16, LANE.half), at(x + 16, LANE.half - (long ? 190 : 90)), at(x, LANE.half - (long ? 190 : 90))])} opacity={0.75 * fade(x)} />;
        })}
      </g>
    </g>
  );
};

/** Heart rate as a wall standing along the far edge of the lane: the height is the effort, and it streams back with the ground */
const WALL = 1150;
const Wall: React.FC<{readonly view: View; readonly kind: Kind; readonly seconds: number; readonly opacity: number}> = ({view, kind, seconds, opacity}) => {
  const {z, ink, deep} = KIND[kind];
  const since = seconds - C.demand;
  if (opacity <= 0.01 || since <= 0) return null;
  const [length, edge, n] = [2050, z - LANE.half, 46];
  const span = Math.min(length, since * 1150);
  const height = (s: number) => {
    const rate = heartRate(kind, s);
    const beat = mod(s * (rate / 60) * SLOW, 1);
    return WALL * clamp((rate - 60) / (MAX_HEART - 60), 0, 1) + 90 * Math.exp(-(((beat - 0.5) / 0.07) ** 2)) - 35 * Math.exp(-(((beat - 0.62) / 0.05) ** 2));
  };
  const pts = Array.from({length: n * 4 + 1}, (_, i) => {
    const back = (i / (n * 4)) * span;
    return {x: -back + 250, h: height(Math.max(0, since - back / 1150))};
  });
  const top = pts.map((p) => v3(p.x, GROUND - p.h, edge));
  const foot = (x: number) => v3(x, GROUND, edge);
  return (
    <g opacity={opacity}>
      {Array.from({length: n}, (_, i) => {
        const part = top.slice(i * 4, i * 4 + 5);
        return <path key={i} d={face(view, [...part, foot(part[4]!.x), foot(part[0]!.x)])} fill={deep} stroke={deep} strokeWidth={0.6} opacity={0.62 * (1 - i / n) ** 0.8} />;
      })}
      {Array.from({length: n}, (_, i) => (
        <path key={i} d={pathOf(top.slice(i * 4, i * 4 + 5).map(view.project), false)} fill="none" stroke={ink} strokeWidth={6} strokeLinecap="round" opacity={1 - (i / n) ** 2} />
      ))}
    </g>
  );
};

const words = {fontFamily, letterSpacing: '-0.02em'} as const;
/** What the runner feels, written beside their lane */
const Reading: React.FC<{readonly kind: Kind; readonly seconds: number; readonly opacity: number; readonly at: {readonly x: number; readonly y: number}}> = ({kind, seconds, opacity, at}) => {
  const {light} = KIND[kind];
  const rate = Math.round(heartRate(kind, Math.max(0, seconds - C.demand)));
  const beat = mod((seconds - C.demand) * (rate / 60) * SLOW, 1);
  return opacity <= 0.01 ? null : (
    <g opacity={opacity} transform={`translate(${at.x} ${at.y})`}>
      <text style={{...words, fontWeight: 700, fontSize: 40}} fill={light}>{kind === 'easy' ? 'Easy run' : 'Harder run'}</text>
      <text y={98} style={{...words, fontWeight: 200, fontSize: 104, letterSpacing: '-0.06em', fontVariantNumeric: 'tabular-nums'}} fill={color.chalk}>{rate}</text>
      <circle cx={232} cy={64} r={11 + 9 * Math.exp(-beat * 5)} fill={KIND[kind].ink} />
      <text y={142} style={{...words, fontWeight: 400, fontSize: 28}} fill={color.mist}>beats a minute</text>
      <text y={190} style={{...words, fontWeight: 400, fontSize: 32}} fill={color.chalk} opacity={progress(seconds, C.demand + 1.1, 0.5)}>{kind === 'easy' ? 'Able to chat' : 'Only a few words'}</text>
    </g>
  );
};

/** One run as a solid block: length is minutes, height is effort */
const DAY = 620;
const SIDE = interpolateRgb(color.coral, color.coralDeep)(0.5);
const Block: React.FC<{readonly view: View; readonly x: number; readonly z: number; readonly minutes: number; readonly hard: boolean; readonly grow: number; readonly dim: number}> = ({view, x, z, minutes, hard, grow, dim}) => {
  if (grow <= 0) return null;
  const ink = hard ? KIND.hard : KIND.easy;
  const [w, d, h] = [lerp(40, 470, grow), (minutes / 45) * 760, (hard ? 620 : 300) * grow];
  const [x0, x1, z0, z1, t] = [x - w / 2, x + w / 2, z + 380 - d, z + 380, GROUND - h];
  const p = (a: number, b: number, c: number) => v3(a, b, c);
  return (
    <g opacity={dim}>
      <path d={face(view, [p(x0, GROUND, z1), p(x1, GROUND, z1), p(x1, GROUND, z0), p(x0, GROUND, z0)])} fill={color.carbon} opacity={0.5} stroke={color.carbon} strokeWidth={10} strokeLinejoin="round" />
      <path d={face(view, [p(x1, t, z0), p(x1, t, z1), p(x1, GROUND, z1), p(x1, GROUND, z0)])} fill={hard ? color.coralDeep : color.tealDeep} />
      <path d={face(view, [p(x0, t, z1), p(x1, t, z1), p(x1, GROUND, z1), p(x0, GROUND, z1)])} fill={hard ? SIDE : color.suit} />
      <path d={face(view, [p(x0, t, z0), p(x1, t, z0), p(x1, t, z1), p(x0, t, z1)])} fill={ink.ink} />
    </g>
  );
};

const PITCH = 1010;
const Weeks: React.FC<{readonly view: View; readonly seconds: number}> = ({view, seconds}) => {
  if (seconds < C.week) return null;
  const x = (day: number) => (day - 3) * DAY;
  // Later weeks appear behind the first, and everything is drawn from the back forwards
  return (
    <g>
      {Array.from({length: WEEKS}, (_, i) => WEEKS - 1 - i).map((w) => {
        const start = w === 0 ? C.week + 0.1 : C.build + (w - 1) * 0.24;
        const z = 900 - w * PITCH;
        const row = progress(seconds, start, 0.5);
        return (
          <g key={w}>
            {Array.from({length: 7}, (_, d) => (
              <path key={d} d={face(view, [v3(x(d) - 235, GROUND, z + 380), v3(x(d) + 235, GROUND, z + 380), v3(x(d) + 235, GROUND, z - 380), v3(x(d) - 235, GROUND, z - 380)])} fill={color.panel} opacity={0.42 * row * lerp(1, 0.55, w / WEEKS)} />
            ))}
            {WEEK.map((run) => (
              <Block key={run.day} view={view} x={x(run.day)} z={z} minutes={run.minutes} hard={run.hard} grow={progress(seconds, start + 0.12 + run.day * (w === 0 ? 0.13 : 0.04), 0.7)} dim={1} />
            ))}
          </g>
        );
      })}
    </g>
  );
};

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const Days: React.FC<{readonly view: View; readonly opacity: number}> = ({view, opacity}) => (
  <g opacity={opacity}>
    {DAYS.map((d, i) => {
      const p = view.project(v3((i - 3) * DAY, GROUND, 900 + 560));
      return <text key={i} x={p.x} y={p.y + 12} textAnchor="middle" fill={color.mist} style={{...words, fontWeight: 400, fontSize: 32}}>{d}</text>;
    })}
  </g>
);

export const Laboratory: React.FC<{readonly audio?: boolean}> = ({audio = true}) => {
  const f = useCurrentFrame();
  const s = f / 30;
  const view = viewFrom(cameraOn(s));
  const leave = 1 - progress(s, C.week - 0.25, 0.7, io);
  const second = progress(s, C.split - 0.2, 0.9) * leave;
  const wall = progress(s, C.demand, 0.4) * leave;
  const easyMinutes = WEEK.filter((r) => !r.hard).reduce((sum, r) => sum + r.minutes, 0);
  return (
    <AbsoluteFill>
      <Stage y={760} warm={0.34 * second} />
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        {/* The scene steps back behind the readouts, so nothing runs through the words */}
        <defs>
          <linearGradient id="aside" gradientUnits="userSpaceOnUse" x1={300} x2={560} y1={0} y2={0}>
            <stop offset={0} stopColor="#fff" stopOpacity={lerp(1, 0.06, wall)} />
            <stop offset={1} stopColor="#fff" />
          </linearGradient>
          <mask id="scene" maskUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <rect width={1080} height={1920} fill="url(#aside)" />
          </mask>
        </defs>
        <g mask="url(#scene)">
          <Wall view={view} kind="hard" seconds={s} opacity={wall} />
          <Lane view={view} kind="hard" seconds={s} opacity={second} />
          <Plate view={view} kind="hard" seconds={s} opacity={second} ghosts={lerp(1, 0.38, wall)} />
          <Wall view={view} kind="easy" seconds={s} opacity={wall} />
          <Lane view={view} kind="easy" seconds={s} opacity={leave * progress(s, 1.7, 0.8)} />
          <Plate view={view} kind="easy" seconds={s} opacity={leave} ghosts={lerp(1, 0.38, wall)} />
        </g>
        <Weeks view={view} seconds={s} />
        <Plate view={view} kind="easy" seconds={s} opacity={progress(s, C.end - 0.35, 0.9)} ghosts={0.8} z={LANE.last} />
        <Days view={view} opacity={progress(s, C.week + 0.9, 0.4) * (1 - progress(s, C.build, 0.4))} />
        <Reading kind="hard" seconds={s} opacity={wall} at={{x: 80, y: 420}} />
        <Reading kind="easy" seconds={s} opacity={wall} at={{x: 80, y: 900}} />
      </svg>
      <LabMark />
      <Note opacity={progress(s, C.demand + 0.2, 0.5) * (1 - progress(s, C.week - 0.3, 0.3))}>Example runner, maximum heart rate 190</Note>
      <Note opacity={progress(s, C.week + 0.4, 0.5) * (1 - progress(s, C.end - 0.3, 0.3))}>Example plan</Note>
      <SignOff from={Math.round((C.end + 0.3) * 30)} />
      <Say
        lines={[
          {text: 'Why running *slower*', from: 0, to: 72},
          {text: 'can help you run *faster*', from: 8, to: 74},
          {text: 'Same runner, *two efforts*', from: 82, to: C.week * 30 - 8, size: 62},
          {text: 'Easy is *repeatable*', from: C.week * 30 + 8, to: C.build * 30 + 2, size: 62},
          {text: 'Hard sessions usually need more recovery', from: C.week * 30 + 24, to: C.build * 30 + 4, size: 38, gap: 16, tone: color.mist},
          {text: `*${easyMinutes * WEEKS} easy minutes* in 8 weeks`, from: C.build * 30 + 10, to: C.end * 30, size: 62},
          {text: 'Easy runs build the *volume*', from: C.end * 30 + 4, to: 9999, size: 62},
          {text: 'Harder runs build *on it*', from: C.end * 30 + 16, to: 9999, size: 62},
        ]}
      />
      {audio ? <LabSound cues={[{name: 'crane', sound: 'whoosh-low', at: 2, level: -30}, {name: 'demand', sound: 'chime', at: 3.5, level: -28}, {name: 'week', sound: 'swish', at: 7.3, level: -31}, {name: 'end', sound: 'chime-2', at: 11.9, level: -29}]} /> : null}
    </AbsoluteFill>
  );
};
