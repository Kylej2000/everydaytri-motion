import {Composition, Folder, type CalculateMetadataFunction} from 'remotion';
import {loadAudio, type AudioManifest} from './audio/manifest';
import './brand/fonts';
import {ContactSheet, sheetSize} from './components/ContactSheet';
import cadenceDemo from '../content/CadenceDemo.json';
import {CadenceDemo} from './videos/cadence-demo/CadenceDemo';
import {cadenceDemoSchema, type CadenceDemoProps} from './videos/cadence-demo/schema';
import {DURATION} from './videos/cadence-demo/timeline';
import {Loops} from './videos/library/Loops';
import {CourseSheet, DataSheet, DiagramSheet} from './videos/library/Sheets';

type WithAudio = CadenceDemoProps & {manifest?: AudioManifest | null};

const withAudio: CalculateMetadataFunction<WithAudio> = async ({props}) => ({
  props: {...cadenceDemoSchema.parse(props), manifest: await loadAudio('CadenceDemo')},
});

const SHEET = Array.from({length: 15}, (_, i) => Math.min(DURATION - 1, i * 31 + 8));

export const Root: React.FC = () => (
  <>
    <Folder name="Videos">
      <Composition
        id="CadenceDemo"
        component={CadenceDemo}
        durationInFrames={DURATION}
        fps={30}
        width={1080}
        height={1920}
        schema={cadenceDemoSchema}
        defaultProps={cadenceDemo}
        calculateMetadata={withAudio}
      />
      {/* Render frame 0 as a still: one image of the whole video. Needs the full duration so frames can be frozen. */}
      <Composition
        id="CadenceDemoSheet"
        component={(props: CadenceDemoProps) => (
          <ContactSheet frames={SHEET}>
            <CadenceDemo {...props} audio={false} />
          </ContactSheet>
        )}
        durationInFrames={DURATION}
        fps={30}
        {...sheetSize(SHEET.length)}
        schema={cadenceDemoSchema}
        defaultProps={cadenceDemo}
      />
    </Folder>
    <Folder name="Library">
      <Composition id="Loops" component={Loops} width={1080} height={1920} fps={30} durationInFrames={300} />
      <Composition id="Data" component={DataSheet} width={1080} height={1920} fps={30} durationInFrames={240} />
      <Composition id="Diagram" component={DiagramSheet} width={1080} height={1920} fps={30} durationInFrames={180} />
      <Composition id="Course3D" component={CourseSheet} width={1080} height={1920} fps={30} durationInFrames={150} />
    </Folder>
  </>
);
