import {Composition} from 'remotion';
import '../../../src/brand/fonts';
import {ContactSheet, sheetSize} from '../../../src/components/ContactSheet';
import {Bench} from './a/Bench';
import {A_FRAMES, InsideTheAthlete} from './a/InsideTheAthlete';
import {AnimatedScience, B_FRAMES} from './b/AnimatedScience';
import {C_FRAMES, Laboratory} from './c/Laboratory';
import {SHOT_FRAMES, Shot} from './bakeoff/Shot';

const vertical = {width: 1080, height: 1920, fps: 30} as const;
const FILMS = [
  {id: 'LabA-InsideTheAthlete', film: InsideTheAthlete, frames: A_FRAMES},
  {id: 'LabB-AnimatedScience', film: AnimatedScience, frames: B_FRAMES},
  {id: 'LabC-TriathlonLaboratory', film: Laboratory, frames: C_FRAMES},
] as const;
/** Fifteen moments, for the overview image */
const moments = (frames: number) => Array.from({length: 15}, (_, i) => Math.round(((i + 0.35) / 15) * frames));

export const Root: React.FC = () => (
  <>
    {FILMS.map(({id, film: Film, frames}) => (
      <Composition key={id} id={id} component={Film} durationInFrames={frames} {...vertical} />
    ))}
    {FILMS.map(({id, film: Film, frames}) => (
      <Composition key={id} id={`${id}Sheet`} component={() => <ContactSheet frames={moments(frames)}><Film audio={false} /></ContactSheet>} durationInFrames={frames} fps={30} {...sheetSize(15)} />
    ))}
    <Composition id="LabABench" component={Bench} durationInFrames={1} {...vertical} />
    <Composition id="BakeoffShot" component={Shot} durationInFrames={SHOT_FRAMES} {...vertical} />
  </>
);
