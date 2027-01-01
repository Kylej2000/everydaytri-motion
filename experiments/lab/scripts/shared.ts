import {bundle} from '@remotion/bundler';
import path from 'node:path';
import {browserExecutable, flag, root} from '../../../scripts/lib';

export {browserExecutable, flag, root};
export const lab = path.resolve(import.meta.dirname, '..');
/** The lab has its own entry point. It borrows the studio's sounds, read only. */
export const bundleLab = () => bundle({entryPoint: path.join(lab, 'src/index.ts'), publicDir: path.join(root, 'public')});
/** Prototypes drawn with Three.js need software WebGL on a cloud machine */
export const chromiumOptionsFor = (id: string) => ({gl: id.startsWith('LabA') ? ('swangle' as const) : null});
