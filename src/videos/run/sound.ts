import type {SoundCue} from '../../audio/SoundEffects';
import {PLACES, WIPE, leaves, type RunPlace, type RunTimeline, type Trips} from './timeline';

/** Seconds into each recording when the shoe meets the ground */
const CONTACT = {run: 0.28, walk: 0.5} as const;
const LEAD = 0.04;
/** How loud each place's steps are. Closer shots are a touch louder, and all of them sit far below the voice. */
const STEPS: Record<RunPlace, number> = {hook: -40, ease: -41, warm: -44, main: -39, watch: -41, effort: -41, cool: -44, card: -47};

/** One sound for each foot that lands while a place is on screen. */
export const footsteps = (line: RunTimeline, trips: Trips): SoundCue[] =>
  PLACES.flatMap((place) =>
    trips[place].landings(line.shot[place], leaves(line, place)).flatMap((l, i): SoundCue[] => {
      // The steps fade away under the card, so the ending is calm
      const level = STEPS[place] - (i % 2) - (place === 'card' ? Math.min(12, i) : 0);
      const at = l.at - LEAD;
      if (at < 0 || level < -56) return [];
      const running = l.run > 0.5;
      const contact = running ? CONTACT.run : CONTACT.walk;
      return [{name: `Step, ${place} ${i + 1}`, sound: running ? 'run-step' : 'walk-step', at, skip: contact - LEAD, seconds: 0.42, level: level - (running ? 0 : 2), fadeOut: 0.16}];
    }),
  );

/**
 * Sounds placed from the same moments as the picture. Levels are in LUFS and
 * deliberately low: the voice is -15.5, so most of this is felt, not noticed.
 */
export const runSounds = (line: RunTimeline, trips: Trips): SoundCue[] => {
  const {cue, shot, seconds, spoken} = line;
  const outside = (name: string, from: number, to: number, skip: number, level = -41): SoundCue => ({name, sound: 'countryside', at: from, seconds: to - from, skip, level, fadeIn: 0.55, fadeOut: 0.7});
  return [
    // One quiet morning, a different part of it in each place
    {...outside('Morning lane', 0, shot.warm + WIPE, 0), fadeIn: 0.3},
    outside('Country road', shot.warm, shot.main + WIPE, 10),
    outside('Under the trees', shot.main, shot.cool + WIPE, 14),
    outside('Cool-down', shot.cool, shot.card + WIPE, 25, -42),
    {...outside('The card', shot.card, seconds, 27, -44), fadeOut: 2.2},
    ...footsteps(line, trips),
    // The camera's larger moves
    {name: 'Swing alongside', sound: 'whoosh-low', at: cue.offer + 0.2, level: -36},
    {name: 'To an easier pace', sound: 'swish', at: shot.ease + WIPE * 0.1, level: -34},
    {name: 'To the lane', sound: 'swish', at: shot.warm + WIPE * 0.1, level: -35},
    {name: 'To the main set', sound: 'swish', at: shot.main + WIPE * 0.1, level: -34},
    {name: 'Up from the shoes', sound: 'whoosh-low', at: cue.rounds, level: -36},
    {name: 'To the cool-down', sound: 'swish', at: shot.cool + WIPE * 0.1, level: -35},
    {name: 'To the card', sound: 'swish', at: shot.card + WIPE * 0.1, level: -33},
    // One soft note as each part of the session arrives, a step higher for the main set
    {name: 'Warm-up', sound: 'chime', at: cue.warmUp + 0.45, level: -29},
    {name: 'Main set', sound: 'chime-2', at: cue.rounds + 0.1, level: -28},
    {name: 'Cool-down note', sound: 'chime', at: cue.coolDown + 0.45, level: -29},
    {name: 'Save it', sound: 'chime', at: cue.save, level: -30},
    // After the last word, so it never competes with the voice
    {name: 'Brand ending', sound: 'sting', at: spoken + 0.05, level: -21, fadeOut: 0.4},
  ];
};
