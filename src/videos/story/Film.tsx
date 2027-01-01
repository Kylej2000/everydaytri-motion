import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {color} from '../../brand/tokens';
import {ease} from '../../story/form/v';
import {Picture} from '../../story/stage/Picture';
import type {Shot} from '../../story/stage/stage';
import * as home from '../../story/shots/home';
import * as outside from '../../story/shots/outside';
import type {ShotName, StoryTimeline} from './timeline';

const make: Record<Exclude<ShotName, 'headland'>, (seconds: number) => Shot> = {
  windowAtDawn: home.windowAtDawn, shoesByDoor: home.shoesByDoor, gogglesOnTable: home.gogglesOnTable, bikeInGarage: home.bikeInGarage, onTheStairs: home.onTheStairs, tyingLaces: home.tyingLaces, gogglesOn: home.gogglesOn, helmetOn: home.helmetOn, doorOpens: home.doorOpens,
  firstSteps: outside.firstSteps, oneLength: outside.oneLength, openRoad: outside.openRoad, atTheWall: outside.atTheWall, catchingBreath: outside.catchingBreath, walkingBreak: outside.walkingBreak, anotherDay: outside.anotherDay, lastStretch: outside.lastStretch, overTheLine: outside.overTheLine,
};

/** Nineteen pictures, cut and dissolved to the voice */
export const Film: React.FC<{readonly line: StoryTimeline}> = ({line}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  // Seconds count from the start of the film inside every Picture, so nothing drifts at a cut
  return (
    <AbsoluteFill style={{backgroundColor: color.ink}}>
      {line.shots.map(({name, from, to, melt}) => {
        const [a, b] = [Math.max(0, Math.round(from * fps)), Math.round(to * fps)];
        return (
          <Sequence key={name} name={name} from={a} durationInFrames={b - a}>
            <Picture
              name={name}
              make={() => (name === 'headland' ? outside.headland(line.cue.ask - from, line.dusk - from) : make[name](to - from))}
              from={0}
              opacity={melt ? ease(t, a / fps, a / fps + melt) : 1}
            />
          </Sequence>
        );
      })}
      <AbsoluteFill style={{backgroundColor: color.ink, opacity: Math.max(1 - ease(t, -0.35, 0.5), ease(t, line.seconds - 1.1, line.seconds - 0.05))}} />
    </AbsoluteFill>
  );
};
