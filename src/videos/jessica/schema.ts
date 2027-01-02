import {z} from 'zod';
import {SHOTS, type ShotName} from '../../jessica/shots';

/**
 * An episode of Jessica's story is a list of shots and a list of titles. Each
 * says which narrated words it starts on, so the voice sets every length. A
 * new episode is a new content file.
 */
const phrase = z.string().min(1);
const late = z.number().min(-2).max(5).optional();
/** File names in public/product: real pictures of the website and dashboard */
const picture = z.string().regex(/^[a-z0-9-]+$/);

const shot = z.object({
  shot: z.enum(Object.keys(SHOTS) as [ShotName, ...ShotName[]]),
  /** The narrated words this shot starts on */
  from: phrase,
  /** Seconds after (or before, if negative) those words that the picture changes */
  late,
  /** Seconds to dissolve in. Without it, a plain cut. */
  melt: z.number().min(0).max(1.5).optional(),
  /** Moments inside the shot, as narrated words: a look up, a shrug, a wave of advice */
  beats: z.array(phrase).max(6).optional(),
  /** Words written on things in the scene */
  words: z.array(z.string().max(44)).max(8).optional(),
  picture: picture.optional(),
  screens: z
    .array(
      z.object({
        on: phrase, late, picture,
        /** Scroll position in pixels of the picture, and where it scrolls to */
        top: z.number().min(0), to: z.number().min(0).optional(), wait: z.number().min(0).max(5).optional(), over: z.number().min(0.2).max(6).optional(),
        /** A touch: across, down (shares of the screen) and seconds after this screen appears */
        tap: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1), z.number().min(0).max(6)]).optional(),
        /** Share of the picture's width the phone fills, its top edge in pixels, and the camera's turn in degrees */
        width: z.number().min(0.3).max(2), edge: z.number().min(300).max(1400), turn: z.number().min(-30).max(30),
        /** Laptop only: enlarges the picture, and the part it is centred on (0 left, 1 right). `panX` is where that moves to, with the scroll. */
        zoom: z.number().min(1).max(4).optional(), x: z.number().min(0).max(1).optional(), panX: z.number().min(0).max(1).optional(),
      }),
    )
    .max(8)
    .optional(),
});
export type EpisodeShot = z.infer<typeof shot>;

const title = z.object({
  /** The narrated words it appears on. A list gives each line its own. */
  on: z.union([phrase, z.array(phrase).min(1).max(4)]),
  late,
  /** The narrated words it leaves on. Without them it stays until the next title. */
  until: phrase.optional(),
  /** Words after `*` are coral. Long lines shrink to fit. Four lines are two sentences of two. */
  lines: z.array(z.string().min(1).max(28)).min(1).max(4),
  /** Small words above, such as 1 or STEP 1 */
  label: z.string().max(18).optional(),
  size: z.number().min(60).max(200).optional(),
});
export type EpisodeTitle = z.infer<typeof title>;

export const episodeSchema = z.object({
  title: z.string().max(80),
  shots: z.array(shot).min(2),
  titles: z.array(title),
  /** Says that Jessica is not a real customer. Shown at the start. Required wherever the product is. */
  fictional: z.string().min(1).max(60),
  /** Livelier acting: eyes that wander, a head that leads, breath, loose hair. Use it for every new episode. */
  lively: z.boolean().optional(),
  /** The words on which the product first appears. The wordmark arrives and the music lifts. Empty for an episode without the product. */
  reveal: z.string(),
  end: z.object({
    /** The narrated words the closing card starts on, and those its promise starts on */
    from: phrase, line: phrase,
    lines: z.array(z.string().max(26)).min(1).max(2), action: z.string().max(30), url: z.string().max(18),
    /** Small print under the button, or empty */
    note: z.string().max(44),
  }),
  /** Seconds after the last word */
  tail: z.number().min(1).max(4),
  audio: z.boolean(),
});
export type EpisodeProps = z.infer<typeof episodeSchema>;
