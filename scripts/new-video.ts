/**
 * Starts a new video from a narrated template. Free: it copies words and settings, and buys nothing.
 *   npm run new:ride -- SecondBikeWorkout
 *   npm run new:swim -- SwimSeries02
 *   npm run new:run -- RunSeries02
 *   npm run new:swim -- SwimSeries03 --from SwimSeries02
 */
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {followLines, seriesSchema} from '../src/data/series';
import {flag, root} from './lib';

const TEMPLATES = {
  ride: {from: 'FirstBikeWorkoutV2', list: 'src/videos/ride/rides.ts', schema: 'rideSchema', guide: 'docs/TEMPLATE.md', example: 'SecondBikeWorkout'},
  swim: {from: 'SwimSeries01', list: 'src/videos/swim/swims.ts', schema: 'swimSchema', guide: 'docs/SWIM.md', example: 'SwimSeries02'},
  run: {from: 'RunSeries01', list: 'src/videos/run/runs.ts', schema: 'runSchema', guide: 'docs/RUN.md', example: 'RunSeries02'},
} as const;
const asked = process.argv[2];
const kind = asked === 'swim' || asked === 'run' ? asked : 'ride';
const template = TEMPLATES[kind];
const id = process.argv[3] ?? '';
const from = flag('from') ?? template.from;
if (!/^[A-Z][A-Za-z0-9]+$/.test(id) || /Sheet$/.test(id)) throw new Error(`Usage: npm run new:${kind} -- <Name>, in PascalCase, such as ${template.example}`);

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
/** The next number in the series, on the card, in the corner and in the closing line. */
const series = seriesSchema.parse((JSON.parse(readFileSync(at(`content/${from}.json`), 'utf8')) as {series: unknown}).series);
const next = {...series, episode: series.episode + 1};
const files = [
  [`content/${id}.json`, edit(`content/${from}.json`, [[/("series": )\{[^}]*\}/, `$1{"name": "${next.name}", "episode": ${next.episode}}`], [/("endLine": )\[[^\]]*\]/, `$1${JSON.stringify(followLines(next)).replace('","', '", "')}`]])[1]] as const,
  [`content/${id}.audio.json`, readFileSync(at(`content/${from}.audio.json`), 'utf8')] as const,
  edit(template.list, [
    [/^/, `import ${id} from '../../../content/${id}.json';\n`],
    [/\n};\n$/, `\n  ${id}: ${template.schema}.parse(${id}),\n};\n`],
  ]),
  // The newest video is the one offered first, and the one rendered after a push
  edit('.github/workflows/render.yml', [option, [/(video:[\s\S]*?default: )\w+/, `$1${id}`], [/(VIDEO: \$\{\{ inputs\.video \|\| ')\w+/, `$1${id}`]]),
  edit('.github/workflows/audio.yml', [option, [/(video:[\s\S]*?default: )\w+/, `$1${id}`]]),
];
for (const [file, text] of files) writeFileSync(at(file), text);

console.log(`Created ${id} from ${from}:\n${files.map(([f]) => `  ${f}`).join('\n')}

Next, in ${template.guide} order:
  1. Edit the workout, words and cues in content/${id}.json
  2. Edit the narration in content/${id}.audio.json. Leave "music" alone to reuse the recording for free.
  3. npm run audio:plan -- ${id}      shows what would be bought; buys nothing`);
