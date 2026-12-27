# 3D stage contract (Hold the Phone)
`stage.js` exports `createStage(container, {repair, reducedMotion=false})` -> object:
- `parts`: array of part ids in the model. `views`: array of view ids.
- `look(viewId, {ms})`: camera glides to that side. Always an uncluttered, readable angle of the part. User can also drag to turn and pinch/wheel to zoom within safe limits; after a user drag, `look` still takes over smoothly.
- `symptom(causeId|null)`: shows the FAULT itself, looping (e.g. water spilling into the overflow tube).
- `demo(stepId, 'right'|'wrong'|'still')`: loops a 3-5 s demonstration, moving the exact part. 'right' ends in the correct state; 'wrong' makes the common mistake and shows its physical consequence. 'still' = start pose, waiting.
- `finish(stepId)`: plays the right move once and STAYS there; later steps start from it. `reset()`: healthy start.
- `focus(partIds|null)`: those parts full colour, the rest gently pale (never hidden, never dark). `ghost(partIds)`: extra see-through, to look inside.
- `anchor(partId)` -> `{x,y,visible,r}` in CSS pixels of the container (r = apparent radius). My code draws every label, ring, tick and cross. DO NOT draw any text, arrows, rings, buttons or UI in the 3D.
- `onPick(cb)`: cb(partId) on tap (not drag). Generous hit areas for tiny parts.
- `sim(name, value)`: live values for direct manipulation (listed per repair), value 0..1.
- `insets({top,right,bottom,left})`: CSS pixels covered by my panels; keep the subject centred in what is left.
- `resize()`, `pause()`, `resume()`, `dispose()`, `stats()` -> {fps,triangles,calls}. `seek(t)` freezes the current loop at t seconds for screenshots.
- Transparent canvas background (my page colour shows through) with a soft contact shadow. Render only when something moves. Pixel ratio cap 2. No network loads, no eval (strict CSP: script-src 'self', no inline styles attribute needed except style properties set from JS).
Each repair lives in its own file `repairs/<repair>.js` exporting `build(ctx)`; `stage.js` loads it with dynamic import so only one model is downloaded.
`node build.mjs` bundles with esbuild to `dist/` (ESM, split, minified).
`demo.html` = plain test page: pick repair, view, step, right/wrong. Not part of the product.
