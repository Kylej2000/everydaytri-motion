import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cyclist} from '../../athletes/Cyclist';
import type {Word} from '../../audio/manifest';
import {Backdrop} from '../../brand/Backdrop';
import {BrandBug} from '../../brand/Logo';
import {text} from '../../brand/fonts';
import {color, safe, type} from '../../brand/tokens';
import {LineChart, valueAt} from '../../charts/LineChart';
import {TimeInZones} from '../../charts/Zones';
import {Cadence, HeartRate, Pace, Power} from '../../components/Metrics';
import {Subtitles} from '../../components/Subtitles';
import {Copy, Headline} from '../../components/Type';
import {HEART_ZONES, timeInZones} from '../../data/physics';
import {Callout} from '../../diagrams/Callout';
import {PedalClock} from '../../diagrams/PedalClock';
import {BIKE, crankDegrees, pedalLeg} from '../../motion/cycling';
import {drive, progress} from '../../motion/ease';
import {CourseRelief} from '../../three/CourseRelief';
import {THRESHOLD_BPM, THRESHOLD_WATTS, sampleRide} from './sample';

const Note: React.FC<{readonly children: React.ReactNode; readonly top: number}> = ({children, top}) => (
  <div style={{position: 'absolute', left: safe.left, top, ...text.body, fontSize: type.small, color: color.mist}}>{children}</div>
);

/** Live displays, a heart rate graph and time in zones, all driven by one workout. */
export const DataSheet: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const p = progress(frame, 10, durationInFrames - 50, drive);
  const minute = p * 40;
  const heart = sampleRide.map((s) => [s.minute, s.bpm] as const);
  const power = sampleRide.map((s) => [s.minute, s.watts] as const);
  return (
    <AbsoluteFill>
      <Backdrop liftY="40%" />
      <BrandBug />
      <div style={{position: 'absolute', left: safe.left, top: 230, width: 900, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '26px 60px'}}>
        <HeartRate bpm={valueAt(heart, minute)} />
        <Power watts={valueAt(power, minute)} threshold={THRESHOLD_WATTS} />
        <Cadence rpm={88} />
        <Pace secondsPerUnit={368} />
      </div>
      <div style={{position: 'absolute', left: safe.left, top: 868}}>
        <LineChart
          width={900}
          height={420}
          x={[0, 40]}
          y={[80, 180]}
          xTicks={[0, 10, 20, 30, 40]}
          yTicks={[80, 130, 180]}
          xTitle="Minutes"
          yTitle="Heart rate, bpm"
          progress={p}
          series={[{id: 'bpm', points: heart, stroke: color.copper}]}
        />
      </div>
      <div style={{position: 'absolute', left: safe.left, top: 1310}}>
        <TimeInZones width={900} delay={20} shares={timeInZones(sampleRide.map((s) => s.bpm), THRESHOLD_BPM, HEART_ZONES)} />
      </div>
      <Note top={1668}>Simulated workout, for testing the charts</Note>
    </AbsoluteFill>
  );
};

const SAMPLE_WORDS: Word[] = 'Most of the push happens on the way down. The other leg rests.'.split(' ').map((w, i) => ({text: w, start: 0.3 + i * 0.32, end: 0.56 + i * 0.32}));

/** Educational diagram with callouts, a pedal clock and word-timed subtitles. */
export const DiagramSheet: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const crank = crankDegrees(30, frame / fps);
  const leg = pedalLeg(crank);
  return (
    <AbsoluteFill>
      <Backdrop liftY="45%" />
      <BrandBug />
      <div style={{position: 'absolute', top: 244, left: safe.left}}>
        <Headline lines={['Where the', 'push happens']} size={104} />
      </div>
      <svg width={1080} height={690} viewBox="-1150 -1180 2300 1470" style={{position: 'absolute', top: 470, left: 0}}>
        <Cyclist crank={crank} />
        <Callout at={[(BIKE.hip.x + leg.knee.x) / 2 + 20, (BIKE.hip.y + leg.knee.y) / 2 - 30]} to={[620, -470]} label="Quads" show={progress(frame, 16, 20)} k={2.13} />
        <Callout at={[BIKE.hip.x - 70, BIKE.hip.y - 10]} to={[-440, -620]} label="Glutes" show={progress(frame, 24, 20)} k={2.13} />
      </svg>
      <div style={{position: 'absolute', left: safe.left - 10, top: 1170, display: 'flex', alignItems: 'center', gap: 40}}>
        <PedalClock angle={crank} size={410} reveal={progress(frame, 8, 30)} />
        <div style={{width: 380}}>
          <Copy delay={20} size={48} tone="chalk">
            One leg, one full pedal turn
          </Copy>
        </div>
      </div>
      <Subtitles words={SAMPLE_WORDS} bottom={260} />
    </AbsoluteFill>
  );
};

const COURSE = [0, 12, 30, 22, 60, 118, 164, 150, 96, 70, 104, 142, 88, 40, 26, 14, 6].map((metres, i) => ({km: i * 2.5, metres}));

export const CourseSheet: React.FC = () => (
  <AbsoluteFill>
    <Backdrop liftY="50%" />
    <BrandBug />
    <div style={{position: 'absolute', top: 244, left: safe.left}}>
      <Headline lines={['Know the hills', 'before race day']} size={104} />
    </div>
    <div style={{position: 'absolute', top: 480}}>
      <CourseRelief points={COURSE} width={1080} height={1000} />
    </div>
    <Note top={1490}>Example 40 km course, not a real race</Note>
  </AbsoluteFill>
);
