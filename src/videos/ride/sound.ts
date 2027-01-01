import type {SoundCue} from '../../audio/SoundEffects';
import {STEP, WIPE, type RideTimeline} from './timeline';

const NOTES = ['chime', 'chime-2', 'chime-3'] as const;

/**
 * Sounds placed from the same moments as the picture. Levels are in LUFS and
 * deliberately low: the voice is -15.5, so most of this is felt, not noticed.
 */
export const rideSounds = ({cue, shot, seconds}: RideTimeline, rounds: number): SoundCue[] => [
  // Places
  {name: 'Road', sound: 'road', at: 0, seconds: shot.room + 0.5, level: -37, fadeIn: 0.5, fadeOut: 0.9},
  {name: 'Road again', sound: 'road', at: shot.plan, seconds: seconds - shot.plan, skip: 4, level: -41, fadeIn: 1, fadeOut: 2.5},
  // The bike, when the camera is close enough to hear it
  {name: 'Pedals close', sound: 'drivetrain', at: shot.effort - 0.6, seconds: 2.3, level: -34, fadeIn: 0.5, fadeOut: 1.1},
  {name: 'Pedals working', sound: 'drivetrain', at: shot.feel - 0.5, seconds: cue.control - shot.feel + 0.8, skip: 6, level: -33, fadeIn: 0.45, fadeOut: 0.9},
  {name: 'Turbo trainer', sound: 'drivetrain', at: shot.room, seconds: shot.plan - shot.room + 0.5, skip: 14, level: -35, fadeIn: 0.5, fadeOut: 0.6},
  // Camera moves and changes of place
  {name: 'Swing alongside', sound: 'whoosh-low', at: cue.sweep + 0.25, level: -36},
  {name: 'Into the pedals', sound: 'whoosh', at: shot.effort - 0.45, level: -33},
  {name: 'Back to see it all', sound: 'whoosh-low', at: cue.main + 0.15, level: -35},
  {name: 'Into the effort', sound: 'whoosh', at: shot.feel - 0.45, level: -33},
  {name: 'Round behind', sound: 'whoosh-low', at: shot.away - 0.1, level: -34},
  {name: 'To the turbo', sound: 'swish', at: shot.room + WIPE * 0.1, level: -33},
  {name: 'To the plan', sound: 'swish', at: shot.plan + WIPE * 0.1, level: -33},
  // One soft note as each round is counted, each a step higher up to the third
  ...Array.from({length: rounds}, (_, i): SoundCue => ({name: `Round ${i + 1}`, sound: NOTES[Math.min(i, 2)]!, at: cue.rounds + STEP * i, level: -28})),
  {name: 'Save it', sound: 'chime', at: cue.save, level: -30},
  {name: 'Brand ending', sound: 'sting', at: shot.end, level: -21, fadeOut: 0.4},
];
