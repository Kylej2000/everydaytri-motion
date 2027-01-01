import {fontFamily} from '../brand/fonts';
import {color} from '../brand/tokens';
import {facing, normal, type Loft} from './loft';
import {dot3, type View} from './space';

/** Width of each letter of the wordmark in Sora ExtraBold, in thousandths of its size */
const WORD = 'EveryDayTri';
const ADVANCE = [592, 609, 628, 424, 577, 778, 600, 577, 626, 424, 342];

/** The wordmark printed on cloth, letter by letter, so it follows the curve of the body. */
export const PrintedWord: React.FC<{
  readonly view: View;
  readonly loft: Loft;
  /** Where the word sits along the solid, and a point further up, both 0 to 1 */
  readonly at: number;
  readonly up: number;
  /** The angle the middle of the word faces: 0 is front, 180 is back */
  readonly mid: number;
  readonly size: number;
  /** Millimetres of cloth for each degree round the body. Leave out to measure the cloth itself. */
  readonly girth?: number;
}> = ({view, loft, at, up, mid, size, girth}) => {
  const total = ADVANCE.reduce((a, b) => a + b, 0);
  const section = loft[Math.round((loft.length - 1) * at)]!;
  const upper = loft[Math.round((loft.length - 1) * up)]!;
  /** The angle `along` millimetres round from the middle of the word */
  const angleAt = (along: number) => {
    if (girth) return mid - along / girth;
    const step = along > 0 ? -1 : 1;
    let [deg, done, last] = [mid, 0, facing(section, mid)];
    while (done < Math.abs(along) && Math.abs(deg - mid) < 120) {
      const next = facing(section, deg + step);
      const d = Math.hypot(next.x - last.x, next.y - last.y, next.z - last.z);
      if (done + d >= Math.abs(along)) return deg + (step * (Math.abs(along) - done)) / d;
      [deg, done, last] = [deg + step, done + d, next];
    }
    return deg;
  };
  let run = -total / 2;
  return (
    <g fill={color.chalk} style={{fontFamily, fontWeight: 800}} fontSize={size}>
      {[...WORD].map((ch, i) => {
        const middle = ((run + ADVANCE[i]! / 2) / 1000) * size;
        run += ADVANCE[i]!;
        const deg = angleAt(middle);
        const here = facing(section, deg);
        if (dot3(normal(section, deg), view.toEye(here)) < 0.08) return null;
        const ahead = facing(section, deg - 2);
        const o = view.project(here);
        const a = view.project(ahead);
        const span = Math.hypot(ahead.x - here.x, ahead.y - here.y, ahead.z - here.z);
        const over = facing(upper, deg);
        const u = view.project(over);
        const rise = Math.hypot(over.x - here.x, over.y - here.y, over.z - here.z);
        const m = [(a.x - o.x) / span, (a.y - o.y) / span, (o.x - u.x) / rise, (o.y - u.y) / rise, o.x, o.y].map((v) => v.toFixed(4)).join(' ');
        return (
          <text key={i} transform={`matrix(${m})`} textAnchor="middle" y={size * 0.1}>
            {ch}
          </text>
        );
      })}
    </g>
  );
};
