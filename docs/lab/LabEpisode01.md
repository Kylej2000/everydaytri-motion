# EverydayTri Lab 01: sources and production notes

*Why running slower can help you run faster.* This page is the research behind the film. None of it is shown on screen.

## What each line rests on

| In the film | Kind of claim | What supports it |
| --- | --- | --- |
| "Easy running helps build your aerobic fitness" | Established | Endurance training raises mitochondrial content, capillaries and VO2max. Systematic review and meta-regression, 5,973 participants: [Mølmen and others, 2025](https://link.springer.com/article/10.1007/s40279-024-02120-2) |
| "Your body becomes better at delivering and using oxygen" | Established for endurance training as a whole. **Review needed** for easy running alone | [Lundby and others on cardiac output and VO2max](https://pmc.ncbi.nlm.nih.gov/articles/PMC3774727/); [one year of endurance training](https://pmc.ncbi.nlm.nih.gov/articles/PMC5698012/) |
| "Your body learns to use oxygen more efficiently" (headline) | Simplified. **Review needed** | A plain way to say the muscles can take up and use more oxygen. In physiology, "efficiency" can also mean using less oxygen at the same speed, which is a different measurement |
| "That means you can sustain exercise for longer, and it can help you become a stronger, faster runner" | Established direction, no amount given. "Stronger" is everyday language | Same review. The film says "can help", never "will" |
| "Harder sessions have their place, but not every run needs to leave you exhausted" | Established | Interval training works and gains more for each hour: [Mølmen and others, 2025](https://pubmed.ncbi.nlm.nih.gov/39390310/). No single mix of easy and hard is best for everyone: [2024 review](https://link.springer.com/article/10.1007/s40279-024-02034-z), [trial in recreational runners](https://pmc.ncbi.nlm.nih.gov/articles/PMC7739641/) |
| "A pace where you can still hold a conversation" | Established as a practical guide | The talk test follows the change from easy to harder effort: [study 1](https://pubmed.ncbi.nlm.nih.gov/21774751/), [study 2](https://pubmed.ncbi.nlm.nih.gov/25536539/), [study 3](https://pubmed.ncbi.nlm.nih.gov/15354048/) |
| "Walking breaks are absolutely fine" | Common coaching practice | Run-walk plans are widely used for beginners, for example in this [beginner programme trial](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC1821023/). The film does not say they prevent injury |

These were checked through abstracts, search excerpts and open papers, not every full text. A [2025 review of "zone 2"](https://link.springer.com/article/10.1007/s40279-025-02261-y) warns against claiming that easy training is better than hard training. The film never does.

## What is only a picture

- **The layers.** Each layer stands for one run. The height, the 26 runs and the 4 coral ones are invented to show an idea. The screen says "Illustrative model. Everyone adapts differently."
- **More mitochondria appearing.** The picture goes from 26 to 32, in line with the average rise in the 2025 review (23%) for endurance training of all kinds. No number is shown or spoken, and it happens over weeks, not seconds.
- **The heart, blood and muscle.** Simplified, not to scale, and marked "Simplified illustration". Coral marks oxygen-rich blood and teal marks blood on its way to the lungs. A red cell carries far more oxygen than the three dots shown.
- **The heart does not grow.** Studies find the clearest gains in the heart's pumping after harder intervals: [2021 meta-analysis](https://link.springer.com/article/10.1007/s40279-021-01624-5). So the film uses the heart only to show oxygen being delivered.

## Please have a qualified person check

1. "Better at **delivering** … oxygen" from easy running alone.
2. The headline "use oxygen more **efficiently**".
3. Whether "hold a conversation" needs a note for people with a heart or lung condition, or those who are pregnant or take medicines that change heart rate.

## Sound and credits

| Bought once, saved in `audio/originals` | Credits |
| --- | --- |
| Narration, Ryan, Eleven v4, stability 0.35 | 724 |
| Lab music, 64 seconds, instrumental | 960 |
| Six effects: heartbeat, grains, microscopic, settle, dive, lab-signature | about 90 |
| **Total, from the account's own counter** | **1,774** |

Rendering again costs nothing. A later episode that keeps this `music` setting and these effects pays only for its narration.

One bracketed direction, `[curious]`, and the spelling "Everyday Try Lab" are only there to guide the voice. They are never shown.

## Rendering

| | Time | Size |
| --- | --- | --- |
| **Full film on GitHub Actions**, 1080 × 1920, 1,504 frames | 570 s, about 10 minutes with setup | 83 MB |
| Full film on Claude's machine, 4 cores | 279 to 329 s | 85 MB |
| Preview, 540 × 960, same machine | 238 s | 12 MB |
| A frame of grains only | about 0.1 s | |
| A frame with Three.js anatomy | about 0.3 s | |

- Only about a quarter of the film uses Three.js: the heart, the blood vessel and the muscle. Prototype A needed about 0.9 s a frame.
- Grains are written straight into the picture, not drawn as canvas circles. In a test, 20,000 took about 10 ms.
- No new packages and no paid services. GitHub Actions is free for public repositories.
