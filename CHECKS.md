# Phase 7 test report

**30 December 2026 · 100 passed, 0 failed, 0 skipped.** Production builds succeeded in the working copy and in a separate clean installation. The second build downloaded the six pinned public model files and produced 45 matching site assets, byte for byte.

Based on the private Phase 6 source at `80a22b54c63e57dc6cfdeeb220beef65323384e1`. The release contains 97 project files and 45 generated site files. The source branch omits dependency folders, generated model and runtime directories, the runnable build, personal files and test downloads.

## Repeat the checks

Use Node.js 24.13 or newer with npm. The verification machine ran Windows, Node.js 26.15.1, npm 11.21.3 and Vite 8.4.6. Open a terminal in the folder with package.json.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run verify
node serve.mjs 4188
```

Open [the translation screen](http://127.0.0.1:4188/#/translate/hi-en). To use the prebuilt ZIP, run only the last command from the extracted pixelforge folder. See [sample test steps](README.md#try-hindi-to-english) and [licences](LICENSES.md).

## What was verified

| Check | Observed result |
| --- | --- |
| Regression suite | All 87 earlier tests passed with the catalogue count updated to include the new working route. |
| 13 Phase 7 tests | Covered language and font detection, reading modes, long and mixed input, stale edits, empty pages, wrapping, Unicode fallback, model digests, runtime bytes, tool routing and real Hindi inference. |
| Clean source | A separate npm ci install followed by npm run verify retrieved the model from the pinned revision. All 100 tests and the production build passed again. |
| Browser translation | Opened the two-page image-only Hindi example in the production site. The local OCR readings reported 92% and 94% confidence. Automatic mode translated both pages. Forced OCR with only page 1 selected returned just that page. |
| Corrections | The source edit blocked the old download. Retranslating page 2 produced “I'm going home today.” Editing the English to “I am going home today.” and declining a replacement preserved that correction. |
| Selectable input | A searchable practice PDF from Phase 6 used its selectable Hindi layer, translated the first two lines and retained the English line. |
| Recovery | An invalid page range disabled processing. Cancel followed by retry succeeded. The damaged practice PDF showed the damaged-file message and the next valid file opened. |
| Actual downloads | Read back the browser TXT and PDF. Both identified the output as Machine translation and retained the first translation and second correction with source-page labels. No added app branding in the text. Both PDF pages rendered in PDF.js and Poppler. |
| Responsive layout | Checked side-by-side editing and a 390 × 844 browser viewport. On the narrow view the boxes stacked, download controls worked, and the document width matched its visible width. |
| Local serving | The server accepted GET and HEAD for the same-origin app, ONNX and WASM assets. POST returned 405. A request for package.json and an invalid model path returned 404. Remote model loading and browser model caching are disabled in the worker. |

## Issues fixed during checks

The first browser run showed the page list in the action label. It now displays the page count. The Hindi OCR engine inserted a zero-width joiner in दिल्ली, which changed the model's output. The translation input now strips joiners between Hindi characters while keeping the displayed source intact. The rerun returned “New Delhi is the capital of India.” Regression tests cover both cases.

## Limits and warnings

These tests used sample documents and a Chromium-based browser. They do not measure general translation accuracy, confirm low-memory behaviour on a real phone or cover Safari and Firefox. Review the English, especially names and numbers. PDF export uses an English font. UTF-8 TXT accepts additional characters. Complicated page layouts are reflowed as text.

Transformers.js warns about the Marian fast tokenizer and possible inaccuracies. Vite reports externalised Node-only imports in the existing qpdf dependency. npm reported an environment proxy setting and a deprecated transitive boolean package. Poppler reported two missing display fonts on the test machine while rendering both English pages correctly. None of these stopped the checks.

## Earlier release evidence

The previous release's detailed manual checks remain in [Phase 6 CHECKS.md](https://github.com/Omraj-1405/PixelForge/blob/80a22b54c63e57dc6cfdeeb220beef65323384e1/CHECKS.md). Those manual tests are separate from this phase's browser tests.
