import {color, scenery} from '../brand/tokens';
import {clamp, mod} from '../motion/vec';
import {add3, dot3, lerp3, mul3, pathOf, sub3, v3, type Vec3, type View} from '../space/space';
import {breathing, crawl} from '../space/swimmerPose';
import {hash} from './noise';

/** How a swimmer is moving right now, so the water can follow: strokes per second and millimetres per second. */
export type Stroke = {readonly phase: number; readonly rate: number; readonly speed: number; /** Seconds into the video */ readonly seconds: number};

const circle = (p: {readonly x: number; readonly y: number}, r: number) => `M${(p.x - r).toFixed(1)} ${p.y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`;

type Bubble = {readonly p: Vec3; readonly r: number; readonly life: number};

/** Things let go at regular moments and left behind as the swimmer moves on. Worked out from time alone, so every frame is repeatable. */
const trail = (stroke: Stroke, every: number, lasts: number, make: (age: number, phase: number, n: number) => Bubble | null): Bubble[] => {
  const first = Math.floor(stroke.seconds / every);
  return Array.from({length: Math.ceil(lasts / every) + 1}, (_, i) => {
    const n = first - i;
    const age = stroke.seconds - n * every;
    return age > lasts ? null : make(age, stroke.phase - age * stroke.rate, n);
  }).filter((b): b is Bubble => b !== null);
};

/** Breath let out gently through the nose and mouth, and a little air carried down by each hand. */
export const Bubbles: React.FC<{readonly view: View; readonly stroke: Stroke}> = ({view, stroke}) => {
  const breath = trail(stroke, 0.055, 0.95, (age, phase, n) => {
    // Breathing out the whole time the face is in the water, never holding on
    if (breathing(phase) > 0.12) return null;
    const from = crawl(phase).head.mouth;
    const rise = 210 * age + 190 * age * age;
    const y = from.y + 24 - rise;
    if (y < 10) return null;
    return {p: v3(from.x - stroke.speed * age + 22 * Math.sin(age * 9 + n), y, from.z + (hash(n, 1) - 0.5) * 90 + 18 * Math.sin(age * 11 + n * 2)), r: 5 + 12 * hash(n, 2) ** 2 + 5 * age, life: 1 - age / 0.95};
  });
  const hands = [0, 0.5].flatMap((offset, i) =>
    trail(stroke, 0.03, 0.6, (age, phase, n) => {
      const p = mod(phase + offset, 1);
      if (p > 0.2) return null;
      const arm = crawl(phase).arms[i as 0 | 1];
      const tip = add3(arm.wrist, mul3(arm.fingers, 120 * hash(n, 3)));
      if (tip.y < 20) return null;
      return {p: v3(tip.x - stroke.speed * age * 0.75, tip.y + 20 - 260 * age * age - 40 * age, tip.z + (hash(n, 4) - 0.5) * 70), r: 3 + 7 * hash(n, 5) ** 2, life: (1 - age / 0.6) * (1 - p / 0.2)};
    }),
  );
  const feet = trail(stroke, 0.07, 0.5, (age, phase, n) => {
    const leg = crawl(phase).legs[n % 2 === 0 ? 0 : 1];
    const tip = add3(leg.ankle, mul3(leg.toes, 150));
    if (tip.y > 190) return null;
    return {p: v3(tip.x - stroke.speed * age, Math.max(12, tip.y - 120 * age), tip.z + (hash(n, 6) - 0.5) * 110), r: 4 + 7 * hash(n, 7), life: 0.8 * (1 - age / 0.5)};
  });
  const all = [...breath, ...hands, ...feet].map((b) => ({...b, at: view.project(b.p)})).filter((b) => b.at.depth > 300 && b.p.y > 0);
  return (
    <g>
      {all.map((b, i) => {
        const r = clamp(b.r * b.at.k, 0.6, 26);
        return (
          <g key={i} opacity={clamp(b.life * 1.3, 0, 0.9)}>
            <path d={circle(b.at, r)} fill={scenery.sheen} opacity={0.35} />
            <path d={circle(b.at, r)} fill="none" stroke={color.chalk} strokeWidth={Math.max(0.8, r * 0.16)} opacity={0.75} />
            {r > 4 ? <path d={circle({x: b.at.x - r * 0.35, y: b.at.y - r * 0.35}, r * 0.2)} fill={color.chalk} /> : null}
          </g>
        );
      })}
    </g>
  );
};

/** Long soft lines spreading from the shoulders, and rings where each hand went in. Lies on the surface. */
export const Wake: React.FC<{readonly view: View; readonly stroke: Stroke}> = ({view, stroke}) => {
  const line = (side: number, start: number, angle: number, length: number, n: number) => {
    const pts = Array.from({length: 22}, (_, i) => {
      const d = (i / 21) * length;
      return v3(start - d, 0, side * (150 + d * angle + 16 * Math.sin(d / 120 + stroke.seconds * 5 + n)));
    });
    const wide = (i: number) => 11 * Math.sin((Math.PI * (i + 1)) / 24);
    return pathOf([...pts.map((p, i) => view.project(v3(p.x, 0, p.z - wide(i)))), ...pts.map((p, i) => view.project(v3(p.x, 0, p.z + wide(i)))).reverse()]);
  };
  const rings = [0, 0.5].flatMap((offset, i) =>
    [0, 0.28].map((late) => {
      const age = mod(stroke.phase + offset, 1) / stroke.rate - late;
      if (age < 0 || age > 1.3) return null;
      const arm = crawl(-offset).arms[i as 0 | 1];
      const c = add3(arm.wrist, mul3(arm.fingers, 110));
      const r = 60 + 340 * age;
      const ring = (q: number) => pathOf(Array.from({length: 40}, (_, j) => view.project(v3(c.x - stroke.speed * age + Math.cos((j / 20) * Math.PI) * q, 0, c.z + Math.sin((j / 20) * Math.PI) * q))));
      return <path key={`${i}${late}`} d={ring(r) + ring(r - 12 * (1 - age / 1.6))} fillRule="evenodd" opacity={0.5 * (1 - age / 1.3)} />;
    }),
  );
  return (
    <g fill={color.chalk}>
      {[1, -1].map((s) => (
        <g key={s}>
          <path d={line(s, 640, 0.16, 2100, 0)} opacity={0.34} />
          <path d={line(s, 420, 0.27, 1900, 2)} opacity={0.22} />
          <path d={line(s, 120, 0.1, 1700, 4)} opacity={0.24} />
        </g>
      ))}
      {rings}
    </g>
  );
};

/** A few drops as each hand goes in and a low fizz at the feet. Restrained on purpose. */
export const Splash: React.FC<{readonly view: View; readonly stroke: Stroke}> = ({view, stroke}) => {
  const drops: {p: Vec3; r: number; o: number}[] = [];
  [0, 0.5].forEach((offset, i) => {
    const age = mod(stroke.phase + offset, 1) / stroke.rate;
    if (age > 0.42) return;
    const stride = Math.floor(stroke.phase + offset);
    const arm = crawl(-offset).arms[i as 0 | 1];
    const c = add3(arm.wrist, mul3(arm.fingers, 120));
    for (let n = 0; n < 11; n++) {
      const seed = stride * 40 + n + i * 17;
      const a = hash(seed, 1) * Math.PI * 2;
      const out = 120 + 330 * hash(seed, 2);
      const up = 560 + 620 * hash(seed, 3);
      const y = -up * age + 2900 * age * age;
      if (y > 4) continue;
      drops.push({p: v3(c.x - stroke.speed * age * 0.6 + Math.cos(a) * out * age + 40, y, c.z + Math.sin(a) * out * age), r: 5 + 8 * hash(seed, 4), o: 1 - age / 0.5});
    }
  });
  // Drips from the arm coming over
  [0, 1].forEach((i) => {
    const pose = crawl(stroke.phase);
    const arm = pose.arms[i as 0 | 1];
    if (arm.wrist.y > -20) return;
    for (let n = 0; n < 4; n++) {
      const t = mod(stroke.seconds * 2.2 + n * 0.27, 1);
      const from = lerp3(arm.wrist, arm.elbow, n * 0.28);
      const y = from.y + 30 + 420 * t * t;
      if (y < -4) drops.push({p: v3(from.x - 80 * t, y, from.z), r: 5, o: 0.7 * (1 - t * 0.5)});
    }
  });
  const fizz = Array.from({length: 26}, (_, n) => {
    const t = mod(stroke.seconds * (1.5 + hash(n, 11)) + hash(n, 12), 1);
    const c = v3(-980 - 420 * t - 130 * hash(n, 13), -26 * Math.sin(Math.PI * t) * hash(n, 14), (hash(n, 15) - 0.5) * 330 * (1 + t * 0.5));
    return {p: c, r: (10 + 20 * hash(n, 16)) * Math.sin(Math.PI * t), o: 0.5 * (1 - t)};
  });
  return (
    <g fill={color.chalk}>
      {[...fizz, ...drops].map((d, i) => {
        const at = view.project(d.p);
        if (at.depth < 250) return null;
        const r = clamp(d.r * at.k, 0.5, 24);
        // Foam lies flat on the water, drops are round
        const flat = i < fizz.length ? clamp(Math.abs(dot3(view.forward, v3(0, 1, 0))) + 0.25, 0.25, 1) : 1;
        return <ellipse key={i} cx={at.x} cy={at.y} rx={r} ry={r * flat} opacity={clamp(d.o, 0, 1)} />;
      })}
    </g>
  );
};

/** Dust-fine specks that show how the water moves past the lens. */
export const Specks: React.FC<{readonly view: View; readonly at: number; readonly seconds: number}> = ({view, at, seconds}) => {
  const box = 3600;
  return (
    <g fill={scenery.sheen}>
      {Array.from({length: 46}, (_, n) => {
        const mid = add3(view.eye, mul3(view.forward, 2300));
        const x = mod(hash(n, 31) * box - at * (0.9 + 0.2 * hash(n, 37)) - mid.x, box) - box / 2 + mid.x;
        const p = v3(x, 60 + 1250 * hash(n, 32) + 30 * Math.sin(seconds * 0.6 + n), mid.z + (hash(n, 33) - 0.5) * 3000);
        const d = dot3(sub3(p, view.eye), view.forward);
        if (d < 400) return null;
        const q = view.project(p);
        return <circle key={n} cx={q.x} cy={q.y} r={clamp((2 + 3.4 * hash(n, 34)) * q.k, 0.5, 5)} opacity={0.32 * clamp((4200 - d) / 2500, 0, 1)} />;
      })}
    </g>
  );
};
