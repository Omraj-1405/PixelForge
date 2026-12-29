# PixelForge Phase 4 verification

The starting point was the private `phase-3-convert` branch at `eccdb380b8e0daa69761ce122c4424bc87ecee65`. The local copy matched its 49 source files before editing. The Phase 4 package lists 61 source files including the documentation, notices and tests.

## Reproduce the checks

On Windows, open the extracted folder containing `package.json`. Use Node.js 24.13 or newer with npm. Run `npm ci` and then `npm run verify`. Start the built app with `node serve.mjs 4177`. The separate release ZIP includes a prebuilt site.

The recorded run used Windows, Node.js 26.15.1, PDF.js 6.5.438, pdf-lib 1.17.1 and Vite 8.4.6. The individual verification commands were `node tests/collect-notices.mjs`, `node --test --test-reporter=spec tests/home.test.mjs tests/organise.test.mjs tests/convert.test.mjs tests/edit.test.mjs` and `node node_modules/vite/bin/vite.js build`.

## Browser and output checks

| Case | Observed result |
| --- | --- |
| Local production site | Returned HTTP 200 on the loopback address. The catalogue showed 6 Organise, 6 Edit and 4 Convert links. The viewer opened page 2 directly in the editor. |
| Two-page example | Applied text, changed “Coastal” to “Bay”, highlighted a line, drew an underline, placed a note, added page numbers, a page-2-only text watermark, header and transparent PNG. Downloaded the nine-change PDF. Page 2 showed DRAFT. Returning to the editor kept all nine changes. |
| Practice form | Filled text, dropdown, radio and checkbox fields, drew a test mark in the signature pad and placed it in the signature area. The preview showed the new values and mark. Downloaded a copy. |
| Independent rendering | Rendered the first page of each browser download with Poppler. The changed title, note marker, header, numbering, image, highlight and underline appeared on the first document. The second showed the filled values and signature mark. Poppler reported missing local display fonts for Symbol and ArialUnicode. Both test pages rendered legibly. |
| Live page refresh | After adding the live update, verified that the applied form name and changed title appeared on the editing canvas. A separate image watermark on page 2 opened the result on that page. |
| Editing history | Undo disabled preview after removing the only text addition. Redo enabled it again. Updated an APPROVED stamp to REVISED, deleted it, then restored it with Undo. |
| Files and ranges | A locked PDF, a file with a false PDF extension, an incomplete PDF and an empty file each displayed a distinct message. Page 3 on a two-page file disabled Add watermark. A local 51 MB test file took time to open, then displayed a stamped result and download link. |
| Responsive layout | Checked the editor at desktop, narrow and 390 × 844 browser sizes. At phone size, applied a name, returned to the page, tested zoom, Pan, Resume editing and a JPG as an uploaded signature. The editor and result had no horizontal document overflow at that size. |

The first browser downloads preceded the live refresh improvement. The final run below includes that change. The local server accepts GET and HEAD only. The editor passes local files to browser workers, with no upload endpoint. No public deployment, real private document or identity certificate was used.

## Automated run

```text
✔ Only the sixteen implemented tools have routes (2.3261ms)
✔ Image checks reject empty, disguised and incomplete inputs (3.8447ms)
✔ Image layout preserves aspect ratio, paper, centring and minimum margins (0.5557ms)
✔ Two PNGs become two PDF pages with no text or branding (91.8413ms)
✔ ZIP page names cannot produce subdirectories, traversal or suffix collisions (0.457ms)
✔ Archive contains the exact image bytes in selection order, including Unicode names (4.2781ms)
✔ An archive that requires ZIP64 is rejected before reading data (0.2051ms)
✔ Text reconstruction handles spaces, empty line boundaries and Unicode (0.2138ms)
✔ TXT keeps chosen order, marks empty pages in the UI and refuses all-scan output (22.0316ms)
✔ Every compression preset preserves selectable text, page size and rotation (150.2953ms)
✔ qpdf recompresses photos differently at Medium and High, preserving page text (254.6273ms)
✔ No unsupported preset or invalid byte stream is silently accepted (6.7999ms)
✔ Each edit card leads to a real editing mode (1.4753ms)
✔ Edits, moves, deletion, undo, redo and branching have independent snapshots (0.4972ms)
✔ Bad ranges, invalid content and unavailable glyphs give actionable errors (0.6424ms)
✔ Selected pages are ordered and numbered consecutively from the requested start (0.4147ms)
✔ Large rotated marks and tall photos stay inside the visible page (0.5508ms)
✔ Crop and rotation agree with the independent PDF.js viewport in all four orientations (104.0606ms)
✔ A supported original line really changes in extracted text (15.5711ms)
✔ An oversized, stale or unknown replacement cannot be written (10.3195ms)
✔ Unsupported streams and scans do not offer text replacement (6.7899ms)
✔ Text, choice, radio and check fields remain fillable after download (24.3446ms)
✔ Unsupported fields stay out of the options, invalid choices are rejected (6.8948ms)
✔ Numbering, header and footer, stamp and watermarks land on the intended pages only (10.4898ms)
✔ A sticky note is a real comment that supports Unicode (4.7726ms)
✔ Images, signatures, highlights and pen strokes survive the PDF writer (15.6754ms)
✔ An empty edit list and a broken input do not produce downloads (0.3971ms)
Warning: Indexing all PDF objects
✔ All 25 entries have unique names and the expected group sizes (1.6305ms)
✔ Filters, keywords and empty results (0.2416ms)
✔ Empty, wrong and disguised files are rejected (0.6796ms)
✔ A large file can be checked by reading just its header and trailer (0.4449ms)
✔ Large files load by range with the real PDF.js parser (68.2408ms)
✔ Low-memory and file-system errors explain what to try (0.3047ms)
✔ Zoom preserves proportions and keeps very large canvases manageable (0.2222ms)
✔ The new page tools are discoverable without presenting future actions as live (0.1232ms)
✔ Truncated PDF fails the end marker check (0.2951ms)
✔ The real PDF.js parser rejects a forged header and trailer (1.8437ms)
✔ Real sample opens in PDF.js and page dimensions and count are correct (2.8998ms)
✔ Cancelling prevents a pending file from opening (0.1613ms)
✔ A reader password error maps to a clear message and the task is released (0.2685ms)
✔ System follows the OS. Fixed light/dark override it (0.3085ms)
✔ Custom picks readable text for light and dark accent colours (0.1416ms)
✔ Only valid appearance preferences are loaded, even with damaged storage (0.3822ms)
✔ The six Organise links have distinct routes (1.0742ms)
✔ Page ranges preserve ordering and accept spaces and en dashes (0.484ms)
✔ Moves are immutable and every order is a permutation (0.2323ms)
✔ Invalid jobs cannot create empty, partial or duplicated page trees (0.5323ms)
✔ All split modes keep the correct boundaries (0.1881ms)
✔ Merge follows the chosen file order and keeps the original pages intact (134.1445ms)
✔ Rotate adds the angle to existing rotation on marked pages only (16.641ms)
✔ Extract uses selection order, remove keeps input order and reorder uses every page (12.8902ms)
✔ Split writes distinct PDFs and every ZIP entry matches its preview (16.9156ms)
✔ Unreadable documents and missing pages fail closed (2.3025ms)
ℹ tests 53
ℹ suites 0
ℹ pass 53
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1097.2583
vite v8.4.6 building client environment for production...
✓ built in 757ms
```

The PDF.js indexing warning occurred during damaged-file checks. Vite reported browser externalisation of two Node-only imports in the existing qpdf WebAssembly wrapper. The build completed. Earlier tools were covered by the automated regression suite. Their individual browser flows were not all repeated.

## Limits

Responsive checks used one browser engine with simulated viewport sizes. Physical phone, Safari and Firefox testing remain open. See [the editor limits](README.md#what-the-editor-can-safely-change) for unsupported text and form formats, visual signatures and the distinction between editing and secure redaction.
