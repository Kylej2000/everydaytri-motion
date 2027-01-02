import {z} from 'zod';

/** One line of a headline. Words after a * are coral. */
const line = z.string().min(1).max(30).refine((s) => s.split('*').length <= 2, 'Use one * in a line');
const lines = z.array(line).min(1).max(4);
const sentence = z.string().min(1).max(90);
/** Headlines broken differently for the taller shape, when that reads better */
const head = {lines, linesTall: lines.optional()};
const sport = z.enum(['swim', 'bike', 'run']);

/** A real picture from public/product. `top` scrolls it, in pixels of the picture. */
const screen = z.object({picture: z.string(), top: z.number().min(0).default(0)}).strict();

export const slideSchema = z.discriminatedUnion('layout', [
  /** A headline over three athletes, one under each bar of the divider */
  z.object({layout: z.literal('athletes'), ...head, lead: sentence, sports: z.tuple([sport, sport, sport]).default(['swim', 'bike', 'run'])}).strict(),
  /** A headline and three open questions, each with a small drawing that is not filled in yet */
  z.object({layout: z.literal('questions'), ...head, items: z.array(z.object({art: z.enum(['signpost', 'week', 'bars']), text: z.string().max(40)}).strict()).length(3)}).strict(),
  /** The real product on a laptop and a phone */
  z.object({layout: z.literal('product'), ...head, points: z.array(z.string().max(48)).min(1).max(3), laptop: screen, phone: screen}).strict(),
  /** Two or three big claims, the last on coral, and one line under them */
  z.object({layout: z.literal('claims'), claims: z.array(lines).min(2).max(3), lead: sentence}).strict(),
  /** Something is happening on a date */
  z.object({layout: z.literal('announce'), ...head, news: lines, date: z.string().max(10), lead: z.array(z.string().max(40)).max(2), url: z.string().max(24)}).strict(),
  /** One or two words as large as they go, over a swimmer gliding past */
  z.object({layout: z.literal('hello'), ...head, lead: sentence, note: sentence.optional()}).strict(),
  /** A date at first light. Quieter than `announce`: no web address */
  z.object({layout: z.literal('day'), ...head, lead: sentence, date: z.string().max(10)}).strict(),
  /** A question and its answer, over a wide strip for each sport */
  z.object({layout: z.literal('strips'), ...head, lead: z.string().min(1).max(110), sports: z.array(sport).min(2).max(3).default(['swim', 'bike', 'run'])}).strict(),
  /** Three to five short lines, easy to scan */
  z.object({layout: z.literal('list'), ...head, items: z.array(z.string().max(44)).min(3).max(5)}).strict(),
  /** A soft ending: a runner heading off, one line, the web address and a few last words */
  z.object({layout: z.literal('close'), ...head, lead: z.string().max(40), url: z.string().max(24), note: z.string().max(40).optional()}).strict(),
  /** Two to four numbered points, for teaching something */
  z.object({layout: z.literal('points'), ...head, points: z.array(z.object({title: z.string().max(24), text: z.string().max(80)}).strict()).min(2).max(4)}).strict(),
]);

export const carouselSchema = z.object({slides: z.array(slideSchema).min(2).max(10)}).strict();
export type Slide = z.infer<typeof slideSchema>;
export type SlideOf<L extends Slide['layout']> = Extract<Slide, {layout: L}>;
export type CarouselContent = z.infer<typeof carouselSchema>;
