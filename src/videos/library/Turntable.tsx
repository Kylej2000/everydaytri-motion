import {AbsoluteFill} from 'remotion';
import {Backdrop} from '../../brand/Backdrop';
import {video} from '../../brand/tokens';
import {CyclistInSpace} from '../../space/CyclistInSpace';
import {v3, viewFrom} from '../../space/space';

/** The same rider from nine angles: the quickest way to check the figure holds up. */
export const Turntable: React.FC = () => (
  <AbsoluteFill>
    <Backdrop />
    <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
      {[0, 20, 40, 60, 78, 100, -30, -55, -80, 150].map((azimuth, i) => {
        const view = viewFrom({target: v3(90, -520, 0), azimuth, elevation: 7, distance: 5200, focal: 1500, centre: {x: 180 + (i % 3) * 360, y: 250 + Math.floor(i / 3) * 480}});
        return <CyclistInSpace key={azimuth} view={view} crank={40 + i * 37} wheel={20} blur={4} load={i % 2} />;
      })}
    </svg>
  </AbsoluteFill>
);
