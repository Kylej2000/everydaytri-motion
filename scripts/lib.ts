import {bundle} from '@remotion/bundler';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '..');

/** Remotion downloads its own browser. REMOTION_BROWSER overrides it on machines that cannot. */
export const browserExecutable = process.env.REMOTION_BROWSER ?? null;

export const bundleStudio = () => bundle({entryPoint: path.join(root, 'src/index.ts')});

/** A video's editable words and numbers, if content/<id>.json exists. */
export const contentFor = (id: string): Record<string, unknown> => {
  const file = path.join(root, 'content', `${id}.json`);
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>) : {};
};

export const flag = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
};

/** Videos that contain Three.js. Cloud machines have no graphics card, and drawing 3D in software makes every frame about 4x slower, so only these pay for it. */
export const USES_3D = ['Course3D', 'LabEpisode01', 'LabEpisode01Sheet', 'WhatIfYouDid', 'WhatIfYouDidSheet', 'StoryViews', 'StoryGear', 'ShotTest', 'JessicaFace', 'JessicaPlaces', 'JessicaRooms', 'JessicaOutside', 'JessicaCharacter', 'JessicaTurns', 'JessicaFaces', 'JessicaClothes', 'JessicaDoing', 'PromoFigures', 'PromoDesk', 'PromoAthletes', 'SignedUpNowWhat', 'SignedUpNowWhatSheet', 'MeetJessica', 'MeetJessicaSheet', 'MeetJessicaV2', 'MeetJessicaV2Sheet'];
export const chromiumOptionsFor = (id: string) => ({gl: USES_3D.includes(id) ? ('swangle' as const) : null});

/** Videos that are 3D in every frame. One browser draws 3D on a single core, so these are rendered in parts, each in its own browser, and joined. */
export const IN_PARTS = ['WhatIfYouDid', 'SignedUpNowWhat', 'MeetJessica', 'MeetJessicaV2'];
