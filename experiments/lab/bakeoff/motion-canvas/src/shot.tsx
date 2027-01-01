// Bake-off shot in Motion Canvas: 420 easy minutes become the heart-rate line, and the line moves with training.
import {Circle, Line, Node, Txt, makeScene2D} from '@motion-canvas/2d';
import {all, createRef, createSignal, easeInOutCubic, linear, range, useRandom} from '@motion-canvas/core';

const [TEAL, CORAL, CHALK, LINE, MIST] = ['#4CB5BA', '#F0663B', '#F2F5F8', '#4F5960', '#BAC3C9'];
const [LEFT, BASE, W, H, N] = [-400, 460, 760, 700, 420];
const curve = (u: number, shift: number) => BASE - H * (0.22 + 0.62 * u - 0.17 * shift + 0.06 * u * u);

export default makeScene2D(function* (view) {
  const random = useRandom(4);
  const [enter, morph, level, shift] = [createSignal(0), createSignal(0), createSignal(0), createSignal(0)];
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const order = range(N).sort(() => random.nextFloat() - 0.5);
  const off = range(N).map(() => random.gauss(0, 16));
  const title = createRef<Txt>();
  view.fill('#161E25');
  view.add(<Txt ref={title} text="Every dot is one easy minute." fontFamily="Sora Lab Light" fontSize={56} fill={CHALK} y={-640} opacity={enter} />);
  view.add(
    <Node>
      <Line points={[[LEFT, BASE], [LEFT + W, BASE]]} stroke={LINE} lineWidth={3} end={morph} />
      <Line points={[[LEFT, BASE], [LEFT, BASE - H]]} stroke={LINE} lineWidth={3} end={morph} />
      <Txt text="Pace" fontFamily="Sora Lab Light" fontSize={40} fill={MIST} x={LEFT + W - 50} y={BASE + 50} opacity={morph} />
      <Txt text="Heart rate" fontFamily="Sora Lab Light" fontSize={40} fill={MIST} x={LEFT + 100} y={BASE - H - 40} opacity={morph} />
      <Line points={[[LEFT, curve(0.5, 0)], [LEFT + W, curve(0.5, 0)]]} stroke={CORAL} lineWidth={4} lineDash={[14, 12]} end={level} />
    </Node>,
  );
  for (let i = 0; i < N; i++) {
    const k = order[i]!;
    const grid = {x: -390 + (i % 28) * 29, y: -400 + Math.floor(i / 28) * 29};
    const u = k / (N - 1);
    const m = () => easeInOutCubic(clamp(morph() * 1.6 - (i / N) * 0.6));
    view.add(
      <Circle
        size={14}
        fill={TEAL}
        opacity={() => clamp(enter() * 3 - (i / N) * 2)}
        x={() => grid.x + (LEFT + W * u - grid.x) * m()}
        y={() => grid.y + (curve(u, shift()) + off[i]! - grid.y) * m()}
      />,
    );
  }
  yield* enter(1, 1.4, linear);
  yield* morph(1, 1.6, linear);
  yield* level(1, 0.4);
  yield* all(shift(1, 1.6));
});
