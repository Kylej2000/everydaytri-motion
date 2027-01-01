import {interpolateColors} from 'remotion';
import {text} from '../brand/fonts';
import {color} from '../brand/tokens';
import {formatRpe} from '../data/workout';
import {clamp} from '../motion/vec';

const inkFor = (rpe: number) => interpolateColors(rpe, [3, 5.5], [color.teal, color.coral]);

/** RPE as a large number over a ten-step scale. `now` fills the scale to the effort at this moment. */
export const EffortScale: React.FC<{readonly range: readonly [number, number]; readonly now: number; readonly width: number}> = ({range, now, width}) => {
  const gap = 6;
  const step = (width - gap * 9) / 10;
  return (
    <div style={{width}}>
      <div style={{...text.statement, fontSize: 44, lineHeight: 1, color: inkFor(now)}}>RPE</div>
      <div style={{display: 'flex', alignItems: 'baseline', marginTop: 10, whiteSpace: 'nowrap'}}>
        <span style={{...text.data, fontSize: 108, lineHeight: 1, color: color.chalk}}>{formatRpe(range)}</span>
        <span style={{...text.data, letterSpacing: 0, fontSize: 46, color: color.mist, marginLeft: 8}}>/10</span>
      </div>
      <div style={{display: 'flex', gap, marginTop: 20}}>
        {Array.from({length: 10}, (_, i) => (
          <div key={i} style={{width: step, height: 26, borderRadius: 5, backgroundColor: color.line, overflow: 'hidden'}}>
            <div style={{width: `${clamp(now - i, 0, 1) * 100}%`, height: 26, backgroundColor: inkFor(i + 1)}} />
          </div>
        ))}
      </div>
    </div>
  );
};

/** The same scale lying down, to sit under a headline. */
export const EffortBar: React.FC<{readonly range: readonly [number, number]; readonly now: number; readonly width: number; readonly label: string}> = ({range, now, width, label}) => {
  const gap = 10;
  const step = (width - gap * 9) / 10;
  return (
    <div style={{width}}>
      <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', whiteSpace: 'nowrap', color: color.chalk}}>
        <span style={{...text.statement, fontSize: 44, lineHeight: 1}}>{label}</span>
        <span style={{...text.data, letterSpacing: '-0.02em', fontSize: 56, lineHeight: 1}}>
          {formatRpe(range)}
          <span style={{color: color.mist, fontSize: 40}}> / 10</span>
        </span>
      </div>
      <div style={{display: 'flex', gap, marginTop: 18}}>
        {Array.from({length: 10}, (_, i) => (
          <div key={i} style={{width: step, height: 22, borderRadius: 6, backgroundColor: color.line, overflow: 'hidden'}}>
            <div style={{width: `${clamp(now - i, 0, 1) * 100}%`, height: 22, backgroundColor: inkFor(i + 1)}} />
          </div>
        ))}
      </div>
    </div>
  );
};
