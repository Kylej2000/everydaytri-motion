/**
 * Narration, music and effects from ElevenLabs.
 *   npm run audio:plan -- CadenceDemo             shows what would be bought; free, no key needed
 *   npm run audio:plan -- CadenceDemo --spend     buys what is missing (needs ELEVENLABS_API_KEY), then masters it
 *   npm run audio:master -- CadenceDemo           masters recordings that are already here; free
 */
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {root} from '../lib';
import {LIMITS, generate, overLimit, overlaps, plan} from './elevenlabs';
import {masterVideo, originalsDir, otherOriginals} from './master';
import {audioScript} from './script';

const id = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!id || !/^[A-Za-z0-9]+$/.test(id)) throw new Error('Usage: npm run audio:plan -- <VideoId> [--spend]');
const spend = process.argv.includes('--spend');
const masterOnly = process.argv.includes('--master');
const publicDir = path.join(root, 'public');
// Paid recordings are kept untouched here. The mastered copies the video plays are made from them.
const dir = originalsDir(id);
const script = audioScript.parse(JSON.parse(readFileSync(path.join(root, 'content', `${id}.audio.json`), 'utf8')));
const p = plan(script, dir, otherOriginals(id));

for (const job of p.jobs) {
  const size = job.kind === 'voice' ? `${job.characters} characters` : `${job.durationSeconds} seconds`;
  console.log(`${!job.cached ? 'NEW ' : job.dir === dir ? 'have' : 'free'}  ${job.kind.padEnd(5)}  ${job.id}  ${size}${job.cached && job.dir !== dir ? `, reused from ${path.basename(job.dir)}` : ''}`);
}
console.log(`\nTo buy: ${p.characters} characters of speech, ${p.musicSeconds}s of music, ${p.effectSeconds}s of effects.`);
if (overLimit(p)) {
  throw new Error(`Over the safety limit for one run (${LIMITS.characters} characters, ${LIMITS.musicSeconds}s music, ${LIMITS.effectSeconds}s effects).`);
}

if (masterOnly) {
  if (p.jobs.some((j) => !j.cached)) throw new Error('Some recordings are missing. Nothing was bought.');
  masterVideo(id, script, (await generate(p, dir, publicDir, '')).tracks);
} else if (!spend) {
  console.log('Plan only. Nothing was sent to ElevenLabs and nothing was charged.');
} else {
  if (script.narration.length > 0 && !script.voice.voiceId) throw new Error(`Choose a voice first: set voiceId in content/${id}.audio.json`);
  const needsKey = p.jobs.some((j) => !j.cached);
  const apiKey = process.env.ELEVENLABS_API_KEY ?? '';
  if (needsKey && !apiKey) throw new Error('ELEVENLABS_API_KEY is not set. Add it as a GitHub Actions secret.');
  const manifest = masterVideo(id, script, (await generate(p, dir, publicDir, apiKey)).tracks);
  console.log(`Saved ${manifest.tracks.length} tracks to public/audio/${id}/`);
  for (const warning of overlaps(manifest.tracks)) console.warn(`Timing: ${warning}`);
}
