import {useCurrentFrame} from 'remotion';
import {text} from '../brand/fonts';
import {Wordmark} from '../brand/Logo';
import {Card} from '../brand/Pills';
import {color, grid, scenery} from '../brand/tokens';
import {SwimBlocks, partColor} from '../charts/SwimBlocks';
import {WorkoutGraph} from '../charts/WorkoutGraph';
import {moveColor} from '../data/run';
import type {Series} from '../data/series';
import {SWIM_PARTS, formatRest, formatSet, swimLengths, swimMetres, type SwimWorkout} from '../data/swim';
import {formatRpe, totalMinutes, type Workout} from '../data/workout';
import {progress} from '../motion/ease';
import {SeriesTag} from './Series';
import {Headline} from './Type';

const PAD = 48;
const INNER = grid.width - PAD * 2;
export const SERIES_CARD_HEIGHT = 1206;

type Row = {readonly name: string; readonly ink: string; /** Side bar, if it is not simply `ink` */ readonly bar?: string; readonly set: React.ReactNode; readonly detail: string};
type Shared = {
  readonly series: Series;
  readonly title: readonly string[];
  /** One line, or two */
  readonly note: string | readonly string[];
  /** 0-1: coral edge, for the moment the viewer is asked to save it */
  readonly highlight?: number;
};

/**
 * The numbered card every episode of every series ends on: the whole workout,
 * made to be screenshotted. Carries its own wordmark, so it still says whose
 * it is when shared alone. Use <SwimCard>, <MinutesCard> or <RunCard> to fill it.
 */
export const SeriesCard: React.FC<Shared & {readonly facts: readonly string[]; readonly graph: React.ReactNode; readonly rows: readonly Row[]; readonly total: string}> = ({series, title, facts, graph, rows, total, note, highlight = 0}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, 0, 20);
  const set = {...text.statement, fontSize: 46, lineHeight: 1.1, color: color.chalk, whiteSpace: 'nowrap'} as const;
  const small = {...text.body, fontSize: 33, lineHeight: 1.2, color: color.mist, whiteSpace: 'nowrap'} as const;
  return (
    <div style={{opacity: Math.min(1, p * 1.5), translate: `0 ${(1 - p) * 60}px`, position: 'relative', width: grid.width}}>
      <Card style={{width: grid.width, height: SERIES_CARD_HEIGHT, backgroundColor: scenery.card, padding: `44px ${PAD}px 0`}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <Wordmark size={44} />
          <SeriesTag {...series} />
        </div>
        <div style={{height: 34}} />
        <Headline lines={title} size={98} width={INNER} delay={3} stagger={3} />
        <div style={{height: 34}} />
        <div style={{...text.statement, fontSize: 38, lineHeight: 1, color: color.teal, display: 'flex', gap: 24, whiteSpace: 'nowrap', opacity: progress(frame, 8, 14)}}>
          {facts.map((f, i) => (
            <span key={f} style={{display: 'flex', gap: 24}}>
              {i > 0 ? <span style={{width: 4, height: 38, backgroundColor: color.line}} /> : null}
              {f}
            </span>
          ))}
        </div>
        <div style={{height: 44}} />
        {graph}
        <div style={{height: 44}} />
        <div style={{display: 'grid', gap: 24}}>
          {rows.map((row, i) => {
            const r = progress(frame, 10 + i * 4, 16);
            return (
              <div key={row.name} style={{opacity: r, translate: `${(1 - r) * -18}px 0`, display: 'flex', gap: 26}}>
                <span style={{width: 14, borderRadius: 7, background: row.bar ?? row.ink, flexShrink: 0}} />
                <div style={{width: '100%'}}>
                  <div style={{...text.label, letterSpacing: '0.06em', fontSize: 30, lineHeight: 1.2, color: row.ink}}>{row.name}</div>
                  <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4}}>
                    <div style={set}>{row.set}</div>
                    <div style={small}>{row.detail}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{height: 3, backgroundColor: color.line, margin: '34px 0 32px'}} />
        <div style={{opacity: progress(frame, 22, 14)}}>
          <div style={{...set, fontSize: 60}}>
            Total: <span style={{color: color.coral}}>{total}</span>
          </div>
          <div style={{...text.body, fontSize: 37, lineHeight: 1.2, color: color.chalk, marginTop: 14}}>{typeof note === 'string' ? note : note.map((n) => <div key={n}>{n}</div>)}</div>
        </div>
      </Card>
      <div style={{position: 'absolute', inset: 0, borderRadius: 44, border: `6px solid ${color.coral}`, opacity: highlight}} />
    </div>
  );
};

/** The card for a swim: one block for every length, and metres. */
export const SwimCard: React.FC<Shared & {readonly workout: SwimWorkout}> = ({workout, ...shared}) => {
  const frame = useCurrentFrame();
  return (
    <SeriesCard
      {...shared}
      facts={[`${swimMetres(workout)}m`, workout.level, `${workout.pool}m pool`]}
      graph={<SwimBlocks workout={workout} width={INNER} height={150} done={swimLengths(workout) * progress(frame, 10, 26)} grow={(i) => progress(frame, 4 + i, 14)} />}
      rows={SWIM_PARTS.map((part) => {
        const s = workout[part];
        return {name: s.name, ink: partColor[part], set: <>{formatSet(s)} {s.cardEffort ?? s.effort}</>, detail: formatRest(s)};
      })}
      total={`${swimMetres(workout)}m`}
    />
  );
};

/** Work above, recovery below, in the same colours as the graph */
const ROUND_BAR = `linear-gradient(${color.coral} 64%, transparent 64%, transparent 69%, ${color.teal} 69%)`;

/** The card for a run or a run-walk. Effort is given for the running only: the walking is as easy as it feels. */
export const RunCard: React.FC<Shared & {readonly workout: Workout; readonly level: string; /** Such as "Run-walk" */ readonly kind: string}> = ({workout, level, kind, ...shared}) => {
  const frame = useCurrentFrame();
  const {warmUp, work, recover, coolDown, rounds} = workout;
  const total = totalMinutes(workout);
  return (
    <SeriesCard
      {...shared}
      facts={[`${total} minutes`, level, kind]}
      graph={<WorkoutGraph workout={workout} width={INNER} height={86} minute={total * progress(frame, 10, 26)} grow={(_, i) => progress(frame, 4 + i * 1.5, 16)} names={0} details={0} />}
      rows={[
        {name: 'Warm-up', ink: moveColor(warmUp.effort), set: `${warmUp.minutes} min ${warmUp.effort}`, detail: ''},
        {
          name: 'Main set',
          ink: color.coral,
          bar: ROUND_BAR,
          set: (
            <>
              {rounds} × ({work.minutes} min {work.effort}
              <br />+ {recover.minutes} min {recover.effort})
            </>
          ),
          detail: `RPE ${formatRpe(work.rpe)}/10`,
        },
        {name: 'Cool-down', ink: moveColor(coolDown.effort), set: `${coolDown.minutes} min ${coolDown.effort}`, detail: ''},
      ]}
      total={`${total} minutes`}
    />
  );
};

/** The card for a bike session, measured in minutes. */
export const MinutesCard: React.FC<Shared & {readonly workout: Workout; readonly level: string; /** Where it can be done */ readonly place: string}> = ({workout, level, place, ...shared}) => {
  const frame = useCurrentFrame();
  const {warmUp, work, recover, coolDown, rounds} = workout;
  const total = totalMinutes(workout);
  const effort = (rpe: readonly [number, number]) => `RPE ${formatRpe(rpe)}/10`;
  return (
    <SeriesCard
      {...shared}
      facts={[`${total} min`, level, place]}
      graph={<WorkoutGraph workout={workout} width={INNER} height={126} minute={total * progress(frame, 10, 26)} grow={(_, i) => progress(frame, 4 + i * 1.5, 16)} names={0} details={0} />}
      rows={[
        {name: 'Warm-up', ink: color.teal, set: `${warmUp.minutes} min ${warmUp.effort}`, detail: effort(warmUp.rpe)},
        {
          name: 'Main set',
          ink: color.coral,
          bar: ROUND_BAR,
          set: (
            <>
              {rounds} × ({work.minutes} min {work.effort}
              <br />+ {recover.minutes} min {recover.effort})
            </>
          ),
          detail: effort(work.rpe),
        },
        {name: 'Cool-down', ink: color.teal, set: `${coolDown.minutes} min ${coolDown.effort}`, detail: effort(coolDown.rpe)},
      ]}
      total={`${total} minutes`}
    />
  );
};
