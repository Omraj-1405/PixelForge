# Phase 6 test report

**30 December 2026 · All 87 automated tests passed. The production build succeeded.**

The starting point was the private Phase 5 source at `e35ef9911594335ccc72c714f6d950e2f04b920e`. The new release includes 85 project files. Its runnable ZIP also contains 34 generated site files, including the local language data, worker and WebAssembly runtimes.

## Repeat the checks

On a machine with Node.js 24.13 or newer, open a terminal in the folder containing `package.json`. The verification run used Windows, Node.js 26.15.1, npm 11.21.3 and Vite 8.4.6.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run verify
node serve.mjs 4186
```

A fresh install in a separate directory passed all 87 tests and produced 34 site assets identical byte for byte to the original build. For details on running the prebuilt copy without npm, see [the Windows instructions](README.md#run-the-prebuilt-release-zip-on-windows). For practice tasks, see [the Phase 6 guide](README.md#try-the-phase-6-tools).

## What was checked in the browser

| Workflow | Observations |
| --- | --- |
| Home | The catalogue linked to 7 Organise, 6 Edit, 6 Convert and 5 Security tools. Hindi to English remains a Phase 7 listing. |
| OCR practice file | An image-only two-page PDF produced a searchable PDF and TXT. On reopening in PDF.js, page 1 contained “Coastal” and page 2 contained “Seabirds”. Poppler rendered the first page with the original colours and no visible duplicate text. |
| Mixed languages | Used one image containing two Hindi lines and one English sentence. The printed text, OCR report, saved UTF-8 TXT and text extracted from the PDF agreed. Poppler rendered the original text in both languages. This is one test case and cannot establish accuracy on other documents. |
| Error and cancellation | An incomplete PDF was rejected as damaged. Cancelling OCR returned to options and retrying produced a result. A worker request failed when the local server was interrupted between sessions. After the server restarted, the same bilingual file worked. |
| Batch label crop | Opened two documents, moved the second up, selected Full and one column by two rows, and chose 6 × 4 in landscape. An out-of-range page blocked the action. The four label pages were 432 × 288 points and in order 03, 04, 01, 02. |
| Individual labels | The ZIP contained four one-page PDFs. After rendering, every label matched its corresponding page in the combined file, pixel for pixel. Arrow keys changed a crop edge. A reverse mouse drag created a custom area and the two input PDFs produced two labels. |
| Scan effect | Set tilt to 5 degrees, grain to 13 and greyscale on. Selected 2, 1. The exported PDF started with “Seabirds in flight”, showed a tilted monochrome picture and had zero extractable text on both pages. |
| Earlier functionality | A two-page Phase 5 redaction sample with a selected area passed the pixel check and produced a downloadable preview. The new rendering test also compared the upper and lower crops against the whole rotated test page. |
| Layout | Used a desktop browser and a simulated 390 × 844 phone viewport. The label options, separate downloads, OCR, scan controls and output screens stayed within the viewport width. |

The tests cover one browser engine. Physical mobile hardware, commercial barcode validation, real carrier templates and printer alignment remain untested. Review the results before printing. The sample labels have decorative bars only. OCR can miss or misread details. Redaction and OCR serve different purposes. Keep original signed documents.

## Automated checks

Vite reported Node-only imports in the qpdf wrapper, as in the preceding release. PDF.js reported indexing during a malformed-file check. The following test log omits local paths and build file sizes.

```text
✔ Only the twenty-four implemented tools have routes (1.1119ms)
✔ Image checks reject empty, disguised and incomplete inputs (0.767ms)
✔ Image layout preserves aspect ratio, paper, centring and minimum margins (0.3591ms)
✔ Two PNGs become two PDF pages with no text or branding (92.1881ms)
✔ ZIP page names cannot produce subdirectories, traversal or suffix collisions (0.7246ms)
✔ Archive contains the exact image bytes in selection order, including Unicode names (5.8747ms)
✔ An archive that requires ZIP64 is rejected before reading data (0.2858ms)
✔ Text reconstruction handles spaces, empty line boundaries and Unicode (0.2627ms)
✔ TXT keeps chosen order, marks empty pages in the UI and refuses all-scan output (20.0522ms)
✔ Every compression preset preserves selectable text, page size and rotation (164.6007ms)
✔ qpdf recompresses photos differently at Medium and High, preserving page text (281.609ms)
✔ No unsupported preset or invalid byte stream is silently accepted (6.197ms)
✔ Each edit card leads to a real editing mode (0.8299ms)
✔ Edits, moves, deletion, undo, redo and branching have independent snapshots (0.8779ms)
✔ Bad ranges, invalid content and unavailable glyphs give actionable errors (0.9943ms)
✔ Selected pages are ordered and numbered consecutively from the requested start (0.6853ms)
✔ Large rotated marks and tall photos stay inside the visible page (0.7099ms)
✔ Crop and rotation agree with the independent PDF.js viewport in all four orientations (106.1468ms)
✔ A supported original line really changes in extracted text (16.9564ms)
✔ An oversized, stale or unknown replacement cannot be written (7.0862ms)
✔ Unsupported streams and scans do not offer text replacement (5.757ms)
✔ Text, choice, radio and check fields remain fillable after download (31.1532ms)
✔ Unsupported fields stay out of the options, invalid choices are rejected (10.6469ms)
✔ Numbering, header and footer, stamp and watermarks land on the intended pages only (15.0313ms)
✔ A sticky note is a real comment that supports Unicode (3.645ms)
✔ Images, signatures, highlights and pen strokes survive the PDF writer (13.1591ms)
✔ An empty edit list and a broken input do not produce downloads (0.4261ms)
Warning: Indexing all PDF objects
✔ All 25 entries have unique names and the expected group sizes (1.3269ms)
✔ Filters, keywords and empty results (0.2601ms)
✔ Empty, wrong and disguised files are rejected (0.6646ms)
✔ A large file can be checked by reading just its header and trailer (0.4116ms)
✔ Large files load by range with the real PDF.js parser (90.2172ms)
✔ Low-memory and file-system errors explain what to try (0.3918ms)
✔ Zoom preserves proportions and keeps very large canvases manageable (0.5003ms)
✔ The new page tools are discoverable without presenting future actions as live (0.2775ms)
✔ Truncated PDF fails the end marker check (0.5298ms)
✔ The real PDF.js parser rejects a forged header and trailer (1.6557ms)
✔ Real sample opens in PDF.js and page dimensions and count are correct (1.9584ms)
✔ Cancelling prevents a pending file from opening (0.1313ms)
✔ A reader password error maps to a clear message and the task is released (0.2427ms)
✔ System follows the OS. Fixed light/dark override it (0.2136ms)
✔ Custom picks readable text for light and dark accent colours (0.0833ms)
✔ Only valid appearance preferences are loaded, even with damaged storage (0.2723ms)
✔ The six Organise links have distinct routes (1.4953ms)
✔ Page ranges preserve ordering and accept spaces and en dashes (0.7601ms)
✔ Moves are immutable and every order is a permutation (0.4249ms)
✔ Invalid jobs cannot create empty, partial or duplicated page trees (0.9896ms)
✔ All split modes keep the correct boundaries (0.3063ms)
✔ Merge follows the chosen file order and keeps the original pages intact (139.0083ms)
✔ Rotate adds the angle to existing rotation on marked pages only (14.495ms)
✔ Extract uses selection order, remove keeps input order and reorder uses every page (16.0823ms)
✔ Split writes distinct PDFs and every ZIP entry matches its preview (22.1157ms)
✔ Unreadable documents and missing pages fail closed (2.9994ms)
✔ All five security cards are reachable, with no extra enabled phases (2.1147ms)
✔ Reject missing, different, truncated and unsafe password input (0.9775ms)
✔ Protected file needs a password in independent PDF.js and reopens with the supplied one (359.0734ms)
✔ Wrong password yields only a generic error and no unlocked output (68.9283ms)
✔ Unlock round trip preserves pages and leaves the protected file intact (72.1138ms)
✔ Spaces and punctuation remain part of a password (212.4581ms)
✔ A damaged PDF cannot be protected or mistaken for a locked input (11.5438ms)
✔ Document property edits preserve Unicode and discard conflicting XMP, dates and custom fields (33.794ms)
✔ Clear all removes document Info and catalog Metadata without library branding (11.2084ms)
✔ Updating properties keeps the four fillable sample fields (65.1837ms)
✔ Remove only the selected separate Phase 4 watermark and keep original text (19.6908ms)
✔ Ordinary text, stamps and mixed tagged streams are never treated as separate watermarks (9.8476ms)
✔ A separate Watermark annotation can be removed without removing a sticky note (18.4467ms)
✔ Image watermarks are separate objects and the removal leaves the underlying page (38.4991ms)
✔ Reverse drags and page edges round outwards and invalid boxes fail closed (0.5501ms)
✔ Transparent hidden colour is discarded and masked data is zero before encoding (0.3806ms)
✔ Redacted output has only RGB pages, verified black pixels and no copied text or annotations (6.6483ms)
✔ Invalid page, empty selection, incomplete rendering and wrong page order are rejected (1.2908ms)
✔ Rotation and crop survive property editing and watermark removal (25.2529ms)
✔ A Unicode passphrase opens consistently in both local readers (269.7312ms)
✔ Separate tagged streams from another producer can be removed without an app tag (20.873ms)
✔ The three new tools are independently addressable (1.3889ms)
✔ Batch labels keep file order, then selected page order, then row order (0.7564ms)
✔ Ranges are checked against every file and invalid settings are refused (0.6214ms)
✔ Reverse drags clip to the visible page and uneven grids meet at their edges (0.2285ms)
✔ 4 × 6 and A6 keep proportions, and tilt keeps all four corners inside the sheet (0.3776ms)
✔ Grain is reproducible, greyscale removes colour and zero strength keeps colour (0.2449ms)
✔ Practice batch contains two separate PDFs with distinct labels (179.623ms)
✔ Combined labels reopen with the requested count, stock and no old text (118.6862ms)
✔ Label ZIP entries match the separate PDF previews exactly (10.4996ms)
✔ Empty OCR returns a clear no-text result and incomplete bitmaps fail (0.9944ms)
✔ All three OCR cores and both local language resources are present (1.077ms)
✔ Real scan to OCR round trip adds searchable words without changing visible pixels (1535.5859ms)
✔ The shared renderer crops the rotated visible page and preserves normal full-page rendering (6.255ms)
ℹ tests 87
ℹ suites 0
ℹ pass 87
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2509.5738
vite v8.4.6 building client environment for production...
✓ built in 899ms
```
