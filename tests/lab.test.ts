import {readFileSync} from 'node:fs';
import path from 'node:path';
import {PerspectiveCamera, Vector3} from 'three';
import {describe, expect, it} from 'vitest';
import {plan} from '../scripts/audio/elevenlabs';
import {originalsDir} from '../scripts/audio/master';
import {audioScript} from '../scripts/audio/script';
import {audioManifest, spokenWords} from '../src/audio/manifest';
import {MIX} from '../src/audio/mix';
import {safe, video} from '../src/brand/tokens';
import {cloud, paint, plate, put, travel} from '../src/lab/grains/cloud';
import {makeFigure} from '../src/lab/grains/figure';
import {speaking} from '../src/lab/grains/speech';
import {makeStrata} from '../src/lab/grains/strata';
import {between, lensFrom, type Shot} from '../src/lab/stage/lens';
import {aimWith} from '../src/lab/stage/Scene3D';
import {fitLab} from '../src/lab/type/Words';
import {GAITS} from '../src/motion/gait';
import {runnerPose} from '../src/space/runnerPose';
import {labEpisode01Schema} from '../src/videos/lab/schema';
import {labSounds} from '../src/videos/lab/sound';
import {labTimeline} from '../src/videos/lab/timeline';

const root = path.resolve(import.meta.dirname, '..');
const json = (file: string): unknown => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const content = labEpisode01Schema.parse(json('content/LabEpisode01.json'));
const script = audioScript.parse(json('content/LabEpisode01.audio.json'));
const words = spokenWords(audioManifest.parse(json('public/audio/LabEpisode01/manifest.json')));
const line = labTimeline(words, content.cues);
const shot: Shot = {target: [0.3, 0.9, -0.2], orbit: 33, height: 9, distance: 4.2, fov: 30, lift: 205, shift: 30};

describe('EverydayTri Lab 01', () => {
  it('has all its sound already, in Ryan’s voice, so a render never buys anything', () => {
    expect(plan(script, originalsDir('LabEpisode01')).jobs.every((j) => j.cached)).toBe(true);
    expect(script.voice).toMatchObject({voiceId: 'EvfUC5EzfWjmoPWebkXG', stability: 0.35});
  });

  it('follows the voice from scene to scene', () => {
    const cues = Object.values(line.cue);
    expect([...cues].sort((a, b) => a - b)).toEqual(cues);
    const shots = Object.values(line.shot);
    shots.slice(1).forEach((at, i) => expect(at - shots[i]!).toBeGreaterThan(1.1));
    expect(line.seconds).toBeGreaterThan(40);
    expect(line.seconds).toBeLessThan(52);
  });

  it('keeps effects far below the voice, and the signature after the last word', () => {
    for (const c of labSounds(line)) {
      if (c.sound === 'lab-signature') expect(c.at).toBeGreaterThanOrEqual(line.spoken);
      else expect(c.level, c.name).toBeLessThanOrEqual(MIX.voice - 12);
    }
  });

  it('gives no pace, heart rate, zone or percentage, and fits every headline', () => {
    const all = Object.entries(content).filter(([k]) => !['episode', 'cues', 'url'].includes(k)).map(([, v]) => JSON.stringify(v)).join(' ');
    expect(all).not.toMatch(/\d|%|bpm|zone|threshold|guarantee/i);
    for (const lines of [content.hook, content.turn, content.belief, content.oxygen, content.cells, content.build, content.question, content.answer, content.smarter]) expect(fitLab(lines, 88)).toBeGreaterThanOrEqual(62);
    expect(safe.bottom).toBeLessThanOrEqual(video.height - 1470);
  });
});

describe('Lab library', () => {
  it('aims grains and Three.js at the same pixels', () => {
    const lens = lensFrom(shot);
    const camera = new PerspectiveCamera(30, video.width / video.height, 0.02, 80);
    aimWith(lens)(camera);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const [px, py, pz] of [[0, 0, 0], [0.5, 1.7, 0.4], [-0.6, 0.2, -0.5]] as const) {
      const s = new Vector3(px, py, pz).project(camera);
      const [x, y] = lens.see(px, py, pz);
      expect((s.x * 0.5 + 0.5) * video.width).toBeCloseTo(x, 2);
      expect((0.5 - s.y * 0.5) * video.height).toBeCloseTo(y, 2);
    }
    expect(between(shot, {...shot, distance: 1}, 0)).toMatchObject({distance: expect.closeTo(4.2, 6)});
  });

  it('builds a person-sized figure that stands on the ground', () => {
    const figure = makeFigure(1500);
    for (const gait of [GAITS.easyJog, GAITS.relaxedWalk]) {
      const ys = Array.from(figure.skinAt(runnerPose(gait, 0.15)).at).filter((_, i) => i % 3 === 1);
      expect(Math.min(...ys)).toBeGreaterThan(-0.03);
      expect(Math.min(...ys)).toBeLessThan(0.03);
      expect(Math.max(...ys)).toBeGreaterThan(1.6);
      expect(Math.max(...ys)).toBeLessThan(1.9);
    }
  });

  it('starts and ends every change exactly on its two pictures', () => {
    const [a, b] = [cloud(2), cloud(2)];
    for (const i of [0, 1]) {
      put(a, i, 10 + i, 20, 4, 1, [255, 0, 0]);
      put(b, i, 300, 400 + i, 6, 0.5, [0, 0, 255]);
    }
    for (const [t, want] of [[0, a], [1, b]] as const) {
      const c = travel(a, b, () => t);
      for (const k of ['x', 'y', 'size', 'alpha', 'r', 'b'] as const) c[k].forEach((v, i) => expect(v).toBeCloseTo(want[k][i]!, 3));
    }
    const p = plate(40, 40);
    paint(p, a);
    expect(p.data[(20 * 40 + 10) * 4 + 3]).toBeCloseTo(1);
    expect(p.data[3]).toBe(0);
  });

  it('builds the ground one run at a time, unevenly, with most runs easy', () => {
    const strata = makeStrata({n: 260, runs: 26, hard: [4, 10, 15, 21]});
    const tops = Array.from({length: 26}, (_, j) => strata.corner(j)[1]);
    tops.slice(1).forEach((y, j) => expect(y).toBeGreaterThan(tops[j]!));
    const steps = tops.slice(1).map((y, j) => y - tops[j]!);
    expect(Math.max(...steps) / Math.min(...steps)).toBeGreaterThan(1.3);
    expect(Array.from({length: 26}, (_, j) => strata.isHard(j)).filter(Boolean)).toHaveLength(4);
  });

  it('never makes harder runs look worth less than easy ones', () => {
    const [runs, hard] = [26, [4, 10, 15, 21]];
    const strata = makeStrata({n: 5200, runs, hard});
    const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    const kind = (want: boolean) => (v: number, j: number) => (strata.isHard(j) === want ? [v] : []);
    expect(mean(strata.layers.flatMap(kind(true)))).toBeCloseTo(mean(strata.layers.flatMap(kind(false))), 6);
    // Brightening one kind leaves the other exactly as it was
    const lens = lensFrom(shot);
    const plain = strata.draw(lens).alpha.slice();
    for (const glow of [-1, 1]) strata.draw(lens, {glow}).alpha.forEach((a, i) => expect(a).toBeGreaterThanOrEqual(plain[i]!));
  });

  it('moves the speech bubble with the recorded words', () => {
    const w = words[3]!;
    expect(speaking(words, (w.start + w.end) / 2)).toBe(1);
    expect(speaking(words, line.seconds)).toBe(0);
  });
});
