import {Matrix4, Vector3} from 'three';
import type {Place} from '../stage/lens';
import {RUNNER, type RunnerPose} from '../../space/runnerPose';
import {add3, cross3, mul3, type Vec3} from '../../space/space';

const metres = (v: Vec3): Place => [v.x / 1000, (RUNNER.ground - v.y) / 1000, v.z / 1000];
const upwards = (v: Vec3) => new Vector3(v.x, -v.y, v.z);

/**
 * Where the heart sits in a runner: behind the breastbone, a little to the
 * athlete's left, turning and rising with the chest. Gives the place in metres
 * and the matrix that puts a 3D heart there.
 */
export const chestOf = (pose: RunnerPose, stand: Place = [0, 0, 0], size = 1.12) => {
  const frame = pose.frame(0.72);
  const left = mul3(frame.right, -1);
  const up = cross3(left, frame.belly);
  const axis = up.y < 0 ? up : mul3(up, -1);
  const seat = metres(add3(add3(add3(pose.hips, mul3(pose.axis, 352)), mul3(frame.belly, 16)), mul3(left, 6)));
  const at: Place = [seat[0] + stand[0], seat[1] + stand[1], seat[2] + stand[2]];
  const matrix = new Matrix4().makeBasis(upwards(left), upwards(axis), upwards(frame.belly)).scale(new Vector3(size, size, size)).setPosition(...at);
  return {at, matrix};
};

/** The mouth, in metres, and the way the face points */
export const mouthOf = (pose: RunnerPose, stand: Place = [0, 0, 0]): Place => {
  const m = metres(add3(add3(pose.head.ear, mul3(pose.head.face, 100)), mul3(pose.head.crown, -58)));
  return [m[0] + stand[0], m[1] + stand[1], m[2] + stand[2]];
};
