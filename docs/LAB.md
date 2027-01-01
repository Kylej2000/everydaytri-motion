# EverydayTri Lab

**The science, made simple.** A weekly film, every Tuesday, that answers one beginner question. The look is called Cinematic Science. `LabEpisode01` is the first. Its research is in [lab/LabEpisode01.md](lab/LabEpisode01.md).

## What makes it the Lab

| | Lab | Workout series |
| --- | --- | --- |
| Who | A figure made of light grains | Illustrated athlete |
| Where | A dark room, one teal lamp, one warm lamp behind | Roads, pools, training rooms |
| Words | Under the picture: one heavy thought, light words round it | On top, all heavy |
| Mark | EveryDayTri LAB / 01 | Series name and number |
| Ends with | LAB written in the episode's own material | Card to screenshot |

- Teal is easy, coral is hard or important, off-white is light. All from `src/brand/tokens.ts`.
- One idea a scene, two or three short lines, no dashboards.
- One continuous camera. A change of scale is a move, not a cut.
- Grains are one tool. A later film can be all anatomy, all diagram, or something new, and still be the Lab through its light, type, mark and sound.

## Make the next episode

**From your iPhone:** open this repository in Claude and say, for example: *"Make EverydayTri Lab 02: why swimming makes you breathless."* Claude should show you the script, the sources and the credits before buying the narration.

**What Claude does:**

1. Research first. Write `docs/lab/<Episode>.md` with a source for every claim, sorted into established, simplified and illustrative. List what an expert should check.
2. Script of about 110 words: a beginner's question, one idea, one thing to do. Explain any term in the same breath.
3. Copy `content/LabEpisode01.audio.json`. Keep `voice` and `music` exactly as they are, so the music is reused. `npm run audio:plan -- <Episode>` is free and lists what is new.
4. With the owner's approval, buy the narration once. See [AUDIO.md](AUDIO.md).
5. Copy `src/videos/lab` to a new folder. `timeline.ts` turns spoken words into scene times, `Film.tsx` is the picture, `sound.ts` the effects. Keep the frame, type and ending, and write a new `Film.tsx` for the new idea.
6. Register `<Episode>` and `<Episode>Sheet` in `src/Root.tsx` and both workflows. Add both to `USES_3D` only if the film uses Three.js.
7. `npm run stills -- <Episode>Sheet`, then `npm run check`, then push.

Words can be changed in `content/LabEpisode01.json` without code. `~` makes a light line and words after `*` are coral.

## The parts

Everything is in `src/lab` and free to reuse.

| Part | File | What it does |
| --- | --- | --- |
| `makeFigure(n)` | `grains/figure.ts` | A person made of grains, from any `runnerPose`. `heat` goes from teal to coral, `shed` streams grains away, `window` opens the skin, `focus` and `aperture` give depth of field |
| `travel(a, b, share)` | `grains/cloud.ts` | Turns any grain picture into any other |
| `makeStrata` | `grains/strata.ts` | Training as ground: one layer a run |
| `makeSpeech` | `grains/speech.ts` | A speech bubble that moves with the recorded voice |
| `makeLetters` | `grains/letters.ts` | Any word, written in grains |
| `makeFloor` | `grains/floor.ts` | A floor of loose grains that moves with the runner |
| `GrainCanvas`, `paint` | `grains/` | Draws grains, with a film-like streak on fast ones |
| `lensFrom`, `between` | `stage/lens.ts` | One camera for grains and 3D, and smooth moves through any scale |
| `Scene3D`, `aimWith` | `stage/Scene3D.tsx` | A Three.js picture seen through the same camera |
| `Room`, `Shade` | `stage/Room.tsx` | The dark room, its lamps and dust, and the dark under the words |
| `makeHeart`, `makeLungs`, `chestOf` | `anatomy/` | A beating heart and lungs, placed inside a moving runner |
| `makeVessel`, `followOxygen` | `anatomy/vessel.ts` | Travelling with red blood cells, and following one oxygen dot |
| `makeMuscle`, `SLOTS` | `anatomy/muscle.ts` | Muscle strands, mitochondria and oxygen |
| `Headline`, `LabMark`, `Label`, `Note`, `Aside` | `type/Words.tsx` | Lab typography |
| `LabEnd`, `END` | `type/LabEnd.tsx` | The closing words and where the big LAB goes |

`LabViews` in the Library shows the figure at three efforts.

Lab sounds in the shared library: `heartbeat`, `grains`, `microscopic`, `settle`, `dive` and `lab-signature`. Keep `lab-signature` for the Lab.

## Ideas for the topics on the list

| Topic | A picture to start from |
| --- | --- |
| Why swimming makes you breathless | Lungs and the breath puffs, with water pressing in |
| Why your legs feel heavy after cycling | The muscle scene, slowing down |
| Why recovery makes you fitter | The layers, which settle and firm up on rest days |
| Why swimming harder isn't always faster | Grains as water, flowing smoothly or churning |
| What happens when you run out of fuel | Sparks from the mitochondria thinning out |
| Why your heart rate rises in longer workouts | The heart and vessel scenes at two moments |
| Why walking breaks can help beginners | The figure changing from run to walk, as at the end of 01 |
| Why training less before race day can help | The layers, with the grains above them clearing |

## Rules

- No pace, heart rate, zone or percentage for the viewer to aim at. A test checks this for episode 01.
- Never say easy training is better than hard training, or that anything is guaranteed.
- Show easy and harder training as equals. In a picture that compares them, neither may be smaller or dimmer than the other.
- Anything that looks like data and is not says "Illustrative model" on screen.
- Anatomy is stylised, clean and never graphic.
- Three.js costs about three times as much render time a frame as grains here. Use it for the moments that need real volume.
- The voice always leads. Effects sit at least 12 dB under it and the signature waits for the last word.
