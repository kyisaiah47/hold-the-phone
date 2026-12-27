# Hold the Phone

A repair line for jobs that need both hands. Say what is wrong in your own words. The voice asks the one question that separates the likely causes, says why, and talks you through the fix one part at a time. A 3D model on the page follows the same conversation.

**[Try it in your browser](https://hold-the-phone-staging.kyisaiah47.workers.dev/)** with a microphone or by typing. No account or key needed.

**What is real today.** Browser voice, typing, the shared session and all three repairs work on the staging site. The phone route is built on Twilio ConversationRelay and passes a simulated Twilio connection, but it is switched off and no real call has been made. The number will be listed here once it is live.

## Try this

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
- **Ears.** `gpt-live-transcribe`, with a dictionary of part names for the current repair.
- **Reader.** `gpt-6-luna`. If it is slow, `claude-haiku-5-5` is asked too and the first valid answer wins. If both fail, a word matcher takes over.
- **Voice.** Fixed lines are recorded in advance with an AI voice so they start at once. Only the short lead-in to a reply is generated live.
- **Interruptions.** Speaking stops the sound at once and drops what was queued.
- **Spending limits.** The server stops using AI at $2 a day in total or $0.30 per visitor. The app then keeps working with the word matcher and the device's own voice.

## Results

Full numbers, including failures, are in [EVALUATION.md](EVALUATION.md). The callers in those tests are computer voices and scripts we wrote. Nobody outside the project has repaired anything with it yet.

## Run it

```
npm ci --ignore-scripts
npx wrangler dev --port 8799
```

It works without keys in word matcher mode. For the full version add `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` and a random `SALT` as Worker secrets, or in an ignored `.dev.vars` file. `TWILIO_AUTH_TOKEN` opens the phone route. Requests with a bad Twilio signature are refused.

| Check | Command |
|---|---|
| Rules, clues and safety gates | `npm test` |
| Reading 92 caller sentences | `KEYS=<folder> node tests/brain-eval.mjs both 1 0/1` |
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
