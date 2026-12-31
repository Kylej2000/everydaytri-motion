# Narration, music and sound effects

Both videos currently use a **free placeholder soundtrack** made by code. Nothing has been bought from ElevenLabs.

## How it works

1. `content/<Video>.audio.json` says what to speak, what music to make, and when.
2. The **Generate audio (ElevenLabs)** workflow lists what it would buy. It stops there unless you type `SPEND`.
3. The audio is saved in `public/audio/<Video>/`, with the time of every spoken word.
4. The next render picks it up: narration plays, music dips under speech, and the voice lines start at the times in the script. `CadenceDemo` also shows subtitles; `FirstBikeWorkout` does not, because its words are already on screen.

## When you are ready

1. **Add your key.** In Safari: repository **Settings → Secrets and variables → Actions → New repository secret**. Name it `ELEVENLABS_API_KEY` and paste the key from your ElevenLabs account. GitHub hides it from then on, including from you. Set a credit limit on the key in ElevenLabs if your plan offers it.
2. **Choose a voice.** Put its ID in `voiceId` in `content/FirstBikeWorkout.audio.json`.
3. **Check the plan.** **Actions → Generate audio (ElevenLabs) → Run workflow**, leaving *confirm* empty. The run summary shows how many characters and seconds it would buy.
4. **Generate.** Run it again with `SPEND` in *confirm*.
5. **Render** the video as usual.

`FirstBikeWorkout` is ready to buy: 425 characters of speech in six timed lines and 35 seconds of music. To pay for the voice only, change `music` to `null`; the placeholder soundtrack then goes too.

## What protects your credits and key

- Nothing is bought without the word `SPEND`.
- Audio is stored by a fingerprint of the request, so the same line is never bought twice. Moving a line in time is free; changing its words is not.
- One run cannot exceed 3,000 characters, 120 seconds of music and 60 seconds of effects.
- Failed requests are not retried, and audio is saved as soon as it arrives.
- Only the generating step can read the key. The render workflow never sees it.
- A test fails if a key is ever written into a file.

Never put the key in a file, a commit or a chat message. The audio itself is saved in the repository, so it is public while the repository is.

Check the terms of your ElevenLabs plan before posting: commercial use of voice and music depends on the plan.
