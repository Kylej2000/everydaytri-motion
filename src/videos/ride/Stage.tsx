import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Backdrop} from '../../brand/Backdrop';
import {video} from '../../brand/tokens';
import {DividerWipe} from '../../components/DividerWipe';
import type {Workout} from '../../data/workout';
import {EffortRoad} from '../../environments/EffortRoad';
import {bikeOnRoad} from '../../environments/effort';
import {OpenRoad} from '../../environments/OpenRoad';
import {Shade} from '../../environments/Shade';
import {TrainerBefore, TrainerBehind, TurboRoom, WheelBlock} from '../../environments/TurboRoom';
import {Weave} from '../../environments/Weave';
import {BIKE, crankDegrees} from '../../motion/cycling';
import {progress} from '../../motion/ease';
import {DEG} from '../../motion/vec';
import {CyclistInSpace} from '../../space/CyclistInSpace';
import {settleOn, viewFrom} from '../../space/space';
import {cameraFor, type Place} from './shots';
import {STEP, WIPE, loadAt, metresAt, minuteAt, wheelTurn, type RideTimeline} from './timeline';

const Scene: React.FC<{readonly place: Place; readonly workout: Workout; readonly line: RideTimeline}> = ({place, workout, line}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const view = viewFrom(cameraFor(line, place, t, workout));
  const crank = crankDegrees(82, t, 30);
  const metres = metresAt(workout, line, t);
  const wheel = wheelTurn(metres);
  const blur = wheelTurn(metres - metresAt(workout, line, Math.max(0, t - 1 / fps)));
  const load = loadAt(workout, line, t);
  const minute = minuteAt(workout, line, t);
  const slope = place === 'effort' ? bikeOnRoad(workout, minute) : {pitch: 0, rise: 0, ground: BIKE.ground};
  // The bike rocks a fraction of a degree with each push. On a trainer it is clamped.
  const lean = place === 'room' ? 0 : (0.35 + 0.35 * load) * Math.sin(crank * DEG);
  const {cue} = line;
  const arrive = (at: number) => progress(frame, at * fps, 12);
  return (
    <AbsoluteFill>
      {place === 'room' ? (
        <TurboRoom view={view} />
      ) : (
        <>
          <Backdrop coral={place === 'plan' ? 0.9 : 1 + 0.2 * load} />
          {place === 'effort' ? (
            <EffortRoad
              view={view}
              workout={workout}
              minute={minute}
              lit={(s) => {
                if (s.phase === 'warmUp') return 1;
                if (s.phase === 'coolDown') return 0.15;
                // All three rounds light up as they are counted, then wait their turn until the rider reaches them
                const counted = arrive(cue.rounds + ((s.round ?? 1) - 1) * STEP) * (1 - 0.62 * arrive(cue.work + 0.35));
                const reached = minute > s.start - 0.3 ? 1 : 0;
                return Math.max(0.12, (s.phase === 'work' ? 1 : 0.55) * counted, reached * arrive(s.phase === 'work' ? cue.work + 0.1 : cue.recover - 0.15));
              }}
              labels={(s) => {
                if (s.phase === 'warmUp') return arrive(line.shot.effort + 0.9) * (1 - arrive(cue.main - 0.1));
                if (s.round !== 1) return 0;
                return s.phase === 'work' ? arrive(cue.work + 0.65) : arrive(cue.recover - 0.1);
              }}
              rounds={(r) => arrive(cue.rounds + (r - 1) * STEP) * (1 - arrive(cue.work + 0.3))}
            />
          ) : (
            <OpenRoad view={view} metres={metres} clear={place === 'plan' ? 110 : place === 'feel' ? 48 : 26} mood={{sun: place === 'feel' ? 62 : place === 'plan' ? 14 : 10, warmth: 1}} />
          )}
        </>
      )}
      <Shade strength={0.8} />
      <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
        <CyclistInSpace
          view={settleOn(view, {...slope, lean})}
          crank={crank}
          wheel={wheel}
          blur={blur}
          load={load}
          {...(place === 'room'
            ? {
                frontWheel: 24,
                behindRear: (
                  <>
                    <WheelBlock view={view} />
                    <TrainerBehind view={view} />
                  </>
                ),
                beforeRear: <TrainerBefore view={view} turn={wheel} />,
              }
            : {})}
        />
      </svg>
      {/* In the close-up the words lie over the rider, so the shade does too */}
      {place === 'feel' ? <Shade strength={1.45 * (1 - arrive(cue.control + 0.3))} /> : null}
      <Weave />
    </AbsoluteFill>
  );
};

/** Plays the places in order. Two cuts are hidden in close-ups of the turning pedals; the others are branded wipes. */
export const Stage: React.FC<{readonly workout: Workout; readonly line: RideTimeline}> = ({workout, line}) => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const {shot} = line;
  const on = (from: number, to: number) => t >= from - 1e-6 && t < to - 1e-6;
  return (
    <AbsoluteFill>
      {on(0, shot.effort) ? <Scene place="road" workout={workout} line={line} /> : null}
      {on(shot.effort, shot.feel) ? <Scene place="effort" workout={workout} line={line} /> : null}
      {on(shot.feel, shot.room + WIPE) ? <Scene place="feel" workout={workout} line={line} /> : null}
      {on(shot.room, shot.plan + WIPE) ? (
        <DividerWipe progress={(t - shot.room) / WIPE}>
          <Scene place="room" workout={workout} line={line} />
        </DividerWipe>
      ) : null}
      {t >= shot.plan ? (
        <DividerWipe progress={(t - shot.plan) / WIPE}>
          <Scene place="plan" workout={workout} line={line} />
        </DividerWipe>
      ) : null}
    </AbsoluteFill>
  );
};
