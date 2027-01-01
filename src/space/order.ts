import type {BikePiece} from './Bike3D';
import type {RiderPiece} from './Rider3D';
import {dot3, sub3, v3, type View} from './space';

export type Piece = BikePiece | RiderPiece;

/**
 * What to paint first, for any camera position. The bike is a flat plane that
 * divides the scene: whatever is on the camera's side of it can only be in front
 * of it, and whatever is on the other side can only be behind.
 */
export const paintOrder = (view: View): Piece[] => {
  const toward = sub3(view.eye, v3(60, -400, 0));
  const len = Math.hypot(toward.x, toward.z) || 1;
  const ahead = toward.x / len;
  const right = toward.z >= 0;
  const [near, far] = right ? (['R', 'L'] as const) : (['L', 'R'] as const);
  const depth = (x: number) => dot3(sub3(v3(x, -200, 0), view.eye), view.forward);
  const plane: Piece[] = (['rear', 'frame', 'front'] as const)
    .map((piece) => ({piece, at: depth({rear: -398, frame: 60, front: 600}[piece])}))
    .sort((a, b) => b.at - a.at)
    .flatMap(({piece}): Piece[] => {
      if (piece === 'frame') return right ? ['frame', 'saddle', 'drivetrain'] : ['drivetrain', 'frame', 'saddle'];
      if (piece === 'front') return ahead > -0.1 ? ['front', 'fork'] : ['fork', 'front'];
      return [piece];
    });
  const farLeg: Piece[] = [`crank${far}`, `leg${far}`];
  const nearLeg: Piece[] = [`crank${near}`, `leg${near}`];
  const farArm: Piece[] = [`arm${far}`, `hand${far}`];
  const nearArm: Piece[] = [`arm${near}`, `hand${near}`];
  // From behind: hands and head are farthest, the back is nearest
  if (ahead < -0.3) return ['bar', ...farArm, 'head', 'neck', ...farLeg, ...plane, ...nearLeg, 'torso', ...nearArm];
  // Side-on: the far arm is hidden by the body
  if (ahead < 0.62) return [...farArm, ...farLeg, ...plane, 'neck', 'torso', 'head', ...nearLeg, 'bar', ...nearArm];
  // From in front: knees pass in front of the body, and the bar in front of both
  return [`arm${far}`, 'neck', 'torso', 'head', ...farLeg, ...plane, ...nearLeg, `arm${near}`, 'bar', `hand${far}`, `hand${near}`];
};
