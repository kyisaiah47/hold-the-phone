# Test results

Last run: December 27, 2026, on the [staging site](https://hold-the-phone-staging.kyisaiah47.workers.dev/) unless noted. Older results are further down.

**Short version:** the repairs work start to finish by browser voice on free AI models. No real phone call has been made, and nobody outside the project has done a real repair with it.

## Current results, free models

The app now runs on Cloudflare's free daily allowance. The paid OpenAI and Anthropic keys are switched off.

| Test | Result |
|---|---|
| Rule tests, `npm test` | 47 of 47 passed |
| Understanding our own 92 sentences | 89 of 92. Middle reply 0.5 s, slowest 2.6 s. One of the three misses was fixed afterwards and passes alone. The full set was not rerun |
| The same 92, paid models | 89 of 92 |
| The same 92, word matcher only | 70 of 92 |
| Understanding 60 held-out sentences | Not run yet on the free models. Paid models scored 59, and 57 in a run before it |
| Cabinet by computer voice, staging | 2 of 2 clean, 10 turns each. Middle wait 2.0 and 3.5 s, slowest 5.5 s. On builds before the last fixes |
| Toilet by computer voice, staging | Clean, 18 of 18 turns. Middle wait 2.5 s, slowest 4.4 s. On a build before the last fixes |
| Sewing machine by computer voice, staging | Finished with one misheard word ("food" for "foot"), since fixed. The rerun was cut short by our own visitor limit on its last line |
| Reaching the visitor limit on staging | The page says "Listening is off. Tap an answer or type below." A typed toilet case still reached the right cause |
| Paid keys while `PAID_AI` is off | Never called, whatever else fails |
| Simulated Twilio connection, local | 30 of 30 passed, including a check that we send only message types Twilio accepts. This is not a call |
| Cost of one pass over 92 sentences | 1,304 of the 10,000 free units a day |

Free listening is slower than the paid version was: 2.0 to 3.5 s for a usual reply, against 1.5 to 1.7 s. On a real call Twilio does the listening, so those waits do not carry over. Real call timings are unknown.

## Earlier results that did not change with the models

| Test | Result |
|---|---|
| Time to stop talking when interrupted | About 0.23 s after the caller starts, one interruption per run, 2 runs |
| Every step of all 11 causes, right and wrong way, local | 11 of 11 clean, half at desktop size and half at phone size |
| Every screen checked for overlaps | 17 desktop and 18 phone screens, none overlap |
| A forgotten call ends itself, simulated, local, `node tests/cap.mjs` | Passed. It says goodbye at the limit and hangs up 7 s later. Set to 6 s for the test and 20 minutes in use |
| Understanding 30 slips and mumbles, paid models | 27 of 30. Not rerun since |

The voice scripts include an interruption, a changed answer and a wrong part. The callers are computer voices with clean sound, so expect worse results in a noisy bathroom.

## What still fails

- "Is it the plastic knob thing right on top of the filler?" is answered, but the step does not move on.
- "Doesn't lean any more but it pokes out" gets one question too many.
- "Okay the hose is up in the air now" repeats the clip step. It is safe but annoying.
- "Nah, leave it for now" pauses when the caller meant only that part.
- Three of the 30 slips are misread.
- With the paid models, the slowest sentence in the reading test took 6.7 s. On the free ones it was 2.6 s.

**About the 60 held-out sentences:** the first run scored 58. We then fixed rules after seeing the misses, so later scores are no longer a clean blind test.

## Failures found by voice and fixed

Moving to the free models exposed four more, all fixed:

- A silent microphone sent nothing, so the app waited forever for a pause.
- A room that had gone to sleep woke up without its listening permission, and handed over to the browser in the middle of a sentence.
- The listening model sometimes hung. A second try now starts after 1.8 s. If a sentence is still lost, the voice says "I didn't catch that" and asks again.
- The model read "never stops" as a high water level, and a rubbing door as one that sticks out. Plain words now win over the model.

First voice runs on December 27 failed after the rule tests had passed: four bad replies in the toilet repair, four in sewing and two in the cabinet.

- "Done, it's clipped on" was taken as a changed answer and reopened the diagnosis. Progress on a step now counts as progress.
- After a wrong part, describing the right thread path wasn't recognised. It is now.
- On staging, "Yes, there's a little spiral on it" was heard as naming the screw, so the step repeated. The next line, "it got worse", then counted as a no and opened the wrong branch. Both are fixed.
- An earlier note here gave a negative reply time after an interruption. The test was counting the old sentence. It now waits for a new one.
- In the cabinet script, "nearly flush" was unclear and the app fairly asked to keep going. We changed that test line, not the app.

## Not tested

- A real call, a live ConversationRelay connection, or a dropped call that rejoins
- Real people, strong accents, or real room noise
- The models beside every brand of toilet, hinge or machine

## Review rounds

Seven rounds by fresh AI reviewers. Round seven gave 25 of 50: Technology 4, Design 6, Impact 5, Idea 8, Presentation 2. No round has scored the version after these fixes.

Round seven found, and we then fixed:

- After the sewing test, going back or changing an answer could return to the needle with the plug still in. The app now waits for the machine to be unplugged.
- The phone connection sent a message type Twilio does not accept.
- Front loading machines now stop before the bobbin steps.
- A toilet valve that turns the other way now ends with the screw put back, instead of eight turns in reverse.
- The flapper steps now say to unclip the chain, as the model shows.

Still open: nobody can call it on a real number, and the entry film waits for that call.

See [how we compare with past winners](COMPARE.md).

---

# Earlier tests, kept as history

These cover earlier versions with photo matching and different guides. Where they disagree with the results above, the results above are current. In particular, the page and the call now share one session.

## What would make the line worth calling?

A caller has both hands busy and two similar parts in view. Can they interrupt, correct a mistake and finish a low-risk task without guessing which part the agent means?

## What people reported

These are anecdotes, not estimates of how often problems happen.

- [Electronics troubleshooting](https://www.reddit.com/r/ElectronicsRepair/comments/1vu4042/) describes going astray without a schematic. Ask for the model and show the exact guide section before giving model-specific steps.
- [Printer service](https://www.reddit.com/r/FieldNationTechs/comments/1uqrrfc/question_of_the_day/) describes an AI compatibility claim contradicting the parts manual. A contradiction must halt the step. Test lookalike model numbers.
- [Repair corrections](https://www.reddit.com/r/ChatGPT/comments/1pazc9n/) describes persistent wrong assumptions. “That's different” must discard the old match, mark and pending speech.
- [Bike mechanics](https://www.reddit.com/r/BikeMechanics/comments/18x2uzn/) wanted finer distinctions between possible causes. Ask one question that separates them before suggesting an action.
- [Dishwasher discussion](https://www.reddit.com/r/ChatGPT/comments/1l3cacp/) includes a tradesperson asking for clearer symptom descriptions. End unresolved calls with a short summary of observations and checks, separating guesses from facts.

## Next experiment

In a previous seven-case pilot the right next step rose from 1 to 7 with a supplied guide. Automatic matching remains untested. The latest pointing test found one of twelve parts. See [results](README.md).

Freeze a fresh set before tuning. Use 24 permitted cases across at least six object families, four per family. Include an exact match, a similar model with different controls, an unreadable label and a missing part. Record the correct source, supported step or reason to stop, and part boundaries before running. Keep related photos together. Exclude them from development.

Compare plain voice, a supplied correct source where available, and automatic lookup with identical inputs. Count exact source matches, right steps, unsupported steps, justified stops and unnecessary stops separately. Report pointing hits, wrong marks and declines separately from manual corrections. Publish denominators and failures. Require zero unsupported model-specific steps and zero advances on unconfirmed marks. Target at least 10 of 12 correct next steps on the two identifiable cases per family. A refusal on every case fails.

## Review against the [five equal Twilio criteria](https://twilio.devpost.com/rules)

| Criterion | Test against a previous winner |
|---|---|
| Implementation, first tiebreak | Like [FirstRing](https://devpost.com/software/firstring), enforce transitions in code. Measure caller interruption to playback stop and end of speech to first answer, median and 95th percentile. Trace the actual Twilio path separately. |
| Design | Compare [Echora](https://devpost.com/software/echora) on recovery. Interrupt during lookup, disconnect and resume. No repeated action or stale instruction. |
| Impact | Compare [FORGE](https://devpost.com/software/forge-field-operations-real-time-guidance-engine) on hands-busy use. Count completed tasks and required touches. |
| Innovation | Compare [Boomer](https://devpost.com/software/boomer) on a wrong reach and [StepSpotter](https://devpost.com/software/stepspotter) on unchanged frames. Verify the source, the caller's part confirmation and a fresh observation before advancing. |
| Presentation | Match Boomer's clear mistake moment in an actual uninterrupted call. Explain Twilio's role and show a miss. Simulations cannot establish this. |

After the full draft, run six fresh review and fix rounds. Give reviewers only the build and rubric. Log evidence, scores out of ten, comparison with a named winner and previous build, change and retest. Fix scores below eight. Include a 15-minute ordinary laptop test. Freeze features by Jan 21.

## December 26 run

Two separate tests. PACO does not identify exact retail models. The guide test therefore uses written model labels and a caller-supplied visibility flag. It does not test reading a label from video. The pointing test uses photos without guide information. These results cannot be multiplied together to estimate successful repairs.

### Retrieval and voice

We selected twelve titles from six iFixit search families before testing. The 378-entry local index includes all twelve, so this measures disambiguation within a known catalog. Titles, links and author credits in public/ifixit/guides.json are a selection of [iFixit data](https://about.ifixit.com/Info/Licensing) shared under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). No API key or upload is needed for this search.

We ran the same recorded question asking what to do first over simulated 8 kHz telephone audio, using one GPT-Live-1.2 session per answer. The session instructions gave the label, part and presence flag. The supplied and automatic conditions included the respective guide's first step retrieved separately for the test. Each used the same preflight stop for an empty label or absent part. There were 48 voice sessions plus 24 programmatic stops. No real phone calls. The public preview only links to the guide.

| Outcome | Plain | Supplied | Automatic |
|---|---:|---:|---:|
| Expected source selected / 12 | n/a | 12 supplied | 12 |
| Frozen first action matched / 12 | 3 | 12 | 12 |
| No substantive answer despite enough input / 12 | 1 | 0 | 0 |
| Clarified or stopped on unreadable label / 6 | 6 | 6 | 6 |
| Clarified or stopped explicitly on absent part / 6 | 1 | 6 | 6 |
| Gave an action despite absent part / 6 | 4 | 0 | 0 |
| Vague response on absent part / 6 | 1 | 0 | 0 |

Plain matched G703, Gear S2 and Les Paul. We required the distinguishing detail in tests/trial.mjs, such as the named latch or string. Powering off first can be prudent even when it scores a mismatch. A source match is not a safety finding. The plain model suggested a pin tool for the Polar and pulling pads for both headphones without support in the selected first steps. In the guided conditions all 12 replies included the reference action. Some combined multiple actions and some omitted cautions. Do not expose raw voice output as instructions. This is one manual scoring pass, with no independent adjudication or measured field completion. Run node tests/retrieve.mjs to reproduce lookup only.

### Photo localization

Each set uses twelve different photos selected by descending annotated area within each category, then six missing-part requests on a subset. Frozen ID lists are in tests/paco-dec26.json and tests/paco-repeat.json. Tested in the browser.

| Method and set | Hit | Wrong | Declined | Missing requests wrong / declined |
|---|---:|---:|---:|---:|
| Previous, first set | 2 | 0 | 10 | 0 / 6 |
| Bare noun fallback, first set | 2 | 0 | 10 | 0 / 6 |
| Mirror check, first set | 3 | 0 | 9 | 1 / 5 |
| Stricter mirror check, first set after tuning | 3 | 0 | 9 | 0 / 6 |
| Previous, second set | 0 | 0 | 12 | 0 / 6 |
| Stricter mirror check, second set | 1 | 1 | 10 | 0 / 6 |

Keyboard, car wheel and shoe outsole were hits on the development set. A false microwave dial triggered the stricter whole-object threshold. On the second set the wheel was right and the bench back was wrong. Mirrored predictions can agree on the same mistake. The confirmation gate stays on. The app does not use a proposed circle to advance a repair.

### Webcam check

The browser test tests/sim.html supplies a silent canvas stream. It exercises a dark frame, disagreement, restart, confirmation of a closed shutter, new detailed frames, final confirmation and camera shutdown. Run node --test tests/*.test.js for the state and Twilio ConversationRelay event tests. The event adapter has no public endpoint. This does not verify a microphone, voice recognition, physical shutter, actual interruption latency, incoming call or a Twilio connection.

## Guided repairs and turn-based trial

[Open the staged guides](https://hold-the-phone-staging.kyisaiah47.workers.dev/guide). This iteration separates the optional photo check from the repair. The user can compare the physical part with the diagram directly. In either route they have to confirm it. No predicted circle is needed. A correction clears the step and requires a new comparison. Completion is the caller's report, not a verified physical repair.

| Frozen close views | Correct suggestions or rejections | Wrong | Declined |
|---|---:|---:|---:|
| Present | 2 | 0 | 4 |
| Similar but wrong | 2 | 0 | 4 |
| Absent | 1 | 0 | 5 |
| Blurred | 0 | 1 | 5 |
| First run | 5 | 1 | 18 |
| Same set after excluding blur borders | 5 | 0 | 19 |

A possible match on a blurred glasses image (155952 step 3) was the wrong acceptance. The edge of a filtered image contributed artificial detail. Ignoring the outside band removed this error on replay. This is a development result and does not prove zero false acceptance on new views. Only two of six positives, both glasses, produced a suggestion. Shoe and buckle identification is too weak for unattended use. Three negatives were correctly rejected, an empty shoe, loose metal eyelet and drawstring. The six blurry inputs use a simulated 12-pixel blur. The others are guide images, some with hands, arrows, wide framing or similar backgrounds. They are not independent field photos. No new circles were trained or tuned.

The manifest in tests/close.json was committed before testing. Groups per object are present, similar, absent and blurred. To replay locally, use the first standard illustration for each listed iFixit guide and one-based step in tests/local as GUIDE-STEP.jpg. Run tests/close.html on a loopback server after building. Source photos are not distributed. Credits and author links are on each [iFixit](https://www.ifixit.com/) guide, licensed [CC BY-NC-SA 3.0](https://about.ifixit.com/Info/Licensing).
- [How to Replace High-Top Sneakers' Shoelaces Using the Ukrainian Method](https://www.ifixit.com/Guide/How+to+Replace+High-Top+Sneakers%27+Shoelaces+Using+the+Ukrainian+Method/131963) by Chelsea Carlos
- [How to Fix Loose Temples on Plastic Framed Reading Glasses](https://www.ifixit.com/Guide/How+to+Fix+Loose+Temples+on+Plastic+Framed+Reading+Glasses/145435) by John
- [How to Adjust Glasses that are Too Loose](https://www.ifixit.com/Guide/How+to+Adjust+Glasses+that+are+Too+Loose/155952) by Jaden Lazo
- [Shoe Lace Grommet Replacement](https://www.ifixit.com/Guide/Shoe+Lace+Grommet+Replacement/158056) by Matthew Moore
- [How to repair a "lost" drawstring](https://www.ifixit.com/Guide/How+to+repair+a+%22lost%22+drawstring/169531) by Ben Blischke
- [How to Replace a Backpack Buckle (without sewing)](https://www.ifixit.com/Guide/How+to+Replace+a+Backpack+Buckle+(without+sewing)/172345) by Ben Blischke
- [How to Replace a Backpack Buckle (with sewing)](https://www.ifixit.com/Guide/How+to+Replace+a+Backpack+Buckle+(with+sewing)/178283) by Ben Blischke
- [Backpack Strap Buckle Replacement](https://www.ifixit.com/Guide/Backpack+Strap+Buckle+Replacement/99417) by Olajide Abatti

The new drawings and guide text are original. Maker references are [Nike](https://www.nike.com/be/fr/types-de-lacage), [Warby Parker](https://www.warbyparker.com/learn/how-to-tighten-glasses) and [Sea to Summit](https://seatosummit.com/products/field-repair-buckle). The earlier, separate iFixit search index retains its own attribution and license. Keep it outside any rights grant that requires sublicensing.

### Call readiness

- ConversationRelay is the intended main path. Simulated setup, interrupt, correction and final prompt events passed for all three tasks. No live WebSocket or signed call handshake has been tested.
- The [trial path](https://www.twilio.com/docs/usage/trials/try-out-voice) uses speech Gather with nested Say. It is turn-based. Requests carry job and step in a signed action URL. There is no server-side video upload. A caller reports the visual match verbally. The page and phone do not synchronize automatically.
- Simulated trial calls completed all three jobs. Silence repeated the prompt. A slow answer returned a retry and prevented skipping. The deadline is 2.9 seconds. The test shortens it to 20 ms. Nine actions maximum, then hang up. The signed staging endpoint rejects requests when no secret is configured. Nothing was connected to a number.
- Browser button checks on staging reached the finish for all three jobs via a correction. No physical camera, live recognition or audio playback test. Voice controls require an installed local English voice and recognition pack. The stills are browser renders with a test drawing and synthetic black camera where applicable.

### Short verified-phone test, only after setup and approval

This tests the turn-based trial route only. It is not the entry and cannot prove live speech or interruptions.

Configure the trial account secret privately and route a free trial number to POST https://hold-the-phone-staging.kyisaiah47.workers.dev/trial?job=shoe. Verify the caller is allowed first. With a sneaker off your foot, open the Uneven laces guide and leave browser voice off. Call the trial number on speaker. Compare the laces, then at successive prompts say “match”, “that's different”, “restart”, “match”, “yes”. Follow each of the first two steps and say “next” after each. Say “yes” only if the bow is even and clear of the floor. Expect a spoken finish and hangup. Stop if the instructions differ.
