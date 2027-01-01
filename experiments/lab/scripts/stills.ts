/** npm run stills -- LabB --frames 0,60,120 --scale 0.5: single frames into out/lab-stills, plus one sheet of them all */
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import {browserExecutable, bundleLab, chromiumOptionsFor, flag, root} from './shared';

const id = process.argv[2] ?? '';
const frames = (flag('frames') ?? '0').split(',').map(Number);
const scale = Number(flag('scale') ?? 0.5);
const chromiumOptions = chromiumOptionsFor(id);
const [serveUrl, puppeteerInstance] = await Promise.all([bundleLab(), openBrowser('chrome', {browserExecutable, chromiumOptions})]);
const composition = await selectComposition({serveUrl, id, puppeteerInstance, chromiumOptions});
const queue = [...frames];
await Promise.all(
  Array.from({length: 4}, async () => {
    for (let frame = queue.shift(); frame !== undefined; frame = queue.shift()) {
      const started = Date.now();
      const output = path.join(root, 'out/lab-stills', `${id}-${String(frame).padStart(4, '0')}.png`);
      await renderStill({serveUrl, composition, frame, scale, output, puppeteerInstance, chromiumOptions});
      console.log(`${output} ${Date.now() - started} ms`);
    }
  }),
);
await puppeteerInstance.close({silent: true});
