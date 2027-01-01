import {z} from 'zod';

/**
 * A promotional film is a list of scenes. Each scene says which narrated words
 * it starts on, so the voice sets every length. A new film, or a shorter paid
 * cut, is a new content file: reorder scenes, drop some, or change the words.
 */
const phrase = z.string().min(1);
const title = z.object({
  /** The narrated words it appears on. A list gives each line its own. */
  on: z.union([phrase, z.array(phrase).min(1).max(3)]),
  /** Seconds after (or before, if negative) those words */
  late: z.number().min(-2).max(3).optional(),
  /** Words after `*` are coral. Long lines shrink to fit. */
  lines: z.array(z.string().min(1).max(26)).min(1).max(3),
  /** Small words above, such as STEP 01 */
  label: z.string().max(18).optional(),
  size: z.number().min(60).max(200).optional(),
});
export type PromoTitle = z.infer<typeof title>;

const common = {
  /** The narrated words this scene starts on */
  from: phrase,
  /** Seconds before those words that the picture changes */
  early: z.number().min(-1).max(2).optional(),
  titles: z.array(title).max(5),
};
/** File names in public/product: real pictures of the website and dashboard */
const picture = z.string().regex(/^[a-z0-9-]+$/);

const scene = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('desk'),
    ...common,
    /** What the laptop shows. Never a real event or person. */
    entry: z.object({title: z.string().max(18), race: z.string().max(34), legs: z.array(z.tuple([z.string().max(8), z.string().max(8)])).length(3), day: z.string().max(30)}),
    calendar: z.object({month: z.string().max(10), /** 0 is Monday */ firstWeekday: z.number().int().min(0).max(6), days: z.number().int().min(28).max(31), race: z.number().int().min(1).max(31)}),
    terms: z.array(z.string().max(9)).length(4),
    wonder: phrase,
    /** Advice arrives in three waves, on these words */
    advice: z.array(phrase).length(3),
  }),
  z.object({
    kind: z.literal('phone'),
    ...common,
    screens: z
      .array(
        z.object({
          on: phrase,
          late: z.number().min(-2).max(5).optional(),
          picture,
          /** Scroll position in pixels of the picture, and where it scrolls to */
          top: z.number().min(0),
          to: z.number().min(0).optional(),
          wait: z.number().min(0).max(5).optional(),
          over: z.number().min(0.2).max(6).optional(),
          /** A touch: across, down (shares of the screen) and seconds after this screen appears */
          tap: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1), z.number().min(0).max(6)]).optional(),
          /** Share of the picture's width the phone fills, its top edge in pixels, and its turn in degrees */
          width: z.number().min(0.3).max(1.2),
          edge: z.number().min(300).max(1400),
          turn: z.number().min(-40).max(40),
        }),
      )
      .min(1),
  }),
  z.object({kind: z.literal('laptop'), ...common, picture, /** Where the camera ends, as shares of the screen */ x: z.number().min(0).max(1), y: z.number().min(0).max(1)}),
  z.object({kind: z.literal('athlete'), ...common, sport: z.enum(['swim', 'ride', 'run']), session: picture}),
  z.object({kind: z.literal('ready'), ...common, picture}),
  z.object({kind: z.literal('end'), ...common, line: phrase, lines: z.array(z.string().max(26)).min(1).max(2), action: z.string().max(30), url: z.string().max(18), /** Small print under the button, or empty */ note: z.string().max(44)}),
]);
export type PromoScene = z.infer<typeof scene>;

export const promoSchema = z.object({
  title: z.string().max(80),
  scenes: z.array(scene).min(2),
  /** Which scene is the first with the product in it. The wordmark arrives there. */
  reveal: phrase,
  /** Seconds after the last word */
  tail: z.number().min(1).max(4),
  audio: z.boolean(),
});
export type PromoProps = z.infer<typeof promoSchema>;
