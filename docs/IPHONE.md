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
   - **draft** is half size and a small file, for checking on mobile data
   - **final** is 1080 × 1920, for posting
5. Tap the green **Run workflow** button.
6. Wait a few seconds, refresh, and tap the new run at the top of the list. It is finished when it shows a green tick.

## Watch or download it

1. On the finished run's page, scroll down to **Artifacts**.
2. Tap `EverydayTri-FirstBikeWorkout-final.mp4`. It is a plain video file, not a zip.
3. If Safari asks, tap **Download**. The file goes to the **Files** app, in **Downloads**.
4. Open it in Files, tap **Share**, then **Save Video**. It is now in Photos, ready to post.

`EverydayTri-FirstBikeWorkout-overview.jpg` is one image showing the whole video, handy for a quick look.

Files are kept for 14 days. You can always render again.

## Change the words or numbers

1. Open `content/FirstBikeWorkout.json` in the repository.
2. Tap the pencil to edit. Change text inside the quote marks only, or a number.
3. Tap **Commit changes**.
4. Render a **draft** to check it, then a **final**.

Words after a `*` in a headline are coral. If text is too long or a number is out of range, the render stops and names the problem.

Change `minutes`, `rounds` or `rpe` in the `workout` part and the graph, tiles and total update themselves. Two things are plain text, so change them too if the session changes: "30 minutes" in `promise`, and the narration in `content/FirstBikeWorkout.audio.json`.

To make a run or swim version, ask Claude: the same template draws all three sports.

## Ask Claude for something new

Open this repository in Claude on your phone and describe the video. Each time Claude pushes a change to its branch, a draft renders by itself and appears under **Actions**.

## If a run fails

Tap the run, then the job with the red cross, then the step with the red cross. The last lines say what went wrong. You can paste them to Claude.

## Who can see your videos

This repository is public, so anyone signed in to GitHub can view its runs and download the files from them. To keep unreleased videos private, make the repository private: **Settings → General → Danger Zone → Change visibility**. Private repositories have a monthly allowance of free minutes instead of unlimited ones.
