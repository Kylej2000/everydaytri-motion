import {z} from 'zod';

/** The three workout series. One fixed list, so every episode spells its series the same way. */
export const SERIES = {swim: 'Swim series', bike: 'Bike series', run: 'Run series'} as const;

export const seriesSchema = z.object({
  name: z.enum(Object.values(SERIES) as [string, ...string[]]),
  episode: z.number().int().min(1).max(99),
});
export type Series = z.infer<typeof seriesSchema>;

/** "01" */
export const episodeNumber = (episode: number) => String(episode).padStart(2, '0');

/** The line under "Save. Train. Repeat." at the end of every episode. */
export const followLines = ({name, episode}: Series) => [`Follow for ${name}`, `episode ${episodeNumber(episode + 1)}.`];

const plain = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** What is wrong with a closing line that promises another episode, or null. */
export const followProblem = (series: Series, lines: readonly string[]) => {
  const said = plain(lines.join(' '));
  const right = followLines(series).join(' ');
  return /\bepisode\b/.test(said) && said !== plain(right) ? `should be "${right}"` : null;
};
