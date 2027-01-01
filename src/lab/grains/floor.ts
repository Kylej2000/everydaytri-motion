import {color} from '../../brand/tokens';
import {mod} from '../../motion/vec';
import type {Lens} from '../stage/lens';
import {cloud, put, rgb, scatter, type Cloud} from './cloud';

const [TEAL, MIST, CORAL] = [rgb(color.teal), rgb(color.mist), rgb(color.coral)];

/** A dark floor of loose grains that gives a figure somewhere to be. It is lit round `at` and slides back by `travel` metres. */
export const makeFloor = (n: number, reach = 7) => {
  const [a, b, luck] = [scatter('fa', n), scatter('fb', n), scatter('fl', n)];
  return (lens: Lens, {travel = 0, opacity = 1, glow = 2.6, at = [0, 0]}: {readonly travel?: number; readonly opacity?: number; readonly glow?: number; readonly at?: readonly [number, number]} = {}): Cloud => {
    const c = cloud(n);
    if (opacity <= 0) return c;
    for (let i = 0; i < n; i++) {
      const l = luck[i]!;
      const x = mod(a[i]! * reach * 2 - travel, reach * 2) - reach;
      const z = (b[i]! * 2 - 1) * reach;
      const [px, py, depth, k] = lens.see(x + at[0], 0.03 * Math.sin(x * 2.1 + z * 1.7) * l, z + at[1]);
      if (depth < 0.4) continue;
      const away = Math.hypot(x, z);
      const lit = Math.exp(-((away / glow) ** 2));
      put(c, i, px, py, Math.min(9, k * 0.007 * (0.5 + l)), opacity * (0.14 + 0.8 * lit) * (0.4 + 0.6 * l) * Math.max(0, 1 - away / reach), i % 9 === 0 ? CORAL : i % 3 ? TEAL : MIST, Math.max(0, (lens.distance / depth - 1.5) * 4));
    }
    return c;
  };
};
