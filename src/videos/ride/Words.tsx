import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {text} from '../../brand/fonts';
import {color, grid, type} from '../../brand/tokens';
import {WorkoutGraph} from '../../charts/WorkoutGraph';
import {EffortBar} from '../../components/Effort';
import {PlanCard} from '../../components/PlanCard';
import {Headline, Statement} from '../../components/Type';
import {progress} from '../../motion/ease';
import {lerp} from '../../motion/vec';
import type {RideProps} from './schema';
import {coolDownMinute, type RideTimeline} from './timeline';

const LEAVE = 7;

/** Words for one moment: on at `from`, gone just before `to`. Times are seconds in the video. */
const Moment: React.FC<{readonly name: string; readonly from: number; readonly to: number; readonly top?: number; readonly children: React.ReactNode}> = ({name, from, to, top = grid.headlineTop, children}) => {
  const {fps} = useVideoConfig();
  const start = Math.max(0, Math.round(from * fps));
  const length = Math.round(to * fps) - start;
  return (
    <Sequence name={name} from={start} durationInFrames={length}>
      <Leaving length={length}>
        <div style={{position: 'absolute', left: grid.left, top, width: grid.width}}>{children}</div>
      </Leaving>
    </Sequence>
  );
};

const Leaving: React.FC<{readonly length: number; readonly children: React.ReactNode}> = ({length, children}) => {
  const p = progress(useCurrentFrame(), length - LEAVE, LEAVE, (v) => v);
  return <AbsoluteFill style={{opacity: 1 - p, translate: `0 ${-14 * p}px`}}>{children}</AbsoluteFill>;
};

const Appear: React.FC<{readonly at: number; readonly children: React.ReactNode}> = ({at, children}) => {
  const p = progress(useCurrentFrame(), at, 16);
  return <div style={{opacity: p, translate: `0 ${(1 - p) * 20}px`}}>{children}</div>;
};

const Effort: React.FC<{readonly workout: RideProps['workout']; readonly at: number}> = ({workout, at}) => {
  const [low, high] = workout.work.rpe;
  const [easy] = workout.recover.rpe;
  const now = lerp(easy, (low + high) / 2 + 0.5, progress(useCurrentFrame(), at + 4, 30));
  return (
    <Appear at={at}>
      <EffortBar range={workout.work.rpe} now={now} width={grid.width} label={`${workout.work.effort} effort`} />
    </Appear>
  );
};

const SessionStrip: React.FC<{readonly workout: RideProps['workout']; readonly line: RideTimeline; readonly offset: number}> = ({workout, line, offset}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <WorkoutGraph workout={workout} width={grid.width} height={84} minute={coolDownMinute(workout, line, frame / fps + offset)} grow={(_, i) => progress(frame, 5 + i, 16)} names={0} details={0} playhead={progress(frame, 12, 10)} />;
};

const Highlighted: React.FC<{readonly props: RideProps; readonly at: number}> = ({props, at}) => <PlanCard workout={props.workout} label={props.cardLabel} highlight={progress(useCurrentFrame(), at, 12)} delay={2} />;

/** Every headline and figure, each arriving as the narrator says it. */
export const Words: React.FC<{readonly props: RideProps; readonly line: RideTimeline}> = ({props, line}) => {
  const {fps} = useVideoConfig();
  const {cue, shot} = line;
  const {workout} = props;
  const since = (from: number, at: number) => Math.round((at - from) * fps);
  return (
    <AbsoluteFill>
      {/* Set from the first frame: it is also the cover image */}
      <Moment name="Hook" from={0} to={shot.effort - 0.28}>
        <Headline lines={props.hookLines} size={type.hero} delay={-60} />
        <div style={{height: 30}} />
        <Statement delay={since(0, cue.promise)} size={64}>
          {props.promise}
        </Statement>
      </Moment>
      <Moment name="Warm-up" from={cue.warmUp + 0.3} to={cue.main - 0.02}>
        <Headline lines={props.warmUpTitle} size={type.hero} />
      </Moment>
      <Moment name="Main set" from={cue.main + 0.05} to={shot.feel - 0.22}>
        <Headline lines={props.mainTitle} size={type.hero} />
      </Moment>
      <Moment name="Effort" from={cue.feel} to={shot.away + 0.05}>
        <Headline lines={[props.feelTitle[0]]} size={98} delay={since(cue.feel, cue.harder)} />
        <div style={{height: 8}} />
        <Headline lines={[props.feelTitle[1]]} size={98} delay={since(cue.feel, cue.control)} />
        <div style={{height: 40}} />
        <Effort workout={workout} at={since(cue.feel, cue.harder + 0.25)} />
      </Moment>
      <Moment name="Cool-down" from={cue.coolDown} to={shot.room + 0.15}>
        <Headline lines={props.coolDownTitle} size={type.hero} />
        <div style={{height: 24}} />
        <Statement delay={8} ink={color.chalk} size={64}>
          {workout.coolDown.minutes} min <span style={{color: color.teal}}>{workout.coolDown.effort}</span>
        </Statement>
        <div style={{height: 34}} />
        <SessionStrip workout={workout} line={line} offset={cue.coolDown} />
      </Moment>
      <Moment name="Simple" from={cue.simple} to={shot.plan + 0.15}>
        <Headline lines={props.simpleTitle[0]} size={98} />
        <div style={{height: 26}} />
        <Headline lines={props.simpleTitle[1]} size={98} delay={since(cue.simple, cue.simpleToo)} />
        <div style={{height: 30}} />
        <Appear at={since(cue.simple, cue.simpleToo + 0.5)}>
          <div style={{...text.body, fontSize: type.body, lineHeight: 1.2, color: color.chalk}}>{props.indoorNote}</div>
        </Appear>
      </Moment>
      <Moment name="Summary title" from={cue.summary} to={shot.end + 0.1}>
        <Headline lines={props.summaryTitle} size={76} />
      </Moment>
      <Moment name="Summary card" from={cue.summary - 0.1} to={shot.end + 0.1} top={546}>
        <Highlighted props={props} at={since(cue.summary - 0.1, cue.save)} />
      </Moment>
    </AbsoluteFill>
  );
};
