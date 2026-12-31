import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {AudioBed} from '../../audio/AudioBed';
import type {AudioManifest} from '../../audio/manifest';
import {Backdrop} from '../../brand/Backdrop';
import {BrandBug} from '../../brand/Logo';
import {grid} from '../../brand/tokens';
import {WorkoutGraph} from '../../charts/WorkoutGraph';
import {EndCard} from '../../components/EndCard';
import {type Segment, type Workout} from '../../data/workout';
import {drive, progress} from '../../motion/ease';
import {lerp} from '../../motion/vec';
import {AthleteStage} from './Athlete';
import {CARD, CoolDownScene, HookScene, MainScene, SummaryCard, SummaryScene, WarmUpScene} from './Scenes';
import type {WorkoutVideoProps} from './schema';
import {SCENES, loadAt, minuteAt} from './timeline';

/** One graph that builds from the warm-up to the summary card, so viewers always know where they are. */
const RunningGraph: React.FC<{readonly workout: Workout}> = ({workout}) => {
  const frame = useCurrentFrame();
  const toMain = progress(frame, SCENES.main.from - 10, 26, drive);
  const toCoolDown = progress(frame, SCENES.coolDown.from - 10, 26, drive);
  const toCard = progress(frame, SCENES.summary.from - 4, 24, drive);
  const out = progress(frame, SCENES.end.from - 7, 7, (v) => v);
  const place = (steady: number, main: number, card: number) => lerp(lerp(steady, main, toMain - toCoolDown), card, toCard);
  const top = place(764, 800, CARD.graphTop);
  const height = place(100, 222, CARD.graphHeight);
  const left = lerp(grid.left, CARD.left + 44, toCard);
  const width = lerp(grid.width, CARD.width - 88, toCard);
  // The whole plan stands as an outline from the warm-up on, so viewers see what is coming
  const grow = (_: Segment, i: number) => progress(frame, SCENES.warmUp.from + 10 + i * 2, 20);
  // Section names step aside in the main set, where the bars themselves are the story
  const named = progress(frame, SCENES.warmUp.from + 24, 14) * (1 - progress(frame, SCENES.main.from - 12, 10)) + progress(frame, SCENES.coolDown.from + 6, 12);
  const details = progress(frame, SCENES.main.from + 10, 12) * (1 - progress(frame, SCENES.coolDown.from - 12, 10)) + progress(frame, SCENES.summary.from + 12, 12);
  return (
    <div style={{position: 'absolute', left, top, opacity: 1 - out}}>
      <WorkoutGraph
        workout={workout}
        width={width}
        height={height}
        minute={minuteAt(workout, frame)}
        grow={grow}
        names={named}
        details={details}
        playhead={progress(frame, SCENES.warmUp.from + 22, 10) * (1 - toCard)}
        fontSize={30}
      />
    </div>
  );
};

const Atmosphere: React.FC<{readonly workout: Workout}> = ({workout}) => {
  const frame = useCurrentFrame();
  const load = loadAt(workout, frame);
  return <Backdrop coral={1 + 0.22 * load} teal={1 - 0.08 * load} />;
};

/** The wordmark holds its place, then hands over to the large one on the end card. */
const Signature: React.FC = () => <BrandBug opacity={1 - progress(useCurrentFrame(), SCENES.end.from - 7, 7)} />;

/** Any structured workout as a 35-second video. Bike, run or swim comes from the content file. */
export const WorkoutVideo: React.FC<WorkoutVideoProps & {readonly manifest?: AudioManifest | null}> = ({manifest = null, ...props}) => (
  <AbsoluteFill>
    <Atmosphere workout={props.workout} />
    <Sequence name="Athlete" durationInFrames={SCENES.summary.from + 12}>
      <AthleteStage workout={props.workout} />
    </Sequence>
    <Sequence name="Summary card" from={SCENES.summary.from} durationInFrames={SCENES.summary.duration}>
      <SummaryCard {...props} />
    </Sequence>
    <Sequence name="Workout graph" durationInFrames={SCENES.end.from}>
      <RunningGraph workout={props.workout} />
    </Sequence>
    <Sequence name="Hook" from={SCENES.hook.from} durationInFrames={SCENES.hook.duration}>
      <HookScene {...props} />
    </Sequence>
    <Sequence name="Warm-up" from={SCENES.warmUp.from} durationInFrames={SCENES.warmUp.duration}>
      <WarmUpScene {...props} />
    </Sequence>
    <Sequence name="Main set" from={SCENES.main.from} durationInFrames={SCENES.main.duration}>
      <MainScene {...props} />
    </Sequence>
    <Sequence name="Cool-down" from={SCENES.coolDown.from} durationInFrames={SCENES.coolDown.duration}>
      <CoolDownScene {...props} />
    </Sequence>
    <Sequence name="Summary" from={SCENES.summary.from} durationInFrames={SCENES.summary.duration}>
      <SummaryScene {...props} />
    </Sequence>
    <Signature />
    <Sequence name="End card" from={SCENES.end.from} durationInFrames={SCENES.end.duration}>
      <EndCard action={props.endAction} line={props.endLine} url={props.url} />
    </Sequence>
    {props.audio ? <AudioBed manifest={manifest} /> : null}
  </AbsoluteFill>
);

