/**
 * EverydayTri design tokens. Every colour, size, margin and safe area comes
 * from here, so a brand change is a change to this one file.
 *
 * Colours and measurements were read from the pixels of the brand reference
 * video (docs/BRAND.md says how). Do not add a colour that is not derived from it.
 */
export const color = {
  // Surfaces, darkest first
  ink: '#161E25',
  base: '#1E2830',
  panel: '#2D373E',
  line: '#4F5960',
  // Coral: the emphasis colour
  coral: '#F0663B',
  coralLight: '#FFA383',
  coralDeep: '#8A4835',
  coralInk: '#473230',
  // Teal: the second colour
  teal: '#4CB5BA',
  tealLight: '#9ADDE0',
  tealDeep: '#256D76',
  tealInk: '#1E3840',
  // Text
  chalk: '#F2F5F8',
  mist: '#BAC3C9',
  slate: '#7E8A92',
  // Athlete planes: a printed, flat-toned figure rather than a cartoon
  skin: '#DDE4E6',
  skinShade: '#A2AFB5',
  skinFar: '#75858D',
  skinFarShade: '#5F6F77',
  suit: '#2B7680',
  suitShade: '#1F5A64',
  suitFar: '#1D4750',
  suitFarShade: '#183B44',
  shoe: '#F2F5F8',
  shoeShade: '#C3CBD0',
  shoeFar: '#87949B',
  shoeFarShade: '#6A7880',
  carbon: '#10171C',
  carbonLight: '#5E6E77',
  frame: '#4A5C66',
  frameLight: '#93A3AB',
} as const;

/**
 * Places. Every tone is a mix of the brand's teal, coral and charcoal at a
 * different depth: far things are lighter and greener, near things darker.
 */
export const scenery = {
  peak: '#35707A',
  peakFoot: '#2C4A53',
  ridge: '#275560',
  ridgeFoot: '#223C44',
  hillFar: '#244D57',
  hill: '#20424B',
  bankFar: '#1F3F48',
  bank: '#1C3942',
  bankNear: '#1A333B',
  plain: '#21424A',
  field: '#1D343C',
  tree: '#1B3A42',
  grass: '#235058',
  roadFar: '#3A4A52',
  road: '#2B373F',
  roadNear: '#232D35',
  deck: '#33424A',
  deckLit: '#43545D',
  glow: '#A85237',
  glowMid: '#964B36',
  glowEdge: '#6E3E36',
  wall: '#235A64',
  wallMid: '#213F49',
  wallFoot: '#22323B',
  wallSide: '#1C2F38',
  skirting: '#18252D',
  sash: '#16222A',
  sill: '#3A4B54',
  dawn: '#4B5A60',
  floorFar: '#39464E',
  floor: '#3B3B40',
  floorNear: '#6E4438',
  mat: '#25333B',
  card: '#253038',
  rim: '#24313A',
  spokeWell: '#35444D',
  gear: '#3A4851',
  // Pools: the brand teal at the depths light reaches
  water: '#2B727B',
  waterMid: '#1F4A54',
  waterDeep: '#1B3740',
  poolFloor: '#26525C',
  poolFloorNear: '#3D444A',
  poolWall: '#235560',
  poolWallFoot: '#1F444E',
  grout: '#1A3740',
  laneMark: '#18303A',
  sheen: '#8FD3D7',
  hallWall: '#234F59',
  hallFoot: '#22363F',
  poolDeck: '#46555D',
  poolDeckNear: '#35434B',
  poolEdge: '#93A3AB',
  // Running paths: packed earth is charcoal warmed with the brand coral
  trailFar: '#4C5256',
  trail: '#4A4546',
  trailNear: '#4B3B39',
  trunk: '#14242B',
  leafFar: '#25505A',
  leaf: '#1A3E47',
  leafLit: '#2C6A73',
  rail: '#3D5660',
} as const;

/** Effort from easy to all out: teal is easy, coral is hard, everywhere in the brand. */
export const zoneRamp = ['#2F7F88', '#4CB5BA', '#FFA383', '#F0663B', '#C23E17'] as const;

export const video = {width: 1080, height: 1920, fps: 30} as const;

/**
 * Keep words inside this box. Reels, TikTok and Facebook cover the edges with
 * their own buttons, captions and account names. Above `railTop` there are no
 * buttons on the right, so headlines may use the full margin width there.
 */
export const safe = {top: 230, bottom: 420, left: 80, right: 130, railTop: 880} as const;

/** The reference grid: 80 px margins, logo at 255, headline from 330. */
export const grid = {left: 80, width: 920, logoTop: 250, headlineTop: 336} as const;

export const type = {
  hero: 112,
  title: 104,
  statement: 76,
  lead: 50,
  body: 44,
  label: 34,
  small: 30,
} as const;
