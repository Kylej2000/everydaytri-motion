import {color} from '../brand/tokens';
import {clamp, mod} from '../motion/vec';
import {add3, mul3, pathOf, type Vec3, type View} from '../space/space';
import {STROKE, crawl, type SwimmerPose} from '../space/swimmerPose';

/** Technique lines drawn in the same space as the swimmer, so they stay on the body as the camera moves. */
const arrow = (view: View, pts: readonly Vec3[], size: number) => {
  const [a, b] = [view.project(pts[pts.length - 3]!), view.project(pts[pts.length - 1]!)];
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [ux, uy] = [(b.x - a.x) / len, (b.y - a.y) / len];
  return pathOf([{x: b.x + ux * size, y: b.y + uy * size}, {x: b.x - uy * size * 0.7, y: b.y + ux * size * 0.7}, {x: b.x + uy * size * 0.7, y: b.y - ux * size * 0.7}]);
};

const LAST = STROKE.exit - 0.05;
const HAND = Array.from({length: 46}, (_, i) => {
  const arm = crawl(0.05 + (i / 45) * (LAST - 0.05)).arms[0];
  return add3(arm.wrist, mul3(arm.fingers, 92));
});

/** The path of the right hand through the water, from catch to hip. Brightens behind the hand as it goes. */
export const HandPath: React.FC<{readonly view: View; readonly phase: number; readonly opacity?: number}> = ({view, phase, opacity = 1}) => {
  const p = mod(phase, 1);
  const done = Math.round(clamp((p - 0.05) / (LAST - 0.05), 0, 1) * 45);
  const swept = HAND.slice(0, done + 1);
  return (
    <g fill="none" strokeLinecap="round" opacity={opacity}>
      <path d={pathOf(HAND.map(view.project), false)} stroke={color.chalk} strokeWidth={5} strokeDasharray="2 17" opacity={0.75} />
      {swept.length > 3 && p < 0.9 ? (
        <>
          <path d={pathOf(swept.map(view.project), false)} stroke={color.coral} strokeWidth={9} />
          <path d={arrow(view, swept, 24)} fill={color.coral} />
        </>
      ) : null}
    </g>
  );
};

/** The quarter-turn of the head to breathe: it rolls with the body, it does not lift. */
export const BreathArc: React.FC<{readonly view: View; readonly pose: SwimmerPose; readonly turn: number; readonly opacity?: number}> = ({view, pose, turn, opacity = 1}) => {
  const {ear} = pose.head;
  const at = (deg: number): Vec3 => ({x: ear.x - 30, y: ear.y + 205 * Math.cos((deg * Math.PI) / 180), z: ear.z + 205 * Math.sin((deg * Math.PI) / 180)});
  const arc = (to: number) => Array.from({length: 31}, (_, i) => at((i / 30) * to));
  const reach = 12 + 84 * clamp(turn, 0, 1);
  return (
    <g fill="none" strokeLinecap="round" opacity={opacity}>
      <path d={pathOf(arc(104).map(view.project), false)} stroke={color.chalk} strokeWidth={5} strokeDasharray="2 17" opacity={0.8} />
      <path d={pathOf(arc(reach).map(view.project), false)} stroke={color.coral} strokeWidth={9} />
      <path d={arrow(view, arc(reach), 24)} fill={color.coral} />
    </g>
  );
};
