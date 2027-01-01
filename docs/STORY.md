# EverydayTri films

Short films that make someone feel they could do this. No lesson, no plan, no selling. The look is called Gouache Print: painted shapes with real light, on a textured page. `WhatIfYouDid` is the first, made for the start of 2027.

## What makes it a film

| | Films | Workout series | Lab |
| --- | --- | --- | --- |
| Who | Ordinary people, seen from behind or in profile, without faces | Illustrated athlete | A figure made of light |
| Where | Homes, country, pool, finish line | Roads, pools, training rooms | A dark room |
| Light | One low sun, long shadows, film grain | Clear and even | Two lamps |
| Words | Few, heavy, and they wait for the voice | On top, all heavy | One thought under the picture |
| Logo | Only at the very end | Series name and number | Lab mark |
| Music | Has its own shape, and rises in every pause | A quiet bed | A quiet bed |

- Start with a feeling, not a fact. Show things people own: shoes by the door, a mug, a calendar.
- Bodies differ. Nobody is an elite.
- Walking is part of it, never a failure.
- Natural colours are welcome: dawn, grass, water. Coral and teal belong to clothes, kit and a word or two.
- Most changes are straight cuts. Dissolve only when time or feeling changes.
- Ask the question in the first second. Show one or two honest hard moments, without pain or failure, so the ending feels earned.
- Ask. Never push, promise, or make anyone feel behind.

## Make the next film

**From your iPhone:** open this repository in Claude and say, for example: *"Make an EverydayTri film about the night before a first race. Reuse the music."* Claude should show you the script and the credits before buying the narration.

**What Claude does:**

1. Script of about 90 words with room to breathe. `pauses` in `content/<Film>.audio.json` lengthens a silence for free, after recording.
2. To reuse this music, copy the `music` setting exactly. `npm run audio:plan -- <Film>` is free and lists what is new.
3. Copy `src/videos/story` to a new folder. `timeline.ts` turns spoken words into cuts. Shots are in `src/story/shots` and can be used again: each is a function that takes its length in seconds and returns a place, a camera and a light.
4. Look at shots alone with `ShotTest` (150 frames each, in the order listed in `ShotTest.tsx`) before building the film.
5. Put the music's own peak on the moment that matters. `music.arrange` in `content/<Film>.audio.json` plays parts of a finished recording in a new order, for free: cut just before the first beat of a bar. Then set its shape in `storyArc` and the real sounds in `storySounds`.
6. Register `<Film>` and `<Film>Sheet` in `src/Root.tsx`, both workflows and `USES_3D`. Then `npm run stills -- <Film>Sheet`, `npm run check`, push.

Words on screen are in `content/WhatIfYouDid.json` and need no code. Words after `*` are coral.

## The parts

Everything is in `src/story`.

| Part | File | What it does |
| --- | --- | --- |
| `Picture`, `Shot` | `stage/` | Paints one frame: light, shadow, depth of field, page texture, grain, vignette |
| `Light`, `Paint` | `stage/paint.ts` | Where the sun is, its colour, and how a surface takes paint |
| Skies | `stage/sky.ts` | Dawn, day, evening and dusk from four colours and a sun |
| `makeWater` | `stage/water.ts` | Sea, lake or a pool from above |
| `makePerson`, the cast | `people/` | People of different builds and clothes, moved by the same joints as the Run series |
| `reaching` and other poses | `people/pose.ts` | Sitting, standing, riding, tying, arms up |
| `makeShoe`, goggles, helmet, bike | `props/gear.ts` | Kit, close enough for a close-up |
| `wall`, `sash`, `boards` | `places/home.ts` | A house at dawn |
| `trees`, `hedge`, `meadow`, `ridges`, `fence` | `places/country.ts` | Countryside in spring or summer |
| `pool` | `places/pool.ts` | A quiet lane |
| `arch`, `bunting`, `rails`, `crowd` | `places/finish.ts` | A small local finish line |
| `welcome` | `places/finish.ts` | People near the camera who notice someone finishing, turn to follow, and clap, wave, cheer or are moved, each in their own time |
| Twenty finished shots | `shots/home.ts`, `shots/outside.ts` | From the window at dawn to the headland, each ready to use at any length. `longGrass` is not in the first film, so it is fresh for the next. |
| `Words`, `StoryEnd` | `type/` | Titles that fade up line by line, and the ending |
| `Score`, `STORY_MIX` | `sound/Score.tsx` | Music with a shape: steps back gently under words and comes forward in pauses |

`StoryViews` and `StoryGear` in the Library show the people and the kit.

Sounds bought for this film and free to reuse: `finish-crowd` and `laces`.

## Sound and credits

| Bought once, saved in `audio/originals` | Credits |
| --- | --- |
| Narration, Ryan | 664 |
| Score, 53 seconds, instrumental | 795 |
| Two effects: a small finish-line crowd, laces | 37 |
| **Total, from the account's own counter** | **1,496** |

The shorter second version reused all of this and bought nothing. Rendering again costs nothing. No paid pictures were used: everything on screen is drawn in code.

## Rendering

| | Time | Size |
| --- | --- | --- |
| Preview, 540 × 960, Claude's machine with 4 cores | 500 s | 14 MB |
| Final, 1080 × 1920, same machine | 1,206 s | 130 MB |

- Every frame is 3D, so this costs more time than any other series. No graphics card is needed.
- One browser draws 3D on a single core. Videos in `IN_PARTS` (`scripts/lib.ts`) are rendered in three-second parts, several browsers at once, and joined without encoding the picture again. Before this, the preview was under 10% done after two and a half minutes. After it, the first 10% took about one.
- Cheapest way to save time: fewer people and less grass in a shot.
