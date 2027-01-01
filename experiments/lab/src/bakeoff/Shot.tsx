import {AbsoluteFill, Easing, random, useCurrentFrame} from 'remotion';
import {fontFamily} from '../../../../src/brand/fonts';
import {color} from '../../../../src/brand/tokens';
import {progress} from '../../../../src/motion/ease';
import {clamp, lerp} from '../../../../src/motion/vec';

/** The bake-off shot in Remotion: the same brief as bakeoff/manim, motion-canvas and hyperframes. */
export const SHOT_FRAMES = 150;
const [LEFT, BASE, W, H, N] = [140, 1420, 760, 700, 420];
const curve = (u: number, shift: number) => BASE - H * (0.22 + 0.62 * u - 0.17 * shift + 0.06 * u * u);
const order = Array.from({length: N}, (_, k) => k).sort((a, b) => random(`o${a}`) - random(`o${b}`));
const offset = order.map((_, i) => Math.sqrt(-2 * Math.log(random(`a${i}`))) * Math.cos(2 * Math.PI * random(`b${i}`)) * 16);
const io = Easing.inOut(Easing.cubic);

export const Shot: React.FC = () => {
  const f = useCurrentFrame();
  const linear = (v: number) => v;
  const [enter, morph, level, shift] = [progress(f, 0, 42, linear), progress(f, 42, 48, linear), progress(f, 90, 12), progress(f, 102, 46, io)];
  const label = {fontFamily, fontWeight: 300, fontSize: 40, fill: color.mist, opacity: morph};
  return (
    <AbsoluteFill style={{backgroundColor: color.ink}}>
      <svg width={1080} height={1920}>
        <text x={540} y={320} textAnchor="middle" style={{fontFamily, fontWeight: 300, fontSize: 56, fill: color.chalk, opacity: enter}}>
          Every dot is one easy minute.
        </text>
        <path d={`M${LEFT} ${BASE - H * morph}V${BASE}H${LEFT + W * morph}`} fill="none" stroke={color.line} strokeWidth={3} />
        <text x={LEFT + W - 90} y={BASE + 60} style={label}>Pace</text>
        <text x={LEFT} y={BASE - H - 30} style={label}>Heart rate</text>
        <path d={`M${LEFT} ${curve(0.5, 0)}H${LEFT + W * level}`} stroke={color.coral} strokeWidth={4} strokeDasharray="14 12" />
        {order.map((k, i) => {
          const u = k / (N - 1);
          const m = io(clamp(morph * 1.6 - (i / N) * 0.6, 0, 1));
          return <circle key={i} r={7} fill={color.teal} opacity={clamp(enter * 3 - (i / N) * 2, 0, 1)} cx={lerp(150 + (i % 28) * 29, LEFT + W * u, m)} cy={lerp(560 + Math.floor(i / 28) * 29, curve(u, shift) + offset[i], m)} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};
