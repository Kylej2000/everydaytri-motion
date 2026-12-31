import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {text} from '../../brand/fonts';
import {Card, StepBars} from '../../brand/Pills';
import {color, grid, safe, type} from '../../brand/tokens';
import {EffortScale} from '../../components/Effort';
import {Copy, Headline, Hook, Statement} from '../../components/Type';
import {ACTIVITY, formatRpe, totalMinutes, type Workout} from '../../data/workout';
import {progress, settle} from '../../motion/ease';
import type {WorkoutVideoProps} from './schema';
import {SCENES, loadAt, minuteAt, roundAt, rpeAt} from './timeline';

/** Column beside the athlete */
const COLUMN = {left: grid.left, top: 1086, width: 280} as const;

/** Clears a scene's words just before the next scene's arrive, so two headlines never overlap. */
const Leaving: React.FC<{readonly duration: number; readonly children: React.ReactNode}> = ({duration, children}) => {
  const p = progress(useCurrentFrame(), duration - 7, 7, (v) => v);
  return <AbsoluteFill style={{opacity: 1 - p, translate: `0 ${-14 * p}px`}}>{children}</AbsoluteFill>;
};

const Top: React.FC<{readonly children: React.ReactNode}> = ({children}) => <div style={{position: 'absolute', left: grid.left, top: grid.headlineTop, width: grid.width}}>{children}</div>;

export const HookScene: React.FC<WorkoutVideoProps> = ({hookLines, promise}) => (
  <Leaving duration={SCENES.hook.duration}>
    <Top>
      <Hook lines={hookLines} promise={promise} />
    </Top>
  </Leaving>
);

/** Warm-up and cool-down share a layout: what to do, one note, and the effort beside the athlete. */
const SteadyScene: React.FC<{readonly workout: Workout; readonly part: 'warmUp' | 'coolDown'; readonly title: readonly string[]; readonly note: string}> = ({workout, part, title, note}) => {
  const frame = useCurrentFrame();
  const block = workout[part];
  const scene = SCENES[part];
  const show = progress(frame, 16, 18);
  const now = rpeAt(workout, minuteAt(workout, frame + scene.from));
  return (
    <Leaving duration={scene.duration}>
      <Top>
        <Headline lines={title} size={type.hero} delay={1} />
        <div style={{height: 26}} />
        <Statement delay={7} ink={color.chalk}>
          {block.minutes} minutes
        </Statement>
        <Statement delay={10}>
          {block.effort} {ACTIVITY[workout.sport]}
        </Statement>
        <div style={{height: 22}} />
        <Copy delay={18} size={36} tone="chalk">
          {note}
        </Copy>
      </Top>
      <div style={{position: 'absolute', ...COLUMN, opacity: show, translate: `0 ${(1 - show) * 20}px`}}>
        <EffortScale range={block.rpe} now={now} width={COLUMN.width} />
      </div>
    </Leaving>
  );
};

export const WarmUpScene: React.FC<WorkoutVideoProps> = ({workout, warmUpTitle, warmUpNote}) => <SteadyScene workout={workout} part="warmUp" title={warmUpTitle} note={warmUpNote} />;
export const CoolDownScene: React.FC<WorkoutVideoProps> = ({workout, coolDownTitle, coolDownNote}) => <SteadyScene workout={workout} part="coolDown" title={coolDownTitle} note={coolDownNote} />;

/** One half of a round. Fills with its colour while it is happening. */
const IntervalTile: React.FC<{readonly block: Workout['work']; readonly fill: string; readonly active: number; readonly delay: number}> = ({block, fill, active, delay}) => {
  const p = progress(useCurrentFrame(), delay, 18);
  const ink = fill === color.teal ? color.ink : color.chalk;
  const mark = active > 0.5 ? ink : color.chalk;
  return (
    <div style={{position: 'relative', width: 354, height: 168, borderRadius: 34, overflow: 'hidden', boxSizing: 'border-box', border: `3px solid ${color.line}`, backgroundColor: color.panel, opacity: p, translate: `0 ${(1 - p) * 30}px`}}>
      <div style={{position: 'absolute', inset: -3, backgroundColor: fill, opacity: active}} />
      {/* Its colour is always visible, active or not, so it also works as the graph's key */}
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 12, backgroundColor: fill}} />
      <div style={{position: 'relative', padding: '16px 0 0 36px', color: mark, whiteSpace: 'nowrap'}}>
        <div style={{...text.statement, fontSize: 38, lineHeight: 1.12}}>
          {block.minutes} min
          <br />
          {block.effort}
        </div>
        <div style={{...text.body, fontWeight: 700, letterSpacing: 0, fontSize: 34, lineHeight: 1.3}}>RPE {formatRpe(block.rpe)}/10</div>
      </div>
    </div>
  );
};

export const MainScene: React.FC<WorkoutVideoProps> = ({workout, mainTitle, mainNote}) => {
  const frame = useCurrentFrame();
  const at = frame + SCENES.main.from;
  const load = loadAt(workout, at);
  const {round, within} = roundAt(workout, minuteAt(workout, at));
  const p = progress(frame, 12, 18);
  const started = progress(frame, 14, 10);
  return (
    <Leaving duration={SCENES.main.duration}>
      <Top>
        <Headline lines={mainTitle} size={98} delay={1} />
      </Top>
      <div style={{position: 'absolute', left: grid.left, top: 566, display: 'flex', alignItems: 'center', gap: 20}}>
        <div style={{width: 172, opacity: progress(frame, 6, 18)}}>
          <div style={{...text.data, fontSize: 112, lineHeight: 0.95, color: color.chalk}}>{workout.rounds}</div>
          <div style={{...text.statement, fontSize: 35, lineHeight: 1.2, color: color.chalk}}>rounds</div>
        </div>
        <IntervalTile block={workout.work} fill={color.coral} active={load * started} delay={8} />
        <IntervalTile block={workout.recover} fill={color.teal} active={(1 - load) * started * progress(frame, 24, 10)} delay={11} />
      </div>
      <div style={{position: 'absolute', ...COLUMN, top: 1096, opacity: p, translate: `0 ${(1 - p) * 20}px`}}>
        <div style={{...text.statement, fontSize: 38, lineHeight: 1, color: color.coral}}>Round</div>
        <div style={{...text.data, fontSize: 128, lineHeight: 1.08, color: color.chalk, whiteSpace: 'nowrap'}}>
          <RoundNumber round={round} within={within} />
          <span style={{color: color.mist}}>/{workout.rounds}</span>
        </div>
        <StepBars step={round} of={workout.rounds} within={within} width={(COLUMN.width - 20 * (workout.rounds - 1)) / workout.rounds} height={12} gap={20} />
        <div style={{height: 26}} />
        <Copy delay={26} size={34} tone="chalk">
          {mainNote}
        </Copy>
      </div>
    </Leaving>
  );
};

/** The new number rises into place at the start of each round. */
const RoundNumber: React.FC<{readonly round: number; readonly within: number}> = ({round, within}) => {
  const p = round === 1 ? 1 : settle(Math.min(1, within / 0.12));
  return (
    <span style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom'}}>
      <span style={{display: 'inline-block', translate: `0 ${(1 - p) * 100}%`}}>{round}</span>
    </span>
  );
};

/** Top of the summary graph, in pixels: the graph itself is drawn by WorkoutVideo and glides here. */
export const CARD = {left: grid.left, top: 556, width: grid.width, height: 940, graphTop: 716, graphHeight: 180} as const;

export const SummaryCard: React.FC<WorkoutVideoProps> = ({workout, cardLabel}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, 0, 20);
  const out = progress(frame, SCENES.summary.duration - 7, 7, (v) => v);
  const {warmUp, work, recover, coolDown, rounds} = workout;
  const row = (delay: number) => {
    const r = progress(frame, delay, 16);
    return {opacity: r, translate: `${(1 - r) * -18}px 0`, display: 'flex', alignItems: 'center', gap: 26} as const;
  };
  const line = {...text.statement, fontSize: 42, lineHeight: 1.16, color: color.chalk, whiteSpace: 'nowrap'} as const;
  const swatch = (fill: string) => <span style={{width: 14, alignSelf: 'stretch', borderRadius: 7, background: fill, flexShrink: 0}} />;
  return (
    <AbsoluteFill style={{opacity: Math.min(1, p * 1.5) * (1 - out)}}>
      <Card style={{position: 'absolute', left: CARD.left, top: CARD.top, width: CARD.width, height: CARD.height, translate: `0 ${(1 - p) * 60}px`}}>
        <div style={{...text.label, letterSpacing: '0.06em', position: 'absolute', left: 44, top: 38, fontSize: 30, lineHeight: 1.2, color: color.teal}}>{cardLabel}</div>
        <div style={{position: 'absolute', left: 44, top: 456, right: safe.right - 80, display: 'grid', gap: 22}}>
          <div style={row(8)}>
            {swatch(color.teal)}
            <div style={line}>
              {warmUp.minutes} min {warmUp.effort}
            </div>
          </div>
          <div style={row(12)}>
            {swatch(`linear-gradient(${color.coral} 47%, transparent 47%, transparent 53%, ${color.teal} 53%)`)}
            <div style={line}>
              {rounds} × ({work.minutes} min {work.effort}
              <br />+ {recover.minutes} min {recover.effort})
            </div>
          </div>
          <div style={row(16)}>
            {swatch(color.teal)}
            <div style={line}>
              {coolDown.minutes} min {coolDown.effort}
            </div>
          </div>
        </div>
        <div style={{position: 'absolute', left: 44, right: 44, top: 742, height: 3, backgroundColor: color.line}} />
        <div style={{position: 'absolute', left: 44, right: 44, top: 762, opacity: progress(frame, 18, 14)}}>
          <div style={{...line, fontSize: 48}}>
            Total: <span style={{color: color.coral}}>{totalMinutes(workout)} minutes</span>
          </div>
          <div style={{...text.body, fontSize: 32, lineHeight: 1.3, color: color.chalk, marginTop: 8}}>
            RPE means perceived effort on a scale of 1–10.
            <br />
            {recover.effort} is {formatRpe(recover.rpe)}. {work.effort} is {formatRpe(work.rpe)}.
          </div>
        </div>
      </Card>
    </AbsoluteFill>
  );
};

export const SummaryScene: React.FC<WorkoutVideoProps> = ({summaryTitle}) => (
  <Leaving duration={SCENES.summary.duration}>
    <Top>
      <Headline lines={summaryTitle} size={76} delay={1} />
    </Top>
  </Leaving>
);
