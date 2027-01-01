import {z} from 'zod';

/** One headline line. `~` at the start makes it light, words after `*` are coral. Long lines shrink to fit. */
const lines = (max: number, count: number) => z.array(z.string().min(1).max(max)).min(1).max(count);
const CUES = ['slow', 'start', 'easy', 'over', 'deliver', 'oxygen', 'energy', 'sustain', 'become', 'harder', 'notEvery', 'howSlow', 'aim', 'talk', 'walk', 'smarter', 'brand', 'simple'] as const;
export type CueName = (typeof CUES)[number];
/** In the order they are spoken */
export const CUE_ORDER: readonly CueName[] = CUES;

/** The words of EverydayTri Lab episode 01. Scene lengths are not here on purpose: they follow the narration. */
export const labEpisode01Schema = z.object({
  episode: z.number().int().min(1).max(99),
  title: z.string().max(80),
  hook: lines(18, 2),
  turn: lines(18, 2),
  belief: lines(24, 2),
  hardLabel: z.string().max(12),
  easyLabel: z.string().max(12),
  oxygen: lines(24, 3),
  oxygenLabel: z.string().max(14),
  cells: lines(26, 2),
  cellsLabel: lines(16, 1),
  cellsDetail: z.string().max(40),
  build: lines(24, 2),
  riseLabel: z.string().max(14),
  layerEasy: z.string().max(14),
  layerHard: z.string().max(14),
  question: lines(22, 2),
  answer: lines(24, 4),
  walking: z.string().max(44),
  smarter: lines(24, 2),
  places: z.object({heart: z.string().max(20), blood: z.string().max(20), muscle: z.string().max(20)}),
  anatomyNote: z.string().max(60),
  modelNote: z.string().max(60),
  modelBoth: z.string().max(60),
  endLines: lines(18, 2),
  endFollow: lines(30, 2),
  url: z.string().max(18),
  /** The narrated words that start each moment. Change these only if the narration changes. */
  cues: z.object(Object.fromEntries(CUES.map((k) => [k, z.string().min(1)])) as Record<CueName, z.ZodString>),
  audio: z.boolean(),
});
export type LabEpisode01Props = z.infer<typeof labEpisode01Schema>;
