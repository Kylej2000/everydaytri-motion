import sora from '@fontsource-variable/sora/files/sora-latin-wght-normal.woff2';
import {cancelRender, continueRender, delayRender} from 'remotion';

/** Sora, the typeface of the brand reference, bundled from npm so renders never wait on a font server. */
export const fontFamily = 'Sora Studio';

if (typeof document !== 'undefined') {
  const handle = delayRender('Loading Sora');
  const face = new FontFace(fontFamily, `url(${sora}) format('woff2')`, {weight: '100 800'});
  face
    .load()
    .then(() => {
      document.fonts.add(face);
      continueRender(handle);
    })
    .catch((err) => cancelRender(err));
}

export const text = {
  /** Uppercase headlines: heavy and very tight */
  display: {fontFamily, fontWeight: 800, letterSpacing: '-0.055em', textTransform: 'uppercase'},
  /** Uppercase second line under a headline, at natural width */
  statement: {fontFamily, fontWeight: 800, letterSpacing: '-0.01em', textTransform: 'uppercase'},
  /** Small spaced-out uppercase labels */
  label: {fontFamily, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase'},
  /** Sentences */
  body: {fontFamily, fontWeight: 600, letterSpacing: '-0.02em'},
  /** Numbers, with equal-width digits so they do not jump as they change */
  data: {fontFamily, fontWeight: 800, letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums'},
} as const;
