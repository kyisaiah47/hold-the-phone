# What would make the line worth calling?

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
