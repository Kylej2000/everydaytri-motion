# EverydayTri design system

Everything here was measured from the brand reference video supplied by the owner. That video is the only source of the brand. All values live in `src/brand`, so every video inherits a change made there.

## Wordmark

**EveryDay** in white, **Tri** in coral, set in Sora ExtraBold. There is no separate symbol or icon. Use `<Wordmark>`; never retype or redraw it. `<BrandBug>` puts it at its fixed place, 80 px from the left and 250 px from the top.

## Colour

| Use | Token | Value |
| --- | --- | --- |
| Emphasis, moderate and hard effort | `coral` | `#F0663B` |
| Second colour, easy effort | `teal` | `#4CB5BA` |
| Background | `base` | `#1E2830` |
| Text | `chalk` | `#F2F5F8` |
| Cards and resting pills | `panel` | `#2D373E` |
| Card borders, tracks | `line` | `#4F5960` |
| Secondary text | `mist` | `#BAC3C9` |

Values are the median of solid areas in the video. Compression can move them by a few steps from the original artwork, so if you have the exact brand codes, put them in `tokens.ts`.

- **Teal means easy, coral means working**, in graphs, muscles, tiles and scales alike.
- Colour is never the only signal: every bar and tile also has words.
- No glows. The web address button has a flat halo, as in the reference.

## Background

Charcoal, with teal light from the top centre, coral light from the bottom centre, and a fine 1 px line every 4 px. `<Backdrop>` draws it and drifts the light slowly.

## Type

One family, Sora, found by comparing letter shapes from the reference with about 60 open typefaces.

| Style | Setting | Use |
| --- | --- | --- |
| `display` | 800, uppercase, −0.055 em | Headlines, 76–112 px |
| `statement` | 800, uppercase, −0.01 em | The line under a headline, usually teal |
| `label` | 800, uppercase, +0.14 em | Small chips and labels |
| `body` | 600, −0.02 em | Sentences, 30 px or larger |
| `data` | 800, equal-width digits | Numbers |

Highlight part of a headline in coral with `*`: `"1. *Warm up."`. Headlines shrink to fit rather than clip.

## Signature divider

Three rounded bars, teal, coral, white, drawn on from the left. Use `<Divider>`. The same three colours are the stripe on the athletes' kit and the bike frame.

## Layout

- Margins of 80 px, content 920 px wide.
- Wordmark at 250 px, headline from 336 px.
- Words stay clear of the top 230 and bottom 420 px. Below 880 px they also stay clear of the right 130 px, where the apps put their buttons.

## Motion

- The background, athlete and graph carry on through every cut. Only the words change.
- Words fade in 7 frames, then the next headline rises from behind a mask.
- Everything eases. Nothing bounces.

## Athletes

Flat-toned technical figures with teal kit and coral trim. No drawn faces beyond the profile, no outlines. Working muscles light up in time with the movement: teal for easy, coral for moderate and above. The patterns are simplified for teaching, not measured from a person.

Rhythm and speed do not change with effort, so a video never suggests that harder means a set cadence.

## Words

Plain English and British spelling, for people doing their first triathlon. Explain a term the first time. Numbers must be true: build them from data in `src/data`, state assumptions on screen, and label simulated data as simulated.

## The first demo

`CadenceDemo` was made before this design system. It is kept exactly as it was, with its own frozen copy of the old look in `src/videos/cadence-demo/original`. Do not import from there.
