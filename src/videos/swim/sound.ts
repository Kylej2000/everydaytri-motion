import type {SoundCue} from '../../audio/SoundEffects';
import {mod} from '../../motion/vec';
import {RATE, WIPE, phaseAt, touchAt, type SwimPlace, type SwimTimeline} from './timeline';

/** When a hand goes in while a place is on screen. Both hands, in turn. */
export const handEntries = (line: SwimTimeline, place: SwimPlace, from: number, to: number) => {
  const first = phaseAt(line, place, from) * 2;
  const step = 1 / (2 * RATE);
  const start = from + mod(-first, 1) * step;
  return Array.from({length: Math.max(0, Math.ceil((to - start) / step))}, (_, i) => start + i * step);
};

/**
 * Sounds placed from the same moments as the picture. Levels are in LUFS and
 * deliberately low: the voice is -15.5, so most of this is felt, not noticed.
 */
export const swimSounds = (line: SwimTimeline): SoundCue[] => {
  const {cue, shot, seconds, spoken} = line;
  const under = (name: string, from: number, to: number, skip: number, level = -40): SoundCue => ({name, sound: 'underwater', at: from, seconds: to - from, skip, level, fadeIn: 0.55, fadeOut: 0.7});
  const above = (name: string, from: number, to: number, skip: number, level = -43): SoundCue => ({name, sound: 'poolside', at: from, seconds: to - from, skip, level, fadeIn: 0.55, fadeOut: 0.7});
  const strokes = (place: SwimPlace, from: number, to: number, level: number) => handEntries(line, place, from, to).map((at, i): SoundCue => ({name: `Hand in, ${place} ${i + 1}`, sound: 'splash', at, level: level - (i % 2), fadeOut: 0.3}));
  return [
    // Places: muffled below the surface, airy above it
    {...under('Under the water', 0, shot.wall + WIPE, 0), fadeIn: 0.3},
    above('At the wall', shot.wall, shot.warm + WIPE, 2),
    under('Warm-up', shot.warm, shot.main + WIPE, 8),
    above('Main set', shot.main, shot.pull + WIPE, 12),
    under('Pulling', shot.pull, shot.cool + WIPE, 18, -39),
    above('Cool-down', shot.cool, shot.card + WIPE, 24),
    {...under('The card', shot.card, seconds, 20, -43), fadeOut: 2.2},
    // Each hand as it goes in, when the camera is out of the water
    ...strokes('wall', shot.wall + 0.3, touchAt(line) - 0.2, -40),
    ...strokes('main', shot.main + 0.3, shot.pull + 0.1, -39),
    ...strokes('cool', shot.cool + 0.3, shot.card, -43),
    // Crossing the surface, and the camera's larger moves
    {name: 'Swing alongside', sound: 'whoosh-low', at: cue.offer + 0.2, level: -36},
    {name: 'Surface', sound: 'whoosh-low', at: shot.wall, level: -34},
    {name: 'Dive', sound: 'whoosh-low', at: shot.warm, level: -33},
    {name: 'To the main set', sound: 'swish', at: shot.main + WIPE * 0.1, level: -34},
    {name: 'Down to the poolside', sound: 'whoosh-low', at: cue.steady + 0.1, level: -36},
    {name: 'Dive to the pull', sound: 'whoosh-low', at: shot.pull, level: -33},
    {name: 'Surface again', sound: 'whoosh-low', at: shot.cool, level: -34},
    {name: 'To the card', sound: 'swish', at: shot.card + WIPE * 0.1, level: -33},
    // One soft note as each set arrives, a step higher for the main set
    {name: 'Warm-up blocks', sound: 'chime', at: cue.warmUp + 0.45, level: -29},
    {name: 'Main set blocks', sound: 'chime-2', at: cue.count, level: -28},
    {name: 'Cool-down blocks', sound: 'chime', at: cue.coolDown + 0.45, level: -29},
    {name: 'Save it', sound: 'chime', at: cue.save, level: -30},
    // After the last word, so it never competes with the voice
    {name: 'Brand ending', sound: 'sting', at: spoken + 0.05, level: -21, fadeOut: 0.4},
  ];
};
