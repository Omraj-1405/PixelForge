# Phase 5 verification

**29 December 2026 · 74 tests passed, 0 failed. The production build succeeded.**

The working copy started from Phase 4 (61 source and project files). The Phase 5 source list contains 72 files. Generated site files are included in the runnable ZIP only. No new dependencies were added for this phase.

## Reproduce the checks

On Windows use Command Prompt in the folder containing `package.json`. The checks ran with Node.js v26.15.1, packages installed from the local npm cache and Vite 8.4.6. A fresh development installation can use `npm ci`. To run all the checks and build, use `npm run verify`. The individual steps are below.

```sh
node tests/collect-notices.mjs
node --test --test-reporter=spec tests/home.test.mjs tests/organise.test.mjs tests/convert.test.mjs tests/edit.test.mjs tests/security.test.mjs
node node_modules/vite/bin/vite.js build
node serve.mjs 4179
```

PDF.js reported indexing during the malformed PDF check. Vite warned about the Node modules `node:fs/promises` and `module` referenced by the WebAssembly package. The browser worker ran the password, metadata and watermark operations successfully in the built app.

## Browser and output checks

Used the production site on [localhost](http://127.0.0.1:4179/), practice files and built-in examples. See the [testing guide](README.md#try-the-five-security-tools) to repeat the workflows.

| Check | Observed result |
| --- | --- |
| Protect | A mismatch prevented submission. The protected two-page download required a password. Poppler pdfinfo reported AES-256 with the practice password and rejected opening the file without it. A Hindi passphrase also worked. |
| Unlock | A locked file handed off from Home and from Redact PDF without needing to be picked again. A wrong password gave an error and no download. The correct password produced an unencrypted two-page copy. A plain PDF was rejected by Unlock. |
| Redact | Drew on page 1, undid and redid, added a second area on page 2 using sliders and downloaded the reviewed copy. Each page contained one RGB image. PDF.js read zero text items and zero annotations on both pages. Both marks were visible on reopening in Poppler. |
| Rotation and crop | A reverse drag on a 90-degree rotated and cropped sample covered the intended word on the rendered export. |
| Metadata | Changed title and author, checked the saved fields, then cleared all. Reopened the two-page copy. All six fields were empty and the original document Info and catalog XMP were absent. |
| Watermark | Ownership confirmation was required. After removing the second sample mark, the first page retained its mark. PDF.js found SAMPLE only on page 1. A file without separate marks offered no removal. |
| Small display | Checked redaction controls, preview and Unlock at 390 × 844. No document-wide horizontal overflow appeared. Changing selections reset redaction confirmation. |
| Regression | Home showed 21 active tools. The Phase 4 editor added a stamp and produced a preview with a PDF download link. |

These checks used one browser engine with desktop and simulated mobile sizes. They do not cover every browser, physical device, file format or memory condition. This is a development test record. There has been no independent security audit. Open exported files and review every page before sharing. Redaction permanently changes the selected pixels in a new, image-only file. It cannot find missed areas. Clearing document properties leaves page and attachment content intact.

## Automated run

The following is the test output with local paths, dependency warnings and the build asset list omitted.

```text
✔ Only the twenty-one implemented tools have routes (1.1078ms)
✔ Image checks reject empty, disguised and incomplete inputs (0.744ms)
✔ Image layout preserves aspect ratio, paper, centring and minimum margins (0.3558ms)
✔ Two PNGs become two PDF pages with no text or branding (96.2416ms)
✔ ZIP page names cannot produce subdirectories, traversal or suffix collisions (0.6225ms)
✔ Archive contains the exact image bytes in selection order, including Unicode names (5.3995ms)
✔ An archive that requires ZIP64 is rejected before reading data (0.2195ms)
✔ Text reconstruction handles spaces, empty line boundaries and Unicode (0.2103ms)
✔ TXT keeps chosen order, marks empty pages in the UI and refuses all-scan output (17.8604ms)
✔ Every compression preset preserves selectable text, page size and rotation (176.6674ms)
✔ qpdf recompresses photos differently at Medium and High, preserving page text (265.9831ms)
✔ No unsupported preset or invalid byte stream is silently accepted (8.2405ms)
✔ Each edit card leads to a real editing mode (1.3118ms)
✔ Edits, moves, deletion, undo, redo and branching have independent snapshots (1.0562ms)
✔ Bad ranges, invalid content and unavailable glyphs give actionable errors (1.3068ms)
✔ Selected pages are ordered and numbered consecutively from the requested start (0.8163ms)
✔ Large rotated marks and tall photos stay inside the visible page (0.901ms)
✔ Crop and rotation agree with the independent PDF.js viewport in all four orientations (112.275ms)
✔ A supported original line really changes in extracted text (14.7219ms)
✔ An oversized, stale or unknown replacement cannot be written (6.1047ms)
✔ Unsupported streams and scans do not offer text replacement (4.8364ms)
✔ Text, choice, radio and check fields remain fillable after download (22.6364ms)
✔ Unsupported fields stay out of the options, invalid choices are rejected (6.9024ms)
✔ Numbering, header and footer, stamp and watermarks land on the intended pages only (14.5021ms)
✔ A sticky note is a real comment that supports Unicode (4.9472ms)
✔ Images, signatures, highlights and pen strokes survive the PDF writer (15.2304ms)
✔ An empty edit list and a broken input do not produce downloads (0.3789ms)
Warning: Indexing all PDF objects
✔ All 25 entries have unique names and the expected group sizes (1.2634ms)
✔ Filters, keywords and empty results (0.221ms)
✔ Empty, wrong and disguised files are rejected (0.6375ms)
✔ A large file can be checked by reading just its header and trailer (0.4516ms)
✔ Large files load by range with the real PDF.js parser (80.4258ms)
✔ Low-memory and file-system errors explain what to try (0.3152ms)
✔ Zoom preserves proportions and keeps very large canvases manageable (0.2273ms)
✔ The new page tools are discoverable without presenting future actions as live (0.1275ms)
✔ Truncated PDF fails the end marker check (0.3164ms)
✔ The real PDF.js parser rejects a forged header and trailer (1.5056ms)
✔ Real sample opens in PDF.js and page dimensions and count are correct (1.4376ms)
✔ Cancelling prevents a pending file from opening (0.1164ms)
✔ A reader password error maps to a clear message and the task is released (0.1273ms)
✔ System follows the OS. Fixed light/dark override it (0.1581ms)
✔ Custom picks readable text for light and dark accent colours (0.0778ms)
✔ Only valid appearance preferences are loaded, even with damaged storage (0.2106ms)
✔ The six Organise links have distinct routes (1.3867ms)
✔ Page ranges preserve ordering and accept spaces and en dashes (0.4812ms)
✔ Moves are immutable and every order is a permutation (0.2581ms)
✔ Invalid jobs cannot create empty, partial or duplicated page trees (0.628ms)
✔ All split modes keep the correct boundaries (0.1983ms)
✔ Merge follows the chosen file order and keeps the original pages intact (123.7681ms)
✔ Rotate adds the angle to existing rotation on marked pages only (19.1445ms)
✔ Extract uses selection order, remove keeps input order and reorder uses every page (18.6982ms)
✔ Split writes distinct PDFs and every ZIP entry matches its preview (17.3933ms)
✔ Unreadable documents and missing pages fail closed (1.9474ms)
✔ All five security cards are reachable, with no extra enabled phases (1.5823ms)
✔ Reject missing, different, truncated and unsafe password input (0.7548ms)
✔ Protected file needs a password in independent PDF.js and reopens with the supplied one (309.6ms)
✔ Wrong password yields only a generic error and no unlocked output (88.8949ms)
✔ Unlock round trip preserves pages and leaves the protected file intact (109.9189ms)
✔ Spaces and punctuation remain part of a password (150.9606ms)
✔ A damaged PDF cannot be protected or mistaken for a locked input (11.7998ms)
✔ Document property edits preserve Unicode and discard conflicting XMP, dates and custom fields (27.8095ms)
✔ Clear all removes document Info and catalog Metadata without library branding (15.4336ms)
✔ Updating properties keeps the four fillable sample fields (55.1154ms)
✔ Remove only the selected separate Phase 4 watermark and keep original text (14.0692ms)
✔ Ordinary text, stamps and mixed tagged streams are never treated as separate watermarks (5.3436ms)
✔ A separate Watermark annotation can be removed without removing a sticky note (11.5924ms)
✔ Image watermarks are separate objects and the removal leaves the underlying page (28.1503ms)
✔ Reverse drags and page edges round outwards and invalid boxes fail closed (0.4672ms)
✔ Transparent hidden colour is discarded and masked data is zero before encoding (0.1807ms)
✔ Redacted output has only RGB pages, verified black pixels and no copied text or annotations (3.0803ms)
✔ Invalid page, empty selection, incomplete rendering and wrong page order are rejected (0.6564ms)
✔ Rotation and crop survive property editing and watermark removal (13.3768ms)
✔ A Unicode passphrase opens consistently in both local readers (270.4929ms)
✔ Separate tagged streams from another producer can be removed without an app tag (18.3698ms)
ℹ tests 74
ℹ suites 0
ℹ pass 74
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1918.6748
vite v8.4.6 building client environment for production...
✓ built in 788ms
```
