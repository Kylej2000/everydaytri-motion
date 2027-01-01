import {video} from '../../brand/tokens';
import {clamp, lerp} from '../../motion/vec';

/**
 * One camera for every kind of Lab picture. Grains are projected with it on a
 * canvas and Three.js scenes are aimed with it, so a heart drawn in 3D sits
 * exactly inside a chest drawn in grains. Metres (or any unit), y is up.
 */
export type Place = readonly [number, number, number];
export type Shot = {
  readonly target: Place;
  /** Degrees round the target: 0 looks from the athlete's right, 90 from in front */
  readonly orbit: number;
  /** Degrees above the target */
  readonly height: number;
  readonly distance: number;
  /** Vertical field of view in degrees */
  readonly fov: number;
  /** Pixels the picture is raised, to leave room for words below */
  readonly lift: number;
  /** Pixels the picture is moved to the right */
  readonly shift?: number;
};

export type Lens = Shot & {
  readonly eye: Place;
  /** Returns [x, y] in pixels, the depth, and pixels for each unit at that depth */
  readonly see: (x: number, y: number, z: number) => readonly [number, number, number, number];
};

export const lensFrom = (shot: Shot): Lens => {
  const [az, el] = [(shot.orbit * Math.PI) / 180, (shot.height * Math.PI) / 180];
  // From the target towards the camera, then the camera's right and up
  const [ox, oy, oz] = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  const [rx, rz] = [Math.cos(az), -Math.sin(az)];
  const [ux, uy, uz] = [oy * rz, oz * rx - ox * rz, -oy * rx];
  const [tx, ty, tz] = shot.target;
  const eye: Place = [tx + ox * shot.distance, ty + oy * shot.distance, tz + oz * shot.distance];
  const focal = video.height / 2 / Math.tan((shot.fov * Math.PI) / 360);
  return {
    ...shot,
    eye,
    see: (x, y, z) => {
      const [dx, dy, dz] = [x - eye[0], y - eye[1], z - eye[2]];
      const depth = -(dx * ox + dy * oy + dz * oz);
      const k = focal / Math.max(depth, 1e-3);
      const right = dx * rx + dz * rz;
      const up = dx * ux + dy * uy + dz * uz;
      return [video.width / 2 + right * k + (shot.shift ?? 0), video.height / 2 - up * k - shot.lift, depth, k];
    },
  };
};

/** A shot part of the way to another. Distance changes by proportion, which is how a zoom feels even. */
export const between = (a: Shot, b: Shot, t: number): Shot => {
  const k = clamp(t, 0, 1);
  return {
    target: [0, 1, 2].map((i) => lerp(a.target[i]!, b.target[i]!, k)) as unknown as Place,
    orbit: lerp(a.orbit, b.orbit, k),
    height: lerp(a.height, b.height, k),
    distance: Math.exp(lerp(Math.log(a.distance), Math.log(b.distance), k)),
    fov: lerp(a.fov, b.fov, k),
    lift: lerp(a.lift, b.lift, k),
    shift: lerp(a.shift ?? 0, b.shift ?? 0, k),
  };
};

/** Pixels of softness at a depth, when the lens is focused on another */
export const softness = (depth: number, focus: number, aperture: number) => Math.max(0, Math.abs(focus / Math.max(depth, 0.05) - 1) * aperture - 0.8);
