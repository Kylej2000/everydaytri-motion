import {z} from 'zod';

/** What to say, play and trigger for one video. Lives in content/<id>.audio.json. */
export const audioScript = z.object({
  voice: z.object({
    /** From your ElevenLabs voice library. Empty means narration cannot be generated yet. */
    voiceId: z.string(),
    modelId: z.string(),
    stability: z.number().min(0).max(1),
    similarityBoost: z.number().min(0).max(1),
    speed: z.number().min(0.7).max(1.2),
  }),
  narration: z.array(
    z.object({
      id: z.string().regex(/^[a-z0-9-]+$/),
      /** Words to speak. Directions in [brackets] are acted, not spoken (Eleven v4). */
      text: z.string().min(1).max(1200),
      startSeconds: z.number().min(0),
      /**
       * Plays parts of the finished recording in this order and leaves out the rest. Free. Each part is a run of
       * words from `text`, joined in the quiet on either side of them. `from` and `to` set a join by hand, in
       * seconds of the recording, where two words run together. `pauses` then work on the new order.
       */
      parts: z.array(z.object({say: z.string().min(1), from: z.number().min(0).optional(), to: z.number().min(0).optional()})).min(1).optional(),
      /** Extra breath after a word, added to the finished recording for free. Words are matched in order. */
      pauses: z.array(z.object({after: z.string(), seconds: z.number().min(0).max(8)})).optional(),
    }),
  ),
  music: z
    .object({
      prompt: z.string().min(1).max(2000),
      durationSeconds: z.number().min(3).max(180),
      volume: z.number().min(0).max(1),
      /** Plays parts of the finished recording in this order, [from, to] in seconds, joined softly. Free. Cut just before the first beat of a bar. A third number makes that part louder or quieter, in dB. */
      arrange: z.array(z.union([z.tuple([z.number().min(0), z.number().min(0)]), z.tuple([z.number().min(0), z.number().min(0), z.number().min(-24).max(18)])])).optional(),
    })
    .nullable(),
  effects: z.array(
    z.object({
      id: z.string().regex(/^[a-z0-9-]+$/),
      prompt: z.string().min(1).max(450),
      startSeconds: z.number().min(0),
      durationSeconds: z.number().min(0.5).max(30),
      volume: z.number().min(0).max(1),
    }),
  ),
});
export type AudioScript = z.infer<typeof audioScript>;
