import {useCallback, useMemo} from 'react';
import {AbsoluteFill, Easing, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Word} from '../../audio/manifest';
import {fontFamily} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {clamp, lerp, mod} from '../../motion/vec';
import {runnerPose} from '../../space/runnerPose';
import {chestOf, mouthOf} from '../../lab/anatomy/chest';
import {makeHeart, makeLungs} from '../../lab/anatomy/heart';
import {BEFORE, SLOTS, makeMuscle} from '../../lab/anatomy/muscle';
import {VESSEL_LENS, followOxygen, makeVessel} from '../../lab/anatomy/vessel';
import {GrainCanvas} from '../../lab/grains/GrainCanvas';
import {cloud, paint, put, rgb, scatter, smooth, travel, type Cloud, type Plate} from '../../lab/grains/cloud';
import {makeFigure} from '../../lab/grains/figure';
import {makeFloor} from '../../lab/grains/floor';
import {makeLetters} from '../../lab/grains/letters';
import {makeSpeech} from '../../lab/grains/speech';
import {makeStrata} from '../../lab/grains/strata';
import {Room, Shade} from '../../lab/stage/Room';
import {Scene3D, aimWith} from '../../lab/stage/Scene3D';
import {between, lensFrom, type Place, type Shot} from '../../lab/stage/lens';
import {END} from '../../lab/type/LabEnd';
import {Label} from '../../lab/type/Words';
import type {LabEpisode01Props} from './schema';
import {BEAT, SLOW, journeysOf, moved, type LabTimeline} from './timeline';

/** 0 to 1 over a stretch of the film, in seconds */
const part = (t: number, from: number, over: number) => smooth((t - from) / over);
const FIGURE = 20000;
/** Which of the 26 runs in the picture are harder ones. A picture of "some", not a prescription. */
const HARD = [4, 10, 15, 21];
const CHALK = rgb(color.chalk);
const CORAL = rgb(color.coral);
const CORAL_LIGHT = rgb(color.coralLight);

/** Where the two runners stand: side by side across the picture, whatever the angle */
const PAIR_ORBIT = 40;
const across = (d: number): Place => [Math.cos((PAIR_ORBIT * Math.PI) / 180) * d, 0, -Math.sin((PAIR_ORBIT * Math.PI) / 180) * d];
const [LEFT, RIGHT] = [across(-0.6), across(0.6)];

const makeKit = () => {
  const strata = makeStrata({n: 15600, runs: 26, hard: HARD});
  return {
    figure: makeFigure(FIGURE),
    strata,
    letters: makeLetters(FIGURE, 'LAB', END.letters),
    speech: makeSpeech(2600),
    luck: scatter('film', FIGURE + 1000),
    floor: makeFloor(4200),
    // When each run is laid down: an uneven rhythm, because weeks are
    starts: (() => {
      let at = 0;
      const gaps = Array.from({length: strata.runs}, (_, j) => (at += 0.55 + ((j * 0.618) % 1) * 0.9));
      return gaps.map((g) => g / at);
    })(),
    tops: Array.from({length: FIGURE}, (_, i) => strata.onTop(i)),
  };
};
/** Built once for each browser tab: the seats, the layers and the letters never change */
let built: ReturnType<typeof makeKit> | null = null;
const buildKit = () => (built ??= makeKit());

/**
 * The whole film is one camera and one set of grains. The runner, the ground
 * and the closing letters are the same grains finding new places. Only the
 * heart, the blood and the muscle are drawn with Three.js.
 */
export const Film: React.FC<{readonly line: LabTimeline; readonly words: readonly Word[]; readonly content: LabEpisode01Props}> = ({line, words, content}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const {cue, shot} = line;

  const kit = useMemo(buildKit, []);
  const trips = useMemo(() => journeysOf(line), [line]);

  const world = useMemo(() => {
    /** The easy runner, who the camera goes into */
    const easyPose = (s: number) => runnerPose(trips.easy.gait(0), trips.easy.phase(moved(line, s)));
    const shots = (s: number): Shot => {
      const open: Shot = {target: [0.02, 1.16, 0], orbit: 50, height: -6, distance: 3.5, fov: 30, lift: 120, shift: 40};
      const wide: Shot = {target: [0, 0.93, 0], orbit: 26, height: 3, distance: 6.5, fov: 30, lift: 190};
      const pair: Shot = {target: [0, 0.92, 0], orbit: PAIR_ORBIT, height: 5, distance: 8.3, fov: 30, lift: 250};
      const settle = Easing.out(Easing.cubic)(clamp(s / (cue.slow + 1.4), 0, 1));
      const first = between(open, {...wide, orbit: 26 + s * 2}, settle);
      if (s < shot.pair) return first;
      const two = between({...wide, orbit: 26 + shot.pair * 2}, {...pair, orbit: PAIR_ORBIT - 3 + 1.1 * (s - shot.pair)}, Easing.inOut(Easing.cubic)(clamp((s - shot.pair) / 1.5, 0, 1)));
      // Then the camera goes to the easy runner
      const follow: Shot = {target: [RIGHT[0], 0.94, RIGHT[2]], orbit: 47 + 1.5 * (s - cue.easy), height: 4, distance: 6.3, fov: 30, lift: 205};
      const with1 = between(two, follow, Easing.inOut(Easing.cubic)(clamp((s - cue.easy - 0.5) / 1.9, 0, 1)));
      if (s < shot.dive) return with1;
      const heart = chestOf(easyPose(s), RIGHT).at;
      const inside: Shot = {target: heart, orbit: 72, height: 8, distance: 0.84, fov: 30, lift: 205};
      const near = Easing.bezier(0.6, 0, 0.15, 1)(clamp((s - shot.dive) / 1.9, 0, 1));
      const through = Easing.in(Easing.cubic)(clamp((s - shot.vessel + 0.55) / 0.75, 0, 1));
      return between(between(with1, inside, near), {...inside, target: [heart[0] - 0.005, heart[1] + 0.05, heart[2]], distance: 0.13}, through);
    };
    return {easyPose, shots};
  }, [trips, line, cue, shot]);

  /** The two runners, before the camera goes inside */
  const runners = useCallback(
    (s: number): Cloud => {
      const {figure} = kit;
      const lens = lensFrom(world.shots(s));
      const sm = s * SLOW;
      const split = part(s, shot.pair + 0.25, 1.35);
      const hardSkin = () => figure.skinAt(runnerPose(trips.hard.gait(sm), trips.hard.phase(sm)));
      const toHard = part(s, cue.slow - 0.1, 0.9) * (1 - part(s, shot.pair, 1));
      const tough = {heat: part(s, shot.pair, 1), shed: part(s, shot.pair + 0.1, 1.2), seconds: s};
      const join = part(s, cue.easy + 0.35, 1.5);
      const near = part(s, shot.dive + 0.2, 1.5);
      const stand: Place = [LEFT[0] * part(s, shot.pair, 1.4), 0, LEFT[2] * part(s, shot.pair, 1.4)];
      const look = {opacity: 1.2, focus: lens.distance, aperture: lerp(lerp(26, 8, part(s, 0, 2.4)), 26, near), seconds: s};
      const one = () => figure.draw(hardSkin(), lens, {...look, ...tough, stand, shed: Math.max(tough.shed, 0.16 * (1 - toHard))});
      if (split <= 0) return one();
      const easySkin = figure.skinAt(world.easyPose(s));
      const two = () => {
        const c = figure.draw(hardSkin(), lens, {...look, ...tough, stand, step: 2, offset: 0, grain: 7.2});
        return figure.draw(easySkin, lens, {...look, heat: 0, stand: RIGHT, step: 2, offset: 1, grain: 7.2}, c);
      };
      if (split < 1) return travel(one(), two(), (i) => split * 1.5 - kit.luck[i]! * 0.5, 0.35);
      if (join <= 0) return two();
      const window = {at: chestOf(world.easyPose(s), RIGHT).at, radius: 0.084 * part(s, shot.dive + 0.55, 1.15)};
      const whole = figure.draw(easySkin, lens, {...look, heat: 0, stand: RIGHT, grain: lerp(4.9, 2.1, near), window});
      return join < 1 ? travel(two(), whole, (i) => join * 1.5 - kit.luck[i]! * 0.5, 0.3) : whole;
    },
    [kit, world, trips, shot, cue],
  );

  /** Breath, in puffs from the mouth: quick and big when it is hard, slow and small when it is easy */
  const breath = useCallback(
    (s: number): Cloud => {
      const c = cloud(220);
      const seen = part(s, shot.pair + 1.2, 0.7) * (1 - part(s, cue.easy + 0.5, 0.7));
      if (seen <= 0) return c;
      const lens = lensFrom(world.shots(s));
      const sm = s * SLOW;
      const hardAt = mouthOf(runnerPose(trips.hard.gait(sm), trips.hard.phase(sm)), LEFT);
      const easyAt = mouthOf(world.easyPose(s), RIGHT);
      for (let i = 0; i < 220; i++) {
        const tough = i < 150;
        const at = tough ? hardAt : easyAt;
        const l = kit.luck[i]!;
        const age = mod(s * (tough ? 1.5 : 0.55) + (tough ? 0 : 0.3) + (i % 3) * 0.05, 1);
        const reach = (tough ? 0.42 : 0.22) * age ** 0.7 * (0.5 + 0.8 * l);
        const wide = (kit.luck[i + 300]! - 0.5) * reach * 0.9;
        const [x, y, , k] = lens.see(at[0] + reach, at[1] + wide + age * 0.03, at[2] + (kit.luck[i + 600]! - 0.5) * reach * 0.8);
        put(c, i, x, y, k * 0.0085 * (0.6 + 0.8 * l), seen * Math.sin(Math.PI * age ** 0.6) * 0.8, CHALK);
      }
      return c;
    },
    [kit, world, trips, shot, cue],
  );

  /** The muscle camera: starts among the strands and eases back */
  const muscleShot = useCallback(
    (s: number): Shot => {
      const settle = Easing.out(Easing.cubic)(clamp((s - shot.muscle + 0.2) / 2.2, 0, 1));
      const away = Easing.inOut(Easing.quad)(clamp((s - shot.build + 0.3) / 1.4, 0, 1));
      return {target: [0, 0, 0], orbit: lerp(-30, 17, smooth((s - shot.muscle) / (shot.build - shot.muscle))), height: lerp(12, 6, settle), distance: lerp(7, 15.2, settle) * (1 + 0.5 * away), fov: 34, lift: 170};
    },
    [shot],
  );
  /** Energy leaving the mitochondria: small warm lights that rise and fade */
  const sparks = useCallback(
    (s: number): Cloud => {
      const n = kit.strata.n;
      const c = cloud(n);
      const lens = lensFrom(muscleShot(s));
      const awake = part(s, cue.energy - 0.15, 0.7);
      const many = lerp(0.07, 0.17, part(s, cue.sustain, 2));
      for (let i = 0; i < n; i++) {
        const l = kit.luck[i]!;
        const slot = SLOTS[i % SLOTS.length]!;
        const grown = slot.order >= BEFORE ? part(s, cue.sustain + (slot.order - BEFORE) * 0.2, 0.8) : 1;
        const shown = (i * 0.6180339) % 1 < many;
        const age = mod(s * (0.3 + 0.25 * l) + l * 17, 1);
        const a = l * 97;
        const wide = 0.2 + age * 0.55;
        const [x, y, , k] = lens.see(slot.at.x + Math.cos(a) * wide, slot.at.y + Math.sin(a * 1.7) * 0.5 + age * 1.5, slot.at.z + 0.4 + 0.3 * Math.sin(a));
        put(c, i, x, y, clamp(k * 0.055 * (0.5 + l), 2.4, 8), shown ? awake * grown * Math.sin(Math.PI * age) * 0.95 : 0, CORAL_LIGHT);
      }
      return c;
    },
    [kit, muscleShot, cue],
  );

  const groundShot = useCallback(
    (s: number): Shot => {
      const h = kit.strata.height;
      const g = part(s, shot.build, shot.stand - shot.build);
      const low: Shot = {target: [0, h * 0.5, 0], orbit: lerp(36, 24, g), height: lerp(20, 13, g), distance: 6.9, fov: 30, lift: 190, shift: 34};
      const talk: Shot = {target: [0.34, h + 0.8, 0], orbit: 22, height: 5, distance: 8.4, fov: 30, lift: 205};
      return between(low, {...talk, orbit: 22 - 1.2 * (s - shot.stand)}, Easing.inOut(Easing.cubic)(clamp((s - shot.stand + 0.1) / 1.7, 0, 1)));
    },
    [kit, shot],
  );
  const laid = useCallback((j: number) => shot.build + 0.15 + kit.starts[j]! * (shot.stand - shot.build - 1.5), [kit, shot]);

  const ground = useCallback(
    (s: number): Cloud => {
      const {strata} = kit;
      const gone = part(s, shot.close, 1.5);
      const built = Array.from({length: strata.runs}, (_, j) => smooth((s - laid(j) - 0.5) / 0.4)).reduce((a, b) => a + b, 0);
      const glow = part(s, cue.harder - 0.1, 0.5) * (1 - part(s, cue.notEvery - 0.1, 0.5)) - part(s, cue.notEvery + 0.1, 0.5) * (1 - part(s, shot.stand - 0.2, 0.8));
      const flow = s > shot.stand ? trips.after.travel(s * SLOW) / 1000 : 0;
      const lying = strata.draw(lensFrom(groundShot(s)), {glow, flow, built, opacity: lerp(1, 0.8, part(s, shot.stand, 1))});
      if (built < strata.runs - 0.01) {
        // Grains that wait their turn thin out behind the words at the top
        const waiting = sparks(s);
        const calm = part(s, shot.build + 0.2, 1);
        for (let i = 0; i < waiting.n; i++) waiting.alpha[i]! *= 1 - calm * (1 - 0.42 * smooth((waiting.y[i]! - 400) / 160));
        return travel(waiting, lying, (i) => (s - laid(strata.run(i)) - strata.luck[i]! * 0.32) / 0.75, 0.3);
      }
      if (gone <= 0) return lying;
      // The ground becomes the signature divider
      const bars = cloud(strata.n);
      const {x, y, width, height} = END.divider;
      const tones = [rgb(color.teal), CORAL, CHALK];
      for (let i = 0; i < strata.n; i++) {
        const u = kit.luck[i]!;
        const third = Math.min(2, Math.floor(u * 3));
        const bar = (width - 26) / 3;
        put(bars, i, x + third * (bar + 13) + (u * 3 - third) * bar, y + height / 2 + (strata.luck[i]! - 0.5) * height, 3, i % 4 ? 0 : 0.9, tones[third]!);
      }
      const fade = 1 - part(s, shot.close + 1.7, 0.5);
      for (let i = 0; i < bars.n; i++) bars.alpha[i]! *= fade;
      return travel(lying, bars, (i) => gone * 1.4 - strata.luck[i]! * 0.4, 0.3);
    },
    [kit, shot, cue, trips, laid, sparks, groundShot],
  );

  const runnerAgain = useCallback(
    (s: number): Cloud => {
      const {figure, strata, tops, letters, luck} = kit;
      const lens = lensFrom(groundShot(s));
      const sm = s * SLOW;
      const skin = figure.skinAt(runnerPose(trips.after.gait(sm), trips.after.phase(sm)));
      const body = figure.draw(skin, lens, {heat: 0, opacity: 1.3, stand: [0, strata.height + 0.004, 0], grain: 6.6, aperture: 5, seconds: s, shed: 0.12});
      const gone = part(s, shot.close, 1.9);
      if (gone > 0) return travel(body, letters, (i) => gone * 1.5 - luck[i]! * 0.5, 0.42);
      const rise = (s - shot.stand) / 1.9;
      if (rise >= 1) return body;
      const seed = cloud(figure.n);
      for (let i = 0; i < figure.n; i++) {
        const [x, y, , k] = lens.see(...tops[i]!);
        put(seed, i, x, y, k * 0.004, 0, [body.r[i]!, body.g[i]!, body.b[i]!]);
      }
      // Feet first, then legs, body and head
      return travel(seed, body, (i) => rise * 1.9 - (skin.at[i * 3 + 1]! / 1.8) * 0.75 - luck[i]! * 0.15, 0.25);
    },
    [kit, shot, trips, groundShot],
  );

  const bubble = useCallback(
    (s: number): Cloud | null => {
      const open = part(s, cue.aim - 0.25, 1.1) * (1 - part(s, shot.close - 0.3, 0.7));
      if (open <= 0) return null;
      const sm = s * SLOW;
      const m = mouthOf(runnerPose(trips.after.gait(sm), trips.after.phase(sm)), [0, kit.strata.height, 0]);
      const [x, y] = lensFrom(groundShot(s)).see(...m);
      return kit.speech({x: 756, y: 480 + Math.sin(s * 1.3) * 5, w: 440, h: 206}, [x, y], open, s, words);
    },
    [kit, cue, shot, trips, groundShot, words],
  );

  const floor = useCallback(
    (s: number): Cloud => {
      const inside = s > shot.vessel - 0.2 && s < shot.build + 0.3;
      if (inside) return cloud(0);
      const late = s >= shot.build;
      const lens = lensFrom(late ? groundShot(s) : world.shots(s));
      const opacity = late ? part(s, shot.build + 0.3, 1.5) * (1 - part(s, shot.close, 1.2)) : 1 - part(s, shot.dive + 0.1, 0.8);
      const sm = s * SLOW;
      const travel1 = late ? trips.after.travel(s > shot.stand ? sm : shot.stand * SLOW) : s < cue.easy ? trips.hard.travel(sm) : trips.hard.travel(cue.easy * SLOW) + trips.easy.travel(sm) - trips.easy.travel(cue.easy * SLOW);
      const to = part(s, cue.easy + 0.5, 1.9);
      return kit.floor(lens, {travel: travel1 / 1000, opacity, at: late ? [0, 0] : [RIGHT[0] * to, RIGHT[2] * to], glow: lerp(2.2, 2.9, part(s, shot.pair, 1))});
    },
    [kit, world, trips, groundShot, shot, cue],
  );

  const draw = useCallback(
    (to: Plate, s: number) => {
      // Film shutter: each grain is drawn from where it was a moment ago
      const ago = Math.max(0, s - 1 / 90);
      paint(to, floor(s), floor(ago));
      if (s < shot.vessel + 0.15) {
        const leave = 1 - part(s, shot.vessel - 0.3, 0.35);
        paint(to, runners(s), runners(ago), leave);
        paint(to, breath(s), breath(ago));
      } else if (s > shot.vessel && s < shot.build) {
        if (s > cue.energy - 0.2) paint(to, sparks(s), sparks(ago));
      } else {
        paint(to, ground(s), ground(ago));
        if (s > shot.stand) paint(to, runnerAgain(s), runnerAgain(ago));
        const b = bubble(s);
        if (b) paint(to, b);
      }
    },
    [floor, runners, breath, sparks, ground, runnerAgain, bubble, shot, cue],
  );

  const inside = part(t, shot.dive + 0.3, 1.2) * (1 - part(t, shot.build, 1));
  const warm = part(t, shot.pair, 1) * 0.35 * (1 - part(t, cue.easy, 1)) + 0.75 * part(t, shot.dive + 0.4, 1.2) * (1 - part(t, shot.muscle - 0.2, 0.6));
  const groundSee = (s: number, p: Place) => {
    const [x, y] = lensFrom(groundShot(s)).see(...p);
    return [x, y] as const;
  };
  const layer = (j: number) => groundSee(t, kit.strata.corner(j));
  return (
    <AbsoluteFill>
      <Room x={lerp(560, 540, inside)} y={760} warm={warm} drift={t * 46} dust={1 - 0.7 * inside} />
      {t > shot.dive + 0.3 && t < shot.vessel + 0.25 ? <Heart t={t} shotOf={world.shots} pose={world.easyPose} line={line} /> : null}
      {t > shot.muscle - 0.3 && t < shot.build + 1.1 ? <Muscle t={t} shotOf={muscleShot} line={line} /> : null}
      {t > shot.vessel - 0.3 && t < shot.muscle + 0.45 ? <Vessel t={t} line={line} /> : null}
      <GrainCanvas draw={draw} />
      <Shade words={1 - part(t, shot.close + 0.4, 1)} top={lerp(0.35, 1, inside) * (1 - part(t, shot.close, 1))} />
      {t > shot.vessel && t < shot.muscle ? <Oxygen t={t} line={line} label={content.oxygenLabel} /> : null}
      <Rise from={shot.build + 1.2} until={shot.stand} t={t} label={content.riseLabel} foot={groundSee(t, [-kit.strata.width / 2, 0, kit.strata.depth / 2])} head={groundSee(t, [-kit.strata.width / 2, kit.strata.height * kit.starts.filter((_, j) => laid(j) + 0.7 < t).length / kit.strata.runs, kit.strata.depth / 2])} />
      <Label title={content.layerHard} tone={color.coralLight} side="right" at={[985, 480]} to={layer(10)} from={cue.harder} until={shot.stand} />
      <Label title={content.layerEasy} tone={color.tealLight} side="right" at={[985, 1085]} to={layer(6)} from={cue.notEvery} until={shot.stand} />
    </AbsoluteFill>
  );
};

/** A fine line that grows with the ground: what the picture is a picture of */
const Rise: React.FC<{readonly t: number; readonly from: number; readonly until: number; readonly label: string; readonly foot: readonly [number, number]; readonly head: readonly [number, number]}> = ({t, from, until, label, foot, head}) => {
  const p = part(t, from, 0.6) * (1 - part(t, until - 0.3, 0.3));
  if (p <= 0) return null;
  const x = foot[0] - 26;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', opacity: p}}>
      <path d={`M${x} ${foot[1]}V${head[1]}M${x - 11} ${head[1] + 14}L${x} ${head[1]}L${x + 11} ${head[1] + 14}`} fill="none" stroke={color.chalk} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <text x={x - 11} y={head[1] - 26} fill={color.chalk} fontFamily={fontFamily} fontWeight={700} fontSize={40} letterSpacing="-0.02em">{label}</text>
    </svg>
  );
};

type Pose = ReturnType<typeof runnerPose>;
const Heart: React.FC<{readonly t: number; readonly shotOf: (s: number) => Shot; readonly pose: (s: number) => Pose; readonly line: LabTimeline}> = ({t, shotOf, pose, line: {shot}}) => {
  const {heart, chest} = useMemo(() => {
    const [h, lungs] = [makeHeart(), makeLungs()];
    const both = h.group.clone(false).add(h.group, lungs.group);
    both.matrixAutoUpdate = false;
    return {heart: h, chest: both};
  }, []);
  chest.matrix.copy(chestOf(pose(t), RIGHT).matrix);
  heart.beat(mod((t - shot.dive - 0.6) / BEAT, 1));
  return <Scene3D object={chest} aim={aimWith(lensFrom(shotOf(t)))} opacity={part(t, shot.dive + 0.5, 0.6) * (1 - part(t, shot.vessel - 0.15, 0.35))} />;
};

// The picture and its label follow the same red cell, so they share one vessel
let vesselOnce: ReturnType<typeof makeVessel> | undefined;
const sharedVessel = () => (vesselOnce ??= makeVessel());

/** One oxygen dot, named. Drawn over the shade, so the word stays bright. */
const Oxygen: React.FC<{readonly t: number; readonly line: LabTimeline; readonly label: string}> = ({t, line: {shot}, label}) => {
  const [from, until] = [shot.vessel + 0.35, shot.muscle - 0.05];
  const spot = useMemo(() => followOxygen(sharedVessel(), from - shot.vessel + 0.5, until - shot.vessel + 0.5), [from, until, shot.vessel])(t - shot.vessel + 0.5);
  return <Label title={label} side="right" at={[950, 560]} to={[spot.x, spot.y]} from={from} until={until} quiet />;
};

const Vessel: React.FC<{readonly t: number; readonly line: LabTimeline}> = ({t, line: {shot}}) => {
  const vessel = useMemo(sharedVessel, []);
  const s = t - shot.vessel + 0.5;
  return (
    <Scene3D
      object={vessel.group}
      opacity={part(t, shot.vessel - 0.25, 0.35) * (1 - part(t, shot.muscle - 0.05, 0.45))}
      zoom={1 + 0.7 * Easing.in(Easing.cubic)(clamp((t - shot.muscle + 0.35) / 0.8, 0, 1))}
      aim={(camera) => {
        camera.fov = VESSEL_LENS;
        camera.clearViewOffset();
        vessel.update(s, camera);
      }}
    />
  );
};

const Muscle: React.FC<{readonly t: number; readonly shotOf: (s: number) => Shot; readonly line: LabTimeline}> = ({t, shotOf, line: {shot, cue}}) => {
  const muscle = useMemo(makeMuscle, []);
  muscle.update(t - shot.muscle, clamp((t - cue.sustain) / 2.4, 0, 1));
  return <Scene3D object={muscle.group} aim={aimWith(lensFrom(shotOf(t)))} opacity={part(t, shot.muscle - 0.25, 0.45) * (1 - part(t, shot.build + 0.1, 0.95))} />;
};
