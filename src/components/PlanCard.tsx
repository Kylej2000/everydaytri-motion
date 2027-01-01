import {useCurrentFrame} from 'remotion';
import {text} from '../brand/fonts';
import {Card} from '../brand/Pills';
import {color, grid, scenery} from '../brand/tokens';
import {WorkoutGraph} from '../charts/WorkoutGraph';
import {formatRpe, totalMinutes, type Workout} from '../data/workout';
import {progress} from '../motion/ease';

const PAD = 44;

/** The whole session on one card, made to be saved or screenshotted. Builds from top to bottom in under a second. */
export const PlanCard: React.FC<{readonly workout: Workout; readonly label: string; /** 0-1: coral edge, for the moment the viewer is asked to save it */ readonly highlight?: number; readonly delay?: number}> = ({workout, label, highlight = 0, delay = 0}) => {
  const frame = useCurrentFrame() - delay;
  const p = progress(frame, 0, 20);
  const {warmUp, work, recover, coolDown, rounds} = workout;
  const line = {...text.statement, fontSize: 45, lineHeight: 1.16, color: color.chalk, whiteSpace: 'nowrap'} as const;
  const rows = [
    {fill: color.teal as string, words: <>{warmUp.minutes} min {warmUp.effort}</>},
    {
      fill: `linear-gradient(${color.coral} 47%, transparent 47%, transparent 53%, ${color.teal} 53%)`,
      words: (
        <>
          {rounds} × ({work.minutes} min {work.effort}
          <br />+ {recover.minutes} min {recover.effort})
        </>
      ),
    },
    {fill: color.teal as string, words: <>{coolDown.minutes} min {coolDown.effort}</>},
  ];
  return (
    <div style={{opacity: Math.min(1, p * 1.5), translate: `0 ${(1 - p) * 60}px`, position: 'relative', width: grid.width}}>
      <Card style={{width: grid.width, height: 914, backgroundColor: scenery.card}}>
        <div style={{...text.label, letterSpacing: '0.06em', position: 'absolute', left: PAD, top: 36, fontSize: 30, lineHeight: 1.2, color: color.teal}}>{label}</div>
        <div style={{position: 'absolute', left: PAD, top: 152}}>
          <WorkoutGraph workout={workout} width={grid.width - PAD * 2} height={176} minute={totalMinutes(workout) * progress(frame, 8, 26)} grow={(_, i) => progress(frame, 3 + i * 1.5, 16)} details={progress(frame, 12, 12)} />
        </div>
        <div style={{position: 'absolute', left: PAD, top: 446, display: 'grid', gap: 20}}>
          {rows.map((row, i) => {
            const r = progress(frame, 9 + i * 4, 16);
            return (
              <div key={i} style={{opacity: r, translate: `${(1 - r) * -18}px 0`, display: 'flex', alignItems: 'center', gap: 26}}>
                <span style={{width: 14, alignSelf: 'stretch', borderRadius: 7, background: row.fill, flexShrink: 0}} />
                <div style={line}>{row.words}</div>
              </div>
            );
          })}
        </div>
        <div style={{position: 'absolute', left: PAD, right: PAD, top: 712, height: 3, backgroundColor: color.line}} />
        <div style={{position: 'absolute', left: PAD, top: 732, opacity: progress(frame, 20, 14)}}>
          <div style={{...line, fontSize: 50}}>
            Total: <span style={{color: color.coral}}>{totalMinutes(workout)} minutes</span>
          </div>
          <div style={{...text.body, fontSize: 32, lineHeight: 1.3, color: color.chalk, marginTop: 8}}>
            Effort out of 10 (RPE):
            <br />
            {recover.effort} {formatRpe(recover.rpe)}, {work.effort} {formatRpe(work.rpe)}.
          </div>
        </div>
      </Card>
      <div style={{position: 'absolute', inset: 0, borderRadius: 44, border: `6px solid ${color.coral}`, opacity: highlight}} />
    </div>
  );
};
