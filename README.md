# Hold the Phone

**A phone line that stops you before you turn the wrong screw.**

![The caller has the screwdriver on the back screw. The page crosses it out and circles the front one.](docs/wrong-screw.jpg)

Your hands are in the toilet tank, two parts look the same, and the video you found has moved on. Say what is wrong in your own words. The voice asks the one question that separates the likely causes, tells you why, and talks you through the fix one part at a time. If you reach for the lookalike, it says stop. A 3D model on the page follows the same conversation, if you want to look.

**[Try it in your browser](https://hold-the-phone-staging.kyisaiah47.workers.dev/)** with a microphone or by typing. No account or key needed.

**What is real today.** Browser voice, typing, the shared session and all three repairs work on the staging site. The phone route is built on Twilio ConversationRelay and passes a simulated Twilio connection, but it is switched off and no real call has been made. The number will be listed here once it is live.

## Who it is for

Renters and homeowners in the middle of a small repair, with both hands busy and nobody to ask. A phone call suits that moment: put it on speaker, put it down, keep both hands on the job. It also works on a phone with no screen worth reading and no app store.

The smallest repair here is worth making. The US Environmental Protection Agency says [household leaks waste more than 9,300 gallons a year in an average home](https://www.epa.gov/watersense/fix-leak-week), and that a worn toilet flapper can leak thousands of gallons a year without a sound. A flapper is one of the four toilet causes this line can find. How much water it saves in practice is not measured yet.

## Try this

<img src="docs/phone.jpg" width="210" align="right" alt="The same wrong screw warning on a phone">

1. Choose **Start talking** or **Type instead**, pick **Cabinet door** and say, "It leans, the gap is wider at the top."
2. It checks that nothing is loose before blaming a screw. Say, "Both hinges are solid."
3. It names the cause. Say, "Yes, let's fix it."
4. It asks for the front screw. Say, "I'm on the back one."
5. It stops you and the model marks the wrong screw. Say, "Okay, now I'm on the front one."
6. Talk over it. Change an answer. Ask why. Say it is still not fixed.

## Three repairs

| Repair | Lookalike parts that cause the mistake | Causes it separates |
|---|---|---|
| Toilet that keeps running | thin refill hose, chain, rubber flapper, water level screw | 4 |
| Crooked cabinet door | side screw, depth screw, height screw, mounting screws | 4 |
| Sewing machine making loops underneath | top tension dial, take-up lever, bobbin | 3 |

There is no mains electricity, gas or pressurised plumbing work. Each step names its source, mostly the makers' own instructions (Kohler, Fluidmaster, Korky, Blum, Singer, Husqvarna Viking).

## How Twilio powers it

1. You call the number. Twilio asks our server what to do, and we answer with `<Connect><ConversationRelay>`.
2. ConversationRelay turns your speech into text, speaks our replies and tells us the moment you talk over it. It sends all of that through one live connection to `/relay`.
3. Say or key in the five digits on the page and the call moves into that page's session. A correction by voice moves the 3D model. A tap on the model changes what the call says next.
4. Every request must carry a valid Twilio signature. A call ends itself after 20 minutes, so a phone left off the hook cannot use up the credit.

The `/trial` route takes turns with `<Gather>` and `<Say>`, because Twilio's free trial blocks ConversationRelay. It is a private test of the wording and is not part of the entry.

## What the AI does, and what it is not allowed to do

People describe faults badly. "It hisses, then stops, then hisses again" has to become an observation. A language model does that reading, for every sentence, including half answers, corrections and "yes, but".

It never chooses the repair or writes an instruction. Plain code in [`brain.js`](public/shared/brain.js) holds the causes, the clues, the steps and their sources. The code picks the question that splits the remaining causes best, refuses to move on until the caller confirms the part, and says so when nothing it knows fits.

```mermaid
flowchart LR
  A[Browser voice or typing] --> R[Shared room]
  P[Twilio ConversationRelay] -. built, switched off .-> R
  R --> M[AI turns the sentence into observations]
  M --> C[Code picks the question, part or step]
  C --> S[Spoken reply]
  C --> D[3D model on every joined page]
```

- **One session.** A five digit code joins the call and the page. Each room is one Cloudflare Durable Object, so a correction by voice or by touch changes both.
- **Ears.** On a call, ConversationRelay turns speech into text. In the browser, Whisper large v3 turbo on Cloudflare does it, with a list of part names as a hint.
- **Reader.** GLM 4.7 Flash on Cloudflare's free daily allowance. It only listens. Its own sentences are thrown away. If it is retired or fails, a second free model is asked, then a word matcher takes over.
- **Voice.** On a call, ConversationRelay speaks. In the browser, fixed lines were recorded in advance with an AI voice, so they start at once.
- **Interruptions.** Speaking stops the sound at once and drops what was queued.
- **Running cost.** AI costs nothing to run. The app stops itself at 4,000 free units a day, or 1,500 per browser visitor. After that you can still tap an answer or type, and calls continue with the word matcher.
- **Optional paid models.** `PAID_AI=on` switches to OpenAI and Anthropic. It is off, and a test proves those keys are never called while it is off.

## Results

| What we measured | Result |
|---|---|
| Understanding 92 caller sentences, free models | 89 of 92, then 86 on a slower evening. Middle reply 0.5 s, then 2.0 s |
| Understanding 60 sentences kept apart from the work, free models | 53 of 60 |
| The same sentences, paid models | 89 of 92 |
| The same sentences, word matcher only | 70 of 92 |
| Whole repairs by computer voice on the staging site | All three finish clean, December 27. Middle wait 3.0 to 4.6 s, slowest 10.6 s. The toilet run is from the build just before the last fix, which only touches the sewing machine |
| Simulated ConversationRelay connection | 47 of 47 checks, not a real call |
| Every step of all 11 causes, right and wrong way | 11 of 11 |

The callers are computer voices and scripts we wrote, so expect worse in a noisy bathroom. Nobody outside the project has repaired anything with it yet, and there are no timings from a real call. Every failure we know about is in [EVALUATION.md](EVALUATION.md).

## Run it

```
npm ci --ignore-scripts
npx wrangler dev --port 8799
```

No AI key is needed. Sign in with `npx wrangler login` and it uses your own Cloudflare free allowance. Signed out, it runs on the word matcher. Add a random `SALT` as a Worker secret, or in an ignored `.dev.vars` file. `TWILIO_AUTH_TOKEN` opens the phone route. `OPENAI_API_KEY` and `ANTHROPIC_API_KEY` are only read when `PAID_AI` is `on`. Requests with a bad Twilio signature are refused.

| Check | Command |
|---|---|
| Rules, clues and safety gates | `npm test` |
| Reading 92 caller sentences, free models | `node tests/brain-eval.mjs free 1 0/1` |
| Reading 92 caller sentences, paid models | `KEYS=<folder> node tests/brain-eval.mjs both 1 0/1` |
| A whole repair in typed turns, free models | `node tests/typed.mjs toilet` |
| Simulated ConversationRelay call | `TWILIO_TEST_TOKEN=test-only-token node tests/line.mjs http://localhost:8803` |
| Every screen, desktop and phone | `node tests/walk.mjs desk URL OUT` |
| The lines under "Try this" | `node tests/readme.mjs URL` |
| One full repair by computer voice | `node tests/voice.mjs toilet URL OUT desk` |

## Limits

- It knows eleven causes in three repairs. Other faults get "I don't have a guide for that".
- The models show common part layouts, not your exact make. It asks you to compare before you touch anything.
- It cannot see your repair. It relies on what you tell it.
- Finding a part in a photo is an optional helper and often gives no answer. It never moves a repair forward.

## Licence and credits

The code, guide wording and 3D models are original and under the [MIT licence](LICENSE), except for these.

**Not MIT:** [`public/ifixit/`](public/ifixit/LICENSE.txt), a list of 378 guide titles, links and authors from [iFixit](https://www.ifixit.com/), stays under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Only the older "Find a manual" page reads it. The repair line and the phone route do not. We also tested with iFixit photos, credited in [EVALUATION.md](EVALUATION.md). Those photos are not in this repository.

**Under their own licences:**

[three.js](https://threejs.org/) (MIT), Gabarito by Fontsource (OFL), qrcode-generator (MIT), Twilio's Node library (MIT). The optional photo helper uses [Google OWL-ViT](https://huggingface.co/google/owlvit-base-patch32) in [Xenova's ONNX conversion](https://huggingface.co/Xenova/owlvit-base-patch32), Transformers.js and ONNX Runtime Web. Maker names appear only to credit their published instructions. None of them endorses this project. Built with help from Claude and Codex.
