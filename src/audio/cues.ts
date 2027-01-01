import type {Word} from './manifest';

const plain = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' -]/g, '');

/** When a phrase is spoken. Looks from `after` seconds on, so repeated words find the right place. */
export const findCue = (words: readonly Word[], phrase: string, after = 0): {start: number; end: number} => {
  const want = plain(phrase).split(' ').filter(Boolean);
  const i = words.findIndex((w, n) => w.start >= after - 0.01 && want.every((x, k) => plain(words[n + k]?.text ?? '') === x));
  if (i === -1 || want.length === 0) throw new Error(`The narration never says "${phrase}" after ${after.toFixed(1)}s. Check "cues" in the content file.`);
  return {start: words[i]!.start, end: words[i + want.length - 1]!.end};
};

/** Times for a list of phrases, each searched for after the one before it. */
export const findCues = <K extends string>(words: readonly Word[], phrases: readonly (readonly [K, string])[]): Record<K, number> => {
  let after = 0;
  return Object.fromEntries(
    phrases.map(([key, phrase]) => {
      after = findCue(words, phrase, after).start;
      return [key, after];
    }),
  ) as Record<K, number>;
};
