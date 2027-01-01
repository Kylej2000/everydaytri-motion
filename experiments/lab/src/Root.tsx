import {AbsoluteFill, Composition, Img} from 'remotion';
import {fontFamily} from '../../../src/brand/fonts';
import {color} from '../../../src/brand/tokens';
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
type Images = {readonly images: readonly {readonly frame: number; readonly src: string}[]};
/** A finished film as one image: fifteen of its frames, in order */
const Overview: React.FC<Images> = ({images}) => (
  <AbsoluteFill style={{backgroundColor: color.ink}}>
    {images.map(({frame, src}, i) => (
      <div key={frame} style={{position: 'absolute', left: 16 + (i % 5) * 376, top: 16 + Math.floor(i / 5) * 700}}>
        <Img src={src} style={{width: 360, height: 640, display: 'block'}} />
        <div style={{fontFamily, fontSize: 24, lineHeight: '40px', color: color.mist}}>{(frame / 30).toFixed(1)} s</div>
      </div>
    ))}
  </AbsoluteFill>
);

export const Root: React.FC = () => (
  <>
    {FILMS.map(({id, film: Film, frames}) => (
      <Composition key={id} id={id} component={Film} durationInFrames={frames} {...vertical} />
    ))}
    <Composition id="LabSheet" component={Overview} defaultProps={{images: []} as Images} durationInFrames={1} fps={30} width={1896} height={2116} />
    <Composition id="LabABench" component={Bench} durationInFrames={1} {...vertical} />
    <Composition id="BakeoffShot" component={Shot} durationInFrames={SHOT_FRAMES} {...vertical} />
  </>
);
