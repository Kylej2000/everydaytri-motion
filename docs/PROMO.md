# EverydayTri promotional films

> New promotional films follow Jessica's story instead: see [JESSICA.md](JESSICA.md). This film and its wireframe people are kept as they are. The product pictures and claims below are still the reference for both.

Short films that show what EverydayTri is and how it works. White wireframe people, a real-looking room, road and pool, and the **actual website** on the phone and laptop. `SignedUpNowWhat` is the first: *Signed up for a triathlon. Now what?*

## What makes it a promotional film

- The product is the hero. It is on screen within the first third, and close enough to read.
- People are white lines over a dark body: ordinary build, no face, natural movement. Never the workout athletes, Lab grains or the painted people from the films.
- Things people own are solid and real: desk, mug, lamp, trainers, helmet, bike.
- One thought at a time. Coral is for the benefit, teal for support.
- Every screen of the product is a photograph of everydaytri.com. Never draw one, and never change one.
- The one screen that is not EverydayTri is the race confirmation in the opening. It is a made-up entry page with no event name, organiser, person or logo.
- Never make fun of coaches or other platforms.

## Make the next one

**From your iPhone:** open this repository in Claude and say, for example: *"Make an EverydayTri promotional film about how the training dashboard works. Reuse the music."* Claude should check the claims on the website, and show you the script and credits, before buying the narration.

A film is two files. Nothing else needs code unless it needs a new place.

1. `content/<Film>.audio.json`: the script. Copy the `music` setting exactly and the recording is reused for free.
2. `content/<Film>.json`: a list of scenes. Each starts on words that Ryan says (`from`), so the voice sets every length.

| Scene | What it shows | You choose |
| --- | --- | --- |
| `desk` | Someone signs up, then drowns in advice | The entry, the calendar, four puzzling words |
| `phone` | A phone that scrolls, is touched and changes screen | Pictures, where to scroll, where to touch |
| `laptop` | The camera moves in on a laptop | The picture |
| `athlete` | `swim`, `ride` or `run`, with a real session card | The sport and the card |
| `ready` | The same person, calm, with helmet, bike and calendar | The picture |
| `end` | Wordmark, one promise, one thing to do | The words, the address, a small note |

Then add one line to `src/videos/promo/promos.ts`, the ID to both workflows, and the ID to `USES_3D` and `IN_PARTS` in `scripts/lib.ts`. `npm run check` tests every film in the list: sound, reading time, pictures, touches and wording.

### A paid advert of 15 to 25 seconds

Use the same scenes in a new content file, with a shorter script: start at `phone` or keep `desk` to one line, keep two benefits, and end on the same card. The music is free to reuse. Only the shorter narration is new.

### Ideas already covered by these parts

| Film | Needs |
| --- | --- |
| How the training dashboard works | `phone`, `laptop`. Better with recordings from your own account. |
| No monthly subscription | `desk`, `phone`, `end` |
| Choosing the right distance | `phone` on the plans page, `athlete` |
| What happens when you buy a plan | `phone`, after the checkout opens |
| Find your first triathlon (Race Finder) | `phone`, with new pictures of the Race Finder |
| Training around work and family | `desk`, `ready`; perhaps one new place |

## Product pictures

They are in `public/product`, taken on 1 January 2027 by `scripts/promo/capture.cjs`, which visits the public pages and saves what is there. `member-calendar` is the picture of the member area that the website itself publishes. `calendar-laptop`, the sample training week on the how-it-works page, was added on 2 January. Nothing in them was edited.

**Take them again when the site changes**, above all when the plans go on sale: the pictures now say "Coming soon". Ask Claude: *"Take the product pictures again and render SignedUpNowWhat."* Scroll positions in the content file may need a small change.

## Claims, checked on 1 January 2027

| Claim in the film | Where the site says it |
| --- | --- |
| Built for beginners | Home page, questions: "built with beginners and busy people in mind" |
| Plans for several distances | /plans: "Triathlon training plans for every distance" |
| One-off purchase, no monthly subscription | /plans: "One payment". /terms: "one-off payments with no recurring charges" |
| Your own training dashboard | /plans: "straight into your own EveryDayTri training dashboard" |
| Set your race date | /how-it-works: "Enter the date of your event so your plan can work back from race day" |
| Structured swim, bike and run, week by week | Home page, questions: "A week-by-week swim, bike and run schedule with written session instructions" |
| No TrainingPeaks required | Home page, questions: "Do I need TrainingPeaks to use the paid plans? No." |

Two limits:

- **The plans are not on sale yet.** The site says "Launching January 2027". That is why the last card says *Plans launch January 2027*. Once they are on sale, set `note` to `""` in `content/SignedUpNowWhat.json`.
- A plan is bought once, and access lasts for the plan plus 12 weeks. Never say "lifetime" or "forever".

## Sound

Ryan, `eleven_v4`. The music is instrumental: a soft pulse, then a lift when the product arrives. Small sounds come from the shared library. The signature at the end is three rising chimes, one for each bar of the divider, then the brand ending. It cost nothing and belongs to promotional films.

| | Credits |
| --- | --- |
| Music, 46 s, for every promotional film | 690 |
| Narration, one take | 667 |
| Sound effects | 0 |
| **Total** | **1,357** |

`arrange` in the audio file plays parts of the recording in order. A third number makes a part louder or softer in dB.

## Render times of `SignedUpNowWhat`

40.5 seconds, 1,214 frames, 3D in every frame, rendered in parts.

| Where | Quality | Time |
| --- | --- | --- |
| GitHub Actions | final, 1080 × 1920 | 55 minutes |
| Claude's cloud session | final, 1080 × 1920 | 13 minutes |
| Claude's cloud session | draft, 540 × 960 | 6 minutes |

The GitHub job stops at 75 minutes, so a longer film needs a higher limit in `render.yml`.

## The parts

Everything is in `src/promo`.

| Part | File |
| --- | --- |
| Wireframe people, and the lines that wrap them | `people/wirePerson.ts`, `people/wire.ts` |
| Light, lens, soft shadow, depth of field | `stage/stage.ts`, `stage/materials.ts`, `stage/Picture.tsx` |
| Phone and laptop | `devices/device.ts` |
| Product screens in motion, still life | `sets/product.ts` |
| Floating advice, calendar, session cards | `props/papers.ts` |
| Desk, chair, mug, lamp, trainers, helmet, goggles | `props/kit.ts` |
| The room: overwhelmed, and ready | `sets/desk.ts` |
| Swim, ride, run | `sets/athletes.ts` |
| Titles, steps, wordmark, closing card | `type/Title.tsx` |
| Scenes, timing, sound | `src/videos/promo` |

`PromoFigures`, `PromoDesk` and `PromoAthletes` show the parts alone.
