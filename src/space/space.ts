import {video} from '../brand/tokens';
import {DEG, lerp} from '../motion/vec';

/**
 * Real space for the camera, in millimetres: x is forward, y is down and z points
 * to the rider's right. Drawings are projected through one camera, so perspective,
 * parallax and overlaps are calculated, never faked by stretching artwork.
 */
export type Vec3 = {readonly x: number; readonly y: number; readonly z: number};

export const v3 = (x: number, y: number, z: number): Vec3 => ({x, y, z});
export const add3 = (a: Vec3, b: Vec3): Vec3 => v3(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub3 = (a: Vec3, b: Vec3): Vec3 => v3(a.x - b.x, a.y - b.y, a.z - b.z);
export const mul3 = (a: Vec3, k: number): Vec3 => v3(a.x * k, a.y * k, a.z * k);
export const dot3 = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross3 = (a: Vec3, b: Vec3): Vec3 => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const unit3 = (a: Vec3): Vec3 => mul3(a, 1 / (Math.hypot(a.x, a.y, a.z) || 1));
export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => v3(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));

export type Camera = {
  /** The point the camera looks at */
  readonly target: Vec3;
  /** Degrees round the rider: 0 is side-on from the right, 90 is head-on, -90 is from behind */
  readonly azimuth: number;
  /** Degrees above the target */
  readonly elevation: number;
  /** Millimetres from the target */
  readonly distance: number;
  /** Lens length in pixels. Longer is flatter. */
  readonly focal: number;
  /** Where the target sits on screen */
  readonly centre: {readonly x: number; readonly y: number};
};

export type Dot = {readonly x: number; readonly y: number; /** Pixels per millimetre here */ readonly k: number; readonly depth: number};

export type View = {
  readonly camera: Camera;
  readonly eye: Vec3;
  readonly forward: Vec3;
  readonly right: Vec3;
  readonly down: Vec3;
  readonly project: (p: Vec3) => Dot;
  /** Direction from a point to the camera */
  readonly toEye: (p: Vec3) => Vec3;
  /** Direction of the sight line through a screen column, level with the horizon */
  readonly ray: (screenX: number) => Vec3;
  readonly horizon: number;
};

const NEAR = 60;

export const viewFrom = (camera: Camera): View => {
  const az = camera.azimuth * DEG;
  const el = camera.elevation * DEG;
  const out = v3(Math.sin(az) * Math.cos(el), -Math.sin(el), Math.cos(az) * Math.cos(el));
  const eye = add3(camera.target, mul3(out, camera.distance));
  const forward = mul3(out, -1);
  const right = unit3(cross3(forward, v3(0, 1, 0)));
  const down = cross3(right, forward);
  const project = (p: Vec3): Dot => {
    const d = sub3(p, eye);
    const depth = Math.max(NEAR, dot3(d, forward));
    const k = camera.focal / depth;
    return {x: camera.centre.x + dot3(d, right) * k, y: camera.centre.y + dot3(d, down) * k, k, depth};
  };
  // Looking down by `el` lifts the horizon above the target by f * tan(el)
  const horizon = camera.centre.y - camera.focal * Math.tan(el);
  const level = unit3(v3(forward.x, 0, forward.z));
  const ray = (screenX: number) => unit3(add3(level, mul3(right, ((screenX - camera.centre.x) * Math.cos(el)) / camera.focal)));
  return {camera, eye, forward, right, down, project, toEye: (p) => unit3(sub3(eye, p)), ray, horizon};
};

/** Cuts a shape where it passes behind the lens, so nearby ground never folds over. */
export const clipNear = (view: View, pts: readonly Vec3[], near = NEAR * 2): Vec3[] => {
  const d = (p: Vec3) => dot3(sub3(p, view.eye), view.forward) - near;
  return pts.flatMap((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    const [a, b] = [d(p), d(q)];
    const cut = a * b < 0 ? [lerp3(p, q, a / (a - b))] : [];
    return a >= 0 ? [p, ...cut] : cut;
  });
};

const n = (v: number) => (Math.abs(v) > 1e6 ? Math.sign(v) * 1e6 : v).toFixed(1);
export const pathOf = (pts: readonly {readonly x: number; readonly y: number}[], closed = true) =>
  pts.length < 2 ? '' : `M${pts.map((p) => `${n(p.x)} ${n(p.y)}`).join('L')}${closed ? 'Z' : ''}`;

/** A flat shape in space, as a path on screen. */
export const face = (view: View, pts: readonly Vec3[], near?: number) => pathOf(clipNear(view, pts, near).map(view.project));

/** Share of the sideways move done by the time the zoom is `t` of the way through */
const aim = (a: number, b: number, t: number) => (Math.abs(b / a - 1) < 0.02 ? t : (ratio(a, b, t) - a) / (b - a));
const ratio = (a: number, b: number, t: number) => a * (b / a) ** t;

/** One camera position easing into another. The aim follows the zoom, so a push-in heads straight for its subject. */
export const mixCamera = (a: Camera, b: Camera, t: number): Camera => ({
  target: lerp3(a.target, b.target, aim(a.distance / a.focal, b.distance / b.focal, t)),
  azimuth: lerp(a.azimuth, b.azimuth, t),
  elevation: lerp(a.elevation, b.elevation, t),
  distance: ratio(a.distance, b.distance, t),
  focal: ratio(a.focal, b.focal, t),
  centre: {x: lerp(a.centre.x, b.centre.x, t), y: lerp(a.centre.y, b.centre.y, t)},
});

export type Keyframe = {readonly at: number; readonly camera: Camera; readonly ease?: (t: number) => number};

/** Plays a list of camera positions. `ease` shapes the move that ends at that keyframe. */
export const cameraAt = (keys: readonly Keyframe[], time: number): Camera => {
  const next = keys.findIndex((k) => k.at > time);
  if (next === 0) return keys[0]!.camera;
  if (next === -1) return keys[keys.length - 1]!.camera;
  const [a, b] = [keys[next - 1]!, keys[next]!];
  const t = (time - a.at) / (b.at - a.at);
  return mixCamera(a.camera, b.camera, (b.ease ?? ((v) => v * v * (3 - 2 * v)))(t));
};

/** A hand-held breath, a few pixels at most, so a locked shot still feels filmed. */
export const breathe = (camera: Camera, seconds: number, amount = 1): Camera => ({
  ...camera,
  azimuth: camera.azimuth + 0.35 * amount * Math.sin(seconds * 0.9),
  elevation: camera.elevation + 0.18 * amount * Math.sin(seconds * 1.27 + 1),
  centre: {x: camera.centre.x + 3 * amount * Math.sin(seconds * 0.73), y: camera.centre.y + 3 * amount * Math.sin(seconds * 1.1 + 2)},
});

export const CENTRE = {x: video.width / 2, y: 1180} as const;

/**
 * The same camera, as seen by something that is tilted or raised: a bike on a
 * slope, or leaning a touch from side to side. `pitch` is nose-down and `lean`
 * is towards the rider's right, both in degrees, about the point on the ground
 * below the origin.
 */
export const settleOn = (view: View, {pitch = 0, lean = 0, rise = 0, ground = 0}: {pitch?: number; lean?: number; /** Millimetres, negative is up */ rise?: number; ground?: number}): View => {
  if (pitch === 0 && lean === 0 && rise === 0) return view;
  const [cp, sp, cl, sl] = [Math.cos(pitch * DEG), Math.sin(pitch * DEG), Math.cos(lean * DEG), Math.sin(lean * DEG)];
  const turn = (p: Vec3): Vec3 => {
    const a = v3(p.x, p.y * cl + p.z * sl, -p.y * sl + p.z * cl);
    return v3(a.x * cp - a.y * sp, a.x * sp + a.y * cp, a.z);
  };
  const back = (p: Vec3): Vec3 => {
    const a = v3(p.x * cp + p.y * sp, -p.x * sp + p.y * cp, p.z);
    return v3(a.x, a.y * cl - a.z * sl, a.y * sl + a.z * cl);
  };
  const place = (p: Vec3) => add3(turn(v3(p.x, p.y - ground, p.z)), v3(0, ground + rise, 0));
  return {
    ...view,
    eye: add3(back(sub3(view.eye, v3(0, ground + rise, 0))), v3(0, ground, 0)),
    forward: back(view.forward),
    right: back(view.right),
    down: back(view.down),
    project: (p) => view.project(place(p)),
    toEye: (p) => back(view.toEye(place(p))),
  };
};
