# Rendering from your iPhone

Use **Safari**, signed in to github.com. No laptop needed, and nothing here costs money: GitHub's standard machines are free for public repositories.

## One-time setup

The **Run workflow** button only appears once this work is on the `main` branch.

1. Open the repository in Safari and tap **Pull requests**.
2. Open the pull request for this work, scroll down and tap **Merge pull request**, then **Confirm merge**.

No pull request yet? Ask Claude to open one.

## Render a video

1. Open `github.com/kylej2000/everydaytri-motion/actions`.
2. Tap **Render video**. On a phone the list of workflows may be behind a menu at the top of the page.
3. Tap **Run workflow**.
4. Leave **Branch** on `main`. Choose the video and the quality:
   - **final** is 1080 × 1920, for posting
   - **draft** is a small 540 × 960 preview, for checking on mobile data. Never post this one.
5. Tap the green **Run workflow** button.
6. Wait a few seconds, refresh, and tap the new run at the top of the list. It is finished when it shows a green tick.

## Watch or download it

1. On the finished run's page, scroll down to **Artifacts**.
2. Tap `EverydayTri-FirstBikeWorkoutV2-FINAL-1080x1920.mp4`. It is a plain video file, not a zip. The size is in the name: previews say `PREVIEW-540x960`.
3. If Safari asks, tap **Download**. The file goes to the **Files** app, in **Downloads**.
4. Open it in Files, tap **Share**, then **Save Video**. It is now in Photos, ready to post.

### If the size is wrong

Renders are checked at 1080 × 1920 before they are offered, so a smaller video is a copy made by an app on the way to you. Chat previews, messaging apps and screen recordings do this.

- To check: open the video in Photos and swipe up. It should say 1080 × 1920. A 33-second final is about 28 MB.
- To fix: download the file from **Actions**, as above. When sending it between apps, send it as a **file** or a zip, not as a video.

`EverydayTri-FirstBikeWorkoutV2-overview.jpg` is one image showing the whole video, handy for a quick look.

Files are kept for 14 days. You can always render again.

## Change the words or numbers

1. Open `content/FirstBikeWorkoutV2.json` in the repository.
2. Tap the pencil to edit. Change text inside the quote marks only, or a number.
3. Tap **Commit changes**.
4. Render a **draft** to check it, then a **final**.

Words after a `*` in a headline are coral. If text is too long or a number is out of range, the render stops and names the problem.

Change `minutes`, `rounds` or `rpe` in the `workout` part and the graph, tiles and total update themselves. Two things do not: "30 minutes" in `promise`, and Ryan's recorded voice, which says the numbers out loud. If the session changes, ask Claude to plan a new recording, which uses ElevenLabs credits.

Leave the `cues` part alone. It tells the video which spoken words start each scene, so scene lengths follow the voice.

To make another bike, swim or run episode, describe the session to Claude: each series has its own template.

## Carousels

Tap **Make carousel** instead of **Render video**. Each slide is a separate PNG under **Artifacts**. See [CAROUSEL.md](CAROUSEL.md).

## Ask Claude for something new

Open this repository in Claude on your phone and describe the video. Each time Claude pushes a change to its branch, the newest video renders by itself at full size and appears under **Actions**.

## If a run fails

Tap the run, then the job with the red cross, then the step with the red cross. The last lines say what went wrong. You can paste them to Claude.

## Who can see your videos

This repository is public, so anyone signed in to GitHub can view its runs and download the files from them. To keep unreleased videos private, make the repository private: **Settings → General → Danger Zone → Change visibility**. Private repositories have a monthly allowance of free minutes instead of unlimited ones.
