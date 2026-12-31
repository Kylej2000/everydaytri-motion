# EverydayTri visual identity

**Idea: The Splits.** A triathlon is three legs, so the brand is three bars: swim the shortest, bike the longest, run between them. Together they lean forward and read as an E. The same three bars are the logo, the scene transition, the marks on the kit and wheels, and the closing scene, where swim, bike and run lanes fold down into the logo.

All values are in `src/brand/tokens.ts`.

## Colour

| Use | Colour |
| --- | --- |
| Background | `#070D10` to `#0B1417`, with one soft lift of light |
| Accent and hero data | Teal `#12A594` |
| Teal for text and highlights | `#4FD3C2` |
| Main text | `#F4F7F6` |
| Secondary text | `#A9BABC` |
| Second data colour (heart rate, warnings) | Copper `#C9773A` |

- In a comparison, teal is the point of the story and grey is the baseline.
- Training zones are one teal ramp: brighter means harder.
- No glows, neon or rainbow scales.

## Type

One family, Archivo. Its width does the work: **wide and heavy** for headlines, normal for sentences, **condensed** for numbers so digits do not jump around as they change.

## Athletes

Three flat tones, like a printed anatomy plate. No drawn faces and no outlines. Working muscles light up in teal in time with the movement. The patterns are simplified for teaching, not measured from a person.

## Layout

Text stays clear of the top 230, bottom 420, left 80 and right 130 pixels, where the apps put their own buttons and captions. Main headlines are 104 px or larger; nothing is below 30 px.

## Words

Plain English and British spelling, for people doing their first triathlon. Explain a term the first time ("cadence" becomes "pedal turns a minute"). Numbers must be true: calculate them in `src/data/physics.ts`, state the assumptions on screen, and label simulated data as simulated.
