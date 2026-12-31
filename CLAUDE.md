# EverydayTri Motion

Vertical videos (1080 × 1920, 30 fps) for a beginner triathlon brand. The owner works only from an iPhone: they read results in GitHub Actions and edit JSON in the GitHub website. Never ask them to run a command.

## Commands

- `npm run check`: types, lint, tests. Run before every push.
- `npm run stills -- <Video> --frames 0,60,120 --scale 0.5`: look at frames. Do this before a full render.
- `npm run stills -- <Video>Sheet`: the whole video as one image.
- `npm run render -- <Video> --quality draft|final`: renders to `out/` and checks the spec.
- If Remotion cannot download its browser, set `REMOTION_BROWSER` to an installed Chrome headless shell.

## Making a new video

1. Copy the pattern in `src/videos/cadence-demo`: `schema.ts` (what the owner can edit), `timeline.ts` (scene frames), one file per scene.
2. Put words and numbers in `content/<Video>.json`. IDs are PascalCase, and the file name matches the composition ID.
3. Register `<Video>` and `<Video>Sheet` in `src/Root.tsx`.
4. Add the ID to `options` in `render.yml` and `audio.yml` (a test checks this), and set it as the fallback in `VIDEO` in `render.yml`, so pushes preview the new video.
5. Add `content/<Video>.audio.json` for narration.

## Rules

- Follow `docs/BRAND.md`. Colours, sizes and safe areas come from `src/brand/tokens.ts`.
- Everything on screen is a function of the current frame. No CSS animations, timers, `Math.random()` or `Date`.
- Athletes are drawn in millimetres from solved joints. Change `src/motion`, not the drawing, to change movement; `tests/motion.test.ts` guards joint ranges and foot contact.
- Prefer SVG, then Canvas. Use Three.js only when depth explains something, and add that video to `USES_3D` in `scripts/lib.ts`.
- Compute sports numbers in `src/data/physics.ts` and test them. Do not invent athlete data.
- ElevenLabs costs money. Never run `--spend` or the audio workflow with `SPEND` unless the owner asks for it in that conversation. The key lives only in GitHub Secrets.
