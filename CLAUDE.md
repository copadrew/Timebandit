# Notes for Claude

Claude Code reads this file at the start of every session in this repo. Keep it short and current. This repo is **public**, so nothing private goes here: no emails, orders, passwords or keys.

## How to work with the owner
- **Always be truthful.** If you can't give a truthful answer, say the word **"coke"**.
- Keep answers short and plain. The owner often types quickly from a phone, so read requests generously.
- Devices: a Samsung Galaxy Ultra phone (Chrome) and a Windows PC. Anything built should work on both.
- **Merging:** open a draft PR, then wait for the owner to say "Merge PR N" before merging.
- Before saying something works, test it. Say what was tested (e.g. an emulated Galaxy in Playwright) and what wasn't (e.g. a real phone).

## The site
Static pages on GitHub Pages from `main`: https://copadrew.github.io/Timebandit/
No build step and no server. Each app lives in its own folder:

| Folder | What it is |
|---|---|
| `/` (`index.html`) | Timebandit employee time keeper (the original app) |
| `dust/` | Maricopa County **Rule 310** dust-control daily log. On-device storage; signatures; PDF/CSV export; print (single log, date range, blank form); works offline |
| `facescore/` | "Face Score": a **for-amusement-only** selfie symmetry/proportion score. 18+/consent gate; photos never leave the device; live camera on phone and PC; save or print the score card |
| `photogrammetry/` | Photogrammetry helper (`geo.js` + tests) |

## Conventions
- Each app is one `index.html` plus small JS files. Libraries are vendored in `vendor/`, so there are no CDN scripts (they must work offline).
- `dust/`: after changing any app file, bump `CACHE` in `dust/sw.js`, or phones keep the old version.
- Tests: `node --test dust/test/*.test.js facescore/test/*.test.js photogrammetry/test/*.test.js`
- Browser checks: Playwright is preinstalled in the cloud container. Serve with `python3 -m http.server` and emulate the `Galaxy S9+` device. For camera tests, use Chromium's fake camera flags.

## Ideas not started
- Dust log: a monthly subscription that pays crews part of the fee as an incentive to fill in logs. This needs accounts, a database and payments (e.g. Stripe), which is a much bigger build.
