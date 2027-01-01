import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {originalsDir, otherOriginals} from '../scripts/audio/master';
import {audioScript} from '../scripts/audio/script';
import {plan} from '../scripts/audio/elevenlabs';
import {audioManifest, spokenWords} from '../src/audio/manifest';
import {MIX} from '../src/audio/mix';
import {video} from '../src/brand/tokens';
import {formatSet, lengthList, lengthsBefore, setMetres, swimLengths, swimMetres, swimWorkoutSchema} from '../src/data/swim';
import {POOL} from '../src/environments/Pool';
import {SWIM_CAMERAS} from '../src/environments/swimCameras';
import {DEG} from '../src/motion/vec';
import {add3, mul3, sub3, viewFrom, type Vec3} from '../src/space/space';
import {STROKE, bodyRoll, breathing, crawl} from '../src/space/swimmerPose';
import {swimSchema} from '../src/videos/swim/schema';
import {cameraFor} from '../src/videos/swim/shots';
import {handEntries, swimSounds} from '../src/videos/swim/sound';
import {CARD_SECONDS, WIPE, framesOf, lengthsAt, phaseAt, poseAt, positionAt, restAt, swimTimeline, touchAt, type SwimPlace} from '../src/videos/swim/timeline';

const root = path.resolve(import.meta.dirname, '..');
const json = (file: string): unknown => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const id = 'SwimSeries01';
const raw = json(`content/${id}.json`) as Record<string, unknown>;
const content = swimSchema.parse(raw);
const script = audioScript.parse(json(`content/${id}.audio.json`));
const ride = audioScript.parse(json('content/FirstBikeWorkoutV2.audio.json'));
const manifest = audioManifest.parse(json(`public/audio/${id}/manifest.json`));
const w = content.workout;
const words = spokenWords(manifest);
const line = swimTimeline(words, content.cues);
const size = (v: Vec3) => Math.hypot(v.x, v.y, v.z);
const gap = (a: Vec3, b: Vec3) => size(sub3(a, b));
const cycle = Array.from({length: 240}, (_, i) => i / 240);
/** Each place with the seconds it is on screen */
const places = (Object.keys(line.shot) as (keyof typeof line.shot)[])
  .filter((k): k is SwimPlace => k !== 'end')
  .map((place, i, all) => ({place, from: line.shot[place], to: all[i + 1] ? line.shot[all[i + 1]!] + WIPE : line.seconds}));
const each = (from: number, to: number) => Array.from({length: Math.floor((to - from) * video.fps)}, (_, i) => from + i / video.fps);

describe('the swim', () => {
  it('is 4 + 8 + 4 lengths of 25 m: 16 lengths, 400 m', () => {
    expect([w.warmUp, w.main, w.coolDown].map(formatSet)).toEqual(['4 × 25m', '8 × 25m', '4 × 25m']);
    expect([w.warmUp, w.main, w.coolDown].map(setMetres)).toEqual([100, 200, 100]);
    expect(swimMetres(w)).toBe(400);
    expect(swimLengths(w)).toBe(16);
    expect(lengthList(w).map((l) => l.part[0]).join('')).toBe('wwwwmmmmmmmmcccc');
    expect([lengthsBefore(w, 'main'), lengthsBefore(w, 'coolDown')]).toEqual([4, 12]);
    expect(POOL.length).toBe(w.pool * 1000);
  });

  it('refuses a headline distance that is not the workout distance, and swims that end mid-pool', () => {
    expect(() => swimSchema.parse({...raw, offerLines: ['Try this', '*500m', '*workout.']})).toThrow(/500m/);
    expect(swimWorkoutSchema.safeParse({...w, main: {...w.main, metres: 40}}).success).toBe(false);
  });

  it('never tells a beginner to hold their breath or push through', () => {
    const everything = `${JSON.stringify(raw)} ${words.map((x) => x.text).join(' ')}`;
    expect(everything).not.toMatch(/hold (your|the) breath|breath[- ]hold|hypoxic|push through|no rest/i);
    expect(everything).toMatch(/more rest/i);
  });
});

describe('voice and sound', () => {
  it('speaks the approved script in the same voice as the bike workout', () => {
    const approved =
      "New to triathlon swimming? Try this simple four-hundred-metre workout. You don't need to swim continuously. We're taking it one length at a time. Start with four lengths of easy freestyle, resting for twenty to thirty seconds between each. Then complete eight lengths at a steady, controlled effort, taking the same recovery. Focus on relaxed breathing and smooth strokes. Finish with four easy lengths, resting whenever you need to. That's four hundred metres of structured swimming. Save this session and follow for episode two.";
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
    for (const s of swimSounds(line)) {
      expect(existsSync(path.join(root, `public/audio/library/${s.sound}.mp3`)), s.sound).toBe(true);
      if (s.sound !== 'sting') expect(s.level, s.name).toBeLessThanOrEqual(MIX.voice - 12);
      expect(s.at, s.name).toBeGreaterThanOrEqual(0);
      expect(s.at, s.name).toBeLessThan(line.seconds);
    }
    // The ending is over before the music is
    expect(line.seconds).toBeLessThan(38);
  });

  it('splashes when a hand goes in', () => {
    for (const t of handEntries(line, 'main', line.shot.main, line.shot.pull)) {
      const p = (phaseAt(line, 'main', t) * 2) % 1;
      expect(Math.min(p, 1 - p)).toBeLessThan(0.001);
    }
  });
});

describe('timing from the recorded voice', () => {
  it('keeps the workout card up for at least five seconds', () => {
    // From when the card has landed
    expect(line.shot.end - (line.shot.card + 0.35)).toBeGreaterThanOrEqual(CARD_SECONDS);
    expect(line.seconds - line.shot.end).toBeGreaterThan(3.5);
  });

  it('runs its scenes in order, each long enough to take in', () => {
    const starts = Object.values(line.shot);
    starts.slice(1).forEach((s, i) => expect(s - starts[i]!).toBeGreaterThan(1.7));
    expect(framesOf(line) / video.fps).toBeGreaterThan(35);
    expect(framesOf(line) / video.fps).toBeLessThan(45);
  });

  it('turns to breathe as the narrator says so', () => {
    const near = each(line.cue.breathing - 0.2, line.cue.breathing + 1).map((t) => breathing(phaseAt(line, 'main', t)));
    expect(Math.max(...near)).toBeGreaterThan(0.9);
  });

  it('fills every length and no more', () => {
    expect(lengthsAt(0, 4, 8, 0)).toBe(0);
    expect(lengthsAt(0, 4, 8, 4)).toBe(8);
    expect(lengthsAt(0, 4, 8, 9)).toBe(8);
  });

  it('still works before a narration exists', () => {
    expect(swimTimeline([], content.cues).seconds).toBeGreaterThan(35);
  });
});

describe('the swimmer', () => {
  it('keeps the same bones all the way round the stroke', () => {
    const bones = (p: number) => {
      const s = crawl(p);
      return [...s.arms.flatMap((a) => [gap(a.shoulder, a.elbow), gap(a.elbow, a.wrist)]), ...s.legs.flatMap((l) => [gap(l.hip, l.knee), gap(l.knee, l.ankle)])];
    };
    const first = bones(0);
    for (const p of cycle) bones(p).forEach((b, i) => expect(b).toBeCloseTo(first[i]!, 4));
  });

  it('bends elbows and knees only as far, and only the way, a swimmer does', () => {
    for (const p of cycle) {
      const s = crawl(p);
      for (const a of s.arms) {
        const bend = angle(a.shoulder, a.elbow, a.wrist);
        expect(bend).toBeGreaterThan(5);
        expect(bend).toBeLessThan(125);
      }
      for (const l of s.legs) expect(angle(l.hip, l.knee, l.ankle)).toBeLessThan(35);
    }
  });

  it('pulls under the water and recovers over it', () => {
    const hand = (p: number) => crawl(p).arms[0].wrist.y;
    for (const p of [STROKE.catch, 0.4, STROKE.push]) expect(hand(p)).toBeGreaterThan(150);
    for (const p of [0.76, 0.84, 0.9]) expect(hand(p)).toBeLessThan(0);
    // The elbow is the highest part of the recovering arm
    const over = crawl(0.82).arms[0];
    expect(over.elbow.y).toBeLessThan(over.wrist.y);
  });

  it('moves without a jump, including where the cycle joins', () => {
    for (const p of cycle) {
      const [a, b] = [crawl(p), crawl(p + 1 / 240)];
      a.arms.forEach((arm, i) => expect(gap(arm.wrist, b.arms[i]!.wrist)).toBeLessThan(45));
      expect(gap(a.head.ear, b.head.ear)).toBeLessThan(6);
    }
    expect(gap(crawl(0).arms[0].wrist, crawl(1).arms[0].wrist)).toBeLessThan(1e-6);
  });

  it('breathes once in every stroke, on the side the body rolls to, with the mouth at the surface', () => {
    const open = cycle.filter((p) => breathing(p) > 0.9);
    expect(open.length / 240).toBeGreaterThan(0.08);
    for (const p of open) expect(Math.abs(bodyRoll(p))).toBeGreaterThan(15);
    expect(Math.min(...open.map((p) => crawl(p).head.mouth.y))).toBeLessThan(35);
    // And is otherwise face down, breathing out
    expect(Math.max(...cycle.filter((p) => breathing(p) < 0.05).map((p) => -crawl(p).head.mouth.y))).toBeLessThan(0);
  });
});

/** Degrees a joint is bent from straight */
function angle(a: Vec3, b: Vec3, c: Vec3) {
  const [u, v] = [sub3(b, a), sub3(c, b)];
  return Math.acos(Math.min(1, (u.x * v.x + u.y * v.y + u.z * v.z) / (size(u) * size(v)))) / DEG;
}

describe('the film', () => {
  it('moves the body and the camera smoothly in every place', () => {
    for (const {place, from, to} of places) {
      const times = each(from, to);
      times.slice(1).forEach((t, i) => {
        const before = times[i]!;
        const [a, b] = [poseAt(line, place, before), poseAt(line, place, t)];
        a.arms.forEach((arm, k) => expect(gap(arm.wrist, b.arms[k]!.wrist), `${place} hand at ${t}`).toBeLessThan(140));
        expect(gap(a.hips, b.hips), `${place} hips at ${t}`).toBeLessThan(70);
        const [e, f] = [viewFrom(cameraFor(line, place, before)).eye, viewFrom(cameraFor(line, place, t)).eye];
        expect(gap(e, f), `${place} camera at ${t}`).toBeLessThan(520);
      });
    }
  });

  it('stays inside the pool and on its own side of the surface', () => {
    const dry: readonly SwimPlace[] = ['wall', 'main', 'cool'];
    for (const {place, from, to} of places) {
      for (const t of each(from, to)) {
        const eye = viewFrom(cameraFor(line, place, t)).eye;
        expect(eye.y < 0, `${place} at ${t}`).toBe(dry.includes(place));
        if (eye.y > 0) expect(eye.y).toBeLessThan(POOL.floor - 100);
        const at = positionAt(line, place, t);
        expect(at).toBeGreaterThan(1500);
        expect(at).toBeLessThan(POOL.length - 1200);
      }
    }
  });

  it('touches the wall, then stands on the floor with a hand on the edge', () => {
    const wall = POOL.length - positionAt(line, 'wall', line.seconds);
    const touch = poseAt(line, 'wall', touchAt(line)).arms[1];
    expect(Math.abs(add3(touch.wrist, mul3(touch.fingers, 180)).x - wall)).toBeLessThan(90);
    const t = line.cue.warmUp;
    expect(restAt(line, t)).toBe(1);
    const rest = poseAt(line, 'wall', t);
    expect(rest.head.mouth.y).toBeLessThan(-60);
    expect(rest.arms[1].wrist.y).toBeLessThan(POOL.deck);
    expect(rest.arms[1].wrist.x).toBeGreaterThan(wall);
    for (const l of rest.legs) expect(Math.abs(l.ankle.y - POOL.floor)).toBeLessThan(130);
  });

  it('has a camera for every view a swim video needs', () => {
    expect(Object.keys(SWIM_CAMERAS)).toEqual(expect.arrayContaining(['underwaterSide', 'threeQuarter', 'poolside', 'overhead', 'wide', 'face', 'pull']));
  });
});
