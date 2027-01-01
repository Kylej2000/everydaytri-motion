# The Swim Series template

`SwimSeries01` is episode 01. Later episodes reuse its swimmer, pool, cameras, graphics, music and sound effects. A new episode needs new words and one new narration.

**Typical cost of a new episode: the narration only, about one credit per character (572 for the first one).**

## Make the next episode

**From your iPhone:** open this repository in Claude and describe the session. For example: *"Make Swim Series episode 02: 4 × 25 m easy, 6 × 50 m steady, 4 × 25 m relaxed."* Claude should show you the script and the credits before anything is bought.

**What Claude does:**

1. `npm run new:swim -- SwimSeries02` copies the words, registers the video and adds it to both GitHub workflows. Free.
2. Edit `content/SwimSeries02.json`: `workout`, headlines and `cues`.
3. Edit the narration in `content/SwimSeries02.audio.json`. Leave `voice` and `music` as they are.
4. `npm run stills -- SwimSeries02Sheet` shows the whole video with estimated timing, before any audio exists.
5. `npm run audio:plan -- SwimSeries02` lists what is new and what is reused. It buys nothing.
6. With the owner's approval, buy the narration once. See [AUDIO.md](AUDIO.md).
7. `npm run check`, then push. GitHub renders the 1080 × 1920 file.

### What can change without touching code

| In `content/<Video>.json` | What it does |
| --- | --- |
| `series` | The name and number in the corner and on the card. `npm run new:swim` moves it on to the next episode |
| `workout` | Sets, distances, rest and effort. Blocks, counters, totals and the card are built from it |
| Headlines, `cardNote`, `endLine` | Words on screen. Long lines shrink to fit. Words after `*` are coral |
| `cues` | The spoken words that start each moment. Each phrase must be in the narration, in this order |

### Limits

- Three parts (warm-up, main set, cool-down), up to 40 lengths, every swim ending at a wall.
- Narration of up to about 34 seconds, because the shared music lasts 38 seconds.
- The pool is drawn 25 m long. A 50 m session would need `POOL.length` changed.
- The render stops with a plain message if the headline distance is not the workout distance.

## Shared swimming components

None of these costs credits.

| Part | File | What it does |
| --- | --- | --- |
| `crawl(phase)` | `src/space/swimmerPose.ts` | One full freestyle stroke, as solved joints: catch, pull, high-elbow recovery, body roll and flutter kick |
| `breathing(phase)`, `bodyRoll(phase)` | same | The head turn to breathe, once every stroke, and the roll it comes from |
| `restPlan`, `mixPlan` | same | Standing at the wall with a hand on the edge, and the move from swimming to standing |
| `<Swimmer3D view pose phase load>` | `src/space/Swimmer3D.tsx` | The swimmer from any angle. `load` from 0 to 1 lights the muscles |
| `<SwimInPool view at pose stroke>` | `src/environments/SwimInPool.tsx` | Swimmer, pool and water together. It works out from the camera whether to draw above or below the surface |
| `SWIM_CAMERAS` | `src/environments/swimCameras.ts` | Underwater side, three-quarter, behind, poolside, overhead, wide, face and pull |
| `<PoolBasin>`, `<PoolHall>`, `<LaneRopes>`, `<SurfaceAbove>`, `<SurfaceBelow>`, `<Caustics>`, `<LightShafts>` | `src/environments/Pool.tsx` | The parts of the pool |
| `<Bubbles>`, `<Wake>`, `<Splash>` | `src/environments/Water.tsx` | Moving water, timed from the stroke |
| `<HandPath>`, `<BreathArc>` | `src/diagrams/SwimTechnique.tsx` | Technique lines that stay on the body as the camera moves |
| `<SwimBlocks>` | `src/charts/SwimBlocks.tsx` | One block for every length |
| `<LengthCounter>`, `<PoolLength>` | `src/components/Swim.tsx` | Counter, and one length from wall to wall |
| `<SeriesSignature>` | `src/components/Series.tsx` | Wordmark and episode tag, shared by every series |
| `<SwimCard>` | `src/components/SeriesCard.tsx` | The numbered card to screenshot, shared by every series |
| `<SurfaceWipe>` | `src/components/SurfaceWipe.tsx` | The dive and surface transition |

Open `SwimViews` in the Library to see every camera, and `SwimTurntable` for the swimmer alone.

## Teaching rules

- Breathing is shown once every stroke, and the swimmer breathes out whenever the face is in the water. Never show or suggest breath-holding, hypoxic sets or pushing through breathlessness.
- Say that extra rest is fine.
- The counter shows a whole set passing in a few seconds. It is a summary, not a swimming speed.
- The stroke is simplified for teaching, not measured from a person.
