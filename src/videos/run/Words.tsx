import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {color, grid, type} from '../../brand/tokens';
import {RoundBlocks} from '../../charts/RoundBlocks';
import {WorkoutGraph} from '../../charts/WorkoutGraph';
import {EffortBar} from '../../components/Effort';
import {Appear, Moment} from '../../components/Moment';
import {RoundCounter} from '../../components/Run';
import {RunCard} from '../../components/SeriesCard';
import {Headline, Statement} from '../../components/Type';
import {doing, formatMinutes, moveColor} from '../../data/run';
import {progress} from '../../motion/ease';
import {lerp} from '../../motion/vec';
import type {RunProps} from './schema';
import {mainMinuteAt, minuteAt, type RunTimeline} from './timeline';

type Shared = {readonly props: RunProps; readonly line: RunTimeline};

/** One walked section: how long, how it feels, and where it falls in the session. */
const WalkPanel: React.FC<Shared & {readonly part: 'warmUp' | 'coolDown'; readonly offset: number; readonly saidAt: number; readonly note: string}> = ({props, line, part, offset, saidAt, note}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {workout} = props;
  const at = (seconds: number) => Math.round((seconds - offset) * fps);
  return (
    <div>
      <Statement delay={6} ink={color.chalk}>
        {formatMinutes(workout[part].minutes)}
      </Statement>
      <Statement delay={at(saidAt - 0.15)} ink={moveColor(workout[part].effort)}>
        {doing(workout[part].effort)}.
      </Statement>
      <div style={{height: 34}} />
      <WorkoutGraph workout={workout} width={grid.width} height={92} minute={minuteAt(line, workout, part, frame / fps + offset)} grow={(_, i) => progress(frame, 6 + i, 14)} names={0} details={0} playhead={progress(frame, 12, 10)} />
      <div style={{height: 30}} />
      <Statement delay={at(saidAt + 0.3)} ink={color.chalk} size={54}>
        {note}
      </Statement>
    </div>
  );
};

/** The main set: rounds, what is in each, and the count as they pass. */
const RoundsPanel: React.FC<Shared & {readonly offset: number}> = ({props, line, offset}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {workout} = props;
  const {cue} = line;
  const at = (seconds: number) => Math.round((seconds - offset) * fps);
  const minute = mainMinuteAt(line, workout, frame / fps + offset);
  return (
    <div>
      <Statement delay={at(cue.rounds - 0.15)} ink={color.chalk}>
        {workout.rounds} rounds
      </Statement>
      <div style={{height: 14}} />
      <RoundBlocks workout={workout} width={grid.width} height={74} minute={minute} grow={(r) => progress(frame, at(cue.rounds) + r * 3, 14)} />
      <div style={{height: 20}} />
      <Appear at={at(cue.run - 0.1)}>
        <RoundCounter workout={workout} minute={minute} width={grid.width} />
      </Appear>
      <div style={{height: 20}} />
      <Statement delay={at(cue.run - 0.15)} ink={moveColor(workout.work.effort)} size={62}>
        {workout.work.minutes} min {workout.work.effort}
      </Statement>
      <Statement delay={at(cue.walk - 0.1)} ink={moveColor(workout.recover.effort)} size={62}>
        {workout.recover.minutes} min {workout.recover.effort}
      </Statement>
    </div>
  );
};

const Effort: React.FC<{readonly workout: RunProps['workout']}> = ({workout}) => {
  const [low, high] = workout.work.rpe;
  return <EffortBar range={workout.work.rpe} now={lerp(0, (low + high) / 2, progress(useCurrentFrame(), 14, 26))} width={grid.width} label="RPE" />;
};

const Highlighted: React.FC<{readonly props: RunProps; readonly at: number}> = ({props, at}) => (
  <RunCard series={props.series} title={props.cardTitle} workout={props.workout} level={props.cardLevel} kind={props.cardKind} note={props.cardNote} highlight={progress(useCurrentFrame(), at, 12)} />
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
      <Moment name="Offer" from={cue.offer} to={shot.ease + 0.2}>
        <Headline lines={props.offerLines} size={type.hero + 8} stagger={7} />
      </Moment>
      <Moment name="Reassure" from={cue.reassure} to={shot.warm + 0.2}>
        <Headline lines={props.reassureLines} size={type.title} />
        <div style={{height: 28}} />
        <Statement delay={since(cue.reassure, cue.whole - 0.35)} size={54}>
          {props.reassureNote}
        </Statement>
      </Moment>
      <Moment name="Warm-up" from={cue.warmUp - 0.05} to={shot.main + 0.15}>
        <Headline lines={props.warmUpTitle} size={type.hero} />
        <div style={{height: 24}} />
        <WalkPanel {...shared} part="warmUp" offset={cue.warmUp - 0.05} saidAt={cue.brisk} note={props.warmUpNote} />
      </Moment>
      <Moment name="Main set" from={cue.main} to={shot.watch + 0.1}>
        <Headline lines={props.mainTitle} size={100} />
        <div style={{height: 20}} />
        <RoundsPanel {...shared} offset={cue.main} />
      </Moment>
      <Moment name="Pace" from={shot.watch + 0.1} to={shot.effort + 0.1}>
        <Headline lines={props.paceLines} size={type.hero} stagger={6} />
      </Moment>
      <Moment name="Effort" from={shot.effort + 0.1} to={shot.cool + 0.2}>
        <Headline lines={props.effortLines} size={type.hero} />
        <div style={{height: 34}} />
        <Appear at={12}>
          <Effort workout={props.workout} />
        </Appear>
      </Moment>
      <Moment name="Cool-down" from={cue.coolDown - 0.05} to={shot.card + 0.15}>
        <Headline lines={props.coolDownTitle} size={type.hero} />
        <div style={{height: 24}} />
        <WalkPanel {...shared} part="coolDown" offset={cue.coolDown - 0.05} saidAt={cue.relaxed} note={props.coolDownNote} />
      </Moment>
      <Moment name="Workout card" from={shot.card + 0.25} to={shot.end + 0.1} top={246}>
        <Highlighted props={props} at={since(shot.card + 0.25, cue.save)} />
      </Moment>
    </AbsoluteFill>
  );
};
