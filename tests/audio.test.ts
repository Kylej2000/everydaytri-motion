import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import {duck, spokenWords, type AudioTrack} from '../src/audio/manifest';
import {MIX} from '../src/audio/mix';
import {recut} from '../scripts/audio/master';
import {LIMITS, buildJobs, fileStem, generate, overLimit, overlaps, plan, wordsFromAlignment} from '../scripts/audio/elevenlabs';
import type {AudioScript} from '../scripts/audio/script';

const script: AudioScript = {
  voice: {voiceId: 'voice/1', modelId: 'model', stability: 0.5, similarityBoost: 0.7, speed: 1},
  narration: [{id: 'one', text: 'Hi you', startSeconds: 1}],
  music: {prompt: 'calm', durationSeconds: 15, volume: 0.5},
  effects: [{id: 'whoosh', prompt: 'whoosh', startSeconds: 2, durationSeconds: 1, volume: 0.6}],
};
const alignment = {
  characters: [...'Hi you'],
  character_start_times_seconds: [0, 0.1, 0.2, 0.3, 0.4, 0.5],
  character_end_times_seconds: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
};
const fakeApi = () =>
  vi.fn<typeof fetch>(async (url) =>
    String(url).includes('with-timestamps')
      ? Response.json({audio_base64: Buffer.from('voice').toString('base64'), alignment})
      : new Response(Buffer.from('audio')),
  );
const temp = () => {
  const pub = mkdtempSync(path.join(tmpdir(), 'edt-'));
  return {pub, dir: path.join(pub, 'audio', 'X')};
};

describe('ElevenLabs client (network faked)', () => {
  it('sends the documented requests, with the key in the header only', async () => {
    const {pub, dir} = temp();
    const api = fakeApi();
    const manifest = await generate(plan(script, dir), dir, pub, 'secret-key', api);
    const calls = api.mock.calls.map(([url, init]) => ({url: String(url), body: String(init!.body), headers: init!.headers as Record<string, string>}));
    expect(calls.map((c) => new URL(c.url).pathname)).toEqual(['/v1/text-to-speech/voice%2F1/with-timestamps', '/v1/music', '/v1/sound-generation']);
    for (const c of calls) {
      expect(c.headers['xi-api-key']).toBe('secret-key');
      expect(c.url + c.body).not.toContain('secret-key');
    }
    expect(JSON.parse(calls[1]!.body)).toMatchObject({music_length_ms: 15000, force_instrumental: true});
    expect(JSON.stringify(manifest)).not.toContain('secret-key');
    expect(spokenWords(manifest)).toEqual([{text: 'Hi', start: 1, end: 1.2}, {text: 'you', start: 1.3, end: 1.6}]);
  });

  it('never buys the same audio twice', async () => {
    const {pub, dir} = temp();
    await generate(plan(script, dir), dir, pub, 'k', fakeApi());
    const again = fakeApi();
    const second = plan(script, dir);
    expect(second.jobs.every((j) => j.cached)).toBe(true);
    expect(second.characters).toBe(0);
    await generate(second, dir, pub, 'k', again);
    expect(again).not.toHaveBeenCalled();
    // Changing the words is a new purchase; moving them in time is not
    const line = script.narration[0]!;
    const stem = (s: AudioScript) => fileStem(buildJobs(s)[0]!);
    expect(stem({...script, narration: [{...line, text: 'Bye'}]})).not.toBe(stem(script));
    expect(stem({...script, narration: [{...line, startSeconds: 9}]})).toBe(stem(script));
  });

  it('stops at the first error, without retrying', async () => {
    const {pub, dir} = temp();
    const api = vi.fn(async () => new Response('quota exceeded', {status: 401}));
    await expect(generate(plan(script, dir), dir, pub, 'k', api)).rejects.toThrow(/401.*quota/);
    expect(api).toHaveBeenCalledTimes(1);
  });

  it('refuses a run that is too large', () => {
    const {dir} = temp();
    expect(overLimit(plan(script, dir))).toBe(false);
    const long = Array.from({length: 6}, (_, i) => ({id: `l${i}`, text: 'x'.repeat(LIMITS.characters / 5), startSeconds: i}));
    expect(overLimit(plan({...script, narration: long}, dir))).toBe(true);
  });
});

describe('command line', () => {
  const root = path.resolve(import.meta.dirname, '..');
  const run = (...args: string[]) =>
    execFileSync(path.join(root, 'node_modules/.bin/tsx'), ['scripts/audio/generate.ts', ...args], {cwd: root, encoding: 'utf8', stdio: 'pipe', env: {...process.env, ELEVENLABS_API_KEY: ''}});

  it('only plans unless told to spend, and will not spend without a voice and key', () => {
    expect(run('CadenceDemo')).toContain('nothing was charged');
    expect(() => run('CadenceDemo', '--spend')).toThrow(/Choose a voice first/);
  });
});

describe('timing', () => {
  const track = (over: Partial<AudioTrack>): AudioTrack => ({id: 'a', kind: 'voice', file: 'a.mp3', startSeconds: 2, durationSeconds: 2, volume: 1, ...over});

  it('groups characters into words', () => {
    expect(wordsFromAlignment(alignment).map((w) => w.text)).toEqual(['Hi', 'you']);
    // Directions to the voice are not words
    const acted = [...'[warm] Hi'];
    expect(wordsFromAlignment({characters: acted, character_start_times_seconds: acted.map((_, i) => i), character_end_times_seconds: acted.map((_, i) => i + 1)})).toEqual([{text: 'Hi', start: 7, end: 9}]);
  });

  it('lowers music under speech only', () => {
    expect(duck([track({})], 3)).toBeCloseTo(10 ** (-MIX.musicLift / 20));
    expect(duck([track({})], 0)).toBe(1);
    expect(duck([track({kind: 'sfx'})], 3)).toBe(1);
  });

  it('spots narration that overlaps', () => {
    expect(overlaps([track({}), track({id: 'b', startSeconds: 3})])).toHaveLength(1);
    expect(overlaps([track({}), track({id: 'b', startSeconds: 5})])).toHaveLength(0);
  });
});

describe('a recording in a new order', () => {
  // Three seconds: a tone under each word, silence between
  const words = ['One.', 'Two.', 'Three.'].map((text, i) => ({text, start: i + 0.2, end: i + 0.8}));
  const tone = Float64Array.from({length: 3 * 48000}, (_, i) => ((i / 48000) % 1 > 0.2 && (i / 48000) % 1 < 0.8 ? Math.sin(i / 20) * 0.5 : 0));
  const level = (ch: Float64Array, a: number, b: number) => Math.max(...ch.slice(Math.round(a * 48000), Math.round(b * 48000)).map(Math.abs));

  it('moves the words with their sound, and leaves the rest out', () => {
    const {sound, words: said} = recut([tone], words, [{say: 'Three.'}, {say: 'One.'}]);
    expect(said.map((w) => w.text)).toEqual(['Three.', 'One.']);
    for (const w of said) expect(level(sound[0]!, w.start + 0.05, w.end - 0.05)).toBeGreaterThan(0.45);
    expect(level(sound[0]!, said[0]!.end + 0.02, said[1]!.start - 0.02)).toBeLessThan(0.01);
    expect(said[1]!.end).toBeLessThanOrEqual(sound[0]!.length / 48000);
  });

  it('refuses words that were never recorded', () => {
    expect(() => recut([tone], words, [{say: 'Four.'}])).toThrow(/never says/);
  });
});

describe('secrets', () => {
  it('has no API key in any tracked or new file', () => {
    const root = path.resolve(import.meta.dirname, '..');
    const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {cwd: root, encoding: 'utf8'}).trim().split('\n');
    expect(files.filter((f) => /(^|\/)\.env($|\.)/.test(f) && !f.endsWith('.env.example'))).toEqual([]);
    for (const f of files.filter((name) => /\.(ts|tsx|json|ya?ml|md|mjs|example)$/.test(name))) {
      expect(readFileSync(path.join(root, f), 'utf8'), f).not.toMatch(/\bsk_[A-Za-z0-9]{20,}|ELEVENLABS_API_KEY\s*=\s*\S{8,}/);
    }
  });
});
