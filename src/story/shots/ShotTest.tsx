import {AbsoluteFill, Sequence} from 'remotion';
import {Picture} from '../stage/Picture';
import * as home from './home';
import * as outside from './outside';

const LIST = [
  ['windowAtDawn', 4.3], ['shoesByDoor', 2], ['gogglesOnTable', 2], ['bikeInGarage', 3], ['onTheStairs', 3.4], ['tyingLaces', 2.2], ['gogglesOn', 1.2], ['helmetOn', 1.2], ['doorOpens', 3.9],
  ['firstSteps', 1.4], ['oneLength', 1.5], ['openRoad', 1.4], ['longGrass', 1.4], ['walkingBreak', 1.5], ['anotherDay', 1.5], ['lastStretch', 3.2], ['overTheLine', 4.2], ['atTheWall', 1.3], ['catchingBreath', 1.7],
] as const;
const make = {...home, ...outside} as unknown as Record<string, (d: number) => ReturnType<typeof home.doorOpens>>;
/** Every shot, five seconds each, for checking them on their own while a film is being made */
export const ShotTest: React.FC = () => (
  <AbsoluteFill>
    {LIST.map(([name, d], i) => (
      <Sequence key={name} from={i * 150} durationInFrames={150}>
        <Picture name={name} make={() => make[name]!(d)} from={0} />
      </Sequence>
    ))}
    <Sequence from={LIST.length * 150}><Picture name="headland" make={() => outside.headland(3, 7.5)} from={0} /></Sequence>
  </AbsoluteFill>
);
