# Studio verification

**31 December 2026** · 128 tests passed, 0 failed and 0 skipped on the Studio build. Production checks covered 59 routes and 180 files.

## Repeat locally

Use Node.js 24.13 or newer. Run these commands beside `package.json`.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run verify
node serve.mjs 4209
```

The first run prepares the local translation files. A successful verification ends with **Launch checks passed**. Visit [the local site](http://127.0.0.1:4209/).

## What the checks exercise

- [Studio tests](tests/suite.test.mjs) check catalogue search, QR decoding, image sizing and brush behaviour, Word and spreadsheet data, PDF editor exports and shipping labels.
- [Launch tests](tests/launch.test.mjs) check routes, metadata, legacy links and the service worker. [Production checks](scripts/check-launch.mjs) inspect static assets, page titles, offline packs and model integrity.
- The other [test suites](tests) exercise the viewer, page tools, conversion, editing, protection, OCR, translation and batch processing. Tests use generated examples.

## Five-minute browser check

| Action | Expected result |
| --- | --- |
| Choose **Try a sample**, then **Reorder**. Move page 2 first and download. | The saved file opens with the seabirds page first. |
| In **Edit PDF**, draw a shape and add text. Undo once, redo, export and reopen. | Both changes appear in the saved PDF. |
| In **Cyber Café**, search for “photo resize”. | The helper suggests an image tool. |
| Create a QR code from **PixelForge test**, save it and read the image. | The reader returns the original text. |
| Start **Web photo** in Workflow Builder. Save the recipe and reopen it. | The resize and compression settings return without the original photo. |

A passing build covers the tested cases. It cannot guarantee exact reproduction of arbitrary PDFs, scans or Office layouts. Responsive viewport checks do not cover every physical phone or printer. Check actual outputs before printing or filing forms.

[Previous release checks](https://github.com/Omraj-1405/PixelForge/blob/phase-9-launch/CHECKS.md)
