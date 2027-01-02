import {JessicaSheet} from './jessica/CharacterSheet';
import {JessicaPlaces} from './jessica/PlacesSheet';
import {JessicaFace} from './jessica/JessicaViews';
import {PROMO_SHEET_FRAMES, PromoSheet, PromoVideo, promoMetadata} from './videos/promo/PromoVideo';
import {PROMOS} from './videos/promo/promos';
import {EPISODE_SHEET_FRAMES, JessicaSheetOf, JessicaVideo, episodeMetadata} from './videos/jessica/JessicaVideo';
import {EPISODES} from './videos/jessica/episodes';
import {episodeSchema} from './videos/jessica/schema';
import {promoSchema} from './videos/promo/schema';
import {PromoAthletes, PromoDesk, PromoFigures} from './promo/PromoViews';
import whatIfYouDid from '../content/WhatIfYouDid.json';
import {STORY_SHEET_FRAMES, WhatIfYouDid, WhatIfYouDidSheet, whatIfYouDidMetadata} from './videos/story/WhatIfYouDid';
import {whatIfYouDidSchema} from './videos/story/schema';
import labEpisode01 from '../content/LabEpisode01.json';
import {LAB_SHEET_FRAMES, LabEpisode01, LabSheet, labEpisode01Metadata} from './videos/lab/LabEpisode01';
import {labEpisode01Schema} from './videos/lab/schema';
import {LabViews} from './lab/LabViews';
import {ShotTest} from './story/shots/ShotTest';
import {StoryGear, StoryViews} from './story/StoryViews';
import {Fragment} from 'react';
import {Composition, Folder} from 'remotion';
import {z} from 'zod';
import './brand/fonts';
import {ContactSheet, sheetSize} from './components/ContactSheet';
import cadenceDemo from '../content/CadenceDemo.json';
import firstBikeWorkout from '../content/FirstBikeWorkout.json';
import {CadenceDemo} from './videos/cadence-demo/CadenceDemo';
import {cadenceDemoSchema, type CadenceDemoProps} from './videos/cadence-demo/schema';
import {DURATION} from './videos/cadence-demo/timeline';
import {Loops} from './videos/library/Loops';
import {CourseSheet, DataSheet, DiagramSheet} from './videos/library/Sheets';
import {RunTurntable} from './videos/library/RunTurntable';
import {RUN_VIEWS_FRAMES, RunViews} from './videos/library/RunViews';
import {SwimViews} from './videos/library/SwimViews';
import {SwimTurntable} from './videos/library/SwimTurntable';
import {Turntable} from './videos/library/Turntable';
import {withAudio} from './videos/register';
import {RideSheet, RideVideo, SHEET_FRAMES, rideMetadata} from './videos/ride/RideVideo';
import {RIDES} from './videos/ride/rides';
import {rideSchema} from './videos/ride/schema';
import {SHEET_FRAMES as RUN_SHEET_FRAMES, RunSheet, RunVideo, runMetadata} from './videos/run/RunVideo';
import {RUNS} from './videos/run/runs';
import {runSchema} from './videos/run/schema';
import {SHEET_FRAMES as SWIM_SHEET_FRAMES, SwimSheet, SwimVideo, swimMetadata} from './videos/swim/SwimVideo';
import {swimSchema} from './videos/swim/schema';
import {SWIMS} from './videos/swim/swims';
import {WorkoutVideo} from './videos/workout/WorkoutVideo';
import {workoutVideoSchema, type WorkoutVideoProps} from './videos/workout/schema';
import {DURATION as WORKOUT_DURATION} from './videos/workout/timeline';

const SHEET = Array.from({length: 15}, (_, i) => Math.min(DURATION - 1, i * 31 + 8));
const WORKOUT_SHEET = [30, 110, 150, 200, 262, 292, 330, 385, 455, 560, 640, 730, 768, 880, 1010];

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
        calculateMetadata={withAudio('CadenceDemo', cadenceDemoSchema)}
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
      <Composition
        id="FirstBikeWorkout"
        component={WorkoutVideo}
        durationInFrames={WORKOUT_DURATION}
        fps={30}
        width={1080}
        height={1920}
        schema={workoutVideoSchema}
        defaultProps={workoutVideoSchema.parse(firstBikeWorkout)}
        calculateMetadata={withAudio('FirstBikeWorkout', workoutVideoSchema)}
      />
      <Composition
        id="FirstBikeWorkoutSheet"
        component={(props: WorkoutVideoProps) => (
          <ContactSheet frames={WORKOUT_SHEET}>
            <WorkoutVideo {...props} audio={false} />
          </ContactSheet>
        )}
        durationInFrames={WORKOUT_DURATION}
        fps={30}
        {...sheetSize(WORKOUT_SHEET.length)}
        schema={workoutVideoSchema}
        defaultProps={workoutVideoSchema.parse(firstBikeWorkout)}
      />
      {/* Length is set from the narration, so the numbers here are only a starting point */}
      {Object.entries(RIDES).map(([id, content]) => (
        <Fragment key={id}>
          <Composition
            id={id}
            component={RideVideo}
            durationInFrames={990}
            fps={30}
            width={1080}
            height={1920}
            schema={rideSchema}
            defaultProps={content}
            calculateMetadata={rideMetadata(id)}
          />
          <Composition
            id={`${id}Sheet`}
            component={RideSheet}
            durationInFrames={990}
            fps={30}
            {...sheetSize(SHEET_FRAMES)}
            schema={rideSchema}
            defaultProps={content}
            calculateMetadata={rideMetadata(id)}
          />
        </Fragment>
      ))}
      {Object.entries(SWIMS).map(([id, content]) => (
        <Fragment key={id}>
          <Composition
            id={id}
            component={SwimVideo}
            durationInFrames={1120}
            fps={30}
            width={1080}
            height={1920}
            schema={swimSchema}
            defaultProps={content}
            calculateMetadata={swimMetadata(id)}
          />
          <Composition
            id={`${id}Sheet`}
            component={SwimSheet}
            durationInFrames={1120}
            fps={30}
            {...sheetSize(SWIM_SHEET_FRAMES)}
            schema={swimSchema}
            defaultProps={content}
            calculateMetadata={swimMetadata(id)}
          />
        </Fragment>
      ))}
      {Object.entries(RUNS).map(([id, content]) => (
        <Fragment key={id}>
          <Composition
            id={id}
            component={RunVideo}
            durationInFrames={1120}
            fps={30}
            width={1080}
            height={1920}
            schema={runSchema}
            defaultProps={content}
            calculateMetadata={runMetadata(id)}
          />
          <Composition
            id={`${id}Sheet`}
            component={RunSheet}
            durationInFrames={1120}
            fps={30}
            {...sheetSize(RUN_SHEET_FRAMES)}
            schema={runSchema}
            defaultProps={content}
            calculateMetadata={runMetadata(id)}
          />
        </Fragment>
      ))}
      {Object.entries(PROMOS).map(([id, content]) => (
        <Fragment key={id}>
          <Composition
            id={id}
            component={PromoVideo}
            durationInFrames={1200}
            fps={30}
            width={1080}
            height={1920}
            schema={promoSchema.extend({id: z.string()})}
            defaultProps={{...content, id}}
            calculateMetadata={promoMetadata(id)}
          />
          <Composition
            id={`${id}Sheet`}
            component={PromoSheet}
            durationInFrames={1200}
            fps={30}
            {...sheetSize(PROMO_SHEET_FRAMES)}
            schema={promoSchema.extend({id: z.string()})}
            defaultProps={{...content, id}}
            calculateMetadata={promoMetadata(id)}
          />
        </Fragment>
      ))}
      {Object.entries(EPISODES).map(([id, content]) => (
        <Fragment key={id}>
          <Composition
            id={id}
            component={JessicaVideo}
            durationInFrames={1200}
            fps={30}
            width={1080}
            height={1920}
            schema={episodeSchema.extend({id: z.string()})}
            defaultProps={{...content, id}}
            calculateMetadata={episodeMetadata(id)}
          />
          <Composition
            id={`${id}Sheet`}
            component={JessicaSheetOf}
            durationInFrames={1200}
            fps={30}
            {...sheetSize(EPISODE_SHEET_FRAMES)}
            schema={episodeSchema.extend({id: z.string()})}
            defaultProps={{...content, id}}
            calculateMetadata={episodeMetadata(id)}
          />
        </Fragment>
      ))}
      <Composition
        id="WhatIfYouDid"
        component={WhatIfYouDid}
        durationInFrames={1584}
        fps={30}
        width={1080}
        height={1920}
        schema={whatIfYouDidSchema}
        defaultProps={whatIfYouDidSchema.parse(whatIfYouDid)}
        calculateMetadata={whatIfYouDidMetadata}
      />
      <Composition
        id="WhatIfYouDidSheet"
        component={WhatIfYouDidSheet}
        durationInFrames={1584}
        fps={30}
        {...sheetSize(STORY_SHEET_FRAMES)}
        schema={whatIfYouDidSchema}
        defaultProps={whatIfYouDidSchema.parse(whatIfYouDid)}
        calculateMetadata={whatIfYouDidMetadata}
      />
      <Composition
        id="LabEpisode01"
        component={LabEpisode01}
        durationInFrames={1480}
        fps={30}
        width={1080}
        height={1920}
        schema={labEpisode01Schema}
        defaultProps={labEpisode01Schema.parse(labEpisode01)}
        calculateMetadata={labEpisode01Metadata}
      />
      <Composition
        id="LabEpisode01Sheet"
        component={LabSheet}
        durationInFrames={1480}
        fps={30}
        {...sheetSize(LAB_SHEET_FRAMES)}
        schema={labEpisode01Schema}
        defaultProps={labEpisode01Schema.parse(labEpisode01)}
        calculateMetadata={labEpisode01Metadata}
      />
    </Folder>
    <Folder name="Library">
      <Composition id="Loops" component={Loops} width={1080} height={1920} fps={30} durationInFrames={300} />
      <Composition id="Turntable" component={Turntable} width={1080} height={1920} fps={30} durationInFrames={1} />
      <Composition id="SwimTurntable" component={SwimTurntable} width={1080} height={1920} fps={30} durationInFrames={1} />
      <Composition id="SwimViews" component={SwimViews} width={1080} height={1920} fps={30} durationInFrames={480} />
      <Composition id="RunTurntable" component={RunTurntable} width={1080} height={1920} fps={30} durationInFrames={1} />
      <Composition id="RunViews" component={RunViews} width={1080} height={1920} fps={30} durationInFrames={RUN_VIEWS_FRAMES} />
      <Composition id="Data" component={DataSheet} width={1080} height={1920} fps={30} durationInFrames={240} />
      <Composition id="Diagram" component={DiagramSheet} width={1080} height={1920} fps={30} durationInFrames={180} />
      <Composition id="LabViews" component={LabViews} width={1080} height={1920} fps={30} durationInFrames={180} />
      <Composition id="StoryViews" component={StoryViews} width={1080} height={1920} fps={30} durationInFrames={180} />
      <Composition id="StoryGear" component={StoryGear} width={1080} height={1920} fps={30} durationInFrames={180} />
      <Composition id="ShotTest" component={ShotTest} width={1080} height={1920} fps={30} durationInFrames={3300} />
      <Composition id="JessicaCharacter" component={JessicaSheet} width={2160} height={4550} fps={30} durationInFrames={120} />
      <Composition id="JessicaTurns" component={JessicaSheet} defaultProps={{only: "turns" as const}} width={2160} height={1300} fps={30} durationInFrames={120} />
      <Composition id="JessicaFaces" component={JessicaSheet} defaultProps={{only: "faces" as const}} width={2160} height={1460} fps={30} durationInFrames={120} />
      <Composition id="JessicaClothes" component={JessicaSheet} defaultProps={{only: "clothes" as const}} width={2160} height={1050} fps={30} durationInFrames={120} />
      <Composition id="JessicaDoing" component={JessicaSheet} defaultProps={{only: "doing" as const}} width={2160} height={1850} fps={30} durationInFrames={120} />
      <Composition id="JessicaPlaces" component={JessicaPlaces} width={2160} height={2880} fps={30} durationInFrames={120} />
      <Composition id="JessicaRooms" component={JessicaPlaces} defaultProps={{only: ['kitchen', 'livingRoom', 'homeOffice', 'bedroom', 'garage', 'hallway'] as const}} width={3240} height={960} fps={30} durationInFrames={120} />
      <Composition id="JessicaOutside" component={JessicaPlaces} defaultProps={{only: ['frontDoor', 'poolside', 'countryRoad', 'parkPath', 'workplace', 'eventMorning'] as const}} width={3240} height={960} fps={30} durationInFrames={120} />
      <Composition id="JessicaFace" component={JessicaFace} width={2160} height={1080} fps={30} durationInFrames={180} />
      <Composition id="PromoFigures" component={PromoFigures} width={1080} height={1920} fps={30} durationInFrames={180} />
      <Composition id="PromoDesk" component={PromoDesk} width={1080} height={1920} fps={30} durationInFrames={180} />
      <Composition id="PromoAthletes" component={PromoAthletes} width={1080} height={1920} fps={30} durationInFrames={180} />
      <Composition id="Course3D" component={CourseSheet} width={1080} height={1920} fps={30} durationInFrames={150} />
    </Folder>
  </>
);
