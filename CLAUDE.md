# EverydayTri Motion

Vertical videos (1080 × 1920, 30 fps) for a beginner triathlon brand. The owner works only from an iPhone: they read results in GitHub Actions and edit JSON in the GitHub website. Never ask them to run a command.

## Commands

- `npm run check`: types, lint, tests. Run before every push.
- `npm run stills -- <Video> --frames 0,60,120 --scale 0.5`: look at frames. Do this before a full render.
- `npm run stills -- <Video>Sheet`: the whole video as one image.
- `npm run render -- <Video> --quality draft|final`: renders to `out/` and checks the spec. `draft` is a 540 × 960 preview; only `final` (1080 × 1920) is for posting.
- `npm run audio:master -- <Video>`: rebuilds a video's sound from the recordings in `audio/originals`. Free.
- If Remotion cannot download its browser, set `REMOTION_BROWSER` to an installed Chrome headless shell.

## Making a new video

For another bike workout with narration, follow `docs/TEMPLATE.md`. `npm run new:ride -- <Name>` copies and registers everything; then edit the two content files. Keep the `music` setting as it is, so the existing recording is reused and only the narration is bought. Scene lengths come from the voice through `cues`, so never set them by hand. For another Swim Series episode, follow `docs/SWIM.md`: `npm run new:swim -- SwimSeries02`, then edit its two content files. For another Run Series episode, follow `docs/RUN.md`: `npm run new:run -- RunSeries02`. For a session without narration, reuse `src/videos/workout` with `WorkoutVideo`.

1. For anything else, copy the pattern in `src/videos/workout`: `schema.ts` (what the owner can edit), `timeline.ts` (scene frames), scenes. Build with the parts in `src/brand`, `src/components` and `src/charts`.
2. Put words and numbers in `content/<Video>.json`. IDs are PascalCase, and the file name matches the composition ID.
3. Register `<Video>` and `<Video>Sheet` in `src/Root.tsx`.
4. Add the ID to `options` in `render.yml` and `audio.yml` (a test checks this), and set it as the fallback in `VIDEO` in `render.yml`, so pushes preview the new video.
5. Add `content/<Video>.audio.json` for narration.

## Rules

- Follow `docs/BRAND.md`, which comes from the owner's reference video. Colours, sizes and safe areas come from `src/brand/tokens.ts`. Never invent a logo, colour or typeface.
- `src/videos/cadence-demo` is the first demo, frozen with the old look in `original/`. Do not change it, copy it or import from it.
- Everything on screen is a function of the current frame. No CSS animations, timers, `Math.random()` or `Date`.
- Athletes are drawn in millimetres from solved joints. Change `src/motion`, not the drawing, to change movement; `tests/motion.test.ts` guards joint ranges and foot contact.
- For angles, close-ups and camera moves use `src/space` (`<CyclistInSpace>` with a camera) in a place from `src/environments`. It is real perspective drawn as SVG, at a sixth of the cost of Three.js here. Never stretch a side view.
- Prefer SVG, then Canvas. Use Three.js only when depth explains something, and add that video to `USES_3D` in `scripts/lib.ts`.
- Compute sports numbers in `src/data/physics.ts` and test them. Do not invent athlete data.
- Sound: levels live in `src/audio/mix.ts`, shared effects in `public/audio/library`. Reuse those before buying new ones, and never delete `audio/originals`. Ryan is voice `EvfUC5EzfWjmoPWebkXG`.
- `src/videos/ride` is the owner's approved, permanent template. `tests/template.test.ts` records its look and sound: never update that snapshot unless the owner asks for a new look.
- Swim videos: the swimmer is `src/space/swimmerPose.ts` (movement) and `Swimmer3D.tsx` (drawing), the pool is `src/environments/Pool.tsx`. Never show or say breath-holding, hypoxic sets or pushing through breathlessness.
- Run videos: movement is `src/motion/gait.ts` (five gaits, and `journey`, which moves the ground with the planted foot) and `src/space/runnerPose.ts`, drawing is `Runner3D.tsx`, places are `RunOutdoors.tsx` and `Treadmill.tsx`. Never show walking as failure, a target pace, or pushing through pain.
- Lab films (weekly science, Tuesday): follow `docs/LAB.md`. Parts are in `src/lab`, episodes in `src/videos/lab`, research in `docs/lab`. Every claim needs a source. Never give a pace, heart rate or zone, or say easy training beats hard. Never use the illustrated athletes here, or Lab grains in the workout series. `experiments/lab` holds the three prototypes, kept for comparison.
- Films (motivational, `WhatIfYouDid`): follow `docs/STORY.md`. Parts are in `src/story`, the film in `src/videos/story`. People are ordinary and faceless, the logo comes only at the end, the music goes through `Score`, never `AudioBed`. Never use workout athletes or Lab grains here. Ask, never push or promise.
- Jessica's story (`MeetJessicaV2`; `MeetJessica` is its first version, kept as it is) is how EverydayTri promotes itself from now on: follow `docs/JESSICA.md`. She, her clothes, poses, places and shots are in `src/jessica`; episodes are content files listed in `src/videos/jessica/episodes.ts`. Keep her face, hair and build as they are in `src/jessica/jessica.ts`, and set `lively` so she acts. She is fictional: say so on screen, and never let her review or recommend EverydayTri. Not every episode is an advert. Check every claim on everydaytri.com.
- Carousels (still posts, 1080 × 1350 and 1080 × 1920): follow `docs/CAROUSEL.md`. Words are in `carousels/<Name>.json`, parts in `src/carousel`, and `npm run carousel -- <Name>` makes the PNGs. They have their own entry point and workflow: never add them to `src/Root.tsx`.
- Wireframe promotional film (`SignedUpNowWhat`): kept as it is. The owner has moved on from wireframe people, so do not make new ones unless asked. For its product pictures and claims, follow `docs/PROMO.md`. Parts are in `src/promo`, films are content files listed in `src/videos/promo/promos.ts`. Product screens are photographs from `scripts/promo/capture.cjs`: never draw or edit one. Check every claim on everydaytri.com and keep the claims table up to date. Never use workout athletes, Lab grains or story people here.
- `FirstBikeWorkout` is the first version of `FirstBikeWorkoutV2`, kept for comparison. Leave it as it is.
- ElevenLabs costs money. Never run `--spend` or the audio workflow with `SPEND` unless the owner asks for it in that conversation. The key lives only in GitHub Secrets.
