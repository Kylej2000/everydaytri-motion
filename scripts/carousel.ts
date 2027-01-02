/**
 * Every slide of a carousel as its own PNG, in both shapes.
 *   npm run carousel -- PlansLaunch
 * --out <folder> and --only feed|story are for a quick look.
 */
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import {appendFileSync, mkdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {CAROUSELS} from '../src/carousel/carousels';
import {FORMAT_NAMES, FORMATS} from '../src/carousel/format';
import {browserExecutable, flag, root} from './lib';

const name = process.argv[2] ?? '';
const content = CAROUSELS[name];
if (!content) throw new Error(`Usage: npm run carousel -- <Name>. There is: ${Object.keys(CAROUSELS).join(', ')}`);
const out = path.resolve(root, flag('out') ?? `out/carousels/${name}`);
mkdirSync(out, {recursive: true});

const [serveUrl, puppeteerInstance] = await Promise.all([bundle({entryPoint: path.join(root, 'src/carousel/index.ts')}), openBrowser('chrome', {browserExecutable})]);
const rows: string[] = [];
for (const format of FORMAT_NAMES.filter((f) => (flag('only') ?? f) === f)) {
  const {width, height, name: app} = FORMATS[format];
  const inputProps = {content, format};
  const composition = await selectComposition({serveUrl, id: `${name}-${format}`, inputProps, puppeteerInstance});
  await Promise.all(
    content.slides.map(async (_, i) => {
      const output = path.join(out, `EverydayTri-${name}-${app}-${String(i + 1).padStart(2, '0')}.png`);
      await renderStill({serveUrl, composition, inputProps, frame: i, imageFormat: 'png', output, puppeteerInstance, overwrite: true});
      // The size is read back from the file itself: bytes 16 to 24 of every PNG
      const png = readFileSync(output);
      const size = [png.readUInt32BE(16), png.readUInt32BE(20)];
      if (size[0] !== width || size[1] !== height) throw new Error(`${output} is ${size.join(' x ')}, not ${width} x ${height}`);
      rows.push(`| ${path.basename(output)} | ${size.join(' × ')} | ${(png.length / 1e6).toFixed(1)} MB |`);
    }),
  );
}
await puppeteerInstance.close({silent: true});
const report = [`### ${name}: ${rows.length} images`, '', '| File | Size | |', '| --- | --- | --- |', ...rows.sort(), ''].join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
