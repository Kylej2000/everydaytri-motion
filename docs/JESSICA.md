# Jessica's story

Jessica is EverydayTri's recurring character: an ordinary person on the way to her first triathlon. `MeetJessicaV2` is her first episode, and the pattern for the next ones. `MeetJessica` is its first version, kept for comparison: leave it as it is. She replaces the wireframe people for promotional films.

## Who she is

- In her early thirties, works full-time, exercises now and then. Has never done a triathlon.
- Can swim a few lengths. Rides an ordinary bike she already had, with old fairy lights on it. New to structured training.
- Warm, curious, a little nervous, quietly determined. She is never foolish, and never an athlete in an advert.
- Auburn hair parted on her left, hazel eyes, freckles, an ordinary build.

**She is fictional.** Every episode says so on screen at the start. She never reviews or recommends EverydayTri, and nothing suggests that buying a plan brings a result.

Her face, hair, build and clothes are set in one file, `src/jessica/jessica.ts`. Do not change them for one film: people should recognise her.

## The library

| Look at | To see |
| --- | --- |
| `JessicaCharacter` | Her reference sheet: four views, feelings, clothes, things she does |
| `JessicaPlaces` | Every place |

- **Clothes:** `home`, `lounge`, `everyday`, `work`, `swim`, `poolside`, `ride`, `run`
- **Feelings:** calm, content, happy, laughing, excited, nervous, unsure, puzzled, overwhelmed, concentrating, relieved, confident, tired, puffed, beaming, eek, wry, exhale
- **Stances:** stand, atLaptop, leanBack, chinOnHand, headInHands, phone, unsure, excited, relieved, ready, laces, holding
- **Moving:** walk, briskWalk, jog, ride, swim
- **Places:** kitchen (from both sides), living room, home office, bedroom, garage, hallway, front door, pool, country road, park path, work, event morning

| Shot | What happens |
| --- | --- |
| `signedUp` | The hook: a big grin, then *what have I done* |
| `hello` | A small wave |
| `atTheTable` | She reads something good, then looks up |
| `entryOnScreen` | Over her shoulder: a race entry (drawn, with no event name) |
| `firstNerves` | A grin, then the thought after it |
| `poolEdge` | The edge of a very long pool |
| `bikeInTheGarage` | Her own bike, fairy lights and all |
| `shoesByTheDoor` | A stand-off with new running shoes |
| `searching` | A search, typed as we watch |
| `tooMuch` | Advice piles up, then clears |
| `onHerLaptop` | The real website or dashboard on her laptop |
| `closeOnLaptop` | The real website filling the laptop screen: `zoom`, `x` and `panX` move across it |
| `itClicks` | She breathes out, and smiles |
| `inHerHand` | The real website on her phone: scrolls, touches, changes screen |
| `atEase` | A warm mug, and relief |
| `gogglesDown`, `easyLength`, `easyRide`, `easyRun` | Her training |
| `todaysSession` | Checking today's session, in her kit |
| `outOfTheDoor`, `morningLight`, `offSheGoes` | Setting off |

## Make the next episode

**From your iPhone:** open this repository in Claude and say, for example: *"Make a Jessica episode about fitting training around work. Reuse the music."* Claude should show you the script and its cost before buying the narration.

1. `content/<Episode>.audio.json`: the script. Copy `voice` and `music` exactly, and the music is reused for free.
2. `content/<Episode>.json`: `shots`, each starting on words Ryan says, and `titles`, each on its own words. The voice sets every length.
3. One line in `src/videos/jessica/episodes.ts`, the ID in both workflows, and in `USES_3D` and `IN_PARTS` in `scripts/lib.ts`.

Leave `reveal` empty for an episode without the product. Most should be about her, not about us.

A new situation is a new shot in `src/jessica/shots.ts`, usually 15 lines: a place, clothes, a few stances and feelings with their seconds, and a camera.

| Episode idea | Has | Needs |
| --- | --- | --- |
| Fitting training around work | work, home office, bedroom | One or two shots |
| Her first swim session | pool, goggles, `easyLength` | A rest at the wall |
| Easy training | park, road, phone | Nothing new |
| A missed session | living room, `lounge` | One shot on the sofa |
| How much kit costs | laptop, garage, bike | A shopping page with no real brand |
| Finding her first triathlon | laptop, phone | New pictures of the Race Finder |
| Brick workouts | road, park, bike | Getting off the bike |
| Her transition bag, race-day nerves | event morning, bedroom | A bag, a transition rack |
| Her first finish line | event morning | A finish. Save it: her story leads there. |

## Acting

Set `"lively": true` in the episode. Her eyes move first, then her brows, mouth and head, and her body follows. She breathes, blinks as she looks around and is never quite still. Every new episode should use it: without it she looks like a mannequin.

Keep her hands below her chin in close shots, so her face is always seen.

## Opening and ending

- The whole problem is on screen within two seconds, then we meet her.
- EverydayTri appears by 12 seconds in an episode that shows it.
- Nothing on the last card goes out of date: no dates and no prices.

## How she should look on screen

- Painted, warm and textured, in real light. No glow, no wireframes, no comedy faces.
- Words never cover her face. Her head starts below 620 px; move the camera's `lift` if it does not.
- Coral words need a green, grey or dark place behind them, not brick, wood or a red door.
- Her jumper is coral because cream looked like skin.
- Screens of EverydayTri are photographs from `public/product`. Never draw or edit one. Claims and their sources are in [PROMO.md](PROMO.md).

## Product claims in MeetJessica

Checked on everydaytri.com on 1 and 2 January 2027, and listed with their sources in [PROMO.md](PROMO.md): beginners, choose a plan, set your race date, training week by week, a training calendar, one-off purchase, no monthly subscription, no TrainingPeaks required.

**Plans were not on sale yet** on 2 January 2027. `MeetJessica` says so on its last card. `MeetJessicaV2` has no date, by the owner's choice, and its close-ups leave out prices and "coming soon". Take the product pictures again when checkout opens.

## Sound

Ryan, `eleven_v4`, as a storyteller. The music starts curious and opens up as EverydayTri arrives.

| | Credits |
| --- | --- |
| Music, for every episode | 750 |
| Narration, one take | 739 |
| Typing, mug, freewheel, quiet room | 93 |
| **Total** | **1,582** |

`MeetJessicaV2` cost nothing: `parts` in its audio file plays Ryan's existing recording in a new order, and `arrange` does the same for the music.

A later episode of this length costs about 740 credits, for its narration.
