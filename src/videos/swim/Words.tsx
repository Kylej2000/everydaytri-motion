import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {text} from '../../brand/fonts';
import {color, grid, type} from '../../brand/tokens';
import {SwimBlocks, partColor} from '../../charts/SwimBlocks';
import {Appear, Moment} from '../../components/Moment';
import {SeriesCard} from '../../components/SeriesCard';
import {LengthCounter, PoolLength} from '../../components/Swim';
import {Headline, Statement} from '../../components/Type';
import {POOL} from '../../environments/Pool';
import {formatRest, formatSet, setLengths, type SwimPart} from '../../data/swim';
import {formatRpe} from '../../data/workout';
import {progress} from '../../motion/ease';
import {clamp} from '../../motion/vec';
import type {SwimProps} from './schema';
import {lengthsAt, positionAt, restAt, type SwimTimeline} from './timeline';

type Shared = {readonly props: SwimProps; readonly line: SwimTimeline};

const Track: React.FC<Shared & {readonly offset: number}> = ({props, line, offset}) => {
  const frame = useCurrentFrame();
  const t = frame / useVideoConfig().fps + offset;
  const along = clamp(1 - (POOL.length - 1235 - positionAt(line, 'wall', t)) / 2600, 0, 1);
  // The last stretch of the length, shown as the whole of it
  return <PoolLength along={along} rest={restAt(line, t)} metres={props.workout.pool} width={grid.width} seconds={t} draw={progress(frame, 8, 20)} />;
};

/** The set in words, its blocks filling length by length, and the rest between them. */
const SetPanel: React.FC<Shared & {readonly part: SwimPart; readonly offset: number; readonly blocksAt: number; readonly until: number; readonly restAt: number; readonly counter?: boolean}> = ({props, part, offset, blocksAt, until, restAt: rest, counter = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps + offset;
  const {workout} = props;
  const set = workout[part];
  const count = setLengths(set, workout.pool);
  const at = (seconds: number) => Math.round((seconds - offset) * fps);
  const done = lengthsAt(blocksAt + 0.45, until, count, t);
  return (
    <div>
      <Statement delay={at(blocksAt - 0.15)} ink={color.chalk} size={type.statement}>
        {formatSet(set)}
      </Statement>
      <Statement delay={at(blocksAt - 0.05)} ink={partColor[part]} size={60}>
        {set.effort} {workout.stroke}.
      </Statement>
      <div style={{height: 26}} />
      <SwimBlocks workout={workout} part={part} width={grid.width} height={58} done={done} grow={(i) => progress(frame, at(blocksAt) + i * 2, 14)} />
      <div style={{height: 20}} />
      {counter ? (
        <Appear at={at(blocksAt + 0.3)}>
          <LengthCounter done={done} of={count} pool={workout.pool} width={grid.width} ink={partColor[part]} />
          <div style={{height: 16}} />
        </Appear>
      ) : null}
      <Appear at={at(rest)}>
        <div style={{...text.statement, fontSize: type.body, lineHeight: 1.1, color: color.chalk, display: 'flex', justifyContent: 'space-between', whiteSpace: 'nowrap'}}>
          <span>{formatRest(set)}.</span>
          {counter ? <span>RPE {formatRpe(set.rpe)}/10.</span> : null}
        </div>
      </Appear>
    </div>
  );
};

const Highlighted: React.FC<{readonly props: SwimProps; readonly at: number}> = ({props, at}) => (
  <SeriesCard series={props.series} title={props.cardTitle} workout={props.workout} note={props.cardNote} highlight={progress(useCurrentFrame(), at, 12)} />
);

/** Every headline and figure, each arriving as the narrator says it. */
export const Words: React.FC<Shared> = ({props, line}) => {
  const {fps} = useVideoConfig();
  const {cue, shot} = line;
  const since = (from: number, at: number) => Math.round((at - from) * fps);
  const shared = {props, line};
  return (
    <AbsoluteFill>
      {/* Set from the first frame: it is also the cover image */}
      <Moment name="Hook" from={0} to={cue.offer - 0.05}>
        <Headline lines={props.hookLines} size={type.hero + 8} delay={-60} />
      </Moment>
      <Moment name="Offer" from={cue.offer} to={shot.wall + 0.2}>
        <Headline lines={props.offerLines} size={type.hero + 8} stagger={7} />
      </Moment>
      <Moment name="Reassure" from={cue.reassure} to={shot.warm + 0.2}>
        <Headline lines={props.reassureLines} size={type.title} />
        <div style={{height: 30}} />
        <Track {...shared} offset={cue.reassure} />
        <div style={{height: 22}} />
        <Statement delay={since(cue.reassure, cue.oneLength)} size={62}>
          {props.reassureNote}
        </Statement>
      </Moment>
      <Moment name="Warm-up" from={cue.warmUp} to={shot.main + 0.15}>
        <Headline lines={props.warmUpTitle} size={type.hero} />
        <div style={{height: 24}} />
        <SetPanel {...shared} part="warmUp" offset={cue.warmUp} blocksAt={cue.warmUp + 0.45} until={shot.main - 0.1} restAt={cue.warmRest} />
      </Moment>
      <Moment name="Main set" from={cue.main} to={cue.focus - 0.1}>
        <Headline lines={props.mainTitle} size={100} />
        <div style={{height: 22}} />
        <SetPanel {...shared} part="main" offset={cue.main} blocksAt={cue.count} until={cue.focus - 0.35} restAt={cue.steady + 0.5} counter />
      </Moment>
      <Moment name="Breathing" from={cue.focus + 0.1} to={shot.pull + 0.2}>
        <Headline lines={props.techniqueLines[0]} size={type.hero} />
      </Moment>
      <Moment name="Strokes" from={cue.strokes} to={shot.cool + 0.15}>
        <Headline lines={props.techniqueLines[1]} size={type.hero} />
      </Moment>
      <Moment name="Cool-down" from={cue.coolDown} to={shot.card + 0.15}>
        <Headline lines={props.coolDownTitle} size={type.hero} />
        <div style={{height: 24}} />
        <SetPanel {...shared} part="coolDown" offset={cue.coolDown} blocksAt={cue.coolDown + 0.45} until={shot.card - 0.05} restAt={cue.coolRest} />
      </Moment>
      <Moment name="Workout card" from={shot.card + 0.25} to={shot.end + 0.1} top={246}>
        <Highlighted props={props} at={since(shot.card + 0.25, cue.save)} />
      </Moment>
    </AbsoluteFill>
  );
};
