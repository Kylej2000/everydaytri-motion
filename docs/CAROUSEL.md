# Carousels

Still posts for Instagram (1080 × 1350) and TikTok Photo Mode (1080 × 1920). Each shape has its own layout; nothing is stretched or cropped. Carousels are separate from the videos, free to make, and use no ElevenLabs credits.

## Get the images on an iPhone

1. Open **Actions** and tap the newest **Make carousel** run.
2. When it has a green tick, scroll down to **Artifacts**. Each slide is its own PNG: `EverydayTri-PlansLaunch-Instagram-01.png` and so on.
3. Tap one, open it in **Files**, tap **Share**, then **Save Image**. `All-images-zip` has all of them.

## Change the words

Edit `carousels/<Name>.json` on the GitHub website and commit. Words after a `*` are coral. On a `claude/` branch the images are made again by themselves; on `main`, tap **Run workflow**. Text that is too long stops the run and names the problem.

## Make a new one

1. Copy `carousels/PlansLaunch.json` to `carousels/<Name>.json` and choose a layout for each slide, 2 to 10 of them.
2. Add it to `src/carousel/carousels.ts`.
3. In `.github/workflows/carousel.yml`, add it to `options` and set it as the default in `CAROUSEL`.
4. `npm run carousel -- <Name>` writes the images to `out/carousels/<Name>`. Look at every one.

| Layout | For | Words |
| --- | --- | --- |
| `athletes` | An opening slide | Headline, one line, three of `swim`, `bike`, `run` |
| `questions` | A problem or doubt | Headline, three short questions, each with a drawing: `signpost`, `week`, `bars` |
| `product` | Showing EverydayTri | Headline, up to three points, a picture on the laptop and one on the phone |
| `claims` | Two or three big statements | Statements, the last on coral, and one line |
| `announce` | A date or a launch | Headline, the news, the date, two lines, the web address |
| `hello` | A thank-you or a greeting | One or two huge words, one line, an optional smaller line |
| `day` | A date, quietly | Headline, one line, the date |
| `strips` | Explaining what something is | Headline, a sentence, two or three of `swim`, `bike`, `run` |
| `list` | Things to scan | Headline and three to five short lines |
| `close` | A soft ending | Headline, one line, the web address, an optional last word |
| `points` | Teaching something | Headline and two to four numbered points |

`linesTall` breaks a headline differently for TikTok, if that reads better. The wordmark, slide number and swipe hint (every slide but the last) add themselves.

## Rules

- Follow `docs/BRAND.md`. The places for things are in `src/carousel/format.ts`. On TikTok, words stay below 230 px, above the bottom 420 px, and clear of the buttons on the right.
- The background is one long picture that runs on from slide to slide.
- Product screens are photographs from `public/product`: never draw or edit one. Check that nothing out of date shows, such as "Coming soon" or an old date. `top` scrolls the picture.
- Check every claim on everydaytri.com before making it, and add new ones to the table in `docs/PROMO.md`.
- Athletes are the workout series' swimmer, cyclist and runner. Use them on one or two slides, not all.

## Claims in PlansLaunch, checked 2 January 2027

| Words | Where it says so |
| --- | --- |
| Structured training plans | Plans page |
| Your own training dashboard | How it works: "Your personal training dashboard" |
| Training aligned to your race date | How it works: the plan works back from race day |
| No monthly subscription, one-off plan purchase | Terms: "one-off payments with no recurring charges"; "one-off" beside each price |
| No TrainingPeaks required | FAQ: "Do I need TrainingPeaks to use the paid plans? No." |
| Plans launch on 4 January 2027 | The owner. The site said only "January 2027" |

"Tomorrow" is true only on 3 January 2027, here, in ThankYou and in ThankYouLaunch.

ThankYou repeats these claims in softer words. ThankYouLaunch is ThankYou with the dashboard and one-off purchase slides of PlansLaunch. "Beginner-friendly training support" and "More helpful content every week" are the owner's own promises.
