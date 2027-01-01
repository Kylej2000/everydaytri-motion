import {useCurrentFrame} from 'remotion';
import {text} from '../brand/fonts';
import {Wordmark} from '../brand/Logo';
import {Card} from '../brand/Pills';
import {color, grid, scenery} from '../brand/tokens';
import {SwimBlocks, partColor} from '../charts/SwimBlocks';
import {SWIM_PARTS, formatRest, formatSet, swimLengths, swimMetres, type SwimWorkout} from '../data/swim';
import {progress} from '../motion/ease';
import {SeriesTag} from './Swim';
import {Headline} from './Type';

const PAD = 48;
const INNER = grid.width - PAD * 2;
export const SERIES_CARD_HEIGHT = 1206;

/**
 * The numbered card every episode ends on: the whole swim, made to be
 * screenshotted. Carries its own wordmark, so it still says whose it is when shared alone.
 */
export const SeriesCard: React.FC<{
  readonly series: {readonly name: string; readonly episode: number};
  readonly title: readonly string[];
  readonly workout: SwimWorkout;
  readonly note: string;
  /** 0-1: coral edge, for the moment the viewer is asked to save it */
  readonly highlight?: number;
}> = ({series, title, workout, note, highlight = 0}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, 0, 20);
  const facts = [`${swimMetres(workout)}m`, workout.level, `${workout.pool}m pool`];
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
        <SwimBlocks workout={workout} width={INNER} height={150} done={swimLengths(workout) * progress(frame, 10, 26)} grow={(i) => progress(frame, 4 + i, 14)} />
        <div style={{height: 44}} />
        <div style={{display: 'grid', gap: 24}}>
          {SWIM_PARTS.map((part, i) => {
            const r = progress(frame, 10 + i * 4, 16);
            const s = workout[part];
            return (
              <div key={part} style={{opacity: r, translate: `${(1 - r) * -18}px 0`, display: 'flex', gap: 26}}>
                <span style={{width: 14, borderRadius: 7, backgroundColor: partColor[part], flexShrink: 0}} />
                <div style={{width: '100%'}}>
                  <div style={{...text.label, letterSpacing: '0.06em', fontSize: 30, lineHeight: 1.2, color: partColor[part]}}>{s.name}</div>
                  <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4}}>
                    <div style={set}>
                      {formatSet(s)} {s.cardEffort ?? s.effort}
                    </div>
                    <div style={small}>{formatRest(s)}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{height: 3, backgroundColor: color.line, margin: '34px 0 32px'}} />
        <div style={{opacity: progress(frame, 22, 14)}}>
          <div style={{...set, fontSize: 60}}>
            Total: <span style={{color: color.coral}}>{swimMetres(workout)}m</span>
          </div>
          <div style={{...text.body, fontSize: 37, lineHeight: 1.2, color: color.chalk, marginTop: 14}}>{note}</div>
        </div>
      </Card>
      <div style={{position: 'absolute', inset: 0, borderRadius: 44, border: `6px solid ${color.coral}`, opacity: highlight}} />
    </div>
  );
};
