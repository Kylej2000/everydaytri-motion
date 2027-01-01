import {useMemo} from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import {SoundEffects} from '../../audio/SoundEffects';
import {loadAudio, spokenWords, type AudioManifest} from '../../audio/manifest';
import {color} from '../../brand/tokens';
import {ContactSheet} from '../../components/ContactSheet';
import {DividerWipe} from '../../components/DividerWipe';
import {athleteShot} from '../../promo/sets/athletes';
import {deskShot, readyShot, type DeskWords} from '../../promo/sets/desk';
import {kitSet, laptopSet, phoneSet} from '../../promo/sets/product';
import {Picture} from '../../promo/stage/Picture';
import {product} from '../../promo/stage/pictures';
import type {Shot} from '../../promo/stage/stage';
import {PromoEnd, PromoMark, Title} from '../../promo/type/Title';
import {Score} from '../../story/sound/Score';
import {promoSchema, type PromoProps, type PromoScene} from './schema';
import {promoArc, promoSounds} from './sound';
import {framesOf, only, promoTimeline, type PromoMoment, type PromoTimeline} from './timeline';

type Props = PromoProps & {readonly manifest?: AudioManifest | null};
/** Seconds for the brand wipe into the product, and for the dissolve to the closing card */
const WIPE = 0.5;
const MELT = 0.4;

/** The room in the first scene is the room in the "ready" scene, so a film says what is in it once */
const room = (line: PromoTimeline): DeskWords => {
  const d = only(line, 'desk')[0]?.scene;
  const legs = (d?.entry.legs ?? []) as [string, string][];
  return {entry: {title: '', race: '', day: '', ...d?.entry, legs}, month: d?.calendar.month ?? '', firstWeekday: d?.calendar.firstWeekday ?? 0, days: d?.calendar.days ?? 30, race: d?.calendar.race ?? 0, terms: d?.terms ?? ['', '', '', '']};
};

/** Builds the picture for one scene. Times inside a shot count from `lead` before the scene's own start. */
const shotFor = (m: PromoMoment, line: PromoTimeline, start: number): Shot => {
  const s: PromoScene = m.scene;
  const long = m.to - start;
  const time = (phrase: string, late = 0) => m.when(phrase, late) - start;
  switch (s.kind) {
    case 'desk':
      return deskShot(room(line), {wonder: time(s.wonder), advice: s.advice.map((a) => time(a) - 0.1), clear: long - 0.75});
    case 'phone':
      return phoneSet(s.screens.map(({on, late, picture, top, to, over, wait, tap, width, edge, turn}, i) => ({at: i === 0 ? 0 : time(on, late), picture: product(picture), top, width, edge, turn, ...(to === undefined ? {} : {to}), ...(over === undefined ? {} : {over}), ...(wait === undefined ? {} : {wait}), ...(tap ? {tap} : {})})));
    case 'laptop':
      return laptopSet(product(s.picture), long, {x: s.x, y: s.y});
    case 'athlete':
      return athleteShot(s.sport, product(s.session), long);
    case 'ready':
      return readyShot(room(line), product(s.picture));
    case 'end':
      return kitSet();
  }
};

/** Every scene of a promotional film. Plain cuts on the voice; the brand's bars wipe the product in; the ending dissolves. */
const Film: React.FC<{readonly id: string; readonly line: PromoTimeline}> = ({id, line}) => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  return (
    <AbsoluteFill style={{backgroundColor: color.ink}}>
      {line.scenes.map((m, i) => {
        const wiped = i > 0 && m.from === line.reveal;
        const melted = m.scene.kind === 'end';
        const next = line.scenes[i + 1];
        // A scene stays under the one that is arriving over it
        const over = next && next.from === line.reveal ? WIPE / 2 : next?.scene.kind === 'end' ? MELT : 0;
        const start = wiped ? m.from - WIPE / 2 : m.from;
        const [a, b] = [Math.round(start * fps), Math.round((m.to + over) * fps)];
        const picture = <Picture name={`${id} ${i}`} make={() => shotFor(m as PromoMoment, line, start)} from={0} opacity={melted && i > 0 ? Math.min(1, Math.max(0, (t - m.from) / MELT)) : 1} />;
        return (
          <Sequence key={i} name={`${i + 1} ${m.scene.kind}`} from={a} durationInFrames={b - a}>
            {wiped && t - start < WIPE ? <DividerWipe progress={(t - start) / WIPE}>{picture}</DividerWipe> : picture}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

/** A promotional film made from a content file and a recorded voice */
export const PromoVideo: React.FC<Props & {readonly id: string}> = ({id, manifest = null, ...content}) => {
  const words = useMemo(() => spokenWords(manifest), [manifest]);
  const line = useMemo(() => promoTimeline(words, content), [words, content]);
  const end = only(line, 'end')[0];
  const settle = line.scenes.flatMap((s) => s.titles).find((x) => x.at[0]! > line.reveal + 0.5)?.at[0] ?? line.reveal + 2;
  return (
    <AbsoluteFill>
      <Film id={id} line={line} />
      {line.scenes.flatMap((s, i) => s.titles.map((x, k) => <Title key={`${i} ${k}`} {...x} />))}
      <PromoMark from={line.reveal + 0.15} settle={settle - 0.2} to={end?.from ?? line.seconds} />
      {end ? <PromoEnd lines={end.scene.lines} action={end.scene.action} url={end.scene.url} note={end.scene.note} from={end.from} line={end.when(end.scene.line)} /> : null}
      {content.audio ? (
        <>
          <Score manifest={manifest} words={words} arc={promoArc(line)} />
          <SoundEffects cues={promoSounds(line)} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

export const PROMO_SHEET_FRAMES = 20;
/** The whole film as one image */
export const PromoSheet: React.FC<Props & {readonly id: string}> = (props) => {
  const {durationInFrames} = useVideoConfig();
  return (
    <ContactSheet frames={Array.from({length: PROMO_SHEET_FRAMES}, (_, i) => Math.round(((i + 0.5) / PROMO_SHEET_FRAMES) * durationInFrames))}>
      <PromoVideo {...props} audio={false} />
    </ContactSheet>
  );
};

/** Loads the voice, then sets the film's length from it. */
export const promoMetadata = (id: string): CalculateMetadataFunction<Props & {readonly id: string}> => async ({props}) => {
  const manifest = await loadAudio(id);
  const content = promoSchema.parse(props);
  return {durationInFrames: framesOf(promoTimeline(spokenWords(manifest), content)), props: {...content, id, manifest}};
};
