import archivo from '@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2';
import {cancelRender, continueRender, delayRender} from 'remotion';

/**
 * Archivo, bundled from npm so renders never wait on a font server.
 * One family does everything: its width axis (62-125%) separates wide
 * headlines from condensed data.
 */
export const fontFamily = 'Archivo Studio';

if (typeof document !== 'undefined') {
  const handle = delayRender('Loading Archivo');
  const face = new FontFace(fontFamily, `url(${archivo}) format('woff2')`, {
    weight: '100 900',
    stretch: '62% 125%',
  });
  face
    .load()
    .then(() => {
      document.fonts.add(face);
      continueRender(handle);
    })
    .catch((err) => cancelRender(err));
}

export const text = {
  /** Wide and heavy: headlines, wordmark */
  display: {fontFamily, fontWeight: 800, fontStretch: '118%', letterSpacing: '-0.025em'},
  /** Normal width: sentences */
  body: {fontFamily, fontWeight: 500, fontStretch: '100%', letterSpacing: '-0.005em'},
  /** Condensed, equal-width digits: numbers that change every frame */
  data: {
    fontFamily,
    fontWeight: 700,
    fontStretch: '78%',
    fontVariantNumeric: 'tabular-nums',
    letterSpacing: '-0.02em',
  },
} as const;
