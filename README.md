# Hold the Phone

[Try the browser preview](https://hold-the-phone-staging.kyisaiah47.workers.dev/)

Pick a photo or start the camera. Type the object and part, such as “laptop keyboard”, and select **Find it**. The camera stops when the picture freezes. The first search downloads about 180 MB of software and model data from this site and Hugging Face. The picture and phrase stay in your browser. You can also tap the part without downloading the model.

**Check the circle yourself.** The model sometimes selects the wrong spot. Tap to move it or start over. This experiment offers no repair instructions or calls.

## Browser results, December 26, 2026

The final version placed the circle center inside the reference box on 9 of 22 pictures. It pointed outside on 5 and declined 8. Of 14 circles drawn, 9 were hits. The first request took 5.56 seconds. The next 24 took a median of 2.10 seconds on the test Mac. Phone speed and camera accuracy are unknown.

| Target size | Hits | Wrong spot | No circle |
|---|---|---|---|
| Small, 12 photos | Car tail light, lamp shade, spoon handle, laptop keyboard | Bicycle handlebars, bench leg, knife handle, microwave dial | Mouse scroll wheel, jar rim, scissors screw, clock hand |
| Larger, 10 photos | Bicycle wheel, bench seat, table leg, laptop keyboard, mirror frame | Scissors blade | Chair back, remote buttons, bag handle, phone back cover |

The model declined all three extra requests for a microwave dial on photos of a mouse, a bicycle and a bench. Three checks cannot establish a false alarm rate.

We selected photos outside our earlier test set using PACO-LVIS validation labels, COCO license IDs 4 and 5, and part box size. Small boxes cover less than 6% of the frame and larger ones cover 6–32%. The first pass hit 3 of the 12 small targets. We used those results to change the confidence threshold and reject boxes scored at least as strongly for the object as for the part. These are development results. We do not know whether the pretrained model saw the photos in training. A box can include background, particularly on curved or thin parts. A hit does not establish that the correct physical component is safe to touch.

## Run locally

Run `npm ci --ignore-scripts`, then `npm run build`. Serve only `public` for the app, for example with `python3 -m http.server 8080 --bind 127.0.0.1 --directory public`.

For the benchmark, use [PACO](https://github.com/facebookresearch/paco) validation annotations and the corresponding [COCO](https://cocodataset.org/) images named by numeric ID with a .jpg suffix. See tests/cases.json and tests/large.json for IDs and exact prompts. Run `python3 tests/prepare.py /path/to/paco_lvis_v1_val.json /path/to/photos`. Serve the repository locally on loopback only, open tests/score.html and press Run local test. No test photos or annotations are published with this app.

## Credits

[Google OWL-ViT](https://huggingface.co/google/owlvit-base-patch32) via [Xenova's ONNX conversion](https://huggingface.co/Xenova/owlvit-base-patch32), Transformers.js, ONNX Runtime Web and Gabarito Latin from Fontsource. License notices are included in the build.
