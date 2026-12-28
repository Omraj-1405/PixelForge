# PixelForge Phase 2 · Verification

Checked on Windows on 28 December 2026 with Node.js 24.24.0 and Vite 8.4.6.

## Automated tests

Both test files passed. The PDF tests create local fixtures with different text, widths and rotation, then reopen exported bytes with PDF.js. A warning about indexing PDF objects is expected from the malformed-file test.

```text
Notices saved in public. Rebuild to include them in dist.
Warning: Indexing all PDF objects
✔ All 25 entries have unique names and the expected group sizes (2.3285ms)
✔ Filters, keywords and empty results (0.7054ms)
✔ Empty, wrong and disguised files are rejected (2.4509ms)
✔ A large file can be checked by reading just its header and trailer (1.0985ms)
✔ Large files load by range with the real PDF.js parser (101.17ms)
✔ Low-memory and file-system errors explain what to try (0.3784ms)
✔ Zoom preserves proportions and keeps very large canvases manageable (0.2896ms)
✔ The new page tools are discoverable without presenting future actions as live (0.1358ms)
✔ Truncated PDF fails the end marker check (0.3571ms)
✔ The real PDF.js parser rejects a forged header and trailer (3.1373ms)
✔ Real sample opens in PDF.js and page dimensions and count are correct (3.4505ms)
✔ Cancelling prevents a pending file from opening (0.2385ms)
✔ A reader password error maps to a clear message and the task is released (0.4148ms)
✔ System follows the OS. Fixed light/dark override it (0.4222ms)
✔ Custom picks readable text for light and dark accent colours (0.2249ms)
✔ Only valid appearance preferences are loaded, even with damaged storage (0.8757ms)
✔ The six Organise links have distinct routes (1.0564ms)
✔ Page ranges preserve ordering and accept spaces and en dashes (0.7968ms)
✔ Moves are immutable and every order is a permutation (0.3514ms)
✔ Invalid jobs cannot create empty, partial or duplicated page trees (0.675ms)
✔ All split modes keep the correct boundaries (0.4943ms)
✔ Merge follows the chosen file order and keeps the original pages intact (151.7568ms)
✔ Rotate adds the angle to existing rotation on marked pages only (10.5469ms)
✔ Extract uses selection order, remove keeps input order and reorder uses every page (12.5933ms)
✔ Split writes distinct PDFs and every ZIP entry matches its preview (19.1388ms)
✔ Unreadable documents and missing pages fail closed (1.6496ms)
ℹ tests 26
ℹ suites 0
ℹ pass 26
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 781.4508
vite v8.4.6 building client environment for production...
transforming...
✓ 446 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                                         0.78 kB │ gzip:   0.45 kB
dist/assets/inter-latin-wght-normal-Dx4kXJAl.woff2     48.25 kB
dist/assets/pdf.renderer.min-BblVeTCm.mjs             121.78 kB
dist/assets/organise.worker-DqAuPIpc.js               430.70 kB
dist/assets/pdf.worker.min-CIqJB0yW.mjs             1,271.91 kB
dist/assets/index-D7j3qXZU.css                         38.19 kB │ gzip:   9.45 kB
dist/assets/pdf.worker.min-BPK52Uye.js                  0.08 kB │ gzip:   0.10 kB
dist/assets/pdf.renderer.min-CZDgJjXo.js                0.08 kB │ gzip:   0.10 kB
dist/assets/index-CueUhzeI.js                         360.22 kB │ gzip: 118.09 kB
dist/assets/pdf-DMamtlx1.js                           443.91 kB │ gzip: 133.28 kB

✓ built in 625ms
```

## Browser checks

The built site ran locally on the Windows computer in the ChatGPT browser. Checks used the bundled sample and artificial test documents. No user PDFs were needed.

| Check | Observed result |
| --- | --- |
| Home and viewer | The two-page sample opened. The viewer displayed all six tool links and the original download control. |
| Reorder | Dragging the second handle ahead of the first put “Seabirds in flight” first. The keyboard arrow button also changed the order. |
| Merge | A single input disabled the result. Adding the downloaded reordered PDF, dragging its cover into first place and expanding its page list worked. The preview showed four pages. |
| Split | The one-page, custom range, fixed size and split-after modes all produced previews. Overlapping ranges blocked export. Switching results showed the second part. |
| Rotate | A left turn on page 2 kept page 1 portrait and rendered page 2 landscape. |
| Extract | Selecting page 2 with Enter produced a one-page result. |
| Remove | Marking both pages blocked the empty result. Unmarking one produced a one-page result. |
| Result files | The browser downloaded a reordered PDF and a split ZIP. An independent read of those downloads found the expected text, rotation and page bounds for every page, including both files in the ZIP. |
| Invalid inputs | A ZIP, empty PDF, disguised file, truncated PDF and password-protected PDF each displayed a specific error. |
| Larger file | A two-page 51 MiB sample padded with PDF comments opened and merged with another file. A memory advisory appeared. Cancelling a new large-file selection kept the previous document. |
| Narrow screen | Checked at 390 and 320 CSS pixels. The split output filename now wraps on the narrower screen. Reordering also worked with the keyboard. |
| Console | No warning or error entries were observed in the browser checks. |

## Limits

These checks cover the Windows in-app browser and simulated phone widths. Physical touch devices, Safari, Firefox and exhaustive testing of arbitrary PDFs remain unverified. The padded sample tests local range reads and cancellation. An image-heavy scan of the same size can require much more memory. The test suite does not certify digital signatures, form fields or secure redaction. Review the saved PDF before sharing it.

Run `npm ci` and `npm test` to run the suite again. See README.md for the browser walkthrough and packaging instructions.
