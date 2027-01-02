/**
 * The two shapes a carousel is made in. Each has its own places for things, so
 * a layout is arranged for the shape, never stretched or cropped to it.
 */
export type Format = {
  readonly name: 'Instagram' | 'TikTok';
  readonly width: number;
  readonly height: number;
  /** Words stay inside left..right and top..bottom */
  readonly left: number;
  readonly right: number;
  /** Wordmark and slide number */
  readonly top: number;
  /** First line of the headline */
  readonly head: number;
  /** Nothing to read goes below this, except the swipe hint */
  readonly bottom: number;
  /** Baseline area of the swipe hint */
  readonly foot: number;
  /** Right edge for words low down, where TikTok puts its buttons */
  readonly rail: number;
  readonly tall: boolean;
};

export const FORMATS = {
  /** 4:5. The profile grid trims about 34 px from each side. */
  feed: {name: 'Instagram', width: 1080, height: 1350, left: 80, right: 1000, top: 82, head: 176, bottom: 1216, foot: 1248, rail: 1000, tall: false},
  /** 9:16. TikTok covers the top 230 px, the bottom 420 px and, lower down, the right 130 px. */
  story: {name: 'TikTok', width: 1080, height: 1920, left: 80, right: 1000, top: 250, head: 346, bottom: 1420, foot: 1446, rail: 950, tall: true},
} as const satisfies Record<string, Format>;

export type FormatName = keyof typeof FORMATS;
export const FORMAT_NAMES = Object.keys(FORMATS) as FormatName[];
