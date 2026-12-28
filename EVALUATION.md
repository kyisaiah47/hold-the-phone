# Test results

Last run: December 27, 2026, on the [staging site](https://hold-the-phone-staging.kyisaiah47.workers.dev/) unless noted. Older results are linked at the end.

**Short version:** the repairs work start to finish by browser voice on free AI models. No real phone call has been made, and nobody outside the project has done a real repair with it.

## Current results, free models

The app now runs on Cloudflare's free daily allowance. The paid OpenAI and Anthropic keys are switched off.

| Test | Result |
|---|---|
| Rule tests, `npm test` | 61 of 61 passed |
| Understanding our own 92 sentences | 86 of 92 on the evening of December 27, 89 of 92 that morning. Middle reply 2.0 s, against 0.5 s. Two of the six misses came from the free model answering too late |
| The same 92, paid models | 89 of 92 |
| The same 92, word matcher only | 70 of 92 |
| Understanding 60 held-out sentences | 53 of 60 on the free models. In five of the seven misses the word matcher had to answer, because the model was too late or failed. Paid models scored 59, and 57 in a run before it |
| Cabinet by computer voice, staging | Clean, 10 of 10 turns. Middle wait 3.0 s, slowest 4.5 s. Also clean on the build before, 4.8 and 5.9 s |
| Toilet by computer voice, staging | Clean, 18 of 18 turns. Middle wait 4.6 s, slowest 10.6 s. On the build just before the last fix. On the current build it was only checked in text, also clean, because a third voice run would have passed our visitor limit |
| Sewing machine by computer voice, staging | Clean, 12 of 12 turns, after a fix. Middle wait 4.3 s, slowest 7.3 s. The run before the fix went wrong from its second sentence |
| Reaching the visitor limit on staging | The page says "Listening is off. Tap an answer or type below." A typed toilet case still reached the right cause |
| Paid keys while `PAID_AI` is off | Never called, whatever else fails |
| Simulated Twilio connection, local | 47 of 47 passed, including calling back into a repair, a dropped line that rejoins, a failed session that connects once more, and a check that we send only message types Twilio accepts. This is not a call. Not rerun since the last sewing fix |
| Cost of one pass over 92 sentences | 1,304 of the 10,000 free units a day |

Free listening is slower than the paid version was: 3.0 to 4.6 s for a usual reply on the evening of December 27 and 2.0 to 3.5 s earlier that day, against 1.5 to 1.7 s. The free service was slow that evening. The two reading tests also ran at the same time as each other, which may have added to their waits. They ran on the build just before the last fix. On a real call Twilio does the listening, so those waits do not carry over. Real call timings are unknown.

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
- When the free model takes longer than 4.5 s, the word matcher answers instead. It misses sentences that say two or three things at once.
- "Can't tell" was taken as a no in two test sentences.
- Five newer lines about replacing a flapper have no recording, so the web page reads them in the device's own voice. The phone line is not affected.
- With the paid models, the slowest sentence in the reading test took 6.7 s. On the free ones it was 2.6 s in the morning. In the evening some passed our 4.5 s limit and fell back to the word matcher.

**About the 60 held-out sentences:** the first run scored 58. We then fixed rules after seeing the misses, so later scores are no longer a clean blind test.

## Failures found by voice and fixed

Moving to the free models exposed five more, all fixed:

- "Yes, it's unplugged" was filed as a general answer, so the sewing repair asked again and every later answer landed on the wrong question. Plain words now count. "It's not unplugged" still does not.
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

- A real call or a live ConversationRelay connection. Calling back and rejoining are only simulated
- Real people, strong accents, or real room noise
- The models beside every brand of toilet, hinge or machine

## Review rounds

Each round is a fresh AI reviewer who has not seen earlier scores.

| Round | Technology | Design | Impact | Idea | Presentation | Total |
|---|---:|---:|---:|---:|---:|---:|
| 7 | 4 | 6 | 5 | 8 | 2 | 25 of 50 |
| 8 | 5 | 7 | 4 | 7 | 3 | 26 of 50 |
| 9 | 7 | 7 | 6 | 7.5 | 4.5 | 32 of 50 |

Round nine expected 40 of 50 once there is a real call and a film. That is a guess by the reviewer, not a score. It found, and we then fixed (these fixes have not been scored):

- "No, I smell gas" and "it's not working, sparks came out" did not stop the repair. A "no" now only cancels a warning when it is about the danger itself, such as "no smoke".
- Getting a shock, cutting a finger, something burning, a tank with a crack in it and water running over onto the floor were missed.
- "It is higher now" at the water level check counted as fixed when only the word matcher was listening.
- A pause could trap the caller. News about the repair now wakes it, and "something else" or "start over" leaves it.
- Callers with no page open were told to tap. They now hear a version with nothing to tap.
- "I'm not sure" went round between the same questions. Each question now gets a second chance, then the line stops asking and waits.
- A failed ConversationRelay session ended the call. It now connects once more and keeps the place. A slow answer starts with "One moment." Both are only simulated until there is a real call.

Still open from round nine: no real call, number or film.

Round eight found, and we then fixed:

- "I plugged it into the outlet" set off the electrical stop, and nothing worked after it. Now only faults such as sparks or bare wires do, and "start over" always works.
- Water spraying from a pipe was not treated as danger. It is now.
- A call ends after 20 minutes, but two checks take about half an hour. The voice now says you can hang up, and the same number comes back to the same question. A withheld number starts fresh.
- Joining a call to the page forgot the repair in progress. The call now brings it along.
- The phone never said its own code. It does now, when asked.
- A worn flapper was a dead end. The caller is now told to get the same size, and the steps carry on when they have it.
- The word matcher took "no water goes into the tall tube" as water going in. Our own new test found this one.

Round seven found, and we then fixed:

- After the sewing test, going back or changing an answer could return to the needle with the plug still in. The app now waits for the machine to be unplugged.
- The phone connection sent a message type Twilio does not accept.
- Front loading machines now stop before the bobbin steps.
- A toilet valve that turns the other way now ends with the screw put back, instead of eight turns in reverse.
- The flapper steps now say to unclip the chain, as the model shows.

Still open: nobody can call it on a real number, and the entry film waits for that call.

See [how we compare with past winners](COMPARE.md).

Older photo-matching experiments are in [earlier tests](docs/EARLIER-TESTS.md).
