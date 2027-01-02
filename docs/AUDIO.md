# Narration, music and sound effects

`FirstBikeWorkoutV2`, `SwimSeries01`, `RunSeries01`, `LabEpisode01`, `WhatIfYouDid`, `SignedUpNowWhat`, `MeetJessica` and `MeetJessicaV2` have their finished ElevenLabs sound. It is saved in this repository, so **rendering it again never costs credits**.

## What was made

| Sound | Model | Credits |
| --- | --- | --- |
| Narration: *Ryan - Authentic Yorkshire, Natural* (`EvfUC5EzfWjmoPWebkXG`), stability 0.35 | Eleven v4 | 510 |
| Music, 38 seconds, instrumental | Eleven Music v2.5 | 570 |
| Road, drivetrain, soft note, brand ending | Sound effects | 73 |
| Whooshes, swish, impact, click | Reused from an earlier EverydayTri video | 0 |
| **Total** | | **1,153** |

One take of each was made, on 1 January 2027, through the ElevenLabs connector in Claude. No API key was used or stored.

`FirstBikeWorkout` and `CadenceDemo` still use free placeholder sound made by code.

`LabEpisode01` has its own narration, music and six effects: 1,774 credits, listed in [lab/LabEpisode01.md](lab/LabEpisode01.md).

`WhatIfYouDid` has its own narration, score and two effects: 1,496 credits, listed in [STORY.md](STORY.md).

`SignedUpNowWhat` has its own narration and the promotional music: 1,357 credits, listed in [PROMO.md](PROMO.md). Later promotional films reuse the music.

`MeetJessica` has its own narration, the music for all of Jessica's stories and four new small sounds (typing, a mug, a freewheel, a quiet room): 1,582 credits, listed in [JESSICA.md](JESSICA.md). Later episodes reuse everything but the narration.

## Where things are

- `audio/originals/`: the recordings exactly as ElevenLabs returned them. Keep these: they are what was paid for.
- `public/audio/<Video>/`: the mastered copies a video plays, with the time of every spoken word in `manifest.json`.
- `public/audio/library/`: effects shared by every video. `library.json` lists each one, what it is for and how it was made. Look here before buying a new sound.
- `src/audio/mix.ts`: the sound balance for every video, in one place.

## The mix

- Voice at −15.5 LUFS with rumble removed, sharp "s" sounds softened and peaks held at −2.5 dB.
- Music 20 dB under the voice while Ryan speaks. It rises 7 dB for the ending, then fades.
- Effects at least 12 dB under the voice. The brand ending plays after the last word.
- A render fails if the finished sound comes close to clipping, and reports its loudness in the run summary.

Breaths between sentences were added afterwards (`pauses` in the audio file), which is free. Changing a level or a pause is free; changing the words is not.

`parts` plays pieces of a recording in a new order, or leaves some out, also for free: copy each piece word for word from the text. Listen to every join.

## Making sound for a new video

Easiest: ask Claude, with the ElevenLabs connector on. Claude should tell you the voice and the credits first.

To let GitHub do it instead, with your own key:

1. **Make a key.** In ElevenLabs, open **Developers → API Keys** and create one. Allow only text to speech, sound effects and music, and set a credit limit.
2. **Add it to GitHub.** In Safari, open the repository, then **Settings → Secrets and variables → Actions → New repository secret**. Name it `ELEVENLABS_API_KEY`, paste the key and tap **Add secret**. GitHub hides it from then on, including from you.
3. **Check the plan.** **Actions → Generate audio (ElevenLabs) → Run workflow**, leaving *confirm* empty. It lists what it would buy and stops.
4. **Generate.** Run it again with `SPEND` in *confirm*. The recordings are mastered and saved to the branch.
5. **Render** the video as usual.

## What protects your credits and key

- Nothing is bought without the word `SPEND`.
- Recordings are stored by a fingerprint of the request, so the same line is never bought twice. This works across videos: a new one that keeps the template's `music` setting reuses that recording for free.
- One run cannot exceed 3,000 characters, 120 seconds of music and 60 seconds of effects.
- Failed requests are not retried, and recordings are saved as soon as they arrive.
- Only the generating step can read the key. The render workflow never sees it.
- A test fails if a key is ever written into a file.

Never put the key in a file, a commit or a chat message. The sound itself is public while the repository is.

Check the terms of your ElevenLabs plan before posting: commercial use of voice and music depends on the plan.
