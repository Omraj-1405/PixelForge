# Phase 3 verification

## Local build

Use Node.js 24.13 or newer in the 24.x series. Run `npm ci`, then `npm run verify` in the folder containing `package.json`. For the portable release, use `npm run bundle`. The release script reads back the archive, checks every entry and refuses to overwrite an earlier ZIP.

### Recorded test run

Windows with Node.js 24.24.0 and Vite 8.4.6. All 38 tests passed. The production build completed successfully.

```text
✔ Only the ten implemented tools have routes (0.909ms)
✔ Image checks reject empty, disguised and incomplete inputs (0.5954ms)
✔ Image layout preserves aspect ratio, paper, centring and minimum margins (0.3558ms)
✔ Two PNGs become two PDF pages with no text or branding (66.8179ms)
✔ ZIP page names cannot produce subdirectories, traversal or suffix collisions (0.3241ms)
✔ Archive contains the exact image bytes in selection order, including Unicode names (3.5303ms)
✔ An archive that requires ZIP64 is rejected before reading data (0.1828ms)
✔ Text reconstruction handles spaces, empty line boundaries and Unicode (0.171ms)
✔ TXT keeps chosen order, marks empty pages in the UI and refuses all-scan output (11.6025ms)
✔ Every compression preset preserves selectable text, page size and rotation (107.761ms)
✔ qpdf recompresses photos differently at Medium and High, preserving page text (184.6695ms)
✔ No unsupported preset or invalid byte stream is silently accepted (6.1131ms)
✔ All 25 entries have unique names and the expected group sizes (1.8691ms)
✔ Filters, keywords and empty results (0.278ms)
✔ Empty, wrong and disguised files are rejected (1.0914ms)
✔ A large file can be checked by reading just its header and trailer (0.4632ms)
✔ Large files load by range with the real PDF.js parser (76.6559ms)
✔ Low-memory and file-system errors explain what to try (0.4556ms)
✔ Zoom preserves proportions and keeps very large canvases manageable (0.3686ms)
✔ The new page tools are discoverable without presenting future actions as live (0.2281ms)
✔ Truncated PDF fails the end marker check (0.4242ms)
✔ The real PDF.js parser rejects a forged header and trailer (2.2454ms)
✔ Real sample opens in PDF.js and page dimensions and count are correct (1.5124ms)
✔ Cancelling prevents a pending file from opening (0.0891ms)
✔ A reader password error maps to a clear message and the task is released (0.177ms)
✔ System follows the OS. Fixed light/dark override it (0.2191ms)
✔ Custom picks readable text for light and dark accent colours (0.1225ms)
✔ Only valid appearance preferences are loaded, even with damaged storage (0.3292ms)
✔ The six Organise links have distinct routes (0.914ms)
✔ Page ranges preserve ordering and accept spaces and en dashes (0.4954ms)
✔ Moves are immutable and every order is a permutation (0.3349ms)
✔ Invalid jobs cannot create empty, partial or duplicated page trees (1.0622ms)
✔ All split modes keep the correct boundaries (0.3499ms)
✔ Merge follows the chosen file order and keeps the original pages intact (93.9733ms)
✔ Rotate adds the angle to existing rotation on marked pages only (11.0571ms)
✔ Extract uses selection order, remove keeps input order and reorder uses every page (12.2126ms)
✔ Split writes distinct PDFs and every ZIP entry matches its preview (16.7567ms)
✔ Unreadable documents and missing pages fail closed (2.1212ms)
ℹ tests 38
ℹ suites 0
ℹ pass 38
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 775.7735
```

## Browser checks

The following checks used the Windows in-app browser with a loopback-only production server, synthetic files and a simulated 390 × 844 viewport. Test files stay outside the release.

- Opened all four tools from the catalogue. Confirmed that duplicate ranges block export.
- Rendered a two-page PDF, including a rotated page. The 144 dpi JPG ZIP decoded to 1224 × 1584 and 1440 × 960. The 72 dpi PNG ZIP requested in order 2, 1 decoded to 720 × 480 and 612 × 792. JSZip checked the archive CRCs. Separate JPEG and PNG decoders confirmed the dimensions and visible marks.
- Reordered a landscape PNG, portrait JPEG and transparent PNG. Created a Letter PDF. PDF.js reopened the three pages as 792 × 612, 612 × 792 and 792 × 612 points. The viewer displayed all three pages.
- Downloaded a UTF-8 text file in order 2, 1, 3. Checked line breaks and text against the input and confirmed a warning for the image-only page. The scan by itself produced an OCR explanation and no empty download.
- Opened a 51 MiB PDF with a memory warning. A locked PDF, truncated PDF and disguised file each produced a separate error.
- Checked the compression comparison and text preview at phone width. The full mobile and cross-browser test pass is still planned for Phase 9.

## Compression measurements

The mixed test PDF contained two text pages (one rotated) and a photo page. These figures apply to this fixture only.

| Setting | Input size in bytes | Output size in bytes | Savings |
| --- | ---: | ---: | ---: |
| Low | 1,579,682 | 1,579,171 | 511 bytes |
| Medium | 1,579,682 | 816,667 | 48.3% |
| High | 1,579,682 | 430,699 | 72.7% |

The Medium and High downloads reopened with identical page counts, dimensions and selectable text to the source. Poppler rendered their photo pages and an independent PNG decoder checked colour samples. Low on a separate 1,578,549-byte JPEG scan kept the original and displayed 0% savings.

## Scope

The automated tests cover the original viewer and six Organise tools, output naming and ranges, real PDF writing and reading, ZIP contents, image checks, text extraction and qpdf optimisation. The malformed PDF fixture may print an expected indexing warning. During a browser build Vite reports the externalisation of Node-only modules in the qpdf wrapper. The bundled browser worker successfully loaded the local WASM in the production build.

No physical phone, Safari, Firefox, printer, signed-document validation or exhaustive compatibility testing was performed. Scan OCR is a later phase.
