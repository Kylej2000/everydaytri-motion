# EverydayTri Motion

A video studio for EverydayTri that runs entirely in the cloud. Videos are written in code (Remotion, React, TypeScript), rendered by GitHub Actions, and downloaded as finished MP4s from an iPhone.

- **Render and download from your iPhone:** [docs/IPHONE.md](docs/IPHONE.md)
- **Make another video from the approved template:** [docs/TEMPLATE.md](docs/TEMPLATE.md)
- **Make the next swim or run episode:** [docs/SWIM.md](docs/SWIM.md), [docs/RUN.md](docs/RUN.md)
- **Make the next Lab film:** [docs/LAB.md](docs/LAB.md)
- **Make the next film:** [docs/STORY.md](docs/STORY.md)
- **Make an Instagram and TikTok carousel:** [docs/CAROUSEL.md](docs/CAROUSEL.md)
- **Brand rules:** [docs/BRAND.md](docs/BRAND.md)
- **Narration and music:** [docs/AUDIO.md](docs/AUDIO.md)
- **Notes for Claude when making a new video:** [CLAUDE.md](CLAUDE.md)

Output is 1080 × 1920, 30 fps, H.264 with AAC audio, for Instagram Reels, TikTok and Facebook. Every render is checked against that spec and fails if it does not match.

## What is in the library

| Part | Where | What it does |
| --- | --- | --- |
| Cyclist, Runner, Swimmer | `src/athletes` | Looping athletes. Movement is solved from joints, so any cadence works |
| Airflow | `src/athletes/Airflow.tsx` | Wind-tunnel lines, drawn on Canvas |
| Heart rate, power, pace, cadence | `src/components/Metrics.tsx` | Live displays that beat and turn at the real rate |
| Line chart, time in zones | `src/charts` | Performance graphs and training zones |
| Pedal clock, callouts | `src/diagrams` | Teaching diagrams |
| Workout graph | `src/charts/WorkoutGraph.tsx` | Any session as bars: width is time, height is effort |
| Rider and bike in real space | `src/space` | A true 3D figure drawn as SVG: any angle, any distance, no Three.js cost. `<CyclistInSpace>` takes a camera |
| Camera moves and close-ups | `src/space/space.ts` | Camera positions over time: `cameraAt`, `mixCamera`, `breathe`, `settleOn` |
| Places | `src/environments` | `OpenRoad` (hills, mountains, moving road), `EffortRoad` (the workout as a landscape) and `TurboRoom` (indoor trainer) |
| Branded transition | `src/components/DividerWipe.tsx` | The three divider bars draw the next scene across |
| Hook, headline, effort scale, summary card, subtitles, end card | `src/components` | Text and closing scene |
| Wordmark, divider, backdrop, chips, pills, cards, colours, type | `src/brand` | The EverydayTri design system |
| Workout video template | `src/videos/workout` | A 35-second workout video for bike, run or swim, built from one JSON file |
| Runner in real space | `src/space/Runner3D.tsx`, `src/motion/gait.ts` | Five walking and running cycles that change smoothly and never slide. See [docs/RUN.md](docs/RUN.md) |
| Narrated ride template | `src/videos/ride` | A documentary-style bike workout. Every cut is timed from the recorded voice |
| Narration cues, music, ducking, effects | `src/audio` | `cues.ts` finds spoken words, `mix.ts` holds every level, `SoundEffects` plays the shared library |
| Mastering | `scripts/audio` | Evens out the voice, measures loudness and builds the sound library. Free |
| 3D course profile | `src/three` | The only Three.js scene. About 4× slower to render, so use it sparingly |

## Videos

| Name | What it is |
| --- | --- |
| `MeetJessicaV2` | 38 seconds: the first episode of Jessica's story, with the real website and Ryan's narration |
| `MeetJessica` | Its first version, 45 seconds, kept for comparison |
| `SignedUpNowWhat` | 40 seconds: the first promotional film, Signed up for a triathlon. Now what?, with the real website and Ryan's narration |
| `WhatIfYouDid` | 45 seconds: the New Year film, What If You Actually Did It?, with Ryan's narration and its own score |
| `LabEpisode01` | 50 seconds: EverydayTri Lab 01, why running slower can help you run faster, with Ryan's narration |
| `RunSeries01` | 37 seconds: Run Series episode 01, a 25-minute first run-walk with Ryan's narration |
| `SwimSeries01` | 38 seconds: Swim Series episode 01, a 400 m first pool session with Ryan's narration |
| `FirstBikeWorkoutV2` | 33 seconds: Bike Series episode 01, a 30-minute first ride with Ryan's narration |
| `FirstBikeWorkout` | 35 seconds: the first version of the same session, kept for comparison |
| `CadenceDemo` | The original 15-second demo, kept as it was with its old look |

Words and numbers are in `content/<Video>.json`, which can be edited in the GitHub website without touching code.

## On a computer (optional)

```sh
npm ci
npm run studio                                   # live preview
npm run render -- FirstBikeWorkoutV2 --quality draft
npm run check                                    # types, lint, tests
```

## Licences

Remotion is free for individuals and companies of up to three people; larger companies need a [Remotion licence](https://www.remotion.dev/docs/license). The Sora and Archivo typefaces are under the SIL Open Font License.
