# Hold the Phone beside the winners

**Verdict:** the late correction and the moving model are our strongest points. The proof is our weakest: no real call and no repair by an outside person.

"—" means the entry or its public code doesn't show it. It doesn't mean they can't do it. Details are on each linked page.

## What each one shows

| | Hold the Phone | [Boomer](https://devpost.com/software/boomer) | [Mira](https://devpost.com/software/mira-w65b0a) | [Rayan Memory](https://devpost.com/software/rayan-memory) | [Sirius](https://devpost.com/software/sirius-ql0f2y) | [Coco](https://devpost.com/software/coco-vqaoxs) |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Real phone call shown | — | ✓ | — | — | — | ✓ |
| Works without installing an app | ✓ | ✓ | — | ✓ | — | ✓ |
| 3D scene follows the talk | ✓ | — | ✓ | ✓ | — | — |
| Switches between the right way and the common mistake | ✓ | — | — | — | — | — |
| Interruption handled in its code | ✓ | — | — | ✓ | ✓ | — |
| Checks the result with a camera | — | ✓ | — | — | — | — |
| Asked people in the trade | — | ✓ | — | — | — | — |

## How they were built, and what we took

| Winner | Prize | How it was built | What we did with the idea |
|---|---|---|---|
| Boomer | Sponsor prize, HackPrinceton Fall '26 | Phone call plus live phone camera, waits for a new picture after "done" | Built the demo around one caught mistake. We ask for the result in words, because our camera tests were too weak to trust. |
| Mira | Most Impactful, TreeHacks 2026 | Room rebuilt in 3D from video, objects found and placed in it | The view flies to the named part. Ours is a drawn model, so it can also move the part. |
| Rayan Memory | Best Innovation, Gemini Live Agent Challenge | Three.js palace, tools that highlight objects by ID, live socket | Every part has a fixed ID shared by voice, touch and the model. |
| Sirius | Best Use of ElevenLabs, Hack Knight Fall 2026 | Live voice client that cuts playback and closes the transcript on interruption | Speech stops the sound and drops queued lines. |
| Coco | Cities & Societies, UWB Hacks | Twilio calls, ElevenLabs, Gemini, dashboard | The call has to work alone, with the page optional. |

## Where we would lose today

1. **No live call.** Coco and Boomer have one. Our phone route has only met a simulated Twilio connection.
2. **No outside person.** Boomer spoke to six electricians. Nobody outside the project has finished a repair with ours.
3. **We take the caller's word.** Boomer looks again with a camera. [StepSpotter](https://devpost.com/software/stepspotter) won't move on until a photo passes.
4. **Dropped calls.** Boomer resumes at the same step. Ours keeps the session, but we haven't tested that on a phone.

## Where we are stronger

- A late correction reopens the diagnosis, and the voice, the page and the model all change together.
- Most steps can switch to their common mistake on the same model.
- Every repair guide lists its sources, and the AI never writes an instruction. [FirstRing](https://devpost.com/software/firstring) also lets code decide each move, so that alone isn't new.

Boomer, FixMode and Mr. Handy already help with repairs, so we never say we're the first.
