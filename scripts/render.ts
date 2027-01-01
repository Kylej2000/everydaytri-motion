/**
 * Renders one video and checks the result against the platform spec.
 *   npm run render -- FirstBikeWorkoutV2 --quality draft    PREVIEW: 540 x 960, quick and small, never for posting
 *   npm run render -- FirstBikeWorkoutV2 --quality final    FINAL: 1080 x 1920, for Reels, TikTok and Facebook
 */
import {getCompositions, renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {appendFileSync, mkdirSync, statSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import path from 'node:path';
import {browserExecutable, bundleStudio, chromiumOptionsFor, contentFor, flag, root} from './lib';
import {load, loudness, peak} from './audio/dsp';
import {checkSpec, startsFast, type Probe} from './spec';

const QUALITY = {
  /** To check words, timing and sound on a phone */
  draft: {label: 'PREVIEW', encode: {scale: 0.5, crf: 25, x264Preset: 'veryfast', jpegQuality: 80, audioBitrate: '128k'}},
  /** To post. Apps compress uploads again, so this keeps far more detail than they need. */
  final: {label: 'FINAL', encode: {scale: 1, crf: 16, x264Preset: 'medium', jpegQuality: 96, audioBitrate: '256k'}},
} as const;

const id = process.argv[2] ?? '';
const quality = flag('quality') ?? 'draft';
if (quality !== 'draft' && quality !== 'final') throw new Error('--quality must be draft or final');
const {label, encode: settings} = QUALITY[quality];

const started = Date.now();
const inputProps = contentFor(id);
const chromiumOptions = chromiumOptionsFor(id);
const serveUrl = await bundleStudio();
// List without content first: each video's content only fits its own schema
const ids = (await getCompositions(serveUrl, {browserExecutable, chromiumOptions})).map((c) => c.id);
if (!ids.includes(id)) throw new Error(`No video called "${id}". Available: ${ids.join(', ')}`);
const select = (which: string) => selectComposition({serveUrl, id: which, inputProps, browserExecutable, chromiumOptions});
const composition = await select(id);
const sheet = ids.includes(`${id}Sheet`) ? await select(`${id}Sheet`) : null;

mkdirSync(path.join(root, 'out'), {recursive: true});
const size = {width: composition.width * settings.scale, height: composition.height * settings.scale};
// The size is in the name, so a preview can never be mistaken for the file to post
const name = `EverydayTri-${id}-${label}-${size.width}x${size.height}`;
const video = path.join(root, 'out', `${name}.mp4`);
let last = -1;
await renderMedia({
  serveUrl,
  composition,
  inputProps,
  codec: 'h264',
  outputLocation: video,
  imageFormat: 'jpeg',
  pixelFormat: 'yuv420p',
  colorSpace: 'bt709',
  audioCodec: 'aac',
  // A silent track keeps apps that expect sound from rejecting or re-encoding the file
  enforceAudioTrack: true,
  concurrency: availableParallelism(),
  browserExecutable,
  chromiumOptions,
  ...settings,
  onProgress: ({progress}) => {
    const step = Math.floor(progress * 10);
    if (step > last) console.log(`${(last = step) * 10}%`);
  },
});
if (sheet) {
  await renderStill({
    serveUrl,
    composition: sheet,
    inputProps,
    output: path.join(root, 'out', `EverydayTri-${id}-overview.jpg`),
    imageFormat: 'jpeg',
    jpegQuality: 88,
    scale: 0.75,
    browserExecutable,
    chromiumOptions,
  });
}

const probe = JSON.parse(
  execFileSync('npx', ['remotion', 'ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', video], {cwd: root, encoding: 'utf8'}),
) as Probe;
const problems = checkSpec(probe, {
  ...size,
  fps: composition.fps,
  seconds: composition.durationInFrames / composition.fps,
});
if (!startsFast(video)) problems.push('the index is at the end of the file, so it cannot start playing while it downloads');
const sound = load(video);
const level = {lufs: loudness(sound), peak: peak(sound)};
if (level.peak > -0.5) problems.push(`sound peaks at ${level.peak.toFixed(1)} dB, so it may crackle`);
if (problems.length > 0) throw new Error(`The file does not match the spec:\n- ${problems.join('\n- ')}`);

const report = [
  `### ${id} is ready (${quality})`,
  '',
  `| Size | Length | File | Loudness | Render time |`,
  `| --- | --- | --- | --- | --- |`,
  `| ${size.width} × ${size.height}, ${composition.fps} fps | ${(composition.durationInFrames / composition.fps).toFixed(1)} s | ${(statSync(video).size / 1e6).toFixed(1)} MB | ${level.lufs < -60 ? 'silent' : `${level.lufs.toFixed(1)} LUFS, peak ${level.peak.toFixed(1)} dB`} | ${Math.round((Date.now() - started) / 1000)} s |`,
  '',
  quality === 'draft' ? 'This is a **preview**, at a quarter of the full size. To post, run this again and choose **final**.' : 'Checked: 1080 × 1920, H.264, 30 fps, AAC audio, no clipping. Ready to post.',
  '',
].join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
