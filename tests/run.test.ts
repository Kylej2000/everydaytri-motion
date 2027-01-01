import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {plan} from '../scripts/audio/elevenlabs';
import {originalsDir, otherOriginals} from '../scripts/audio/master';
import {audioScript} from '../scripts/audio/script';
import {audioManifest, spokenWords} from '../src/audio/manifest';
import {MIX} from '../src/audio/mix';
import {video} from '../src/brand/tokens';
import {clock, doing, formatMinutes, roundAt, runWorkoutSchema} from '../src/data/run';
import {mainSetMinutes, segments, totalMinutes} from '../src/data/workout';
import {inSight} from '../src/environments/RunningPath';
import {RUN_CAMERAS, watchCamera} from '../src/environments/runCameras';
import {GAITS, SHOE, ankleAt, footPitch, gaitSpeed, journey, mixGait, runShare, toeBend, type Gait, type GaitName} from '../src/motion/gait';
import {DEG} from '../src/motion/vec';
import {RUNNER, runnerPose} from '../src/space/runnerPose';
import {sub3, v3, viewFrom, type Vec3} from '../src/space/space';
import {runSchema} from '../src/videos/run/schema';
import {cameraFor} from '../src/videos/run/shots';
import {footsteps, runSounds} from '../src/videos/run/sound';
import {CARD_SECONDS, PLACES, WIPE, framesOf, leaves, mainMinuteAt, minuteAt, runTimeline, tripsOf} from '../src/videos/run/timeline';

const root = path.resolve(import.meta.dirname, '..');
const json = (file: string): unknown => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const id = 'RunSeries01';
const raw = json(`content/${id}.json`) as Record<string, unknown>;
const content = runSchema.parse(raw);
const script = audioScript.parse(json(`content/${id}.audio.json`));
const ride = audioScript.parse(json('content/FirstBikeWorkoutV2.audio.json'));
const words = spokenWords(audioManifest.parse(json(`public/audio/${id}/manifest.json`)));
const w = content.workout;
const line = runTimeline(words, content.cues);
const trips = tripsOf(line, w);
const size = (v: Vec3) => Math.hypot(v.x, v.y, v.z);
const gap = (a: Vec3, b: Vec3) => size(sub3(a, b));
const cycle = Array.from({length: 200}, (_, i) => i / 200);
const gaits = Object.entries(GAITS) as [GaitName, Gait][];
/** Degrees a joint is bent from straight */
const angle = (a: Vec3, b: Vec3, c: Vec3) => {
  const [u, v] = [sub3(b, a), sub3(c, b)];
  return Math.acos(Math.min(1, (u.x * v.x + u.y * v.y + u.z * v.z) / (size(u) * size(v)))) / DEG;
};
const each = (from: number, to: number) => Array.from({length: Math.floor((to - from) * video.fps)}, (_, i) => from + i / video.fps);

describe('the workout', () => {
  it('is 5 + 5 x (1 + 2) + 5: 25 minutes', () => {
    expect(totalMinutes(w)).toBe(25);
    expect(mainSetMinutes(w)).toBe(15);
    expect([w.warmUp, w.work, w.recover, w.coolDown].map((b) => `${b.minutes} ${b.effort}`)).toEqual(['5 brisk walk', '1 easy run', '2 walk', '5 easy walk']);
    expect(w.work.rpe).toEqual([3, 4]);
  });

  it('draws exactly five running intervals and five recoveries, as wide as they are long', () => {
    const list = segments(w);
    expect(list.filter((s) => s.phase === 'work').map((s) => s.minutes)).toEqual([1, 1, 1, 1, 1]);
    expect(list.filter((s) => s.phase === 'recover').map((s) => s.minutes)).toEqual([2, 2, 2, 2, 2]);
    expect(list.map((s) => s.minutes).reduce((a, b) => a + b)).toBe(25);
  });

  it('counts rounds and names what to do', () => {
    expect([0, 0.5, 1, 2.9, 3, 14.9, 15].map((m) => Object.values(roundAt(w, m)).join(' '))).toEqual(['1 work', '1 work', '1 recover', '1 recover', '2 work', '5 recover', '5 recover']);
    expect([doing('brisk walk'), doing('easy run'), doing('easy jog')]).toEqual(['brisk walking', 'easy running', 'easy jogging']);
    expect([formatMinutes(1), formatMinutes(5), clock(42), clock(125)]).toEqual(['1 minute', '5 minutes', '0:42', '2:05']);
  });

  it('refuses a headline or a block that does not match', () => {
    expect(() => runSchema.parse({...raw, offerLines: ['Try this', '*30-minute', '*run.']})).toThrow(/30 minutes/);
    expect(runWorkoutSchema.safeParse({...w, work: {...w.work, effort: 'hard'}}).success).toBe(false);
  });

  it('never makes walking a failure, sets a pace or asks anyone to push through', () => {
    const everything = `${JSON.stringify(raw)} ${words.map((x) => x.text).join(' ')}`;
    expect(everything).not.toMatch(/push through|no excuses|only walk|just walk|don't stop|per (km|mile)|\d:\d\d/i);
    expect(everything).toMatch(/walking is part of the plan/i);
    expect(everything).toMatch(/extra walking recovery/i);
  });
});

describe('voice and sound', () => {
  it('speaks the approved script in the series voice, over the series music', () => {
    const approved =
      "Training for your first triathlon? Here's a simple twenty-five-minute run workout to get you started. And no, you don't have to run the whole thing. Start with five minutes of brisk walking. Then complete five rounds of one minute of easy running, followed by two minutes of walking. Forget about pace. Keep your running comfortable enough to hold a conversation. Finish with five minutes of relaxed walking. That's twenty-five minutes of structured training, with no pressure to run continuously. Save this session and follow for episode two.";
    expect(words.map((x) => x.text).join(' ').replaceAll('’', "'")).toBe(approved);
    expect(script.voice).toEqual(ride.voice);
    expect(script.music).toEqual(ride.music);
  });

  it('has nothing left to buy', () => {
    const p = plan(script, originalsDir(id), otherOriginals(id));
    expect(p.jobs.every((j) => j.cached)).toBe(true);
    expect([p.characters, p.musicSeconds, p.effectSeconds]).toEqual([0, 0, 0]);
  });

  it('plays only sounds that exist, all well under the voice', () => {
    const sounds = runSounds(line, trips);
    expect(new Set(sounds.map((s) => s.name)).size).toBe(sounds.length);
    for (const s of sounds) {
      expect(existsSync(path.join(root, `public/audio/library/${s.sound}.mp3`)), s.sound).toBe(true);
      if (s.sound !== 'sting') expect(s.level, s.name).toBeLessThanOrEqual(MIX.voice - 12);
      expect(s.at, s.name).toBeGreaterThanOrEqual(0);
      expect(s.at, s.name).toBeLessThan(line.seconds);
    }
    expect(line.seconds).toBeLessThan(38);
  });

  it('sounds a footstep at the moment a foot meets the ground, and only then', () => {
    for (const s of footsteps(line, trips)) {
      const place = PLACES.find((p) => s.name.startsWith(`Step, ${p} `))!;
      const t = s.at + 0.04;
      const g = trips[place].gait(t);
      const heel = Math.min(...[0, 0.5].map((half) => Math.abs(((trips[place].phase(t) + half + 0.5) % 1) - 0.5)));
      expect(heel, s.name).toBeLessThan(0.01);
      expect(s.sound, s.name).toBe(runShare(g) > 0.5 ? 'run-step' : 'walk-step');
    }
  });
});

describe('timing from the recorded voice', () => {
  it('keeps the workout card up for at least five seconds', () => {
    expect(line.shot.end - (line.shot.card + 0.35)).toBeGreaterThanOrEqual(CARD_SECONDS);
    expect(line.seconds - line.shot.end).toBeGreaterThan(3.5);
  });

  it('runs its scenes in order, each long enough to take in', () => {
    const starts = Object.values(line.shot);
    starts.slice(1).forEach((s, i) => expect(s - starts[i]!).toBeGreaterThan(1.7));
    expect(framesOf(line) / video.fps).toBeGreaterThan(35);
    expect(framesOf(line) / video.fps).toBeLessThan(45);
  });

  it('fills the timeline section by section, ending at 25 minutes', () => {
    expect(minuteAt(line, w, 'warmUp', line.cue.warmUp)).toBe(0);
    expect(minuteAt(line, w, 'warmUp', line.shot.main)).toBe(5);
    expect([mainMinuteAt(line, w, line.cue.run), mainMinuteAt(line, w, line.cue.walk), mainMinuteAt(line, w, line.shot.watch)]).toEqual([0, 1, 15]);
    expect(minuteAt(line, w, 'coolDown', line.cue.coolDown)).toBe(20);
    expect(minuteAt(line, w, 'coolDown', line.shot.card)).toBe(25);
  });

  it('runs and walks as the narrator says', () => {
    const moving = (place: 'ease' | 'main' | 'warm' | 'cool', t: number) => (runShare(trips[place].gait(t)) > 0.5 ? 'run' : 'walk');
    expect([moving('ease', line.shot.ease), moving('ease', line.shot.warm)]).toEqual(['run', 'walk']);
    expect(moving('warm', line.cue.brisk)).toBe('walk');
    expect([moving('main', line.cue.walk - 0.1), moving('main', line.cue.walk + 1.2)]).toEqual(['run', 'walk']);
    expect(moving('cool', line.cue.coolDown)).toBe('walk');
  });

  it('still works before a narration exists', () => {
    expect(runTimeline([], content.cues).seconds).toBeGreaterThan(35);
  });
});

describe.each(gaits)('%s', (name, g) => {
  const running = name === 'easyJog' || name === 'steadyRun' || name === 'fastRun';

  it('keeps the same bones, and feet within reach of the hips', () => {
    for (const p of cycle) {
      const s = runnerPose(g, p);
      for (const [i, l] of s.legs.entries()) {
        expect(gap(l.hip, l.knee)).toBeCloseTo(RUNNER.thigh, 3);
        expect(gap(l.knee, l.ankle)).toBeCloseTo(RUNNER.shank, 3);
        // The drawn ankle is where the gait puts it: no leg is ever stretched or cut short
        const a = ankleAt(g, i ? p + 0.5 : p);
        expect(Math.hypot(l.ankle.x - a.x, RUNNER.ground - a.y - l.ankle.y)).toBeLessThan(2.5);
      }
      for (const a of s.arms) expect(gap(a.elbow, a.wrist)).toBeCloseTo(RUNNER.forearm, 3);
    }
  });

  it('bends knees and elbows only as far as people do', () => {
    const knee = cycle.map((p) => angle(runnerPose(g, p).legs[0].hip, runnerPose(g, p).legs[0].knee, runnerPose(g, p).legs[0].ankle));
    expect(Math.max(...knee)).toBeGreaterThan(running ? 80 : 50);
    expect(Math.max(...knee)).toBeLessThan(running ? 130 : 72);
    for (const p of cycle) for (const a of runnerPose(g, p).arms) expect(angle(a.shoulder, a.elbow, a.wrist)).toBeLessThan(125);
  });

  it('has a flight phase only when running, and never lifts both feet when walking', () => {
    if (running) expect(g.duty).toBeLessThan(0.5);
    else expect(g.duty).toBeGreaterThan(0.55);
  });

  it('never puts a shoe through the ground, and plants it while it bears weight', () => {
    for (const p of cycle) {
      const a = ankleAt(g, p);
      const pitch = footPitch(g, p) * DEG;
      const low = (x: number) => a.y - SHOE.height * Math.cos(pitch) - x * Math.sin(pitch);
      const toe = low(SHOE.ball) - (SHOE.toe - SHOE.ball) * Math.sin(pitch - toeBend(g, p) * DEG);
      const lowest = Math.min(low(SHOE.heel), low(SHOE.ball), toe);
      expect(lowest, `at ${p}`).toBeGreaterThan(-4);
      if (p < g.duty) expect(lowest, `at ${p}`).toBeLessThan(1);
    }
  });

  it('does not overstride or bounce', () => {
    expect(g.reach).toBeLessThan(running ? 340 : 420);
    const hips = cycle.map((p) => runnerPose(g, p).hips.y);
    expect(Math.max(...hips) - Math.min(...hips)).toBeLessThan(running ? 110 : 75);
  });

  it('moves without a jump, including where the cycle joins', () => {
    for (const p of cycle) {
      const [a, b] = [runnerPose(g, p), runnerPose(g, p + 1 / 200)];
      a.legs.forEach((l, i) => expect(gap(l.ankle, b.legs[i]!.ankle)).toBeLessThan(40));
      a.arms.forEach((arm, i) => expect(gap(arm.wrist, b.arms[i]!.wrist)).toBeLessThan(25));
    }
  });
});

describe('moving over the ground', () => {
  it('goes at believable speeds, slowest to fastest', () => {
    const speeds = gaits.map(([, g]) => gaitSpeed(g));
    expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
    expect(gaitSpeed(GAITS.briskWalk)).toBeGreaterThan(1.4);
    expect(gaitSpeed(GAITS.easyJog)).toBeLessThan(2.6);
  });

  it('never slides a planted foot, even while running turns into walking', () => {
    for (const place of PLACES) {
      const trip = trips[place];
      const fine = Array.from({length: Math.floor((leaves(line, place) - line.shot[place]) * 120)}, (_, i) => line.shot[place] + i / 120);
      fine.slice(1).forEach((t, i) => {
        const before = fine[i]!;
        const slid = [0, 0.5].map((half) => {
          const [g, h] = [trip.gait(before), trip.gait(t)];
          const [p, q] = [(trip.phase(before) + half) % 1, (trip.phase(t) + half) % 1];
          // Flat on the ground at both moments
          if (p < g.foot.flat * g.duty * 1.3 || q > h.foot.lift * h.duty * 0.9 || q < p) return 0;
          return Math.abs(ankleAt(h, q).x + trip.travel(t) - ankleAt(g, p).x - trip.travel(before));
        });
        expect(Math.max(...slid), `${place} at ${t.toFixed(2)}`).toBeLessThan(1.5);
      });
    }
  });

  it('mixes one gait into another without a jump', () => {
    const trip = journey([{at: 0, gait: 'fastRun'}, {at: 1, gait: 'relaxedWalk'}, {at: 3, gait: 'steadyRun'}], 0, 5);
    each(0, 5).slice(1).forEach((t) => {
      const [a, b] = [runnerPose(trip.gait(t - 1 / 30), trip.phase(t - 1 / 30)), runnerPose(trip.gait(t), trip.phase(t))];
      a.legs.forEach((l, i) => expect(gap(l.ankle, b.legs[i]!.ankle), `at ${t}`).toBeLessThan(330));
      expect(gap(a.hips, b.hips)).toBeLessThan(40);
    });
    expect(mixGait(GAITS.easyJog, GAITS.briskWalk, 0)).toBe(GAITS.easyJog);
  });
});

describe('the film', () => {
  it('keeps the path on screen in every frame, with no corner far enough away to make it drop out', () => {
    for (const place of PLACES) {
      if (place === 'watch') continue;
      for (const t of each(line.shot[place], leaves(line, place) + WIPE)) {
        const view = viewFrom(cameraFor(line, place, t));
        const [g, far] = [RUNNER.ground, 700_000];
        const seen = inSight(view, [v3(-far, g, -1050), v3(far, g, -1050), v3(far, g, 1250), v3(-far, g, 1250)]).map(view.project);
        expect(seen.length, `${place} at ${t}`).toBeGreaterThan(2);
        for (const p of seen) expect(Math.abs(p.x) + Math.abs(p.y), `${place} at ${t}`).toBeLessThan(20_000);
      }
    }
  });

  it('moves the camera smoothly, above the ground, in every place', () => {
    for (const place of PLACES) {
      if (place === 'watch') continue;
      const times = each(line.shot[place], leaves(line, place) + WIPE);
      times.slice(1).forEach((t, i) => {
        const [e, f] = [viewFrom(cameraFor(line, place, times[i]!)).eye, viewFrom(cameraFor(line, place, t)).eye];
        expect(gap(e, f), `${place} at ${t}`).toBeLessThan(620);
        expect(f.y, `${place} at ${t}`).toBeLessThan(RUNNER.ground - 80);
      });
    }
  });

  it('brings the wrist up where the watch can be read', () => {
    for (const p of cycle.filter((_, i) => i % 10 === 0)) {
      const pose = runnerPose(GAITS.easyJog, p, 1);
      const camera = watchCamera(pose);
      expect(camera.distance).toBeGreaterThan(220);
      expect(camera.distance).toBeLessThan(620);
      const view = viewFrom(camera);
      const [elbow, hand] = [view.project(pose.arms[1].elbow), view.project(pose.arms[1].wrist)];
      // Hand to the right, as your own left wrist looks to you
      expect(hand.x).toBeGreaterThan(elbow.x);
    }
  });

  it('has a camera for every view a run video needs', () => {
    expect(Object.keys(RUN_CAMERAS)).toEqual(expect.arrayContaining(['side', 'threeQuarter', 'rear', 'wide', 'feet', 'upperBody']));
  });
});
