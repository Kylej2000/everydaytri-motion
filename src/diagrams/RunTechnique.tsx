import {color} from '../brand/tokens';
import {SHOE, type Journey} from '../motion/gait';
import {clamp, lerp} from '../motion/vec';
import {RUNNER, type RunnerPose} from '../space/runnerPose';
import {add3, lerp3, mul3, pathOf, v3, type View} from '../space/space';

/** A soft ring on the ground where each foot lands. It stays put while the runner moves on, as the foot does. */
export const FootContacts: React.FC<{readonly view: View; readonly trip: Journey; readonly seconds: number; readonly track: number; readonly opacity?: number}> = ({view, trip, seconds, track, opacity = 1}) => {
  const travel = trip.travel(seconds);
  return (
    <g fill="none" opacity={opacity}>
      {trip.landings(seconds - 0.75, seconds).map((l) => {
        const age = (seconds - l.at) / 0.75;
        const x = trip.gait(l.at).reach - (travel - trip.travel(l.at)) + SHOE.ball * 0.45;
        const r = lerp(0.7, 1.5, 1 - (1 - age) ** 2);
        const ring = Array.from({length: 40}, (_, i) => view.project(v3(x + Math.cos((i / 20) * Math.PI) * 190 * r, RUNNER.ground, l.side * track + Math.sin((i / 20) * Math.PI) * 105 * r)));
        return <path key={l.at} d={pathOf(ring)} stroke={l.run ? color.coral : color.teal} strokeWidth={7 * (1 - age) + 1} opacity={clamp(1 - age, 0, 1) ** 1.4} />;
      })}
    </g>
  );
};

/** One dotted line from hips to crown: tall, with the lean coming from the ankles. */
export const TallPosture: React.FC<{readonly view: View; readonly pose: RunnerPose; readonly opacity?: number}> = ({view, pose, opacity = 1}) => {
  const out = mul3(pose.frame(0.5).belly, -210);
  const top = add3(add3(pose.head.ear, mul3(pose.head.crown, 150)), out);
  const foot = add3(pose.hips, out);
  const at = (t: number) => view.project(lerp3(foot, top, t));
  return (
    <g opacity={opacity} strokeLinecap="round">
      <path d={pathOf([at(0), at(1)], false)} stroke={color.chalk} strokeWidth={6} strokeDasharray="2 18" />
      <circle cx={at(1).x} cy={at(1).y} r={11} fill={color.coral} />
      <circle cx={at(0).x} cy={at(0).y} r={11} fill={color.coral} />
    </g>
  );
};
