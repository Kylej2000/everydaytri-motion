import {interpolateRgb} from 'd3-interpolate';
import {curveNatural, line} from 'd3-shape';
import {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Easing, random, useCurrentFrame} from 'remotion';
import {fontFamily} from '../../../../src/brand/fonts';
import {color} from '../../../../src/brand/tokens';
import {progress} from '../../../../src/motion/ease';
import {GAITS, mixGait} from '../../../../src/motion/gait';
import {clamp, lerp} from '../../../../src/motion/vec';
import {runnerPose} from '../../../../src/space/runnerPose';
import {LabMark, Note, Say, SignOff, Stage} from '../identity/Lab';
import {LabSound} from '../identity/Sound';
import {DOTS, FIGURE, FLOOR, MINUTES, PLAN, PLOT, columnX, heart, heartY, inColumn, inRunner, onLine, paceAt, paceX, type Point} from './dots';

/**
 * Prototype B. 840 dots, one for each easy minute of an example plan, are the
 * only actors: they are the runner, then the training, then the result, then a
 * faster runner. No dot is added or lost on the way.
 */
export const B_FRAMES = 426;
const T = {fall: 72, plot: 196, level: 250, rise: 336} as const;
const io = Easing.inOut(Easing.cubic);
const LEVEL = 0.52;

const EASY = GAITS.easyJog;
const QUICK = mixGait(GAITS.steadyRun, GAITS.fastRun, 0.25);
const figureAt = (f: number) => {
  const quick = f > T.plot;
  const g = quick ? QUICK : EASY;
  return inRunner(runnerPose(g, 0.1 + ((f / 30) * g.cadence * (quick ? 0.8 : 0.72)) / 120), quick ? 560 : 640);
};

/** When each dot sets off, and how long it takes. Columns fill week by week, minute by minute. */
const toColumn = DOTS.map((d) => ({at: T.fall + d.week * 9 + (d.run % 3) * 3 + d.minute * 0.16, for: 26}));
const toLine = DOTS.map((d, i) => ({at: T.plot + d.week * 2.4 + random(`l${i}`) * 10, for: 30}));
const toRunner = DOTS.map((_, i) => ({at: T.rise + random(`r${i}`) * 16, for: 32}));
const share = (f: number, move: {readonly at: number; readonly for: number}) => io(clamp((f - move.at) / move.for, 0, 1));
/** A dot travels along an arc, never a straight line */
const arc = (a: Point, b: Point, t: number, bend: number): Point => {
  const lift = Math.sin(Math.PI * t) * bend;
  return {x: lerp(a.x, b.x, t) - (b.y - a.y) * lift, y: lerp(a.y, b.y, t) + (b.x - a.x) * lift};
};

const placesAt = (f: number): readonly (Point & {readonly dim: number})[] => {
  const figure = f < T.plot || f > T.rise - 2 ? figureAt(f) : null;
  return DOTS.map((d, i) => {
    const bend = 0.16 * d.jitter[0];
    let p: Point = f < T.plot ? figure![i]! : inColumn(d);
    const [a, b, c] = [share(f, toColumn[i]!), share(f, toLine[i]!), share(f, toRunner[i]!)];
    if (f < T.plot) p = arc(p, inColumn(d), a, bend);
    if (b > 0) p = arc(p, onLine(d), b, bend);
    if (c > 0) p = arc(p, figure![i]!, c, bend);
    const inFigure = f < T.plot ? 1 - a : c;
    return {...p, dim: (figure?.[i]?.dim ?? 0) * inFigure};
  });
};

/** Each dot has its own slight tint; on the chart, early weeks are quiet and the latest is bright */
const TINT = DOTS.map((_, i) => interpolateRgb(color.teal, color.tealLight)(random(`c${i}`) ** 2 * 0.8));
const toWeek = DOTS.map((d, i) => interpolateRgb(TINT[i]!, interpolateRgb(color.tealDeep, color.tealLight)((d.week / (PLAN.weeks - 1)) ** 1.5)));

const Dots: React.FC = () => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.clearRect(0, 0, 1080, 1920);
    const [now, before] = [placesAt(f), placesAt(f - 0.6)];
    const weeks = progress(f, T.plot, 40, io) * (1 - progress(f, T.rise, 30, io));
    g.lineCap = 'round';
    DOTS.forEach((_, i) => {
      const [p, q] = [now[i]!, before[i]!];
      const moving = Math.hypot(p.x - q.x, p.y - q.y);
      g.strokeStyle = toWeek[i]!(weeks);
      g.globalAlpha = (1 - now[i]!.dim) * lerp(1, 0.6, clamp(moving / 60, 0, 1));
      g.lineWidth = lerp(11, 7.5, weeks);
      g.beginPath();
      g.moveTo(q.x, q.y);
      g.lineTo(p.x + 0.01, p.y);
      g.stroke();
    });
  }, [f]);
  return <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute'}} />;
};

const small = {fontFamily, fontWeight: 400, fontSize: 30, letterSpacing: '-0.01em'} as const;
const curveFor = (week: number) =>
  line<number>((u) => paceX(u), (u) => heartY(heart(u, week))).curve(curveNatural)(Array.from({length: 12}, (_, i) => lerp(0, 1, i / 11)).filter((u) => heart(u, week) > 0.14 && heart(u, week) < 0.98)) ?? '';

const Chart: React.FC = () => {
  const f = useCurrentFrame();
  const out = 1 - progress(f, T.rise - 4, 14);
  const axes = progress(f, T.plot + 6, 30) * out;
  const level = progress(f, T.level, 26, io);
  const walk = progress(f, T.level + 22, 44, io) * (PLAN.weeks - 1);
  const [first, here] = [paceX(paceAt(LEVEL, 0)), paceX(paceAt(LEVEL, walk))];
  const y = heartY(LEVEL);
  const beat = 1 + 0.16 * Math.max(0, Math.sin((f / 30) * 2 * Math.PI * 1.9)) ** 6;
  if (f < T.plot || f > T.rise + 12) return null;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute'}}>
      <g opacity={axes}>
        <path d={`M${PLOT.left} ${lerp(PLOT.bottom, PLOT.top - 20, axes)}V${PLOT.bottom}H${lerp(PLOT.left, PLOT.right + 20, axes)}`} fill="none" stroke={color.line} strokeWidth={3} strokeLinecap="round" />
        <text x={PLOT.left} y={PLOT.top - 44} fill={color.mist} style={small}>Heart rate</text>
        <text x={PLOT.right + 20} y={PLOT.bottom + 48} textAnchor="end" fill={color.mist} style={small}>Faster pace</text>
        {/* Where the first week started, as a hairline to measure against */}
        <path d={curveFor(0)} fill="none" stroke={color.mist} strokeWidth={1.5} opacity={0.35} />
      </g>
      <g opacity={out}>
        <path d={`M${PLOT.left} ${y}H${lerp(PLOT.left, PLOT.right + 20, level)}`} stroke={color.coral} strokeWidth={3} strokeDasharray="3 11" strokeLinecap="round" />
        <text x={PLOT.right + 20} y={y - 24} textAnchor="end" fill={color.coral} opacity={level} style={{...small, fontWeight: 600}}>Same effort</text>
        {walk > 0 ? <path d={`M${first} ${y}H${here}`} stroke={color.coral} strokeWidth={9} strokeLinecap="round" /> : null}
        <circle cx={first} cy={y} r={11 * level} fill={color.ink} stroke={color.coral} strokeWidth={4} />
        <circle cx={here} cy={y} r={19 * level * beat} fill={color.coral} />
        <g opacity={progress(f, T.level + 14, 16)} fill={color.chalk} style={{...small, fontWeight: 600}}>
          <text x={first - 20} y={y - 32} textAnchor="end">Week 1</text>
          <text x={here + 26} y={y + 58} opacity={progress(walk, PLAN.weeks - 1.7, 0.6)}>{`Week ${PLAN.weeks}`}</text>
        </g>
      </g>
    </svg>
  );
};

/** Ground line, week numbers and a running total that counts the dots that have landed */
const Ledger: React.FC = () => {
  const f = useCurrentFrame();
  const show = progress(f, T.fall + 4, 20) * (1 - progress(f, T.plot - 2, 12));
  if (show === 0) return null;
  const landed = toColumn.filter((m) => f >= m.at + m.for * 0.8).length;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', opacity: show}}>
      <path d={`M${columnX(0) - 20} ${FLOOR + 22}H${columnX(23) + 20}`} stroke={color.line} strokeWidth={3} strokeLinecap="round" />
      {Array.from({length: PLAN.weeks}, (_, w) => (
        <text key={w} x={columnX(w * 3 + 1)} y={FLOOR + 66} textAnchor="middle" fill={color.mist} opacity={progress(f, T.fall + w * 9 + 10, 14)} style={small}>
          {w + 1}
        </text>
      ))}
      <text x={80} y={620} fill={color.chalk} style={{fontFamily, fontWeight: 200, fontSize: 200, letterSpacing: '-0.06em', fontVariantNumeric: 'tabular-nums'}}>
        {Math.min(MINUTES, landed)}
      </text>
    </svg>
  );
};

export const AnimatedScience: React.FC<{readonly audio?: boolean}> = ({audio = true}) => {
  const f = useCurrentFrame();
  const ground = (1 - progress(f, T.fall, 20)) + progress(f, T.rise + 16, 24);
  const speed = f > T.plot ? 13 : 7;
  return (
    <AbsoluteFill>
      <Stage y={800} />
      <svg width={1080} height={1920} style={{position: 'absolute', opacity: ground}}>
        {Array.from({length: 15}, (_, i) => {
          const x = 1120 - ((((i * 80 + f * speed) % 1200) + 1200) % 1200);
          return <path key={i} d={`M${x} ${FIGURE.ground + 12}h34`} stroke={color.line} strokeWidth={4} strokeLinecap="round" opacity={clamp(Math.min(x - 20, 1020 - x) / 160, 0, 1)} />;
        })}
      </svg>
      <Ledger />
      <Dots />
      <Chart />
      <LabMark />
      <Note opacity={progress(f, T.plot + 14, 16) * (1 - progress(f, T.rise - 6, 10))}>A model of typical training response, not measured data</Note>
      <SignOff from={T.rise + 34} />
      <Say
        lines={[
          {text: 'Why running *slower*', from: 0, to: T.fall + 2},
          {text: 'can help you run *faster*', from: 8, to: T.fall + 4},
          {text: 'Every dot is one *easy minute*', from: T.fall + 12, to: T.plot - 2, size: 62},
          {text: '3 easy runs a week, for 8 weeks', from: T.fall + 26, to: T.plot, size: 38, gap: 16, tone: color.mist},
          {text: 'Over time, the *same effort*', from: T.level - 22, to: T.rise, size: 62},
          {text: 'moves you *faster*', from: T.level + 30, to: T.rise + 2, size: 62},
          {text: 'Easy minutes *add up*', from: T.rise + 26, to: 9999},
        ]}
      />
      {audio ? <LabSound cues={[{name: 'fall', sound: 'whoosh-low', at: 2.5, level: -30}, {name: 'plot', sound: 'swish', at: 6.6, level: -32}, {name: 'level', sound: 'chime', at: 8.5, level: -28}, {name: 'rise', sound: 'whoosh', at: 11.3, level: -30}]} /> : null}
    </AbsoluteFill>
  );
};
