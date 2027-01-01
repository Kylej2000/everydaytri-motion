import {findCue} from '../../audio/cues';
import type {Word} from '../../audio/manifest';
import {video} from '../../brand/tokens';
import type {PromoProps, PromoScene, PromoTitle} from './schema';

const frame = (seconds: number) => Math.round(seconds * video.fps) / video.fps;

/** Every moment of a promotional film in seconds, worked out from the recorded voice */
export const promoTimeline = (words: readonly Word[], content: PromoProps) => {
  const spoken = words.at(-1)?.end ?? 0;
  const seconds = frame(spoken + content.tail);
  let after = 0;
  const starts = content.scenes.map((s, i) => {
    after = findCue(words, s.from, after).start;
    return {said: after, from: i === 0 ? 0 : frame(after - (s.early ?? 0.1))};
  });
  const scenes = content.scenes.map((scene, i) => {
    const {said, from} = starts[i]!;
    const to = starts[i + 1]?.from ?? seconds;
    const when = (phrase: string, late = 0) => findCue(words, phrase, said).start + late;
    const begin = (t: PromoTitle) => {
      const on = typeof t.on === 'string' ? [t.on] : t.on;
      let last = said;
      return on.map((p) => {
        last = findCue(words, p, last).start;
        return Math.max(from, last + (t.late ?? 0) - 0.1);
      });
    };
    const at = scene.titles.map(begin);
    // The first words of a film are there from its first frame: it is also the cover
    if (i === 0 && at[0]) at[0] = at[0].map(() => -1);
    const titles = scene.titles.map((t, k) => ({lines: t.lines, label: t.label, size: t.size, at: at[k]!, to: Math.min(to, at[k + 1]?.[0] ?? to)}));
    return {scene, from, to, when, titles};
  });
  return {scenes, spoken, seconds, reveal: starts[content.scenes.findIndex((s) => s.from === content.reveal)]?.from ?? 0};
};
export type PromoTimeline = ReturnType<typeof promoTimeline>;
export type PromoMoment<K extends PromoScene['kind'] = PromoScene['kind']> = Omit<PromoTimeline['scenes'][number], 'scene'> & {readonly scene: Extract<PromoScene, {kind: K}>};
export const only = <K extends PromoScene['kind']>(line: PromoTimeline, kind: K) => line.scenes.filter((s) => s.scene.kind === kind) as unknown as PromoMoment<K>[];
export const framesOf = (t: PromoTimeline) => Math.round(t.seconds * video.fps);
