import {z} from 'zod';

/** Lines of a title. Words after `*` are coral. Long lines shrink to fit. */
const lines = (max: number, count: number) => z.array(z.string().min(1).max(max)).min(1).max(count);
const CUES = ['maybe', 'something', 'first', 'fastest', 'equipment', 'certainly', 'journey', 'later', 'imagine', 'ask', 'make', 'brand', 'line'] as const;
export type CueName = (typeof CUES)[number];
/** In the order they are spoken */
export const CUE_ORDER: readonly CueName[] = CUES;

/** The words on screen in the New Year film. Scene lengths are not here on purpose: they follow the narration. */
export const whatIfYouDidSchema = z.object({
  title: z.string().max(80),
  question: lines(24, 3),
  wanted: lines(26, 2),
  figured: lines(26, 3),
  journey: lines(24, 3),
  imagine: lines(26, 3),
  whyNot: lines(18, 2),
  year: lines(24, 2),
  endLines: lines(28, 2),
  url: z.string().max(18),
  /** The narrated words that start each moment. Change these only if the narration changes. */
  cues: z.object(Object.fromEntries(CUES.map((k) => [k, z.string().min(1)])) as Record<CueName, z.ZodString>),
  audio: z.boolean(),
});
export type WhatIfYouDidProps = z.infer<typeof whatIfYouDidSchema>;
