import {color} from '../brand/tokens';
import {BIKE} from '../motion/cycling';
import {polar} from '../motion/vec';

const arc = (r: number, from: number, to: number) => {
  const a = polar(from, r);
  const b = polar(to, r);
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
};

/** `blur` is how many degrees the wheel turns per frame: spokes smear like a real camera shutter. */
const Wheel: React.FC<{readonly at: {x: number; y: number}; readonly angle: number; readonly blur: number; readonly rim: number}> = ({at, angle, blur, rim}) => {
  const r = BIKE.wheel;
  const inner = r - 26 - rim;
  const shutter = Math.min(blur * 0.5, 18);
  const samples = 5;
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <circle r={r - 13} fill="none" stroke={color.carbon} strokeWidth={26} />
      <circle r={r - 2} fill="none" stroke={color.carbonLight} strokeWidth={3} />
      <circle r={r - 26 - rim / 2} fill="none" stroke="#24313A" strokeWidth={rim} />
      <circle r={r - 27} fill="none" stroke={color.carbonLight} strokeWidth={2.5} />
      <circle r={inner} fill="none" stroke={color.carbonLight} strokeWidth={2.5} />
      <g opacity={1 / samples + 0.12}>
        {Array.from({length: samples}, (_, s) => (
          <g key={s} transform={`rotate(${angle - (shutter * s) / samples})`}>
            {Array.from({length: 9}, (_unused, i) => {
              const p = polar(i * 40, inner);
              const q = polar(i * 40 + 70, 20);
              return <line key={i} x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke={color.mist} strokeWidth={3} />;
            })}
          </g>
        ))}
      </g>
      {/* Two coral rim marks make the wheel's speed readable */}
      <g transform={`rotate(${angle})`} fill="none" stroke={color.coral} strokeWidth={10}>
        <path d={arc(r - 26 - rim / 2, 0, 38 + shutter)} />
        <path d={arc(r - 26 - rim / 2, 180, 218 + shutter)} />
      </g>
      <circle r={22} fill={color.carbonLight} />
      <circle r={9} fill={color.mist} />
    </g>
  );
};

export const BikeWheels: React.FC<{readonly angle: number; readonly blur: number}> = ({angle, blur}) => (
  <>
    <Wheel at={BIKE.rearHub} angle={angle} blur={blur} rim={88} />
    <Wheel at={BIKE.frontHub} angle={angle + 25} blur={blur} rim={62} />
  </>
);

export type Cockpit = 'aero' | 'road';

/** Frame, fork, saddle and handlebar. `aero` has triathlon extensions; `road` is the drop bar most beginners own. */
export const BikeFrame: React.FC<{readonly cockpit?: Cockpit}> = ({cockpit = 'aero'}) => (
  <g>
    {/* Fork */}
    <path d="M424 -474 L476 -468 C500 -360 560 -190 612 -78 L590 -66 C534 -160 462 -330 424 -474 Z" fill={color.frame} />
    {/* Stays */}
    <path d="M-404 -88 L-12 -26 L-8 14 L-404 -62 Z" fill={color.carbon} />
    <path d="M-408 -82 L-108 -416 L-78 -396 L-388 -66 Z" fill={color.carbon} />
    {/* Seat tube and post */}
    <path d="M-34 4 L-140 -520 L-172 -676 L-124 -684 L-76 -528 L38 -6 Z" fill={color.frame} />
    {/* Down tube */}
    <path d="M-20 20 L386 -508 L446 -452 L34 34 Z" fill={color.frame} />
    <path d="M-20 20 L386 -508 L400 -495 L0 27 Z" fill={color.frameLight} />
    {/* Top tube */}
    <path d="M-142 -528 L396 -566 L402 -520 L-126 -476 Z" fill={color.frame} />
    <path d="M-142 -528 L396 -566 L397 -556 L-139 -517 Z" fill={color.frameLight} />
    {/* Head tube */}
    <path d="M376 -582 L432 -588 L480 -462 L420 -450 Z" fill={color.frame} />
    {/* Brand divider on the down tube */}
    <g transform="translate(118 -148) rotate(-52.5)">
      <rect x={0} y={-8} width={84} height={16} rx={8} fill={color.teal} />
      <rect x={94} y={-8} width={84} height={16} rx={8} fill={color.coral} />
      <rect x={188} y={-8} width={84} height={16} rx={8} fill={color.chalk} />
    </g>
    {/* Saddle */}
    <path d="M-268 -716 C-236 -724 -180 -712 -128 -706 C-84 -702 -30 -704 4 -696 C6 -684 -10 -678 -40 -678 L-150 -676 C-210 -676 -262 -686 -268 -716 Z" fill={color.carbonLight} />
    {cockpit === 'road' ? <RoadBar /> : <AeroBar />}
  </g>
);

const AeroBar: React.FC = () => (
  <g>
    <path d="M372 -604 L436 -608 L438 -580 L378 -574 Z" fill={color.carbonLight} />
    <path d="M404 -604 L520 -596 C556 -592 566 -566 560 -540 L538 -540 C540 -560 534 -570 512 -572 L404 -580 Z" fill={color.carbonLight} />
    <path d="M330 -606 C340 -616 420 -616 436 -606 L432 -594 L336 -594 Z" fill={color.carbonLight} />
    <path d="M400 -608 L560 -618 C612 -624 640 -650 676 -690 L692 -678 C660 -632 624 -604 564 -600 L400 -592 Z" fill={color.carbonLight} />
  </g>
);

/** Stem, drop bar and brake hood. */
const RoadBar: React.FC = () => (
  <g>
    <path d="M372 -604 L436 -608 L438 -580 L378 -574 Z" fill={color.carbonLight} />
    <path d="M392 -628 L500 -640 L504 -612 L396 -598 Z" fill={color.carbonLight} />
    <path d="M498 -626 L566 -632 C628 -634 640 -574 606 -532 C584 -506 548 -494 498 -492" fill="none" stroke={color.carbonLight} strokeWidth={25} strokeLinecap="round" />
    <path d="M498 -626 L566 -632 C628 -634 640 -574 606 -532 C584 -506 548 -494 498 -492" fill="none" stroke={color.frameLight} strokeWidth={5} strokeLinecap="round" opacity={0.6} transform="translate(-3 -6)" />
    {/* Brake lever hangs from the hood */}
    <path d="M640 -652 C668 -628 666 -572 636 -520 L626 -526 C648 -572 646 -616 624 -636 Z" fill={color.frameLight} />
    <path d="M552 -644 C590 -652 616 -662 634 -690 C644 -702 660 -696 658 -680 C654 -640 632 -616 588 -612 L556 -614 Z" fill={color.carbon} />
  </g>
);

const Crank: React.FC<{readonly angle: number; readonly far?: boolean}> = ({angle, far = false}) => {
  const p = polar(angle - 90, BIKE.crank);
  return (
    <g>
      <g transform={`rotate(${angle})`}>
        <path d="M-17 6 L-12 -170 A12 12 0 0 1 12 -170 L17 6 Z" fill={far ? '#3A4851' : color.mist} />
      </g>
      <rect x={p.x - 38} y={p.y - 5} width={76} height={15} rx={6} fill={far ? '#3A4851' : color.slate} />
    </g>
  );
};

export const FarCrank: React.FC<{readonly angle: number}> = ({angle}) => <Crank angle={angle + 180} far />;

export const Drivetrain: React.FC<{readonly angle: number}> = ({angle}) => {
  const ring = 104;
  const cog = 38;
  const {x, y} = BIKE.rearHub;
  return (
    <g>
      <g fill="none" stroke={color.slate} strokeWidth={6}>
        <path d={`M${x} ${y - cog} L0 ${-ring}`} strokeDasharray="9 5" strokeDashoffset={-((angle * Math.PI) / 180) * ring} />
        <path d={`M${x + 6} ${y + 74} L0 ${ring}`} strokeDasharray="9 5" strokeDashoffset={((angle * Math.PI) / 180) * ring} />
      </g>
      <circle cx={x} cy={y} r={cog} fill={color.slate} />
      <circle cx={x} cy={y} r={cog - 14} fill={color.carbon} />
      <path d={`M${x - 8} ${y + 20} L${x + 14} ${y + 78}`} stroke={color.carbonLight} strokeWidth={14} strokeLinecap="round" />
      <circle cx={x + 10} cy={y + 78} r={15} fill={color.slate} />
      <g transform={`rotate(${angle})`}>
        <circle r={ring - 7} fill="none" stroke={color.mist} strokeWidth={14} />
        <circle r={ring} fill="none" stroke={color.mist} strokeWidth={6} strokeDasharray="7 5.96" />
        {[0, 90, 180, 270].map((a) => (
          <path key={a} d="M-14 0 L-9 -96 L9 -96 L14 0 Z" transform={`rotate(${a + 45})`} fill={color.slate} />
        ))}
        <circle r={27} fill={color.carbonLight} />
      </g>
    </g>
  );
};

export const NearCrank: React.FC<{readonly angle: number}> = ({angle}) => <Crank angle={angle} />;
