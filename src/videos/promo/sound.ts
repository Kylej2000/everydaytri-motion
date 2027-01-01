import type {SoundCue} from '../../audio/SoundEffects';
import {GAITS} from '../../motion/gait';
import type {Arc} from '../../story/sound/Score';
import {only, type PromoTimeline} from './timeline';

/**
 * Small, real sounds for the product and the places, all from the shared
 * library and all far under the voice (-15.5). The ending is the promotional
 * signature: three rising notes, one for each bar of the divider, then the brand
 * ending.
 */
export const promoSounds = (line: PromoTimeline): SoundCue[] => {
  const cues: SoundCue[] = [];
  for (const {from, scene, when} of only(line, 'desk')) {
    const waves = scene.advice.map((a) => when(a));
    cues.push({name: 'Entry confirmed', sound: 'chime-2', at: from + 0.12, level: -33});
    waves.forEach((t, i) => cues.push({name: `Advice arrives ${i + 1}`, sound: 'swish', at: t - 0.05, level: -37}, {name: `Advice lands ${i + 1}`, sound: 'settle', at: t + 0.5, level: -36}));
  }
  cues.push({name: 'The clutter clears', sound: 'whoosh-low', at: Math.max(0, line.reveal - 0.62), level: -31}, {name: 'The product arrives', sound: 'impact', at: line.reveal + 0.05, level: -30});
  for (const {scene, when} of only(line, 'phone'))
    scene.screens.forEach((s, i) => {
      const at = when(s.on, s.late ?? 0);
      if (i > 0) cues.push({name: `Screen ${i + 1} moves`, sound: 'swish', at, level: -39});
      if (s.tap) cues.push({name: `Touch ${i + 1}`, sound: 'click', at: at + s.tap[2], level: -33});
      if (s.tap && s.picture !== scene.screens[i + 1]?.picture && i > 0) cues.push({name: `Chosen ${i + 1}`, sound: 'chime', at: at + s.tap[2] + 0.1, level: -33});
    });
  for (const {from} of only(line, 'laptop')) cues.push({name: 'To the laptop', sound: 'whoosh', at: from - 0.2, level: -34});
  for (const {scene, from, to} of only(line, 'athlete')) {
    const seconds = to - from + 0.2;
    const fade = {fadeIn: 0.15, fadeOut: 0.3} as const;
    if (scene.sport === 'swim') cues.push({name: 'The pool', sound: 'poolside', at: from - 0.05, seconds, skip: 8, level: -31, ...fade}, {name: 'One stroke', sound: 'splash', at: from + 0.55, level: -32});
    if (scene.sport === 'ride') cues.push({name: 'The road', sound: 'road', at: from - 0.05, seconds, skip: 5, level: -33, ...fade}, {name: 'Chain', sound: 'drivetrain', at: from - 0.05, seconds, skip: 14, level: -35, ...fade});
    if (scene.sport === 'run') {
      cues.push({name: 'Open country', sound: 'countryside', at: from - 0.05, seconds, skip: 27, level: -36, ...fade});
      // A foot lands every half stride. The film begins 0.4 s into the run, a fifth of a stride in.
      const rate = GAITS.easyJog.cadence / 120;
      Array.from({length: 24}, (_, i) => ((i + 1) / 2 - 0.2) / rate - 0.4).filter((t) => t > 0.05 && t < to - from - 0.1).forEach((t, i) => cues.push({name: `Step ${i + 1}`, sound: 'run-step', at: from + t, level: -35}));
    }
  }
  for (const {from} of only(line, 'end')) {
    (['chime', 'chime-2', 'chime-3'] as const).forEach((sound, i) => cues.push({name: `Divider ${i + 1}`, sound, at: from + 0.22 + i * 0.13, level: -30}));
    cues.push({name: 'Brand ending', sound: 'sting', at: line.spoken + 0.1, seconds: line.seconds - line.spoken - 0.1, level: -28, fadeOut: 0.8});
  }
  return cues;
};

/** The recording is soft until the product arrives and full after it, so it is held back from there. It opens up in every pause. */
export const promoArc = (line: PromoTimeline): Arc => [
  [0, 1], [line.reveal - 0.6, 2], [line.reveal, -1], [line.reveal + 2.5, -4], [line.seconds - 7, -3.5], [line.seconds - 4, -1.5], [line.seconds, 0],
];
