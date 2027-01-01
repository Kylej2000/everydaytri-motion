import {useId} from 'react';
import {color, scenery, video} from '../brand/tokens';
import {BIKE} from '../motion/cycling';
import {DEG} from '../motion/vec';
import {outline, shadow, tube, type Loft} from '../space/loft';
import {face, pathOf, v3, type Vec3, type View} from '../space/space';
import {Horizon, type Mood} from './OpenRoad';

const FLOOR = BIKE.ground;
const WALL = -1750;
/** Side wall behind the rider, so the room has a corner */
const CORNER = -2900;
const WINDOW = {x0: -620, x1: 1700, top: -1580, bottom: -500} as const;

const wall = (x0: number, x1: number, y0: number, y1: number, z = WALL): Vec3[] => [v3(x0, y0, z), v3(x1, y0, z), v3(x1, y1, z), v3(x0, y1, z)];
const floor = (x0: number, x1: number, z0: number, z1: number): Vec3[] => [v3(x0, FLOOR, z0), v3(x1, FLOOR, z0), v3(x1, FLOOR, z1), v3(x0, FLOOR, z1)];

/** A quiet room with a turbo trainer: the same workout, indoors, with the hills still in the window. */
export const TurboRoom: React.FC<{readonly view: View; readonly mood?: Mood}> = ({view, mood = {sun: 2, warmth: 1}}) => {
  const id = useId();
  const pane = face(view, wall(WINDOW.x0, WINDOW.x1, WINDOW.top, WINDOW.bottom));
  const top = view.project(v3(0, WINDOW.top, WALL)).y;
  const bar = 34;
  const middle = (WINDOW.x0 + WINDOW.x1) / 2;
  const seam = view.project(v3(0, FLOOR, WALL)).y;
  return (
    <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
      <defs>
        <clipPath id={`${id}-pane`}>
          <path d={pane} />
        </clipPath>
        <linearGradient id={`${id}-wall`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2={seam}>
          <stop offset="0" stopColor={scenery.wall} />
          <stop offset="0.5" stopColor={scenery.wallMid} />
          <stop offset="1" stopColor={scenery.wallFoot} />
        </linearGradient>
        <linearGradient id={`${id}-floor`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={seam} y2="1920">
          <stop offset="0" stopColor={scenery.floorFar} />
          <stop offset="0.5" stopColor={scenery.floor} />
          <stop offset="1" stopColor={scenery.floorNear} />
        </linearGradient>
        <linearGradient id={`${id}-sky`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top} y2={view.horizon}>
          <stop offset="0" stopColor={color.tealDeep} />
          <stop offset="1" stopColor={scenery.dawn} />
        </linearGradient>
      </defs>
      <path d={face(view, wall(CORNER, 9000, -6000, FLOOR))} fill={`url(#${id}-wall)`} />
      <path d={face(view, [v3(CORNER, -6000, WALL), v3(CORNER, -6000, 6000), v3(CORNER, FLOOR, 6000), v3(CORNER, FLOOR, WALL)])} fill={scenery.wallSide} />
      <path d={face(view, floor(CORNER, 9000, WALL, 9000))} fill={`url(#${id}-floor)`} />
      {/* Floorboards */}
      <g fill={color.ink} opacity={0.28}>
        {Array.from({length: 26}, (_, i) => (
          <path key={i} d={face(view, floor(CORNER, 9000, WALL + i * 240, WALL + i * 240 + 9))} />
        ))}
      </g>
      <path d={face(view, wall(CORNER, 9000, FLOOR - 110, FLOOR))} fill={scenery.skirting} />
      {/* Window */}
      <path d={face(view, wall(WINDOW.x0 - 50, WINDOW.x1 + 50, WINDOW.top - 50, WINDOW.bottom + 50))} fill={scenery.sash} />
      <g clipPath={`url(#${id}-pane)`}>
        <rect width={video.width} height={video.height} fill={`url(#${id}-sky)`} />
        <Horizon view={view} mood={mood} id={id} />
        <rect y={view.horizon} width={video.width} height={600} fill={scenery.plain} />
      </g>
      <path d={face(view, wall(middle - bar / 2, middle + bar / 2, WINDOW.top, WINDOW.bottom, WALL + 6))} fill={scenery.sash} />
      <path d={face(view, [v3(WINDOW.x0 - 90, WINDOW.bottom + 50, WALL), v3(WINDOW.x1 + 90, WINDOW.bottom + 50, WALL), v3(WINDOW.x1 + 90, WINDOW.bottom + 50, WALL + 170), v3(WINDOW.x0 - 90, WINDOW.bottom + 50, WALL + 170)])} fill={scenery.sill} />
      {/* Morning light through both panes, across the floor */}
      <g fill={color.coralLight} opacity={0.13 * mood.warmth}>
        <path d={face(view, [v3(WINDOW.x0 + 250, FLOOR, WALL + 500), v3(middle + 220, FLOOR, WALL + 500), v3(middle + 900, FLOOR, 1900), v3(WINDOW.x0 + 900, FLOOR, 1900)])} />
        <path d={face(view, [v3(middle + 290, FLOOR, WALL + 500), v3(WINDOW.x1 + 260, FLOOR, WALL + 500), v3(WINDOW.x1 + 1000, FLOOR, 1900), v3(middle + 980, FLOOR, 1900)])} />
      </g>
      {/* Mat */}
      <path d={face(view, floor(-980, 1120, -470, 560))} fill={color.ink} opacity={0.85} />
      <path d={face(view, floor(-940, 1080, -435, 525))} fill={scenery.mat} />
      {/* Low bench with a folded towel */}
      <g>
        <path d={face(view, wall(-2350, -1250, -150, -95, WALL + 420))} fill={color.slate} />
        <path d={face(view, [v3(-2350, -150, WALL + 420), v3(-1250, -150, WALL + 420), v3(-1250, -150, WALL + 60), v3(-2350, -150, WALL + 60)])} fill={color.frameLight} />
        {[-2280, -1360].map((x) => (
          <path key={x} d={face(view, wall(x, x + 46, -95, FLOOR, WALL + 400))} fill={color.carbonLight} />
        ))}
        <path d={face(view, wall(-1900, -1520, -225, -150, WALL + 380))} fill={color.coral} />
        <path d={face(view, wall(-1900, -1520, -192, -184, WALL + 381))} fill={color.coralDeep} />
      </g>
    </svg>
  );
};

const ring = (view: View, c: Vec3, r: number, z: number) => pathOf(Array.from({length: 40}, (_, i) => view.project(v3(c.x + Math.cos(i * 9 * DEG) * r, c.y + Math.sin(i * 9 * DEG) * r, z))));

const Rod: React.FC<{readonly view: View; readonly loft: Loft; readonly fill?: string}> = ({view, loft, fill = color.carbonLight}) => (
  <>
    <path d={outline(view, loft)} fill={fill} />
    <path d={shadow(view, loft)} fill={color.carbon} opacity={0.5} />
  </>
);

/** The trainer's far half, drawn behind the rear wheel. */
export const TrainerBehind: React.FC<{readonly view: View}> = ({view}) => <TrainerSide view={view} side={view.eye.z > 0 ? -1 : 1} />;

/** The near half, in front of the wheel, with the roller the tyre turns. */
export const TrainerBefore: React.FC<{readonly view: View; readonly turn: number}> = ({view, turn}) => {
  const near = view.eye.z > 0 ? 1 : -1;
  const roller = v3(BIKE.rearHub.x - 318, BIKE.rearHub.y + 176, 0);
  const spoke = [0, 120, 240].map((a) => {
    const t = (turn * 6 + a) * DEG;
    return pathOf([view.project(v3(roller.x + Math.cos(t) * 24, roller.y + Math.sin(t) * 24, near * 152)), view.project(v3(roller.x + Math.cos(t) * 70, roller.y + Math.sin(t) * 70, near * 152))], false);
  });
  return (
    <g>
      <Rod view={view} loft={tube(v3(roller.x, roller.y, -60), v3(roller.x, roller.y, 60), [33, 33])} fill={color.slate} />
      <Rod view={view} loft={tube(v3(roller.x, roller.y, near * 60), v3(roller.x, roller.y, near * 150), [88, 88])} fill={color.frame} />
      <path d={ring(view, roller, 76, near * 151)} fill={color.carbon} />
      <path d={spoke.join('')} stroke={color.teal} strokeWidth={9 * view.project(roller).k} strokeLinecap="round" />
      <path d={ring(view, roller, 20, near * 152)} fill={color.slate} />
      <TrainerSide view={view} side={near} />
    </g>
  );
};

const TrainerSide: React.FC<{readonly view: View; readonly side: 1 | -1}> = ({view, side}) => {
  const hub = v3(BIKE.rearHub.x, BIKE.rearHub.y, side * 98);
  const [back, front] = [v3(hub.x - 330, FLOOR - 16, side * 330), v3(hub.x + 250, FLOOR - 16, side * 360)];
  return (
    <g>
      <Rod view={view} loft={tube(v3(hub.x, hub.y, side * 44), hub, [20, 24])} fill={color.slate} />
      <Rod view={view} loft={tube(hub, back, [20, 17])} />
      <Rod view={view} loft={tube(hub, front, [20, 17])} />
      <Rod view={view} loft={tube(v3(back.x - 60, back.y, back.z), v3(front.x + 60, front.y, front.z), [16, 16])} fill={color.frame} />
      {[back, front].map((p) => (
        <Rod key={p.x} view={view} loft={tube(v3(p.x - 40, FLOOR - 9, p.z), v3(p.x + 40, FLOOR - 9, p.z), [10, 10], [24, 24])} fill={color.carbon} />
      ))}
    </g>
  );
};

/** Block that levels the front wheel */
export const WheelBlock: React.FC<{readonly view: View}> = ({view}) => {
  const x = BIKE.frontHub.x;
  return (
    <g>
      <path d={face(view, wall(x - 190, x + 190, FLOOR - 52, FLOOR + 2, 95))} fill={color.carbon} />
      <path d={face(view, [v3(x - 190, FLOOR - 52, 95), v3(x + 190, FLOOR - 52, 95), v3(x + 150, FLOOR - 52, -95), v3(x - 150, FLOOR - 52, -95)])} fill={color.frame} />
    </g>
  );
};
