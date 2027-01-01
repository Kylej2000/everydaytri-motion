/**
 * Quick look at single frames, without rendering a video.
 *   npm run stills -- CadenceDemo --frames 0,60,120 --scale 0.5
 * --content <file.json> tries different content without changing the video.
 */
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {browserExecutable, bundleStudio, chromiumOptionsFor, contentFor, flag, root} from './lib';

const id = process.argv[2];
if (!id || id.startsWith('--')) throw new Error('Usage: npm run stills -- <CompositionId> --frames 0,30,60');
const frames = (flag('frames') ?? '0').split(',').map(Number);
const scale = Number(flag('scale') ?? 0.5);
const out = path.resolve(root, flag('out') ?? 'out/stills');

const [serveUrl, puppeteerInstance] = await Promise.all([
  bundleStudio(),
  openBrowser('chrome', {browserExecutable, chromiumOptions: chromiumOptionsFor(id)}),
]);
const content = flag('content');
const inputProps = content ? (JSON.parse(readFileSync(content, 'utf8')) as Record<string, unknown>) : contentFor(id);
const composition = await selectComposition({serveUrl, id, inputProps, puppeteerInstance});
await Promise.all(
  frames.map(async (frame) => {
    const output = path.join(out, `${id}-${String(frame).padStart(4, '0')}.png`);
    await renderStill({serveUrl, composition, inputProps, frame, scale, output, puppeteerInstance, timeoutInMilliseconds: 180_000});
    console.log(output);
  }),
);
await puppeteerInstance.close({silent: true});
