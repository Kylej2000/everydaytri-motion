import type {SoundCue} from '../../audio/SoundEffects';
import type {ShotName} from '../../jessica/shots';
import {GAITS} from '../../motion/gait';
import type {Arc} from '../../story/sound/Score';
import type {EpisodeTimeline} from './timeline';

type Moment = EpisodeTimeline['shots'][number];
type Small = Omit<SoundCue, 'name'>;
const fade = {fadeIn: 0.2, fadeOut: 0.3} as const;
/** The sound of a place, under the whole shot */
const room = (m: Moment, sound: SoundCue['sound'], level: number, skip = 0): Small => ({sound, at: Math.max(0, m.from - 0.05), seconds: m.to - m.from + 0.2, skip, level, ...fade});
const steps = (m: Moment, sound: SoundCue['sound'], level: number, every: number, first: number, until = m.to - 0.1): Small[] => Array.from({length: 24}, (_, i) => m.from + first + i * every).filter((t) => t > m.from + 0.05 && t < until).map((at) => ({sound, at, level}));
const home = (m: Moment) => room(m, 'home', -40, 3);

/** What is heard in each shot: real, ordinary and far under the voice (-15.5 LUFS) */
const HEARD: Partial<Record<ShotName, (m: Moment) => Small[]>> = {
  atTheTable: (m) => [home(m), {sound: 'click', at: m.from + 0.12, level: -36}],
  entryOnScreen: (m) => [home(m), {sound: 'chime-2', at: m.from + 0.1, level: -33}],
  firstNerves: (m) => [home(m)],
  signedUp: (m) => [home(m), {sound: 'chime-2', at: 0.06, level: -33}],
  hello: (m) => [home(m), {sound: 'mug', at: m.from + 0.05, level: -33}],
  poolEdge: (m) => [room(m, 'poolside', -32, 8)],
  bikeInTheGarage: (m) => [{sound: 'freewheel', at: m.from + 0.05, seconds: Math.min(2.4, m.to - m.from), level: -33, fadeOut: 0.5}],
  shoesByTheDoor: (m) => [home(m)],
  searching: (m) => [home(m), {sound: 'typing', at: m.from, seconds: m.to - m.from, level: -31, fadeOut: 0.15}],
  tooMuch: (m) => [home(m), ...m.brief.beats.slice(0, -1).map((b): Small => ({sound: 'swish', at: m.from + b - 0.1, level: -38}))],
  closeOnLaptop: (m) => [home(m), {sound: 'click', at: m.from + 0.2, level: -34}, ...m.brief.screens.slice(1).map((s): Small => ({sound: 'swish', at: m.from + s.at, level: -39}))],
  itClicks: (m) => [home(m), {sound: 'typing', at: m.from, seconds: 0.5, level: -33, fadeOut: 0.15}],
  onHerLaptop: (m) => [home(m)],
  inHerHand: (m) => [home(m), ...m.brief.screens.flatMap((s, i): Small[] => [...(i > 0 ? [{sound: 'swish', at: m.from + s.at, level: -40} as const] : []), ...(s.tap ? [{sound: 'click', at: m.from + s.at + s.tap[2], level: -33} as const] : [])])],
  atEase: (m) => [home(m)],
  gogglesDown: (m) => [room(m, 'poolside', -32, 4)],
  easyLength: (m) => [room(m, 'poolside', -31, 16), {sound: 'splash', at: m.from + 0.35, level: -33}],
  easyRide: (m) => [room(m, 'road', -33, 5), room(m, 'drivetrain', -36, 14)],
  easyRun: (m) => [room(m, 'countryside', -36, 27), ...steps(m, 'run-step', -35, 60 / GAITS.easyJog.cadence, 0.3 * (120 / GAITS.easyJog.cadence))],
  todaysSession: (m) => [home(m), {sound: 'click', at: m.from + 0.25, level: -35}],
  outOfTheDoor: (m) => [{...room(m, 'countryside', -34, 6), fadeIn: 1.1}, ...steps(m, 'walk-step', -35, 0.61, (m.to - m.from) * 0.38 + 0.4)],
  morningLight: (m) => [room(m, 'countryside', -33, 12), ...steps(m, 'walk-step', -36, 0.4, 0.3, m.from + 0.9)],
};

/** All the small sounds of an episode. The ending is the promotional signature: three rising notes, one for each bar of the divider, then the brand ending. */
export const episodeSounds = (line: EpisodeTimeline): SoundCue[] => {
  const cues = line.shots.flatMap((m, i) => (HEARD[m.name]?.(m) ?? []).map((c, k): SoundCue => ({name: `${i + 1} ${m.name} ${k + 1}`, ...c})));
  (['chime', 'chime-2', 'chime-3'] as const).forEach((sound, i) => cues.push({name: `Divider ${i + 1}`, sound, at: line.end.from + 0.22 + i * 0.13, level: -31}));
  cues.push({name: 'Brand ending', sound: 'sting', at: line.spoken + 0.1, seconds: line.seconds - line.spoken - 0.1, level: -29, fadeOut: 0.8});
  // The mug goes down as she settles in to read
  const first = line.shots.find((m) => m.name === 'entryOnScreen');
  if (first) cues.push({name: 'Mug', sound: 'mug', at: first.from + 1.35, level: -32});
  return cues;
};

/** The recording grows by itself, so it is held back a little once the whole band has come in, and opens up again at the end */
export const episodeArc = (line: EpisodeTimeline): Arc => [[0, 1], [line.reveal - 0.8, 1.5], [line.reveal + 0.2, 0], [line.reveal + 4, -2.5], [line.end.from - 8, -2.5], [line.end.from - 3, -1], [line.seconds, 0]];
