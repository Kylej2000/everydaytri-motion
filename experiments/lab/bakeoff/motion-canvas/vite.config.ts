import ffmpeg from '@motion-canvas/ffmpeg';
import motionCanvas from '@motion-canvas/vite-plugin';
import {defineConfig} from 'vite';

const plugin = <T,>(m: T): T => ((m as {default?: T}).default ?? m);
export default defineConfig({plugins: [plugin(motionCanvas)({project: './src/project.ts'}), plugin(ffmpeg)()]});
