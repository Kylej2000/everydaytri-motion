# The EverydayTri educational video template

The approved look, movement and sound of `FirstBikeWorkoutV2`, which is Bike Series episode 01, ready to reuse. A new bike workout needs new words and one new narration. Everything else is already made.

**Typical cost of a new video: the narration only, about one credit per character (510 for the first one).** Music and sound effects are reused for free.

## Make a new video

**From your iPhone:** open this repository in Claude and describe the workout. For example: *"Make a new video from the ride template: 10 minutes easy, 4 × 4 minutes moderate with 2 minutes easy, 6 minutes easy."* Claude should show you the script and the credits before anything is bought.

**What Claude does:**

1. `npm run new:ride -- SecondBikeWorkout` copies the words, registers the video and adds it to both GitHub workflows. Free.
2. Edit `content/SecondBikeWorkout.json`: `workout`, headlines and `cues`.
3. Edit the narration in `content/SecondBikeWorkout.audio.json`. Leave `voice` and `music` as they are.
4. `npm run stills -- SecondBikeWorkoutSheet` shows the whole video with estimated timing, before any audio exists.
5. `npm run audio:plan -- SecondBikeWorkout` lists what is new and what is reused. It buys nothing.
6. With the owner's approval, buy the narration once. See [AUDIO.md](AUDIO.md).
7. `npm run check`, then push. GitHub renders the 1080 × 1920 file.

### What can change without touching code

| In `content/<Video>.json` | What it does |
| --- | --- |
| `workout` | Minutes, rounds and effort. The road, graphs, summary and totals are built from it |
| `series` | The name and number in the corner and on the card. `npm run new:ride` moves it on to the next episode |
| `cardTitle`, `cardLevel`, `cardPlace`, `cardNote` | The words on the workout card. Its minutes, effort and total come from `workout` |
| Headlines, `promise`, `indoorNote`, `endLine` | Words on screen. Long lines shrink to fit. Words after `*` are coral |
| `cues` | The spoken words that start each moment. Each phrase must be in the narration, in this order |

### Limits

- Bike sessions with 2 to 5 rounds, a warm-up of 5 minutes or more, and a main set of 30 minutes or less. Checked with 2 × (5 + 3), 3 × (3 + 2), 4 × (4 + 2) and 5 × (2 + 1).
- Narration of up to about 33 seconds, because the shared music lasts 38 seconds.
- The render stops with a plain message if the closing line promises the wrong episode.
- The render stops with a plain message if the headline says a different number of minutes or rounds from the workout.
- For swimming, use [the Swim Series template](SWIM.md). For running, use [the Run Series template](RUN.md).

## What the template is made of

| Part | File | Reuse it for |
| --- | --- | --- |
| Story and timing | `src/videos/ride/timeline.ts` | Every cut, worked out from the recorded voice |
| Camera angles | `src/videos/ride/shots.ts` | Head-on hook, swing alongside, pedal and knee close-ups, pull back to see the rounds, rear view |
| Scenes | `src/videos/ride/Stage.tsx` | Which place, camera and effort is on at each moment |
| Words | `src/videos/ride/Words.tsx` | Headlines and figures that arrive as they are spoken |
| Sound cues | `src/videos/ride/sound.ts` | Where each effect plays, and how loud |
| List of videos | `src/videos/ride/rides.ts` | Filled in by `npm run new:ride` |

## Shared components

Use these for any other educational video. None of them costs credits.

### Cyclist: `src/space`

| Component | What it does |
| --- | --- |
| `<CyclistInSpace view crank wheel load>` | The rider and bike from any angle and distance. `load` from 0 to 1 lights the muscles |
| `viewFrom(camera)` | Turns a camera into a view: what it looks at, angle, height, distance and lens |
| `cameraAt(keyframes, seconds)` | Moves smoothly through a list of cameras |
| `mixCamera`, `breathe`, `settleOn` | Blend two cameras, add a slight hand-held drift, and sit the bike on a slope |

Azimuth 0 is side-on, 90 is head-on and −90 is from behind. Pedalling comes from `src/motion/cycling.ts`.

### Places: `src/environments`

| Component | What it does |
| --- | --- |
| `<OpenRoad view metres>` | Mountains, hills, verge and a road that moves with the wheels |
| `<EffortRoad view workout minute>` | The workout as a landscape: length is time, height is effort |
| `<TurboRoom view>` with `<TrainerBehind>` and `<TrainerBefore>` | Indoor trainer |
| `<SwimInPool view at pose stroke>` | A 25 m pool above and under the water, with the swimmer in it. See [SWIM.md](SWIM.md) |
| `<RunOutdoors view metres surface pose>` and `<RunIndoors>` | A country lane, a tree-lined path or a treadmill, with the runner on it. See [RUN.md](RUN.md) |
| `<Shade>`, `<Weave>` | Readable text over a busy picture, and the brand texture |

### Graphics: `src/components`, `src/charts`, `src/brand`

| Component | What it does |
| --- | --- |
| `<DividerWipe progress>` | The branded transition, made from the three divider bars |
| `<SurfaceWipe progress way>` | Crossing the waterline, up or down |
| `<Moment>`, `<Appear>` | Words on screen between two spoken moments |
| `<SeriesSignature until series>` | Wordmark and `BIKE SERIES / 01`, in the same place in every series |
| `<MinutesCard workout series>`, `<SwimCard workout series>` | The numbered card worth saving: one design, filled from minutes or from metres |
| `<WorkoutGraph workout>` | Any session as bars, with an optional playhead |
| `<EffortBar>`, `<Headline>`, `<Statement>` | Effort out of 10, and the two headline styles |
| `<EndCard>` | The branded ending |
| `<BrandBug>`, `<Backdrop>`, `tokens.ts` | Wordmark, background, and every colour and size |

### Sound: `src/audio`

| Part | What it does |
| --- | --- |
| `mix.ts` | Every level in one place |
| `findCue(words, phrase)` | When a phrase is spoken |
| `<AudioBed>` | Narration and music, with the music lowered under speech |
| `<SoundEffects cues>` | Plays shared effects at set moments |

| Shared effect | Use |
| --- | --- |
| `road`, `drivetrain` | 40-second background sounds |
| `underwater`, `poolside` | 40-second pool sounds, below and above the surface |
| `splash` | One hand going into the water |
| `chime`, `chime-2`, `chime-3` | Something arriving, each a step higher |
| `whoosh`, `whoosh-low`, `swish` | Camera moves and wipes |
| `sting` | The branded ending |
| `impact`, `click` | Spare, not used in the template |

## What keeps it permanent

`tests/template.test.ts` holds a record of the approved palette, sound levels, camera angles, pace and sound cues. If a later change alters any of them, the check fails before anything is pushed. Update the record only when the owner asks for a new look.
