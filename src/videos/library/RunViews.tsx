import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {color} from '../../brand/tokens';
import {FootContacts, TallPosture} from '../../diagrams/RunTechnique';
import {RunOutdoors} from '../../environments/RunOutdoors';
import {RunIndoors} from '../../environments/Treadmill';
import {Shade} from '../../environments/Shade';
import {RUN_CAMERAS, watchCamera} from '../../environments/runCameras';
import {journey, runShare} from '../../motion/gait';
import {runnerPose} from '../../space/runnerPose';
import {breathe, viewFrom} from '../../space/space';

const SECONDS = 2;
const LIST = [...Object.values(RUN_CAMERAS), 'watch' as const];
/** Runs, walks, and runs again, so every camera is seen near a change of gait */
const TRIP = journey([{at: 0, gait: 'easyJog'}, {at: 4, gait: 'briskWalk'}, {at: 8, gait: 'easyJog'}, {at: 12, gait: 'relaxedWalk'}], 0, LIST.length * SECONDS * 2 + 4);

/** Every running camera in turn, two seconds each, on the lane and then on the path, and last the treadmill. */
export const RunViews: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const shot = Math.floor(t / SECONDS);
  const gait = TRIP.gait(t);
  const trail = shot >= LIST.length;
  const camera = LIST[shot % LIST.length]!;
  const pose = runnerPose(gait, TRIP.phase(t), camera === 'watch' ? 1 : 0);
  const view = viewFrom(camera === 'watch' ? watchCamera(pose) : breathe(camera, t));
  if (shot >= LIST.length * 2) return <RunIndoors camera={breathe({...RUN_CAMERAS.threeQuarter, azimuth: 34 - 8 * (t % SECONDS)}, t)} pose={pose} metres={TRIP.travel(t) / 1000} load={0.3 + 0.4 * runShare(gait)} />;
  return (
    <AbsoluteFill>
      <RunOutdoors
        view={view}
        metres={TRIP.travel(t) / 1000 + 200}
        surface={trail ? 'trail' : 'road'}
        trees={trail ? 1 : 0.1}
        fence={!trail}
        pose={pose}
        load={0.3 + 0.4 * runShare(gait)}
        screen={{label: 'RUN', value: '0:42', share: 0.3, ink: color.coral}}
        shade={<Shade strength={0.8} />}
        under={camera === RUN_CAMERAS.feet ? <FootContacts view={view} trip={TRIP} seconds={t} track={gait.track} /> : null}
        over={camera === RUN_CAMERAS.side ? <TallPosture view={view} pose={pose} /> : null}
      />
    </AbsoluteFill>
  );
};
export const RUN_VIEWS_FRAMES = (LIST.length * 2 + 1) * SECONDS * 30;
