import type {SoundCue} from '../../audio/SoundEffects';
import {GAITS, type Gait} from '../../motion/gait';
import {CROSSING} from '../../story/shots/outside';
import type {Arc} from '../../story/sound/Score';
import type {StoryTimeline} from './timeline';

/** Seconds into a shot when a foot lands, for someone moving like this from this point in their stride */
const landings = (g: Gait, start: number, seconds: number, speed = 1) => {
  const rate = (g.cadence / 120) * speed;
  return Array.from({length: 12}, (_, i) => ((i + 1) / 2 - start) / rate).filter((t) => t > 0.08 && t < seconds - 0.1);
};

/** Real sounds from the places themselves, far under the voice. Levels are LUFS and the voice is -15.5. */
export const storySounds = ({at, shots, cue, seconds}: StoryTimeline): SoundCue[] => {
  const long = (name: string) => { const s = shots.find((x) => x.name === name)!; return s.to - s.from; };
  const steps = (shot: 'firstSteps' | 'walkingBreak', sound: 'walk-step' | 'run-step', g: Gait, start: number, level: number) => landings(g, start, long(shot)).map((t, i): SoundCue => ({name: `${shot} ${i + 1}`, sound, at: at[shot] + t, level}));
  return [
    {name: 'Birds outside the window', sound: 'countryside', at: 0, seconds: at.gogglesOnTable, level: -37, fadeIn: 1.5, fadeOut: 2},
    {name: 'Garage', sound: 'countryside', at: at.bikeInGarage, seconds: at.onTheStairs - at.bikeInGarage + 1.5, skip: 12, level: -42, fadeIn: 1, fadeOut: 1.5},
    {name: 'A wheel ticking over', sound: 'drivetrain', at: at.bikeInGarage + 0.3, seconds: 2, skip: 6, level: -42, fadeIn: 0.7, fadeOut: 1.1},
    {name: 'Laces', sound: 'laces', at: at.tyingLaces - 0.55, seconds: at.gogglesOn - at.tyingLaces + 0.6, level: -30, fadeIn: 0.2, fadeOut: 0.3},
    {name: 'Poolside', sound: 'poolside', at: at.gogglesOn, seconds: at.helmetOn - at.gogglesOn + 0.2, level: -35, fadeIn: 0.2, fadeOut: 0.3},
    {name: 'Buckle', sound: 'click', at: at.helmetOn + 0.5, level: -36},
    {name: 'Morning comes in', sound: 'countryside', at: at.helmetOn, seconds: at.oneLength - at.helmetOn + 0.2, skip: 20, level: -32, fadeIn: 2.2, fadeOut: 0.4},
    ...steps('firstSteps', 'walk-step', GAITS.briskWalk, 0.1, -31),
    {name: 'The pool', sound: 'poolside', at: at.oneLength - 0.1, seconds: long('oneLength') + long('atTheWall') + 0.25, skip: 8, level: -29, fadeIn: 0.25, fadeOut: 0.35},
    {name: 'One stroke', sound: 'splash', at: at.oneLength + 0.55, level: -30},
    {name: 'The road', sound: 'road', at: at.openRoad - 0.1, seconds: long('openRoad') + 0.25, skip: 5, level: -31, fadeIn: 0.25, fadeOut: 0.35},
    {name: 'Chain', sound: 'drivetrain', at: at.openRoad - 0.1, seconds: long('openRoad') + 0.25, skip: 14, level: -33, fadeIn: 0.2, fadeOut: 0.35},
    {name: 'Out in the open', sound: 'countryside', at: at.catchingBreath - 0.1, seconds: at.anotherDay - at.catchingBreath + 0.4, skip: 27, level: -33, fadeIn: 0.4, fadeOut: 0.5},
    ...steps('walkingBreak', 'walk-step', GAITS.relaxedWalk, 0.2, -34),
    {name: 'People at the finish', sound: 'finish-crowd', at: at.overTheLine + CROSSING - 2.9, seconds: 6.6, level: -28, fadeIn: 2, fadeOut: 2.2},
    {name: 'Headland', sound: 'countryside', at: at.headland, seconds: seconds - at.headland - 0.6, skip: 2, level: -38, fadeIn: 1.5, fadeOut: 3},
    ...[0, 1].map((i): SoundCue => ({name: `Into the light ${i + 1}`, sound: 'walk-step', at: cue.certainly + 1.9 + i * 0.61, level: -33})),
  ];
};

/** The recording opens and closes very softly, so it steps back less there (values above 0 only soften the step back; the music is never pushed past its own level). The shape of the music: close at the start, open on the road, fullest at the line, and gently gone */
export const storyArc = ({at, cue, seconds}: StoryTimeline): Arc => [
  [0, 0], [cue.maybe, 3], [cue.fastest, 1.5], [cue.equipment, -1.5], [at.doorOpens, -3], [at.firstSteps + 0.3, -5.5], [at.openRoad, -5], [at.walkingBreak, -4], [at.lastStretch, -1.5], [at.overTheLine + CROSSING, 0], [at.headland, -0.5], [cue.make, -2.5], [cue.brand, 2.5], [seconds, 3.5],
];
