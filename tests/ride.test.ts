import {existsSync, readFileSync, statSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {RATE, filter, gain as toGain, limit, loudness, peak} from '../scripts/audio/dsp';
import {plan} from '../scripts/audio/elevenlabs';
import {addPauses, originalsDir} from '../scripts/audio/master';
import {audioScript} from '../scripts/audio/script';
import {findCue} from '../src/audio/cues';
import {audioManifest, duck, phrases, spokenWords} from '../src/audio/manifest';
import {MIX} from '../src/audio/mix';
import {video} from '../src/brand/tokens';
import {segments, totalMinutes} from '../src/data/workout';
import {bikeOnRoad, roadHeight, EFFORT_ROAD} from '../src/environments/effort';
import {BIKE, HOODS, crankDegrees, riderRock} from '../src/motion/cycling';
import {DEG, flexion} from '../src/motion/vec';
import {paintOrder} from '../src/space/order';
import {riderPose} from '../src/space/riderPose';
import {add3, mixCamera, settleOn, sub3, v3, viewFrom, type Camera, type Vec3} from '../src/space/space';
import {rideSchema} from '../src/videos/ride/schema';
import {cameraFor, type Place} from '../src/videos/ride/shots';
import {rideSounds} from '../src/videos/ride/sound';
import {framesOf, loadAt, metresAt, minuteAt, rideTimeline, through, wheelTurn} from '../src/videos/ride/timeline';

const root = path.resolve(import.meta.dirname, '..');
const json = (file: string): unknown => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const id = 'FirstBikeWorkoutV2';
const content = rideSchema.parse(json(`content/${id}.json`));
const script = audioScript.parse(json(`content/${id}.audio.json`));
const manifest = audioManifest.parse(json(`public/audio/${id}/manifest.json`));
const w = content.workout;
const words = spokenWords(manifest);
const line = rideTimeline(words, content.cues);
const frames = Array.from({length: framesOf(line)}, (_, i) => i / video.fps);
const length = (v: Vec3) => Math.hypot(v.x, v.y, v.z);

describe('the refined workout', () => {
  it('is the same session as the first version', () => {
    expect(w).toEqual((json('content/FirstBikeWorkout.json') as {workout: unknown}).workout);
    expect(totalMinutes(w)).toBe(30);
    expect(content.promise).toContain(String(totalMinutes(w)));
  });
});

describe('timing from the recorded voice', () => {
  it('speaks the approved script, word for word', () => {
    const approved =
      "Training for your first triathlon? Here's a simple thirty-minute bike workout to get you started. Begin with eight minutes of easy cycling. Then complete three rounds of three minutes at a moderate effort, followed by two minutes easy. You should be working a little harder, but still feel in control. Finish with seven minutes of relaxed cycling. No power meter. No complicated numbers. Just thirty minutes of structured training. Save this workout for your next ride.";
    expect(words.map((x) => x.text).join(' ')).toBe(approved);
    words.slice(1).forEach((x, i) => expect(x.start).toBeGreaterThanOrEqual(words[i]!.start));
  });

  it('gives every place at least two and a half seconds, in order', () => {
    const starts = Object.values(line.shot);
    starts.slice(1).forEach((s, i) => expect(s - starts[i]!).toBeGreaterThan(2.5));
    expect(line.seconds - line.shot.end).toBeGreaterThan(3.5);
    expect(line.seconds).toBeGreaterThan(30);
    expect(line.seconds).toBeLessThan(36);
    // The saveable plan stays up long enough to read or screenshot
    expect(line.shot.end - line.cue.summary).toBeGreaterThan(5);
  });

  it('has the rider on the hard block while it is described, then on the easy one', () => {
    const on = (t: number) => segments(w).find((s) => minuteAt(w, line, t) < s.start + s.minutes)!.phase;
    expect(on(line.cue.main)).toBe('warmUp');
    expect(on(line.cue.work + 0.6)).toBe('work');
    expect(on(line.cue.recover - 0.2)).toBe('work');
    expect(on(line.cue.recover + 0.4)).toBe('recover');
    expect(loadAt(w, line, line.cue.work + 1.2)).toBeGreaterThan(0.8);
    expect(loadAt(w, line, line.cue.recover + 1)).toBeLessThan(0.2);
  });

  it('says which phrase is missing when the narration and cues disagree', () => {
    expect(() => findCue(words, 'power meter', 25)).toThrow(/never says "power meter"/);
    expect(findCue(words, 'thirty-minute').start).toBeLessThan(findCue(words, 'Just thirty minutes').start);
  });

  it('still works before a narration exists', () => {
    expect(rideTimeline([], content.cues).seconds).toBeGreaterThan(30);
  });
});

describe('movement in space', () => {
  const poses = [0, 0.5, 1].flatMap((load) => Array.from({length: 72}, (_, i) => ({crank: i * 5, load, pose: riderPose(i * 5, load)})));

  it('keeps both feet on the pedals and both hands on the hoods at every angle and effort', () => {
    for (const {crank, pose} of poses) {
      for (const leg of pose.legs) {
        const a = (crank + (leg.side === 1 ? 0 : 180) - 90) * DEG;
        expect(leg.pedal.x).toBeCloseTo(Math.cos(a) * BIKE.crank, 3);
        expect(leg.pedal.y).toBeCloseTo(Math.sin(a) * BIKE.crank, 3);
        // The sole does not stretch away from the ankle
        expect(Math.hypot(leg.pedal.x - leg.ankle.x, leg.pedal.y - leg.ankle.y)).toBeCloseTo(Math.hypot(BIKE.foot.x, BIKE.foot.y), 3);
      }
      for (const arm of pose.arms) expect([arm.wrist.x, arm.wrist.y]).toEqual([HOODS.wrist.x, HOODS.wrist.y]);
    }
  });

  it('bends knees and elbows within a comfortable fit', () => {
    for (const {pose} of poses) {
      for (const leg of pose.legs) {
        const knee = flexion(leg.hip, leg.knee, leg.ankle);
        expect(knee).toBeGreaterThan(20);
        expect(knee).toBeLessThan(122);
        expect(length(sub3(leg.hip, leg.knee))).toBeCloseTo(BIKE.thigh, -1);
      }
      for (const arm of pose.arms) expect(flexion(arm.shoulder, arm.elbow, arm.wrist)).toBeGreaterThan(8);
    }
  });

  it('keeps the upper body quiet: it moves, but never rocks', () => {
    for (const load of [0, 1]) {
      const rock = Array.from({length: 72}, (_, i) => riderRock(i * 5, load));
      const reach = (k: 'shoulders' | 'hips' | 'bob') => Math.max(...rock.map((r) => Math.abs(r[k])));
      expect(reach('shoulders')).toBeGreaterThan(1);
      expect(reach('shoulders')).toBeLessThan(25);
      expect(reach('hips')).toBeLessThan(15);
      expect(reach('bob')).toBeLessThan(15);
    }
  });

  it('draws every part of the rider and bike once, from any side', () => {
    const at = (azimuth: number): Camera => ({target: v3(0, -400, 0), azimuth, elevation: 4, distance: 5000, focal: 3000, centre: {x: 540, y: 1200}});
    const all = [...paintOrder(viewFrom(at(0)))].sort();
    for (let az = -90; az <= 90; az += 10) {
      const order = paintOrder(viewFrom(at(az)));
      expect([...order].sort(), `azimuth ${az}`).toEqual(all);
      expect(new Set(order).size).toBe(order.length);
    }
  });

  it('keeps both tyres on the road over every rise and dip', () => {
    for (let minute = 0.5; minute < 29.5; minute += 0.05) {
      const {pitch, rise} = bikeOnRoad(w, minute);
      expect(Math.abs(pitch)).toBeLessThan(24);
      for (const hub of [BIKE.rearHub.x, BIKE.frontHub.x]) {
        const wheel = {x: hub * Math.cos(pitch * DEG), y: hub * Math.sin(pitch * DEG) + rise};
        expect(Math.abs(wheel.y - roadHeight(w, minute + wheel.x / EFFORT_ROAD.minute))).toBeLessThan(25);
      }
    }
  });

  it('never rolls back or slips: wheels and ground share one distance', () => {
    frames.slice(1).forEach((t, i) => {
      expect(metresAt(w, line, t)).toBeGreaterThan(metresAt(w, line, frames[i]!));
      expect(minuteAt(w, line, t)).toBeGreaterThanOrEqual(minuteAt(w, line, frames[i]!));
    });
    expect(wheelTurn((2 * Math.PI * BIKE.wheel) / 1000)).toBeCloseTo(360);
    expect(crankDegrees(82, 1) - crankDegrees(82, 0)).toBe(82 * 6);
    expect(through([[0, 0], [1, 1], [2, 1], [3, 5]], 1.5)).toBeCloseTo(1);
  });
});

describe('camera', () => {
  const placeAt = (t: number): Place => (t < line.shot.effort ? 'road' : t < line.shot.feel ? 'effort' : t < line.shot.room ? 'feel' : t < line.shot.plan ? 'room' : 'plan');

  it('moves without jumps, and keeps some of the rider in every frame', () => {
    const path = frames.map((t) => ({t, place: placeAt(t), at: viewFrom(cameraFor(line, placeAt(t), t, w)).project(v3(100, -450, 0))}));
    path.forEach(({t, place, at}, i) => {
      expect(at.x, `at ${t.toFixed(2)}s`).toBeGreaterThan(0);
      expect(at.x, `at ${t.toFixed(2)}s`).toBeLessThan(video.width);
      const last = path[i - 1];
      if (last?.place === place) expect(Math.hypot(at.x - last.at.x, at.y - last.at.y), `at ${t.toFixed(2)}s`).toBeLessThan(150);
    });
  });

  it('hides two cuts by matching the camera on both sides', () => {
    for (const [at, before, after] of [[line.shot.effort, 'road', 'effort'], [line.shot.feel, 'effort', 'feel']] as const) {
      const [a, b] = [viewFrom(cameraFor(line, before, at, w)), viewFrom(cameraFor(line, after, at, w))].map((v) => v.project(v3(0, 0, 100)));
      expect(a!.x).toBeCloseTo(b!.x, 3);
      expect(a!.k).toBeCloseTo(b!.k, 5);
    }
  });

  it('zooms towards its subject in a straight line', () => {
    const a: Camera = {target: v3(5000, 0, 0), azimuth: 0, elevation: 0, distance: 20000, focal: 2000, centre: {x: 540, y: 960}};
    const b: Camera = {...a, target: v3(0, 0, 0), distance: 2000};
    const x = [0, 0.25, 0.5, 0.75, 1].map((t) => viewFrom(mixCamera(a, b, t)).project(v3(0, 0, 0)).x);
    x.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(x[i]! - 1e-6));
    expect(Math.min(...x)).toBeCloseTo(40);
  });

  it('tilts a bike about the ground without changing its size', () => {
    const view = viewFrom({target: v3(0, 0, 0), azimuth: 30, elevation: 5, distance: 6000, focal: 3000, centre: {x: 540, y: 960}});
    const tilted = settleOn(view, {pitch: 12, lean: 3, ground: 261});
    const foot = v3(0, 261, 0);
    expect(tilted.project(foot).x).toBeCloseTo(view.project(foot).x, 6);
    expect(length(sub3(tilted.eye, foot))).toBeCloseTo(length(sub3(view.eye, foot)), 6);
    expect(length(tilted.toEye(add3(foot, v3(0, -500, 0))))).toBeCloseTo(1, 6);
  });
});

describe('sound', () => {
  const library = json('public/audio/library/library.json') as {id: string; file: string; lufs: number; seconds: number}[];

  it('is already paid for: rendering or planning buys nothing', () => {
    const p = plan(script, originalsDir(id));
    expect(p.jobs.every((j) => j.cached)).toBe(true);
    expect([p.characters, p.musicSeconds, p.effectSeconds]).toEqual([0, 0, 0]);
    for (const t of [...manifest.tracks, ...library]) expect(statSync(path.join(root, 'public', t.file)).size).toBeGreaterThan(1000);
  });

  it('uses the voice the owner confirmed', () => {
    expect(script.voice).toMatchObject({voiceId: 'EvfUC5EzfWjmoPWebkXG', modelId: 'eleven_v4', stability: 0.35});
  });

  it('holds music 18-24 dB under speech, then lets it rise for the ending', () => {
    expect(MIX.musicBelowVoice).toBeGreaterThanOrEqual(18);
    expect(MIX.musicBelowVoice).toBeLessThanOrEqual(24);
    const low = toGain(-MIX.musicLift);
    for (const x of words) expect(duck(manifest.tracks, x.start)).toBeCloseTo(low, 2);
    expect(duck(manifest.tracks, line.shot.end + 1)).toBe(1);
    // One dip for the whole narration, so the music never pumps between sentences
    expect(phrases(manifest.tracks).length).toBeLessThanOrEqual(2);
  });

  it('keeps every effect well below the voice and inside the video', () => {
    for (const cue of rideSounds(line, w.rounds)) {
      const entry = library.find((s) => s.id === cue.sound);
      expect(entry, cue.sound).toBeDefined();
      expect(cue.level).toBeLessThanOrEqual(MIX.voice - (cue.sound === 'sting' ? 5 : 12));
      expect(cue.at).toBeGreaterThanOrEqual(0);
      expect(cue.at).toBeLessThan(line.seconds);
      if (cue.seconds) expect((cue.skip ?? 0) + cue.seconds).toBeLessThanOrEqual(entry!.seconds + 0.01);
    }
  });

  it('measures loudness the way platforms do, and never lets a peak through', () => {
    const tone = (level: number) => [Float64Array.from({length: RATE * 2}, (_, i) => toGain(level) * Math.sin((2 * Math.PI * 997 * i) / RATE))];
    // The standard's own reference: a 997 Hz tone at -20 dBFS in both channels reads -20 LUFS
    expect(loudness(tone(-20))).toBeCloseTo(-20, 0);
    expect(peak(limit(tone(0), -2.5))).toBeLessThanOrEqual(-2.49);
    expect(peak(filter(tone(-6), ['highpass', 4000, 0.707]))).toBeLessThan(-20);
  });

  it('adds breath between sentences without touching the words', () => {
    const sound = [Float64Array.from({length: RATE * 2}, (_, i) => (i < RATE * 0.8 || i > RATE * 1.2 ? 0.5 * Math.sin(i / 20) : 0))];
    const spoken = [{text: 'One.', start: 0, end: 0.9}, {text: 'Two.', start: 1.2, end: 2}];
    const out = addPauses(sound, spoken, [{after: 'One.', seconds: 0.5}]);
    expect(out.sound[0]!.length).toBe(RATE * 2.5);
    expect(out.words.map((x) => x.start)).toEqual([0, 1.7]);
    expect(() => addPauses(sound, spoken, [{after: 'Three.', seconds: 1}])).toThrow(/Three/);
  });

  it('keeps the untouched originals', () => {
    for (const s of library) if (!/^Made from/.test((s as unknown as {source: string}).source)) expect(existsSync(path.join(root, 'audio/originals/library', `${s.id}.mp3`))).toBe(true);
  });
});
