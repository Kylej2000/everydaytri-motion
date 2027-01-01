# The Run Series template

`RunSeries01` is episode 01. Later episodes reuse its runner, places, cameras, graphics, music and sound effects. A new episode needs new words and one new narration.

**Typical cost of a new episode: the narration only, about one credit per character (585 for the first one).**

## Make the next episode

**From your iPhone:** open this repository in Claude and describe the session. For example: *"Make Run Series episode 02: 5 minutes brisk walk, 6 rounds of 2 minutes easy run and 1 minute walk, 5 minutes easy walk."* Claude should show you the script and the credits before anything is bought.

**What Claude does:**

1. `npm run new:run -- RunSeries02` copies the words, registers the video and adds it to both GitHub workflows. Free.
2. Edit `content/RunSeries02.json`: `workout`, headlines and `cues`.
3. Edit the narration in `content/RunSeries02.audio.json`. Leave `voice` and `music` as they are.
4. `npm run stills -- RunSeries02Sheet` shows the whole video with estimated timing, before any audio exists.
5. `npm run audio:plan -- RunSeries02` lists what is new and what is reused. It buys nothing.
6. With the owner's approval, buy the narration once. See [AUDIO.md](AUDIO.md).
7. `npm run check`, then push. GitHub renders the 1080 × 1920 file.

### What can change without touching code

| In `content/<Video>.json` | What it does |
| --- | --- |
| `series` | The name and number in the corner and on the card. `npm run new:run` moves it on to the next episode |
| `workout` | Minutes, rounds and how each part is done. Graphs, counters, totals, the card and the athlete's movement are built from it |
| Headlines, notes, `cardNote`, `endLine` | Words on screen. Long lines shrink to fit. Words after `*` are coral |
| `cues` | The spoken words that start each moment. Each phrase must be in the narration, in this order |

Each part of `workout` has an `effort` that ends in `walk`, `jog` or `run`. It chooses the movement: `brisk walk`, any other `walk`, `easy run`, `steady run` or `fast run`. Runs are coral and walks are teal everywhere.

### Limits

- A warm-up, 1 to 8 rounds of two parts, and a cool-down. More than six rounds make narrow blocks on a phone.
- Narration of up to about 34 seconds, because the shared music lasts 38 seconds.
- The render stops with a plain message if the headline minutes are not the workout minutes, or if the closing line promises the wrong episode.

## Shared running components

None of these costs credits.

| Part | File | What it does |
| --- | --- | --- |
| `GAITS` | `src/motion/gait.ts` | Five separate cycles: `relaxedWalk`, `briskWalk`, `easyJog`, `steadyRun`, `fastRun` |
| `journey(plan, from, to)` | same | Moves through a list of gaits, such as running then walking, and says how far the ground has moved and when each foot lands |
| `runnerPose(gait, phase, glance)` | `src/space/runnerPose.ts` | Solved joints. `glance` raises the left wrist to look at the watch |
| `<Runner3D view pose load screen>` | `src/space/Runner3D.tsx` | The runner from any angle. `load` lights the muscles and `screen` is what the watch shows |
| `<RunOutdoors view metres surface pose>` | `src/environments/RunOutdoors.tsx` | Runner, shadow and place together |
| `<RunningPath>` | `src/environments/RunningPath.tsx` | A country lane (`road`) or an earth path (`trail`), with `trees` from 0 to 1, a fence, verge and meadow |
| `<RunIndoors camera metres>` | `src/environments/Treadmill.tsx` | The same runner on a treadmill in the training room |
| `RUN_CAMERAS`, `watchCamera` | `src/environments/runCameras.ts` | Side, three-quarter, rear, wide, shoes, upper body, and the watch through the runner's eyes |
| `<FootContacts>`, `<TallPosture>` | `src/diagrams/RunTechnique.tsx` | Rings where feet land, and a line for tall posture |
| `<RoundBlocks>` | `src/charts/RoundBlocks.tsx` | The rounds of a main set, as wide as they are long |
| `<WorkoutGraph>` | `src/charts/WorkoutGraph.tsx` | The whole session as a timeline |
| `<RoundCounter>` | `src/components/Run.tsx` | "Round 2 of 5" and what to do now |
| `<EffortBar>`, pace and heart rate displays | `src/components/Effort.tsx`, `Metrics.tsx` | Effort from 1 to 10, and live numbers for later episodes |
| `<RunCard>` | `src/components/SeriesCard.tsx` | The numbered card to screenshot, shared by every series |
| `footsteps(line, trips)` | `src/videos/run/sound.ts` | One quiet sound for each foot that lands |

Open `RunViews` in the Library to see every camera on both surfaces and the treadmill, and `RunTurntable` for the runner and every gait.

## Movement rules

- Walking is its own gait, never a slow run: one foot is always down and the body rises over the standing leg. Running has a moment with both feet in the air.
- The ground is moved by the planted foot, so feet cannot slide. Always take `metres` from `journey`, never from a speed.
- Footsteps are placed from the same landings as the picture.

`tests/run.test.ts` checks all of this for every gait.

## Teaching rules

- Walking is part of the plan, never a failure. Say that shorter runs and longer walks are fine.
- Give effort, not pace, speed or distance. The watch shows time only.
- Never ask anyone to push through pain or breathlessness.
- The counter shows a whole main set passing in a few seconds. It is a summary, not real time.
- The gaits are simplified for teaching, not measured from a person.
