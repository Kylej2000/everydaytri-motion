import {AbsoluteFill, interpolateColors, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cyclist} from '../athletes/Cyclist';
import {Runner} from '../athletes/Runner';
import {Swimmer} from '../athletes/Swimmer';
import {MARK_WIDTH, SPLITS, Wordmark, splitBar} from '../brand/Logo';
import {text} from '../brand/fonts';
import {color, safe, type, video} from '../brand/tokens';
import {crankDegrees, wheelDegrees} from '../../../../motion/cycling';
import {drive, progress} from '../../../../motion/ease';
import {lerp} from '../../../../motion/vec';
import {Copy} from './Type';

const MARK = {x: safe.left, y: 590, width: 360};
const LANE = video.height / 3;
const LEAN = 60;

/** Signature closer: swim, bike and run lanes fold down into the three bars of the mark. */
export const EndCard: React.FC<{readonly line: string; readonly url: string; readonly foldAt?: number}> = ({line, url, foldAt = 30}) => {
  const frame = useCurrentFrame();
  const t = frame / useVideoConfig().fps;
  const k = MARK.width / MARK_WIDTH;
  const lanes = [color.tealInk, color.tealDeep, '#0E3B3B'] as const;
  const athletes = [
    {
      scale: 0.5,
      origin: [430, 300],
      node: <Swimmer phase={t * 0.62 + 0.1} seconds={t} />,
    },
    {
      scale: 0.66,
      origin: [500, 760],
      node: <Cyclist crank={crankDegrees(88, t)} wheel={wheelDegrees(32, t)} wheelBlur={wheelDegrees(32, 1 / 30)} showMuscles={false} />,
    },
    {
      scale: 0.66,
      origin: [500, 1250],
      node: <Runner phase={(t * 174) / 120} showMuscles={false} />,
    },
  ] as const;
  return (
    <AbsoluteFill style={{backgroundColor: color.ink}}>
      <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
        {SPLITS.map((split, i) => {
          const p = progress(frame, foldAt + i * 2, 20, drive);
          const top = i * LANE;
          const from = [
            [-LEAN, top],
            [video.width + LEAN, top],
            [video.width + LEAN, top + LANE + 1],
            [-LEAN, top + LANE + 1],
          ] as const;
          const pts = splitBar(i)
            .map(([x, y], n) => `${lerp(from[n]![0], MARK.x + x * k, p).toFixed(1)},${lerp(from[n]![1], MARK.y + y * k, p).toFixed(1)}`)
            .join(' ');
          const a = athletes[i]!;
          const id = `lane-${split.id}`;
          return (
            <g key={split.id}>
              <clipPath id={id}>
                <polygon points={pts} />
              </clipPath>
              <polygon points={pts} fill={interpolateColors(p, [0, 1], [lanes[i]!, color.teal])} />
              {p < 0.72 ? (
                <g clipPath={`url(#${id})`} opacity={Math.max(0, 1 - p * 1.7)}>
                  <g transform={`translate(${a.origin[0]} ${top + a.origin[1]}) scale(${a.scale})`}>{a.node}</g>
                </g>
              ) : null}
            </g>
          );
        })}
      </svg>
      <div style={{position: 'absolute', left: safe.left, right: 80, top: 905}}>
        <Rise at={foldAt + 17}>
          <Wordmark size={124} />
        </Rise>
        <div style={{height: 30}} />
        <Copy delay={foldAt + 24} size={type.lead} tone="chalk">
          {line}
        </Copy>
        <div style={{height: 44}} />
        <Rise at={foldAt + 28}>
          <span style={{...text.body, fontWeight: 700, fontSize: type.lead, lineHeight: 1.2, color: color.tealLight}}>{url}</span>
        </Rise>
      </div>
    </AbsoluteFill>
  );
};

const Rise: React.FC<{readonly at: number; readonly children: React.ReactNode}> = ({at, children}) => {
  const p = progress(useCurrentFrame(), at, 18);
  return (
    <div style={{overflow: 'hidden', paddingBottom: '0.3em', marginBottom: '-0.3em'}}>
      <div style={{translate: `0 ${(1 - p) * 120}%`, paddingBottom: 24, marginBottom: -24}}>{children}</div>
    </div>
  );
};
