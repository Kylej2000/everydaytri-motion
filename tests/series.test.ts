import {readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {SERIES, followLines, followProblem, seriesSchema} from '../src/data/series';
import {RIDES} from '../src/videos/ride/rides';
import {rideSchema} from '../src/videos/ride/schema';
import {RUNS} from '../src/videos/run/runs';
import {SWIMS} from '../src/videos/swim/swims';

const episodes = [
  ...Object.entries(RIDES).map(([id, v]) => ({id, sport: 'bike' as const, v})),
  ...Object.entries(SWIMS).map(([id, v]) => ({id, sport: 'swim' as const, v})),
  ...Object.entries(RUNS).map(([id, v]) => ({id, sport: 'run' as const, v})),
];

describe('every episode of every series', () => {
  for (const {id, sport, v} of episodes) {
    it(`${id}: names its series and ends the same way`, () => {
      expect(v.series.name).toBe(SERIES[sport]);
      expect(v.endAction).toEqual(['Save. Train.', '*Repeat.']);
      expect(v.endLine.join(' ').toLowerCase()).toBe(followLines(v.series).join(' ').toLowerCase());
      expect(v.url).toBe('everydaytri.com');
    });
  }

  it('has one video for each number', () => {
    const numbers = episodes.map(({v}) => `${v.series.name} ${v.series.episode}`);
    expect(new Set(numbers).size).toBe(numbers.length);
  });
});

describe('series details', () => {
  it('points to the next episode, in any sport', () => {
    expect(followLines({name: SERIES.run, episode: 9})).toEqual(['Follow for Run series', 'episode 10.']);
    expect(followProblem({name: SERIES.bike, episode: 2}, ['Follow for Bike Series', 'episode 02.'])).toMatch(/episode 03/);
    expect(followProblem({name: SERIES.bike, episode: 2}, ['Ride safe.'])).toBeNull();
    expect(seriesSchema.safeParse({name: 'Bike Series!', episode: 1}).success).toBe(false);
  });

  it('stops a video that promises the wrong episode', () => {
    const wrong = rideSchema.safeParse({...RIDES.FirstBikeWorkoutV2, series: {name: SERIES.bike, episode: 2}});
    expect(wrong.error?.issues.map((i) => i.message).join()).toMatch(/episode 03/);
  });
});

it('keeps the recorded words of Bike Series 01, which still fit its new ending', () => {
  const file = path.resolve(import.meta.dirname, '../content/FirstBikeWorkoutV2.audio.json');
  expect(readFileSync(file, 'utf8')).toContain('Save this workout for your next ride.');
});
