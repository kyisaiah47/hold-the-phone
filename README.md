# Hold the Phone

[Try the browser preview](https://hold-the-phone-staging.kyisaiah47.workers.dev/)

Pick a photo or start the camera. Type the object and part, such as “laptop keyboard”, and select **Find it**. The camera stops when the picture freezes. The first search downloads about 180 MB of software and model data from this site and Hugging Face. The picture and phrase stay in your browser. You can also tap the part without downloading the model.

**Check the circle yourself.** The model sometimes selects the wrong spot. Tap to move it, then choose **Yes, that’s the part**. Moving a confirmed circle cancels confirmation. Clear it if unsure. Only the reviewed coordinates are available through the confirmed selection. The part finder gives no instructions. A separate webcam check offers a guided shutter test. Phone calls are off.

## Confirmation and pointing checks, December 26, 2026

A hit means the circle center falls inside the PACO reference rectangle. A wrong spot is a circle outside it. A decline leaves the photo unmarked. The app asks for confirmation even on manual placements.

| Photo set | Method | Hits | Wrong spots | Declines |
|---|---|---:|---:|---:|
| Original 22 | Earlier | 9 | 5 | 8 |
| Original 22 | Revised | 7 | 0 | 15 |
| New 15 used in development | Earlier | 0 | 5 | 10 |
| New 15 used in development | Revised | 0 | 0 | 15 |
| Held-out 12 | Earlier | 4 | 2 | 6 |
| Held-out 12 | Revised | 1 | 0 | 11 |

**Independent check.** The 12 held-out photos were separate from the 15 used for development. Only the remote control buttons got a correct circle in the revised version. The model left 11 unmarked, including a laptop screen, knife handle and bench seat that the previous method got right. The earlier two wrong spots were the mug handle and chair back. Both methods declined five additional requests for missing parts. After the first load, the revised searches took about 2.1 to 4.2 seconds here. One hit is too little evidence to trust automatic pointing. Manual correction and confirmation are essential.

On the original 22, the revised checks removed five errors but also lost the spoon handle and table leg. On the next 15, both versions missed every opportunity for a correct circle. The revised version declined all 15 and declined five more requests for absent parts. We used this set to develop the object check, so it is not an independent evaluation.

### Five original misses

- The bicycle proposal covered nearly half the photograph, far beyond the handlebars.
- The bench proposal covered much of the bench behind a hydrant. The model scored the whole bench and leg almost equally.
- The knife handle was obscured by a hand. The circle fell along the blade toward the apple.
- The microwave dial proposal spanned the appliance instead of the narrow control strip.
- The scissors blade proposal fell on the handle end of the scissors.

We now require a clear object, reject competing objects, and check that the point is inside the object. The first word is used as the object label, so compound names can fail. A second pass enlarges small objects when the initial result is weak. The photo stays in the browser. This reduces guesses and can leave many photos unmarked.

### Earlier browser results

The earlier version placed the circle center inside the reference box on 9 of 22 pictures. It pointed outside on 5 and declined 8. Of 14 circles drawn, 9 were hits. The first request took 5.56 seconds. The next 24 took a median of 2.10 seconds on the test Mac. Phone speed and camera accuracy are unknown.

| Target size | Hits | Wrong spot | No circle |
|---|---|---|---|
| Small, 12 photos | Car tail light, lamp shade, spoon handle, laptop keyboard | Bicycle handlebars, bench leg, knife handle, microwave dial | Mouse scroll wheel, jar rim, scissors screw, clock hand |
| Larger, 10 photos | Bicycle wheel, bench seat, table leg, laptop keyboard, mirror frame | Scissors blade | Chair back, remote buttons, bag handle, phone back cover |

The model declined all three extra requests for a microwave dial on photos of a mouse, a bicycle and a bench. Three checks cannot establish a false alarm rate.

We selected photos outside our earlier test set using PACO-LVIS validation labels, COCO license IDs 4 and 5, and part box size. Small boxes cover less than 6% of the frame and larger ones cover 6–32%. The first pass hit 3 of the 12 small targets. We used those results to change the confidence threshold and reject boxes scored at least as strongly for the object as for the part. These are development results. We do not know whether the pretrained model saw the photos in training. A box can include background, particularly on curved or thin parts. A hit does not establish that the correct physical component is safe to touch.

## Run locally

Run `node --test tests/selection.test.js` for the selection checks. Run `npm ci --ignore-scripts`, then `npm run build`. Serve only `public` for the app, for example with `python3 -m http.server 8080 --bind 127.0.0.1 --directory public`.

For the benchmark, use [PACO](https://github.com/facebookresearch/paco) validation annotations and the corresponding [COCO](https://cocodataset.org/) images named by numeric ID with a .jpg suffix. See tests/cases.json, tests/large.json, tests/fresh.json and tests/holdout.json for IDs and exact prompts. Run `python3 tests/prepare.py /path/to/paco_lvis_v1_val.json /path/to/photos`. Serve the repository locally on loopback only, open tests/score.html and press Run local test. For the newer test, append `paco-dec26.json paco-repeat.json` to the prepare command. No test photos or annotations are published with this app.

## Credits

[Google OWL-ViT](https://huggingface.co/google/owlvit-base-patch32) via [Xenova's ONNX conversion](https://huggingface.co/Xenova/owlvit-base-patch32), Transformers.js, ONNX Runtime Web and Gabarito Latin from Fontsource. License notices are included in the build.

## Guide search and camera recovery

[Try the repair desk](https://hold-the-phone-staging.kyisaiah47.workers.dev/help) and [read the test results](EVALUATION.md). The index contains selected titles and credits from iFixit, not full manuals. A text match can still be the wrong variant. A search stays local until you follow an external link. Camera recovery is one narrow trial for a black webcam with a physical privacy shutter. Voice requires local recognition and a local English voice. Buttons work without speech support.

Run `node --test tests/*.test.js` and `node tests/retrieve.mjs`. For browser checks serve the project on loopback and open tests/sim.html. Its only video comes from a generated dark and light pattern. The Twilio protocol adapter is offline.

The voice experiment is separate from the public site and disabled by default. It uses Python, numpy, aiortc, PyAV and macOS file-only speech synthesis. The job manifest comes from `node tests/retrieve.mjs --jobs`. Supply local, permitted iFixit guide JSON files in tests/local named by numeric guide ID. The three positions per case in tests/voice.py are plain, supplied and retrieved. A rerun needs a separate check of free quota and authorization. Never put a credential in this repository.
