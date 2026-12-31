/**
 * EverydayTri design tokens. Every colour, size and safe area in the studio
 * comes from here, so a brand change is a change to this one file.
 */
export const color = {
  // Surfaces, darkest first
  ink: '#070D10',
  deep: '#0B1417',
  panel: '#101D21',
  line: '#22353B',
  // Teal: the brand accent
  teal: '#12A594',
  tealLight: '#4FD3C2',
  tealDeep: '#0C5D56',
  tealInk: '#0A302F',
  // Text
  chalk: '#F4F7F6',
  mist: '#A9BABC',
  slate: '#6B8085',
  // Second data colour (heart rate, warnings). Validated against teal for colour blindness.
  copper: '#C9773A',
  // Athlete planes: a printed, three-tone figure rather than a cartoon
  skin: '#CBD5D1',
  skinShade: '#93A5A5',
  skinFar: '#5D7074',
  skinFarShade: '#4A5C60',
  suit: '#1F4349',
  suitShade: '#16323A',
  suitFar: '#142B31',
  suitFarShade: '#10232A',
  carbon: '#1A272C',
  carbonLight: '#3B5057',
  frame: '#2C4149',
  frameLight: '#5B747C',
} as const;

/** Five training zones as one teal ramp: effort reads as brightness. */
export const zoneRamp = ['#1C4A4B', '#176A67', '#12857B', '#23AD9B', '#7FE0D2'] as const;

export const video = {width: 1080, height: 1920, fps: 30} as const;

/**
 * Keep text and data inside this box. Reels, TikTok and Facebook cover the
 * edges with their own buttons, captions and account names.
 */
export const safe = {top: 230, bottom: 420, left: 80, right: 130} as const;

export const type = {
  hero: 132,
  title: 92,
  lead: 52,
  body: 44,
  label: 34,
  small: 30,
} as const;
