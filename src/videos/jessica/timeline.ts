import {findCue} from '../../audio/cues';
import type {Word} from '../../audio/manifest';
import {video} from '../../brand/tokens';
import type {Screen} from '../../jessica/shots';
import type {EpisodeProps} from './schema';

const frame = (seconds: number) => Math.round(seconds * video.fps) / video.fps;

/** Every moment of an episode in seconds, worked out from the recorded voice */
export const episodeTimeline = (words: readonly Word[], content: EpisodeProps) => {
  const spoken = words.at(-1)?.end ?? 0;
  const seconds = frame(spoken + content.tail);
  let said = 0;
  const starts = content.shots.map((s, i) => {
    said = findCue(words, s.from, said).start;
    return {said, from: i === 0 ? 0 : frame(Math.max(0, said + (s.late ?? 0) - 0.1))};
  });
  const shots = content.shots.map((s, i) => {
    const {said: start, from} = starts[i]!;
    const next = starts[i + 1]?.from ?? seconds;
    // A shot stays under the one that is dissolving over it
    const to = next + (content.shots[i + 1]?.melt ?? 0);
    let after = start;
    const beats = (s.beats ?? []).map((p) => { after = findCue(words, p, after).start; return after - from; });
    const screens: Screen[] = (s.screens ?? []).map(({on, late = 0, ...x}, k) => ({...x, at: k === 0 ? 0 : findCue(words, on, start).start + late - from}));
    return {name: s.shot, from, to, melt: s.melt ?? 0, brief: {lively: content.lively, seconds: to - from, beats, screens, picture: s.picture, words: s.words ?? []}};
  });
  const endAt = findCue(words, content.end.from, starts.at(-1)!.said).start;
  let last = 0;
  const begins = content.titles.map((t, i) => {
    const at = (typeof t.on === 'string' ? [t.on] : t.on).map((p) => { last = findCue(words, p, last).start; return last + (t.late ?? 0) - 0.1; });
    // The first words of a film are there from its first frame: it is also the cover
    return i === 0 ? at.map((x) => (x === at[0] ? -1 : x)) : at;
  });
  const titles = content.titles.map((t, i) => {
    const at = begins[i]!;
    const next = Math.min(begins[i + 1]?.[0] ?? endAt - 0.2, endAt - 0.2);
    return {lines: t.lines, label: t.label, size: t.size, at, to: t.until ? Math.min(next, findCue(words, t.until, at[0]!).start) : next};
  });
  const reveal = content.reveal ? findCue(words, content.reveal).start : seconds;
  return {shots, titles, reveal, spoken, seconds, end: {from: endAt - 0.15, line: findCue(words, content.end.line, endAt).start}};
};
export type EpisodeTimeline = ReturnType<typeof episodeTimeline>;
export const framesOf = (t: EpisodeTimeline) => Math.round(t.seconds * video.fps);
