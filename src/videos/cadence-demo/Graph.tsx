import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Backdrop} from './original/brand/Backdrop';
import {BrandBug} from './original/brand/Logo';
import {color, safe} from './original/brand/tokens';
import {LineChart, type Point} from './original/charts/LineChart';
import {Copy, Headline} from './original/components/Type';
import {pedalPushKg} from '../../data/physics';
import {drive, progress} from '../../motion/ease';
import {Footnote} from './Compare';
import type {CadenceDemoProps} from './schema';

export const GraphScene: React.FC<CadenceDemoProps> = ({watts, crankMm, slowRpm, fastRpm, graphTitle, takeaway}) => {
  const frame = useCurrentFrame();
  const kg = (rpm: number) => pedalPushKg(watts, rpm, crankMm);
  const points: Point[] = Array.from({length: 61}, (_, i) => [50 + i, kg(50 + i)]);
  const top = Math.ceil(kg(50) / 5) * 5;
  const drawn = progress(frame, 8, 34, drive);
  const glide = progress(frame, 44, 26, drive);
  const rpm = interpolate(glide, [0, 1], [slowRpm, fastRpm]);
  const label = (v: number) => `${Math.round(kg(v))} kg`;
  return (
    <AbsoluteFill>
      <Backdrop liftY="50%" />
      <BrandBug />
      <div style={{position: 'absolute', top: safe.top + 14, left: safe.left}}>
        <Headline lines={graphTitle} size={104} delay={4} />
      </div>
      <div style={{position: 'absolute', top: 520, left: safe.left}}>
        <LineChart
          width={900}
          height={760}
          x={[50, 110]}
          y={[0, top]}
          xTicks={[50, 60, 70, 80, 90, 100, 110]}
          yTicks={Array.from({length: top / 5 + 1}, (_, i) => i * 5)}
          xTitle="Pedal turns a minute"
          yTitle="Average push on the pedals, kg"
          progress={drawn}
          series={[{id: 'push', points, stroke: color.teal, area: true}]}
          markers={[
            {x: slowRpm, y: kg(slowRpm), label: label(slowRpm), fill: color.mist, show: progress(frame, 24, 12), anchor: 'start'},
            {x: fastRpm, y: kg(fastRpm), label: label(fastRpm), fill: color.tealLight, show: progress(frame, 66, 12), anchor: 'start'},
          ]}
        >
          {({px, py}) =>
            glide > 0 && glide < 1 ? <circle cx={px(rpm)} cy={py(kg(rpm))} r={15} fill={color.chalk} stroke={color.deep} strokeWidth={5} /> : null
          }
        </LineChart>
      </div>
      <div style={{position: 'absolute', top: 1318, left: safe.left, right: safe.right}}>
        <Copy delay={42} size={54} tone="chalk">
          {takeaway}
        </Copy>
      </div>
      <Footnote>
        Calculated for {watts} watts, {crankMm} mm cranks
      </Footnote>
    </AbsoluteFill>
  );
};
