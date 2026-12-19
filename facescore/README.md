# Face Score (for amusement only)

A just-for-fun web app that gives a selfie a 1–10 "face score" from facial symmetry and a few classic proportion rules.

**This is not a measure of attractiveness.** Beauty isn't something a formula can measure. The score depends heavily on camera angle, lens, lighting and expression.

## Privacy
- Everything runs in the browser. Photos are never uploaded or saved.
- Users must tick a box confirming they are 18+ and are using their own photo, or one they have permission to use.

## How it scores
Face detection and 68 landmark points come from [face-api.js](https://github.com/vladmandic/face-api) (MIT), using the tiny face detector and the 68-point landmark model. Both are vendored in `vendor/` and `models/`.

`score.js` compares the landmarks against these measures:

| Metric | What | Weight |
|---|---|---|
| Symmetry | Left/right landmark pairs mirrored across the face midline | 2× |
| Eye spacing | Inner-eye gap vs eye width | 1× |
| Facial fifths | Face width vs eye width | 1× |
| Mouth width | Mouth vs nose width | 1× |
| Lower thirds | Nose-to-mouth vs mouth-to-chin | 1× |
| Lip balance | Lower vs upper lip | 1× |

The targets are classic artistic proportion rules, adjusted for where the landmark model places its points. For example, its eye corners sit slightly inside the visible eye and its nose points sit at the nostrils.

## Run / test
```
python3 -m http.server   # then open /facescore/
node --test facescore/test/*.test.js
```
