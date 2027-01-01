/**
 * Starts a new video from the EverydayTri ride template. Free: it copies words and settings, and buys nothing.
 *   npm run new:ride -- SecondBikeWorkout
 *   npm run new:ride -- SecondBikeWorkout --from AnotherRide
 */
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {flag, root} from './lib';

const id = process.argv[2] ?? '';
const from = flag('from') ?? 'FirstBikeWorkoutV2';
if (!/^[A-Z][A-Za-z0-9]+$/.test(id) || /Sheet$/.test(id)) throw new Error('Usage: npm run new:ride -- <Name>, in PascalCase, such as SecondBikeWorkout');

const at = (file: string) => path.join(root, file);
for (const ext of ['json', 'audio.json']) {
  if (existsSync(at(`content/${id}.${ext}`))) throw new Error(`content/${id}.${ext} already exists. Nothing was changed.`);
  if (!existsSync(at(`content/${from}.${ext}`))) throw new Error(`content/${from}.${ext} does not exist, so there is nothing to copy.`);
}

/** Works out every change before writing any, so a surprise leaves the project as it was. */
const edit = (file: string, changes: readonly (readonly [RegExp, string])[]) => {
  const text = changes.reduce((now, [find, put]) => {
    if (!find.test(now)) throw new Error(`${file} is not laid out as expected (${find}). Nothing was changed.`);
    return now.replace(find, put);
  }, readFileSync(at(file), 'utf8'));
  return [file, text] as const;
};
const option = [/(video:[\s\S]*?options:\n)/, `$1          - ${id}\n`] as const;
const files = [
  ...['json', 'audio.json'].map((ext) => [`content/${id}.${ext}`, readFileSync(at(`content/${from}.${ext}`), 'utf8')] as const),
  edit('src/videos/ride/rides.ts', [
    [/^/, `import ${id} from '../../../content/${id}.json';\n`],
    [/\n};\n$/, `\n  ${id}: rideSchema.parse(${id}),\n};\n`],
  ]),
  // The newest video is the one offered first, and the one rendered after a push
  edit('.github/workflows/render.yml', [option, [/(video:[\s\S]*?default: )\w+/, `$1${id}`], [/(VIDEO: \$\{\{ inputs\.video \|\| ')\w+/, `$1${id}`]]),
  edit('.github/workflows/audio.yml', [option, [/(video:[\s\S]*?default: )\w+/, `$1${id}`]]),
];
for (const [file, text] of files) writeFileSync(at(file), text);

console.log(`Created ${id} from ${from}:\n${files.map(([f]) => `  ${f}`).join('\n')}

Next, in docs/TEMPLATE.md order:
  1. Edit the workout, words and cues in content/${id}.json
  2. Edit the narration in content/${id}.audio.json. Leave "music" alone to reuse the recording for free.
  3. npm run audio:plan -- ${id}      shows what would be bought; buys nothing`);
