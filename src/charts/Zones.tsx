import {useCurrentFrame} from 'remotion';
import {text} from '../brand/fonts';
import {color, type, zoneRamp} from '../brand/tokens';
import {progress} from '../motion/ease';

/** Plain-English names, because most viewers are new to the sport. */
export const ZONE_NAMES = ['Easy', 'Steady', 'Brisk', 'Hard', 'All out'] as const;

/** Share of time spent in each training zone. `active` highlights one and quiets the rest. */
export const TimeInZones: React.FC<{readonly shares: readonly number[]; readonly width: number; readonly delay?: number; readonly active?: number}> = ({shares, width, delay = 0, active}) => {
  const frame = useCurrentFrame();
  const max = Math.max(...shares);
  const track = width - 330;
  return (
    <div>
      {shares.map((share, i) => {
        const p = progress(frame, delay + i * 3, 24);
        return (
          <div key={ZONE_NAMES[i]} style={{display: 'flex', alignItems: 'center', height: 68, opacity: active === undefined || active === i + 1 ? 1 : 0.45}}>
            <div style={{...text.body, fontSize: type.label, color: color.mist, width: 210}}>
              {i + 1} {ZONE_NAMES[i]}
            </div>
            <div style={{height: 24, width: Math.max(2, (share / max) * track * p), backgroundColor: zoneRamp[i], borderRadius: '0 4px 4px 0'}} />
            <div style={{...text.data, fontSize: type.body, color: color.chalk, marginLeft: 16, opacity: p}}>{Math.round(share * 100)}%</div>
          </div>
        );
      })}
    </div>
  );
};
