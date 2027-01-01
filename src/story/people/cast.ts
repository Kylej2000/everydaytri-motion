import {color} from '../../brand/tokens';
import type {Look} from './person';

/** Pigments for the story films: the brand's coral and teal on clothes, natural tones for everything else */
export const cloth = {
  coral: {color: color.coral, with: '#DB5329', chalk: 0.55, patch: [0.16, 0.3, 0.16], thin: 0.1},
  teal: {color: '#3C979E', with: color.tealDeep, chalk: 0.55, patch: [0.16, 0.3, 0.16], thin: 0.08},
  deepTeal: {color: color.tealDeep, with: '#1C525B', chalk: 0.5, patch: [0.2, 0.3, 0.2]},
  charcoal: {color: '#36434D', with: color.panel, chalk: 0.5, patch: [0.2, 0.3, 0.2]},
  navy: {color: '#2C3E50', with: '#223140', chalk: 0.5, patch: [0.2, 0.3, 0.2]},
  chalk: {color: '#E9E6DF', with: '#CFCFCB', chalk: 0.5, patch: [0.2, 0.3, 0.2], thin: 0.14},
  oat: {color: '#CDBFAB', with: '#B3A48F', chalk: 0.6, patch: [0.2, 0.3, 0.2]},
} as const;
export const skin = {
  deep: {color: '#7C4E38', with: '#6A412F', chalk: 0.45, patch: [0.3, 0.3, 0.3], gloss: 0.1},
  brown: {color: '#A86F50', with: '#955E42', chalk: 0.45, patch: [0.3, 0.3, 0.3], gloss: 0.08},
  warm: {color: '#CE9676', with: '#BB8062', chalk: 0.45, patch: [0.3, 0.3, 0.3], gloss: 0.06},
  fair: {color: '#E0AE93', with: '#CE9379', chalk: 0.45, patch: [0.3, 0.3, 0.3], gloss: 0.05},
} as const;
const hair = {
  dark: {color: '#2A211F', with: '#1C1615', chalk: 0.6, patch: [0.03, 0.12, 0.03], gloss: 0.18},
  brown: {color: '#5A3D2C', with: '#432B1F', chalk: 0.6, patch: [0.03, 0.12, 0.03], gloss: 0.14},
  grey: {color: '#A39C95', with: '#80797A', chalk: 0.6, patch: [0.03, 0.12, 0.03]},
} as const;
const trainers = {upper: {color: '#DCDAD3', with: '#BFC2C0', chalk: 0.4}, sole: {color: color.coral, chalk: 0.4}} as const;

/** Four ordinary people. Ama leads the story; the others are on the same journey. */
export const AMA: Look = {
  heft: 0.42, curve: 1, skin: skin.brown, hair: {style: 'bun', paint: hair.dark},
  top: {paint: cloth.coral, sleeve: 'short', loose: 0.5}, bottom: {paint: cloth.charcoal, leg: 'long', loose: 0}, shoes: trainers,
};
export const TOM: Look = {
  heft: 0.85, curve: 0, skin: skin.fair, hair: {style: 'short', paint: hair.brown},
  top: {paint: cloth.teal, sleeve: 'short', loose: 0.7}, bottom: {paint: cloth.charcoal, leg: 'shorts', loose: 0.8}, shoes: trainers, socks: cloth.chalk,
};
export const JOAN: Look = {
  heft: 0.35, curve: 0.7, skin: skin.fair, hair: {style: 'short', paint: hair.grey},
  top: {paint: cloth.chalk, sleeve: 'long', loose: 0.5}, bottom: {paint: cloth.deepTeal, leg: 'long', loose: 0.1}, shoes: trainers,
};
export const DEV: Look = {
  heft: 0.3, curve: 0, skin: skin.brown, hair: {style: 'short', paint: hair.dark},
  top: {paint: cloth.chalk, sleeve: 'short', loose: 0.4}, bottom: {paint: cloth.navy, leg: 'shorts', loose: 0.4}, shoes: trainers, socks: cloth.chalk,
};
export const HAIR = hair;
export const TRAINERS = trainers;
