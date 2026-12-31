# EverydayTri Motion

A video studio for EverydayTri that runs entirely in the cloud. Videos are written in code (Remotion, React, TypeScript), rendered by GitHub Actions, and downloaded as finished MP4s from an iPhone.

- **Render and download from your iPhone:** [docs/IPHONE.md](docs/IPHONE.md)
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
| Hook, headline, effort scale, subtitles, end card | `src/components` | Text and closing scene |
| Wordmark, divider, backdrop, chips, pills, cards, colours, type | `src/brand` | The EverydayTri design system |
| Workout video template | `src/videos/workout` | A 35-second workout video for bike, run or swim, built from one JSON file |
| Audio bed, music ducking, word timings | `src/audio` | Sound, kept in sync by one manifest file |
| 3D course profile | `src/three` | The only Three.js scene. About 4× slower to render, so use it sparingly |

## Videos

| Name | What it is |
| --- | --- |
| `FirstBikeWorkout` | 35 seconds: a beginner's 30-minute bike session, from warm-up to a summary worth saving |
| `CadenceDemo` | The original 15-second demo, kept as it was with its old look |

Words and numbers are in `content/<Video>.json`, which can be edited in the GitHub website without touching code.

## On a computer (optional)

```sh
npm ci
npm run studio                                   # live preview
npm run render -- FirstBikeWorkout --quality draft
npm run check                                    # types, lint, tests
```

## Licences

Remotion is free for individuals and companies of up to three people; larger companies need a [Remotion licence](https://www.remotion.dev/docs/license). The Sora and Archivo typefaces are under the SIL Open Font License.
