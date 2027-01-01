/**
 * Renders a lab prototype with the studio's own settings and checks it against the studio's own spec.
 *   npm run render -- LabB [--quality draft|final]
 */
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {appendFileSync, mkdirSync, mkdtempSync, readFileSync, statSync} from 'node:fs';
import {availableParallelism, tmpdir} from 'node:os';
import path from 'node:path';
import {load, loudness, peak} from '../../../scripts/audio/dsp';
import {checkSpec, startsFast, type Probe} from '../../../scripts/spec';
import {browserExecutable, bundleLab, chromiumOptionsFor, flag, root} from './shared';

/** Same numbers as scripts/render.ts */
const QUALITY = {
  draft: {label: 'PREVIEW', encode: {scale: 0.5, crf: 25, x264Preset: 'veryfast', jpegQuality: 80, audioBitrate: '128k'}},
  final: {label: 'FINAL', encode: {scale: 1, crf: 16, x264Preset: 'medium', jpegQuality: 96, audioBitrate: '256k'}},
} as const;

const id = process.argv[2] ?? '';
const quality = flag('quality') ?? 'final';
if (quality !== 'draft' && quality !== 'final') throw new Error('--quality must be draft or final');
const {label, encode} = QUALITY[quality];
const chromiumOptions = chromiumOptionsFor(id);

const begun = Date.now();
const serveUrl = await bundleLab();
const composition = await selectComposition({serveUrl, id, browserExecutable, chromiumOptions});
const size = {width: composition.width * encode.scale, height: composition.height * encode.scale};
const name = `EverydayTri-${id}-${label}-${size.width}x${size.height}`;
const video = path.join(root, 'out', `${name}.mp4`);
mkdirSync(path.dirname(video), {recursive: true});

const started = Date.now();
let last = -1;
await renderMedia({
  serveUrl,
  composition,
  codec: 'h264',
  outputLocation: video,
  imageFormat: 'jpeg',
  pixelFormat: 'yuv420p',
  colorSpace: 'bt709',
  audioCodec: 'aac',
  enforceAudioTrack: true,
  concurrency: availableParallelism(),
  browserExecutable,
  chromiumOptions,
  timeoutInMilliseconds: 120000,
  ...encode,
  onProgress: ({progress}) => {
    const step = Math.floor(progress * 10);
    if (step > last) console.log(`${(last = step) * 10}%`);
  },
});
const rendering = (Date.now() - started) / 1000;

// The overview is fifteen frames of the finished film, so it shows exactly what was made and costs no second render
const frames = mkdtempSync(path.join(tmpdir(), 'lab-'));
const moments = Array.from({length: 15}, (_, i) => Math.round(((i + 0.35) / 15) * composition.durationInFrames));
const images = moments.map((frame) => {
  const file = path.join(frames, `${frame}.jpg`);
  execFileSync('npx', ['remotion', 'ffmpeg', '-v', 'error', '-y', '-ss', String(frame / composition.fps), '-i', video, '-frames:v', '1', '-q:v', '2', file], {cwd: root, stdio: ['ignore', 'ignore', 'inherit']});
  return {frame, src: `data:image/jpeg;base64,${readFileSync(file).toString('base64')}`};
});
const inputProps = {images};
await renderStill({
  serveUrl,
  composition: await selectComposition({serveUrl, id: 'LabSheet', inputProps, browserExecutable, chromiumOptions}),
  inputProps,
  output: path.join(root, 'out', `EverydayTri-${id}-overview.jpg`),
  imageFormat: 'jpeg',
  jpegQuality: 88,
  scale: 0.75,
  browserExecutable,
  chromiumOptions,
  timeoutInMilliseconds: 240000,
});

const probe = JSON.parse(execFileSync('npx', ['remotion', 'ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', video], {cwd: root, encoding: 'utf8'})) as Probe;
const seconds = composition.durationInFrames / composition.fps;
const problems = checkSpec(probe, {...size, fps: composition.fps, seconds});
if (!startsFast(video)) problems.push('the index is at the end of the file');
const sound = load(video);
if (peak(sound) > -0.5) problems.push(`sound peaks at ${peak(sound).toFixed(1)} dB`);
if (problems.length > 0) throw new Error(`The file does not match the spec:\n- ${problems.join('\n- ')}`);

const report = [
  `### ${id} is ready (${quality})`,
  '',
  '| Size | Length | File | Loudness | Render and encode | Per frame | Whole job |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  `| ${size.width} × ${size.height}, ${composition.fps} fps | ${seconds.toFixed(1)} s | ${(statSync(video).size / 1e6).toFixed(1)} MB | ${loudness(sound).toFixed(1)} LUFS, peak ${peak(sound).toFixed(1)} dB | ${rendering.toFixed(0)} s | ${((rendering * 1000) / composition.durationInFrames).toFixed(0)} ms | ${((Date.now() - begun) / 1000).toFixed(0)} s on ${availableParallelism()} cores |`,
  '',
].join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
