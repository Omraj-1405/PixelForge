# Phase 8 checks

**30 December 2026 · 114 passed, 0 failed, 0 skipped.** The production build succeeded on Windows with Node.js 26.15.1 and npm 11.21.3. A separate folder with a fresh npm installation and the previously verified model files passed all 114 tests and produced the same 50 site files byte for byte. Both runs rechecked the public model digests.

The release contains 112 project files and 50 built site files. The service worker lists 34 core files (9.2 MB), six OCR files (16.2 MB) and nine translation files (138.2 MB). The worker itself is the remaining site file. The GitHub source excludes the generated site, model weights, installed packages and personal test files.

Based on the private [Phase 7 snapshot](https://github.com/Omraj-1405/PixelForge/tree/4594ac50103b5bf139ffe1ea8874e941ab843171). The 97 Phase 7 source files were checked against the preceding release before changes. The previous [test report](https://github.com/Omraj-1405/PixelForge/blob/4594ac50103b5bf139ffe1ea8874e941ab843171/CHECKS.md) records the earlier results.

## Repeat the checks

From the folder with package.json, use Node.js 24.13 or newer and run the following commands. The first source setup needs the packages and translation assets. The prebuilt release ZIP only needs the final command.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run verify
node serve.mjs 4192
```

Open [Home](http://127.0.0.1:4192/). The focused command for the new tests is `node --test tests/pro.test.mjs`. Full verification collects licences, checks model data, tests all phases, builds with Vite and generates the static offline list. The release packaging command `npm run bundle` reruns verification, writes an archive and reads its entries back. It refuses to overwrite an existing ZIP.

## Automated coverage

All 14 new Phase 8 tests passed in the focused run. They cover the 25 tool guides and batch guide, clean tool-name storage, history, unavailable storage, compatible handoffs, keyboard guards, batch selection, continued work after a file error, cancellation, retry numbering, same-name files, the manifest, optional packs, an offline reload and cache ownership. An initial cache test used an incorrectly formed fixture. It now exercises an actual stale version and confirms that another app's cache stays untouched.

A separate logic check covered 26 catalogue routes and 554 source and destination combinations. A simulated 40-item queue retried 10 errors and kept the original numbering. This check exercised routing and queue logic, separate from real PDF tests.

## Browser checks on the production build

| Check | Observed result |
| --- | --- |
| Offline readiness | Cached the workspace and both language packs on a separate loopback port. Stopped that server, confirmed a direct request failed, then reloaded the working app from its browser cache. Removed the optional test packs after use. |
| OCR and translation | Opened the two-page Hindi example while offline. OCR reported 92% confidence on the sample. Translation produced “India is a beautiful country. New Delhi is the capital of India.” This single example does not measure general accuracy. |
| Favourites and history | A star survived reload. Recent tools showed Compress then Rotate in most-recent-first order and could be cleared. B, F, R and Escape worked. |
| Batch | Ran all seven operations. Tested previews, single-page ranges, a broken file between valid PDFs, cancelling OCR and retrying unfinished work. Successful items stayed available. |
| Download bytes | Reopened the downloaded batch ZIP independently with fflate and pdf-lib. Only entries numbered 001 and 003 were present. Their two pages each had rotations of 90° and 180° respectively. The separately downloaded rotated example had 90° on both pages. |
| Continue with another tool | Downloaded a rotated PDF and then opened that result in Compress. Merged two inputs and sent the four-page PDF to Compress. Passed both page JPGs to Images to PDF and created a two-page PDF. |
| Narrow layout | At 390 × 844 CSS pixels in a desktop browser, tried the home page, merge, handoff and batch rotation. No horizontal page overflow appeared in these checks. |

## Limits

- The narrow-window check is an emulation. Physical phones, native OS installation and a multi-browser matrix remain unverified.
- The optional resources need sufficient browser storage. A cleared site, changed browser profile or different address can require a new cache. Use both language packs for offline scanned Hindi.
- Large batches keep completed results in memory. Saving smaller groups reduces peak memory. The archive contains successful outputs only.
- PDF edits can affect digital signatures. Keep the source. OCR and machine translation need human review. The existing Marian tokenizer may give inaccurate results. These tests cover examples and do not certify all documents or browsers.
- No document data goes into the tool history. The service worker only caches matching build assets and ignores form submissions, unknown URLs, queries and other sites. A static example PDF ships with the site.

Vite reported externalised Node-only imports from qpdf-wasm. npm warned about the environment's proxy setting and a deprecated transitive boolean package. The Marian tokenizer warning remains. Neither build stopped on these warnings.
