import {AbsoluteFill} from 'remotion';
import {text} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {At, Head} from '../Frame';
import type {Format} from '../format';
import type {SlideOf} from '../schema';

type Art = SlideOf<'questions'>['items'][number]['art'];
const DASH = {fill: 'none', stroke: color.mist, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round', strokeDasharray: '2 11'} as const;
const Ask: React.FC<{readonly x: number; readonly y: number; readonly size: number}> = ({x, y, size}) => (
  <text x={x} y={y + size * 0.36} textAnchor="middle" fill={color.coral} style={{...text.data, fontSize: size}}>
    ?
  </text>
);

/** Small drawings in dotted line: a plan nobody has filled in yet. Each is 280 x 220. */
const ART: Record<Art, React.ReactNode> = {
  // Three ways to go
  signpost: (
    <>
      <path d="M140 14V210M104 210H176" stroke={color.slate} strokeWidth={7} strokeLinecap="round" />
      {[
        {d: 'M62 30H206L232 52L206 74H62Z', y: 52, x: 140, word: 'Swim', ink: color.teal},
        {d: 'M218 84H70L44 106L70 128H218Z', y: 106, x: 142, word: 'Bike', ink: color.coral},
        {d: 'M76 138H196L222 160L196 182H76Z', y: 160, x: 142, word: 'Run', ink: color.chalk},
      ].map((b) => (
        <g key={b.word}>
          <path d={b.d} fill={color.ink} stroke={b.ink} strokeWidth={4} strokeLinejoin="round" />
          <text x={b.x} y={b.y + 9} textAnchor="middle" fill={color.chalk} style={{...text.label, fontSize: 24, letterSpacing: '0.1em'}}>
            {b.word}
          </text>
        </g>
      ))}
    </>
  ),
  // A week with nothing in it
  week: (
    <>
      <rect x={10} y={18} width={260} height={188} rx={18} fill={color.ink} stroke={color.slate} strokeWidth={4} />
      <path d="M10 62H270" stroke={color.slate} strokeWidth={4} />
      <path d="M76 6V30M204 6V30" stroke={color.slate} strokeWidth={7} strokeLinecap="round" />
      {Array.from({length: 8}, (_, i) => (
        <rect key={i} x={28 + (i % 4) * 58} y={78 + Math.floor(i / 4) * 60} width={48} height={48} rx={9} {...DASH} strokeWidth={3.5} />
      ))}
      <Ask x={110} y={102} size={40} />
      <Ask x={226} y={162} size={40} />
    </>
  ),
  // How long is long enough?
  bars: (
    <>
      <path d="M8 206H272" stroke={color.slate} strokeWidth={7} strokeLinecap="round" />
      {[62, 118, 84, 158].map((h, i) => (
        <rect key={i} x={20 + i * 64} y={194 - h} width={48} height={h} rx={9} {...DASH} />
      ))}
      <Ask x={44} y={98} size={44} />
      <Ask x={172} y={74} size={44} />
    </>
  ),
};

const Drawing: React.FC<{readonly art: Art; readonly width: number}> = ({art, width}) => (
  <svg viewBox="0 0 280 220" width={width} height={(width * 220) / 280} style={{display: 'block'}}>
    {ART[art]}
  </svg>
);

const CARDS = {edge: 52, gap: 20} as const;

/** Side by side in the short shape, one above the other in the tall one. */
export const Questions: React.FC<{readonly slide: SlideOf<'questions'>; readonly f: Format}> = ({slide, f}) => {
  const lines = (f.tall && slide.linesTall) || slide.lines;
  const width = f.right - f.left;
  return (
    <AbsoluteFill>
      <At x={f.left} y={f.head} width={width}>
        <Head lines={lines} size={f.tall ? 112 : 110} width={width} />
      </At>
      {f.tall ? (
        <At x={f.left} y={836} width={f.rail - f.left}>
          {slide.items.map((q, i) => (
            <div key={q.text} style={{display: 'flex', alignItems: 'center', gap: 54, height: 196, borderTop: i ? `3px solid ${color.line}` : undefined}}>
              <Drawing art={q.art} width={202} />
              <span style={{...text.body, fontWeight: 700, fontSize: 56, lineHeight: 1.05, color: color.chalk}}>{q.text}</span>
            </div>
          ))}
        </At>
      ) : (
        <div style={{position: 'absolute', left: CARDS.edge, right: CARDS.edge, top: 664, height: f.bottom - 664, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: CARDS.gap}}>
          {slide.items.map((q) => (
            <div key={q.text} style={{boxSizing: 'border-box', borderRadius: 36, border: `3px solid ${color.line}`, backgroundColor: 'rgba(22,30,37,0.55)', padding: '50px 26px 40px 32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
              <Drawing art={q.art} width={256} />
              <div style={{...text.body, fontWeight: 700, fontSize: 47, lineHeight: 1.1, color: color.chalk}}>
                {/* The last two words stay together: "How much / to train." */}
                {q.text.split(' ').slice(0, -2).join(' ')}
                <br />
                {q.text.split(' ').slice(-2).join(' ')}
              </div>
            </div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};
