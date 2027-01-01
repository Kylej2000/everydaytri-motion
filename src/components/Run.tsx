import {text} from '../brand/fonts';
import {color, type} from '../brand/tokens';
import {doing, moveColor, roundAt} from '../data/run';
import type {Workout} from '../data/workout';

/** Which round this is and what to do now: "Round 2 of 5" and "Walking". */
export const RoundCounter: React.FC<{readonly workout: Workout; readonly minute: number; readonly width: number}> = ({workout, minute, width}) => {
  const {round, part} = roundAt(workout, minute);
  const now = workout[part].effort;
  const word = doing(now.split(' ').pop()!);
  return (
    <div style={{...text.data, letterSpacing: '-0.02em', fontSize: type.body, lineHeight: 1, width, display: 'flex', justifyContent: 'space-between', color: color.chalk, whiteSpace: 'nowrap'}}>
      <span>
        Round <span style={{color: color.coral}}>{round}</span> of {workout.rounds}
      </span>
      <span style={{color: moveColor(now)}}>{word[0]!.toUpperCase() + word.slice(1)}</span>
    </div>
  );
};
