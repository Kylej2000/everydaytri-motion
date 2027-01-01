import {segments, type Segment, type Workout} from '../data/workout';
import {BIKE} from '../motion/cycling';
import {DEG, clamp} from '../motion/vec';

/** How a workout becomes ground: length is time, height is effort. */
export const EFFORT_ROAD = {
  /** Millimetres of road for each minute */
  minute: 1700,
  /** Height for each point of effort out of ten */
  point: 185,
  /** Length of the slope between two efforts */
  ramp: 2100,
  half: 620,
} as const;

/** Effort at a minute, with the steps between blocks eased into slopes a bike can ride. */
export const smoothEffort = (workout: Workout, minute: number) => {
  const list = segments(workout);
  const raw = (s: Segment) => (s.from + s.to) / 2;
  let level = raw(list[0]!);
  const half = EFFORT_ROAD.ramp / EFFORT_ROAD.minute / 2;
  for (let i = 1; i < list.length; i++) {
    const t = clamp((minute - (list[i]!.start - half)) / (2 * half), 0, 1);
    level += (raw(list[i]!) - raw(list[i - 1]!)) * (t * t * (3 - 2 * t));
  }
  return level;
};

/** Height of the road surface in space at a minute of the workout. Up is negative. */
export const roadHeight = (workout: Workout, minute: number) => {
  const easy = workout.warmUp.rpe[0];
  return -(smoothEffort(workout, minute) - easy) * EFFORT_ROAD.point;
};

/** Where the bike sits on the slope: both wheels on the road, pitched to match. */
export const bikeOnRoad = (workout: Workout, minute: number) => {
  const at = (x: number) => roadHeight(workout, minute + x / EFFORT_ROAD.minute);
  const [rear, front] = [at(BIKE.rearHub.x), at(BIKE.frontHub.x)];
  const base = BIKE.frontHub.x - BIKE.rearHub.x;
  const pitch = Math.atan2(front - rear, base) / DEG;
  return {pitch, rise: rear + ((front - rear) * -BIKE.rearHub.x) / base, ground: BIKE.ground};
};
