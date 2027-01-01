# EverydayTri Lab: research prototypes

Three takes on one topic, "Why running slower can help you run faster". This folder is an experiment. It reads the studio's brand, runner, music and checks, and changes none of them. Deleting this folder and `.github/workflows/lab.yml` removes it completely.

| Film | Idea | Built with |
| --- | --- | --- |
| `LabA-InsideTheAthlete` | One dive from the runner to the heart, the blood and the muscle, and back | Three.js, shapes sculpted in code |
| `LabB-AnimatedScience` | 840 dots, one for each easy minute: a runner, then a training log, then a chart | Canvas, D3 |
| `LabC-TriathlonLaboratory` | The same runner at two efforts, then eight weeks of training | SVG, GSAP, D3 |

## Getting the films

Every push that changes a film runs **Render lab prototypes** in GitHub Actions. The MP4s are under Artifacts on the run's page, for 14 days. The `Run workflow` button appears once this folder is on the main branch.

For a developer: `npm ci` here and in the main folder, then `npm run render -- LabB-AnimatedScience` or `npm run stills -- LabB-AnimatedScience --frames 0,60,120`.

## The Lab look

- A dark stage with one soft light. The picture fills the top, the words sit underneath.
- Sora in sentence case, light, with one heavy phrase per line. Words arrive by gaining weight.
- "EveryDayTri Lab" is the existing wordmark with "Lab" in light type. It is not a new logo.
- Anything that is a model or an example says so on screen.

## Same shot, four tools

`bakeoff/` holds one 5 second shot (a chart drawing itself) in Manim, Motion Canvas, HyperFrames and Remotion. The pictures are almost impossible to tell apart, so the choice rests on workflow. Times include different start-up and encoding work, so they are a guide only.

| Tool | Time | Verdict |
| --- | --- | --- |
| Remotion 4.0.553 | 18.8 s with bundling | Keep. Already has our runner, fonts, sound and checks |
| D3 | library | Use, for scales, curves and colour inside Remotion |
| GSAP 3.15.1 | library | Use for long camera moves, by seeking a paused timeline |
| Three.js 0.182 | library | Use for anatomy. Slow without a graphics card |
| SVG and Canvas | built in | SVG for figures and type, Canvas above a few hundred moving parts |
| HyperFrames 0.10.85 | 5.8 s | Fast and sound, but a second engine to maintain. Look again in a year |
| Manim 0.22.1 | 9.5 s | Good at equations. Python, 411 MB, and cannot use our runner |
| Motion Canvas 3.17.2 | 6.2 s | No command line render found, and no release since December 2024 |

## Science

- Mitochondria: a 2025 review pooled training studies and found muscle mitochondrial content rose by about 23% with endurance training, 27% with high intensity intervals and 27% with sprint intervals. The three did not clearly differ, and harder training did more per hour. So the films say easy running is *repeatable* and builds volume, and never that it is better. Mølmen, Almquist and Skattebo, *Sports Medicine* 2025, <https://pubmed.ncbi.nlm.nih.gov/39390310/>.
- The 23% is an average for endurance training in studies. It is not a promise, and not specific to easy running or to eight weeks. Film A draws 26 mitochondria becoming 32.
- Film B's chart is a model of a typical response, not data.
- Film C's runner is an example with a maximum heart rate of 190: easy is 70% of it and harder is 90%. The talk test is the everyday version.
- Have a qualified person check each script before an episode is published.
