import type {SoundCue} from '../../audio/SoundEffects';
import {BEAT, type LabTimeline} from './timeline';

/**
 * Lab sound: soft, close and natural. Levels are LUFS and the voice is -15.5,
 * so all of it sits well underneath and is felt more than heard.
 */
export const labSounds = ({cue, shot, spoken, seconds}: LabTimeline): SoundCue[] => {
  const beats = Array.from({length: 8}, (_, i) => shot.dive + 0.6 + 0.12 * BEAT + i * BEAT).filter((at) => at > shot.dive + 0.5 && at < shot.muscle + 0.6);
  const taps = Array.from({length: 9}, (_, i) => shot.build + 0.8 + (i / 9) * (shot.stand - shot.build - 1.6));
  return [
    {name: 'Grains, runner', sound: 'grains', at: 0, seconds: shot.dive + 1, level: -39, fadeIn: 0.15, fadeOut: 1.1},
    {name: 'Grains, the pair part', sound: 'grains', at: shot.pair + 0.1, seconds: 1.9, skip: 9, level: -34, fadeIn: 0.5, fadeOut: 1},
    {name: 'Into the chest', sound: 'dive', at: shot.dive + 0.1, level: -31},
    ...beats.map((at, i): SoundCue => ({name: `Heartbeat ${i + 1}`, sound: 'heartbeat', at, level: -28 + Math.min(1, i) * -1})),
    {name: 'Inside', sound: 'microscopic', at: shot.dive + 0.7, seconds: shot.build - shot.dive + 0.3, level: -35, fadeIn: 1, fadeOut: 1.1},
    {name: 'Into the blood', sound: 'dive', at: shot.vessel - 0.6, level: -34},
    {name: 'Into the muscle', sound: 'dive', at: shot.muscle - 0.5, level: -34},
    {name: 'Grains, the ground', sound: 'grains', at: shot.build, seconds: shot.stand - shot.build + 0.5, skip: 14, level: -35, fadeIn: 0.5, fadeOut: 0.9},
    ...taps.map((at, i): SoundCue => ({name: `A run is laid down ${i + 1}`, sound: 'settle', at, level: -39 + (i % 3)})),
    {name: 'Grains, standing up', sound: 'grains', at: shot.stand, seconds: 2.1, skip: 22, level: -33, fadeIn: 0.4, fadeOut: 1},
    {name: 'Question', sound: 'settle', at: cue.howSlow - 0.1, level: -36},
    {name: 'Grains, the letters', sound: 'grains', at: shot.close, seconds: 2.4, skip: 28, level: -32, fadeIn: 0.5, fadeOut: 1.2},
    // After the last word, so it never competes with the voice
    {name: 'Lab signature', sound: 'lab-signature', at: spoken + 0.02, seconds: Math.min(3.4, seconds - spoken), level: -22, fadeOut: 0.5},
  ];
};
