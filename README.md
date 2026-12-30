# PixelForge

**Phase 9 · Free PDF tools with local processing**

[Windows quick start](#run-the-prebuilt-release-zip-on-windows) · [Free hosting guide](HOSTING.md) · [Checks](CHECKS.md) · [Licences](LICENSES.md)

PixelForge is a free, browser-based PDF workspace. PDF.js renders the pages, pdf-lib writes new documents, fflate bundles downloads, qpdf handles optimisation and protection, Tesseract recognises printed English and Hindi, and OPUS-MT translates Hindi into English. Processing runs on your device. The app can remember your theme, favourite tools and recent tool names. It can also save the app itself for offline use.

## Start from GitHub

Select the `phase-9-launch` branch to try Phase 9. The default `main` branch has the earlier release until these changes are merged.

Clone this repository or use **Code → Download ZIP** and extract it. Open the folder containing `package.json` in a terminal. Use Node.js 24.13 or newer with npm.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

Open the local address printed by Vite. To test and build a production copy, stop the development server with Ctrl+C and run the following commands.

```sh
npm run verify
node serve.mjs 4209
```

Open [PixelForge locally](http://127.0.0.1:4209/). The GitHub source archive excludes generated builds and installed dependencies. The separate release ZIP created by `npm run bundle` includes the built site.

See [test results](CHECKS.md), [component licences](LICENSES.md) and the [nine-phase roadmap](#nine-phases).

The first source run downloads approximately 116 MB of public model files from a pinned Hugging Face revision. The setup script checks all six SHA-256 digests. Source setup needs internet unless the files are present. The release ZIP already has the complete model. No PDF needs to be open during setup. The website requests its tools, model and fonts from the same site, and does not send documents or translations out for processing.

## How to use PixelForge

Merge, split, rotate, extract, remove and reorder pages in your browser. Open the **Organise** group and choose a tool, or start with **Try a sample** on the home page and choose a tool in the viewer. A tool keeps your changes in this tab until you leave it. Save the result before navigating away.

## Run the prebuilt release ZIP on Windows

1. Right-click the ZIP, select **Extract All** and open the extracted **pixelforge** folder. Check that `serve.mjs` and the `dist` folder are visible.
2. Type `cmd` in File Explorer’s address bar and press Enter. In Command Prompt, run `node --version`. Use Node.js 24.13 or newer. If the command is missing, install [Node.js with npm](https://nodejs.org/en/download) and reopen Command Prompt.
3. Run the server with the command below. The included build works without installing any npm packages.

```bat
node serve.mjs 4209
```

Open [PixelForge on this computer](http://127.0.0.1:4209/). Leave Command Prompt open. Press Ctrl+C when finished. If the port is busy, use `node serve.mjs 4210` and visit [port 4210](http://127.0.0.1:4210/). The local server serves only this website. Double-clicking index.html cannot start the PDF workers.

Choose **Try a sample**, then **Reorder**. Drag the dotted handle on page 2 over page 1. Click **Preview result**. You should see “Seabirds in flight” first. Download the PDF and open it to check.

## Run tests or edit the source

Use Command Prompt in the same folder. The first command installs packages using the lockfile and needs internet or a populated npm cache. Run one command at a time. If any command fails, stop and read the message.

```bat
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run dev
```

Open the local address Vite prints, usually [port 5173](http://127.0.0.1:5173/). Edit files under `src` and save to see updates. Press Ctrl+C to stop. In PowerShell, type `npm.cmd` if the npm script does not run.

Run `npm run verify` to collect dependency notices, test and rebuild. Use `npm run bundle` to also create `PixelForge-Phase-9.zip` and the public site package `PixelForge-Cloudflare.zip` in the project folder. The packaging script checks that every ZIP entry can be read back. Move any previous ZIP aside first. It refuses to overwrite an existing archive.

## Try Phase 9

- Open [About](http://127.0.0.1:4209/about), [Privacy](http://127.0.0.1:4209/privacy) or [Contact](http://127.0.0.1:4209/contact) from the footer. The shield in the top bar also links to the privacy guide.
- Contact is a draft generator. Choose a topic and tool, type a short example and use **Copy message**. The public GitHub profile opens separately. You decide how to share the message. The page sends nothing and does not store your draft.
- Open [Rotate PDF](http://127.0.0.1:4209/organise/rotate) and refresh. Check the browser tab title and the sample. Old bookmarks like `#/organise/rotate` still work. Each of the 30 public routes has a separate title, description and social sharing text in the production build.
- The core interface loads first. Each tool's JavaScript loads on demand. The offline worker then caches the common files. The larger OCR and translation packs remain optional. The core cache itself still uses about 9 MB.
- For free public hosting, follow [HOSTING.md](HOSTING.md). The deployment ZIP contains just the static website. The runnable ZIP contains the source and that website.

## Try Phase 8

### Run a batch

1. On Home, press **B** or choose **Batch processing**. Choose **Try two samples** or add several PDFs.
2. Select **Rotate pages**. Leave the page box blank for all pages and keep **90° right**. Select **Run batch**.
3. Preview the first result and download it. To save all successful results together, choose **Prepare ZIP**, then **Download ZIP**. The numbers in the archive keep same-name files separate.
4. To try a second tool, preview one result and select **Continue with another tool**. Choose **Compress PDF** and open it. Check the page orientation before compressing.

The seven operations are **Compress PDF**, **Rotate pages**, **Extract pages**, **Remove pages**, **Extract text**, **Searchable OCR** and **Make scanned PDF**. One set of options applies to every file. A page range must be valid for each individual PDF. The queue processes one document at a time. A failed file gets its own message. **Cancel** keeps completed work and **Retry unfinished files** retries the rest. Download completed files before changing tools. Try smaller groups if large outputs leave too little memory for a ZIP.

### Keep working with one result

- The result screen lets you download or continue immediately. The next tool gets its input in this tab, without reopening the download. Save any results you need before leaving.
- For split PDFs, choose the part you want. With a batch, preview one result. Exported page images can go together into Images to PDF.
- A protected result can go to Unlock. Enter the password again. A TXT result offers the original PDF. For the translated PDF, select **Preview PDF** first.
- To keep the original handy, open it on Home. A handoff between tools leaves that Home document alone. Refreshing clears unsaved documents and edits.

### Work offline and install

1. Use the prebuilt ZIP or run the production build. Open the loopback address above in a normal browser window or use an HTTPS site. Development mode skips offline caching.
2. Select the cloud button **Offline and install**. Wait for **PDF workspace** to show **Ready offline**. This saves the app, built-in example and common tools automatically.
3. Choose **Save** for **English & Hindi OCR** if you need OCR, and **Hindi to English** if you need translation. Save both for scanned Hindi or automatic OCR fallback. Leave the page open while saving and use **Check saved files** before disconnecting. You can remove each optional pack independently.
4. If offered, select **Install app**, or use your browser’s install menu. On iPhone, use Safari → Share → Add to Home Screen. Installation depends on the browser and device. You can also keep using a regular tab.
5. Test with the sample after stopping the local server and reloading the same address. Restart the server if a file is missing. A different port, browser or profile has separate storage. Your browser may evict cached assets. When an update is ready, download your work and close all PixelForge tabs before reopening it.

The ready-to-run ZIP includes all language files on disk. Saving the optional packs makes them available when the server is stopped. The offline cache accepts only the static app resources listed at build time. It never saves a user's PDF, password, signature or translation.

### Find tools faster

Select the star on a tool card or below a tool. **Favourites** lists your stars. **Recent** remembers the last eight different tools and has a clear button. These lists only store recognised tool names. Each tool has expandable **How to use** steps and an FAQ below the workspace.

| Where | Keys | Action |
| --- | --- | --- |
| App | **?** or **Esc** | Show shortcuts or close a panel |
| Home | **/** or **O** | Search or open a PDF |
| Home | **B**, **F**, **R** | Open batch processing, favourites or recent tools |
| Viewer | **←**, **→** | Change pages |
| Viewer | **−**, **+**, **0** | Zoom out, zoom in or fit |
| Editor | **Ctrl+Z**, **Ctrl+Shift+Z** | Undo or redo |

Click outside text and number fields first. All new actions are also available by mouse or touch.

## Try Hindi to English

1. Open [Hindi to English](http://127.0.0.1:4209/translate/hi-en) or choose it under Convert. Select **Try a sample** to open a two-page Hindi scan made in the browser.
2. Leave Pages blank to translate all pages. Choose **Automatic** and **Translate 2 pages**. A progress message and Cancel control appear. A phone may take considerably longer than a laptop.
3. Compare the Hindi and English. Choose **View original** to see the scan. Use the page list to switch pages. The two boxes stack on narrow screens.
4. On page 2, type **मैं आज घर जा रहा हूँ।** into the Hindi box. Choose **Translate this page again**. The English should now say something like “I'm going home today.” You can also edit the English directly. If you change the source again, confirm or update the English before export.
5. Choose **Download TXT** or **Preview PDF → Download PDF**. Check that your corrections appear in the file. Both formats say **Machine translation** and identify the source pages. The PDF creates new pages as needed for long text.
6. For a real PDF, choose **Close PDF** and open the file. To work on just a few pages, enter a selection such as `1, 3-5`. The order you enter determines output order.

### Reading modes and limits

- **Automatic** uses selectable Hindi text when possible. Missing, non-Hindi or visibly damaged text triggers a local Hindi and English OCR pass. Ordinary English lines are copied. OCR confidence describes the recognition of characters only.
- **Always use Hindi OCR** is useful for PDFs that look correct but copy as meaningless letters. **Selectable text only** skips OCR. A page without usable text can be corrected manually. Empty pages are marked in multi-page exports.
- The tool is for printed Hindi. Skewed photos, handwriting, old fonts, tables, mixed languages and complex columns can produce errors. Check names, dates, numbers and meaning. The model works on short passages and can miss context. This is a draft for review, with no claim of certified accuracy.
- Both downloads use the corrected English column. Text flows into a new document with source-page labels. Original graphics and layout are omitted. For letters the English PDF font cannot represent, use UTF-8 TXT or correct the text before PDF export.
- Use a recent browser with WebAssembly SIMD. The job needs extra memory beyond the model size. Close other tabs or try fewer pages if the browser struggles. Download your work before leaving the tool. It never saves document text to local storage.
- For a source checkout, `npm run models` prepares `public/models/hi-en` and `public/runtime` before development, tests and builds. These generated folders are ignored by Git. For a prebuilt site, keep the entire `dist` folder together. The translation worker uses the same origin as the app and disables remote model loading. No login, token or translation server is needed.

## Try the Phase 6 tools

Find **Label Cropper** in Organise and **OCR** and **Make Scanned PDF** in Convert. Each tool has a local practice file. You can also start in the home viewer and follow a tool link. All three accept PDFs. For photographs use **Images to PDF** first.

### Batch shipping labels

1. Choose **Organise → Label Cropper → Try a sample**. The two practice PDFs each contain two fictional labels. The demonstration bars contain no shipment data.
2. Choose **Full**, then **1 across × 2 down** in **Labels in selection**. Keep the cropped size or choose **6 × 4 in · Landscape**. Select **Preview labels**. You should see four pages in order. Go back and move the second document up to change that order.
3. Select **Separate PDFs in a ZIP** to preview individual labels and download the whole batch. Print a test at actual size. Check address, clear space, size and barcode readability on your printer before sending a real batch.
4. For your own files choose **Choose PDFs** or drop several files, then use **Add PDFs** for more. Drag around a label or use **Adjust edges** with the arrow keys. Choose **Pan** to inspect an enlarged page. Apply a grid to a group of evenly spaced labels. Each row is read from left to right. Print on the original crop size, 4 × 6, 6 × 4 or A6 stock.

The same relative rectangle, grid and page range apply to every PDF in the batch. Group different templates separately. Empty cells produce blank pages. Check each source by pressing its name. This is a manual cropper and does not detect shipping carriers. Output uses lossless images. A very small crop enlarged to larger stock can look soft. Keep the originals.

### OCR for printed scans

1. Choose **Convert → OCR → Try a sample**. The app creates a two-page image-only scan locally. Leave the language on English. Select **Recognise text**.
2. Expand **Check recognised text** and select a source page. Compare it with the preview. Save **Download TXT** for editable UTF-8 text or **Download PDF** for the scan with an invisible text layer.
3. Open the saved PDF in a reader such as Edge and press Ctrl+F. Search for `Coastal` or `Seabirds`. You can also reopen it in **Text Extract**. The in-app PDF preview is a canvas and does not provide inline text selection.
4. Try **Hindi** or **English + Hindi** for other printed scans. Start with Automatic, try One text block for simple paragraphs or Scattered words for short lines. OCR recognises the current language. Choose **Hindi to English** to translate a Hindi page.

Recognition can miss, add or misread text. Check numbers, names and punctuation. Confidence is an estimate. Rotate sideways pages before starting. Blurry text, complex layouts, handwriting and small type are difficult. If a page yields no words, its image is kept and the tool points it out. If every page is empty the tool reports that instead of offering a searchable result. For a PDF with working selectable text, try Text Extract first.

### Make Scanned PDF

Choose **Convert → Make Scanned PDF → Try a sample**. Adjust **Tilt** and **Grain**. Turn **Greyscale** off to keep the colours. Enter `2, 1` for the page order and choose **Preview scanned PDF**. The first page should be “Seabirds in flight”. Review the PDF at high zoom and download. This effect does not record a real scan or authenticate a document.

### Output and privacy

- Leave the Pages field blank for every page. Enter `1, 3-5` to export only those pages. Duplicate or out-of-range numbers stop processing. Choose **Back to options** to revise a result. **Cancel** stops an active job.
- These three tools rebuild pages from visible pixels. Page links, editable fields, vector text, comment objects and digital signatures are lost. Visible marks may be printed into the image. OCR adds its own text layer. These tools are unsuitable for redaction. Use **Security → Redact PDF** to remove confidential areas.
- Higher resolutions and grain can increase memory use, processing time and output size. Lower the dpi setting or try a smaller range if needed. The cropper renders just the requested area. Export processes one bitmap at a time, while keeping the output in memory.
- Recognition runs in a local worker. Tesseract code and both language models ship in the runnable archive. The selected resources load from this site when OCR starts or you choose to cache the pack. Document contents are never sent to a recognition service. No additional install is required to run the prebuilt copy. The current app still needs its local server.
- From source, Vite serves or bundles `ocr/` from the locked npm dependencies. Include this folder if copying the production site. Serve the trained data as raw binary files. If you see an engine loading error, check that the full build is present and reload the page.

## Try the five Security tools

Choose **Security** on the home page, then select a card. Drop a PDF into the tool or press **Try a sample**. The viewer also links to the four tools that take an open document. If you choose a locked PDF from Home, select **Unlock PDF** to continue with the same file. Each operation creates a separate result. Review it, download it and keep your original.

| Tool | How to test it | What to check |
| --- | --- | --- |
| Add Password | Open the sample, type and repeat a practice passphrase, then choose **Protect PDF**. | Different entries disable the button. Save the result, close the preview, then open that saved PDF again. It should require the password. |
| Unlock | Try the locked sample with an incorrect password first. Enter `coast` for the supplied sample and choose **Unlock PDF**. | A wrong entry gives no download. The successful copy opens without a password. Anyone who receives it can read it. |
| Redact PDF | Drag a rectangle over the whole word “Coastal” on page 1. On page 2 use **Add area with sliders**. Try Undo and Redo. Check the areas, confirm and choose **Preview redactions**. | Inspect both pages at high zoom. The selected content should be black and the entire output image-only. Reopening with Text Extract should give no selectable text. |
| Metadata | Edit Title and Author and choose **Preview changes**. Inspect **Saved properties**. Go back, select **Clear all**, preview, download and reopen. | All six document properties should be empty in the cleared copy. Its name is `document.pdf`. |
| Watermark Remover | Use the sample created by the app. Select the second mark and confirm the document is yours. Choose **Preview removal**. | Page 2 loses its mark and page 1 keeps it. The tool does not change ordinary page content when no supported mark is found. |

### Security boundaries and privacy

- **Password protection** uses qpdf in a local worker with AES-256 and a separate randomly generated owner password. The user enters the opening password. PixelForge does not save either password to storage, logs or the URL. The encrypted result must reopen with the supplied password in PDF.js before a download appears. A browser password manager may offer its own save prompt. Keep strong passwords separately. There is no password recovery service.
- **Unlock** requires a file that needs an opening password and a password accepted by qpdf. No guessing or alternate encoding retries are performed. Plain PDFs and files with only permission restrictions are rejected. The form rejects control characters and entries over 127 UTF-8 bytes to avoid silent truncation. Some older formats and unusual encodings may be incompatible.
- **Redaction** starts a fresh PDF from the displayed pages. The writer receives only the rendered pixels, page sizes and your selected areas. It replaces selected pixels with solid black before lossless encoding, then checks the black pixels by reading the newly written image streams. The result has a neutral file name and contains no source text objects, attachments, form fields or original PDF history. It also loses text selection, accessibility tags, interactivity and vector sharpness. Visible annotations and field appearances can become part of the image. File size may increase.
- **Review the entire output visually.** Include all occurrences, margins and reflections. Nothing finds sensitive details automatically. Other visible text remains readable, including through OCR. Keep an extra margin around each selection. Choose Pan for scrolling on touch screens. An image-only copy can still contain private details outside selected areas. For very large pages try 96 dpi. A failed render or verification stops the download.
- **Metadata** writes a new document Info dictionary from the six displayed fields and drops the catalog XMP packet and other Info fields, including dates and custom properties. Clear all removes both sets of document-level properties. The tool reads them back to check. This cannot anonymise the document. Page text, author names in comments, attachments, embedded images, identifiers and other objects can still reveal information.
- **Watermark Remover** is for your own PDFs. It recognises separate Watermark annotations and a conservative subset of whole-page content streams individually tagged as Watermark artifacts, including the text and image marks created by the editor. It skips untagged graphics, complex or mixed streams, stamps, backgrounds and pixels in scans. A preview lets you inspect the result. It is not a redaction tool.
- Rewriting PDFs can invalidate digital signatures. Keep original signed documents. Use a current browser. The prebuilt server binds to this computer and has no file upload API. Opening a file creates a temporary in-memory working copy. The application does not remove originals or downloads from your device.

Useful technical references include the [qpdf command line guide](https://qpdf.readthedocs.io/en/stable/cli.html) and the [ICO guide to hidden personal information](https://ico.org.uk/media2/pbwchh24/disclosing-documents-to-the-public-securely-all-1-0-0.pdf).

## Try the editor

From the home page, choose **Edit → Editor**. The six Edit cards all open the same workspace, starting on different tools. If you already opened a PDF on the home page, select **Edit PDF** from its preview. To start over inside the editor, use **Close PDF**.

1. Select **Try a sample**. In **Text**, type a short line and tap the page where it belongs. A dashed box is a draft. Use **Add text** to apply it. Drag an applied item to move it or select it under **Changes** to adjust or delete it. In **Precise position**, use the sliders to position an item without dragging.
2. Use **Change text** and choose the line “Coastal”. Replace it with “Bay” and choose **Apply replacement**. Check the line on the page. Try Undo and Redo. Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z work outside text fields. On a Mac use Command in place of Ctrl.
3. Try **Image** with a JPG or PNG. Drag across the page in **Highlight** or **Draw**. Each gesture applies a change immediately. **Sticky note** saves a real PDF comment. Open its marker in a reader with comment support. Try a preset **Stamp** or type your own.
4. Choose **Watermark** and select text or an image. Change position, size, rotation, opacity and page range. Use `2` to mark only page 2. Try **Page numbers** and **Header & footer**. Ranges such as `1, 3-5` apply in document order. Numbering skips unselected pages. The last number in a format such as “Page 5 of 8” is the last assigned number.
5. Choose **Preview result** and compare both pages. **Back to editor** keeps your changes in this tab. **Download PDF** saves the file shown in the preview. Check your download in another reader. Only edits you applied are included. Leaving the editor clears your changes.
6. Return to **Editor → Open sample form**. Type a practice name and choose **Apply field**. Do the same for the dropdown, session and checkbox. Choose **Signature** and use the white pad followed by **Use drawing**, or upload a signature image. Tap inside the signature area on the page, press **Add signature**, preview and download. Reopen to check the fields are still editable.

On small screens, scroll below the page for the options and use **View page** to jump back. Use **Pan** when zoomed in to scroll on the page without drawing. Use **Resume editing** to place changes again. The page thumbnails show the source document.

### What the editor can safely change

- **Text** uses standard PDF fonts with Western European characters. An unsupported character triggers a message. Very large additions shrink to fit. **Change text** only offers standalone lines in plain ASCII, with a recognised standard Type 1 font, WinAnsi encoding, simple positioning and enough width. Embedded fonts, complex layouts and image-only pages often have no matches. For image-only scans, use **Convert → OCR** to create a searchable copy.
- Keep a copy of every original. Text changes may leave data in unused PDF objects. **Never use replacement, highlights or overlays to hide private information.** For sensitive details, use **Security → Redact PDF** and inspect the result.
- **Forms** supports standard writable text, checkbox, radio and single-choice fields. Password fields, rich text, file pickers, locked fields and multi-select lists are skipped. XFA documents cannot be rewritten here. Special formatting, calculations, custom fonts and scripts may behave differently in a reader. Review every field.
- Drawn or uploaded signatures are visible marks without identity verification. Rewriting a signed PDF can invalidate existing digital signatures. This app does not create a digital certificate.
- The editor keeps a change list in memory until you leave. Most visual changes become page content in the downloaded PDF. Notes remain comments and supported form fields remain editable. Added watermarks have separate marked streams. Use **Security → Watermark Remover** on an exported copy to select separate marks.
- PDF writing and text inspection run in a browser worker. The first refresh of applied form fields or original text may take a moment on large files. The final preview opens the actual generated bytes. No server receives documents, images, signatures or form values.

## Try the original four Convert tools

Select **Convert** on the home page. Each tool has **Try a sample**. You can also drop a PDF on the home page and use the viewer shortcuts. For JPG and PNG input, open **Images to PDF** first.

| Tool | Try this | What to check |
| --- | --- | --- |
| PDF to JPG/PNG | Select PNG, enter `2, 1` and choose **Preview result**. Try JPG with the quality slider too. | The first preview shows source page 2. Switch pages and save the current image or download the ZIP. File names retain the original page numbers. Some ZIP viewers sort by file name. |
| Images to PDF | Add two different JPG or PNG pictures. Move the second one earlier with the handle or arrow button. Select A4, Letter or Original. | Check both pages of the result. Auto chooses the orientation per picture. Original uses 96 pixels per inch. Pictures fit without cropping or stretching. |
| Text Extract | Enter a page range and choose a blank line or page break. Select **Preview result**. | Compare the text, then copy it or download the UTF-8 TXT. The tool reports pages without selectable text. |
| Compress PDF | Try a PDF with large photographs. Choose Low, Medium or High and **Compress and compare**. | Check both byte counts, the saving and the preview. **Back to options** lets you compare another setting using the same source. If the file would grow or stay the same size you can download the unchanged original. |

Low repacks the file without reducing image quality. Medium and High also let qpdf recompress suitable images at JPEG quality 82 and 52 respectively. A text-only PDF may have the same size at every level. High can blur fine detail. Always keep signed originals. Rewriting a PDF can invalidate a digital signature.

Text extraction follows the PDF's internal reading order, which can differ from what you see in columns and tables. Scans, outlines and fonts without a usable text mapping need OCR or manual review. Use **Convert → OCR** for upright printed Hindi or English scans.

Image exports use a white page background. Resolution determines the pixel dimensions. Very large pages may exceed the browser's canvas or memory capacity. Select fewer pages or a lower resolution. ZIP64 archives are unsupported. Use multiple smaller batches for archives approaching 4 GiB or 65,535 entries. Standard static JPG and PNG are supported. Images with EXIF metadata may be re-encoded to preserve camera orientation. Avoid animated PNGs and unusual colour profiles.

## Check the page tools

Use a three-page PDF with clearly different pages. Keep an untouched copy. For each row choose **Preview result**, compare the preview, then use **Download PDF** and open the new file in a separate reader. **Back to options** keeps the current settings.

| Tool | Try this | Expected result |
| --- | --- | --- |
| Merge PDF | Choose a three-page file and a second file. Select a cover to expand it. Drag the second dotted handle onto the first cover, or use the earlier arrow. | The new file starts with the second document and ends with the three pages of the first one. |
| Split PDF | Choose Custom ranges and type `1-2, 3`. Use Preview file, then Download all as ZIP. | You can view or save either part. The ZIP contains the same two PDFs of two pages and one page. Also test one PDF per page, a fixed size of 2, and splitting after a selected page. |
| Rotate PDF | Choose 90° right and set the range to `2`. | Only the middle page turns. Try a page that already has rotation. |
| Extract Pages | Choose page 3 then page 1. | The result contains 3 then 1, with no page 2. |
| Remove Pages | Select all pages, then uncheck pages 1 and 3. | An empty result is blocked. The revised result keeps 1 and 3 in order. |
| Reorder Pages | Drag 3 to position 1, then use Reset options and try the arrow buttons. | The first result contains 3, 1, 2. Reset restores the original order. |

Also try invalid ranges such as `0`, `3-1` and `1-2, 2`, a broken file and a locked PDF. Check that you can cancel a large operation, use Tab and Enter to reach controls, change the theme, resize the browser and open an original in the viewer. In the browser’s Network panel, filter for POST or PUT requests while opening and saving your own document. There should be none.

The automated tests use temporary pages with individual letters, widths and rotation. They reopen the exported bytes with PDF.js and compare the text and page order. They also compare ZIP entries with the generated PDFs. These checks are separate from a live browser test. The viewer test simulates a password error. Security tests also exercise encrypted documents with qpdf and PDF.js. The malformed-file test may print a PDF.js warning about indexing all PDF objects.

## Limits and privacy

- Page tools copy PDF page objects into new documents. They do not stamp branding or rasterise the pages. The original files are left alone. Review the output, especially with unusual fonts, links, forms, signatures, tags, bookmarks, layers or attachments. Document-level features can disappear, fail to copy or lose validity.
- Removing or extracting pages is **not secure redaction**. Linked objects or other hidden content may remain. Never rely on these tools to remove secrets.
- Use **Unlock** with the correct password before editing a PDF that requires one. Some permission-protected files are unsupported.
- Files are read locally. The reader can load large PDFs in sections. The writer needs enough memory for source files, output files and any ZIP. A very large job can exhaust the browser before an error can appear. Try smaller batches. No page quota or upload service is used.
- Thumbnails appear near the visible area. Browser workers handle PDF parsing, PDF generation, ZIP creation and compression. The browser draws each page and encodes the image locally. Local storage holds theme settings and favourite and recent tool names. A PDF opened on the home page stays available until you remove, replace or reload it. Leaving a tool clears its work unless you explicitly pass a result to another tool.
- The canvas viewer has page labels and keyboard controls. There is no selectable, screen-reader text layer yet. Seven Organise, six Edit, seven Convert and five Security tools have active links. Later phases are listed for planning.

## Folder guide

| Where | What it does |
| --- | --- |
| `src/site/` | Page titles, clean URLs, about, privacy, support draft and footer |
| `scripts/launch.mjs`, `scripts/check-launch.mjs` | Generate tool pages and check all launch files |
| `src/translate/parts.js` | Load the split model assets in the worker |
| `src/translate/Translate.jsx`, `Review.jsx` | Open a PDF, select pages, correct both columns and preview the result |
| `src/translate/client.js`, `language.js` | Extract text, decide when to use OCR and divide long text into parts |
| `src/translate/translation.worker.js`, `output.js` | Run OPUS-MT and create the English PDF in a browser worker |
| `scripts/prepare-translation.mjs`, `translation-files.mjs` | Copy the runtime, fetch missing public model data and verify each file |
| `src/pages/Home.jsx` | The headline, file area and catalogue |
| `src/pages/Preview.jsx` | Page navigation, zoom, fit, rendering and download |
| `src/App.jsx`, `src/main.jsx` | Router, document lifetime, theme and transitions |
| `src/pro/Workspace.jsx`, `library.js`, `guides.js` | In-memory handoff, tool names, keyboard shortcuts and help |
| `src/pro/Batch.jsx`, `queue.js`, `batch.js` | Batch options, sequential processing, retry, preview and ZIP download |
| `src/pro/Offline.jsx`, `scripts/offline.mjs`, `scripts/worker-template.js` | Offline controls, list of static files and service worker |
| `src/components/` | Header, theme panel, file chooser, catalogue and icons |
| `src/data/tools.js` | Categories, tool descriptions, search terms and planned phases |
| `src/lib/pdf.js` | File checks, local byte ranges, PDF.js workers and rendering |
| `src/pages/Organise.jsx` | Opens files, validates the selection and starts or cancels work |
| `src/components/PageTiles.jsx`, `Options.jsx`, `Result.jsx` | Thumbnails, drag handles, keyboard controls, options and preview |
| `src/lib/organise.js` | Resolves page ranges and builds the output instructions |
| `src/lib/runJob.js`, `src/workers/organise.worker.js` | Run PDF writing in a cancellable browser worker |
| `src/lib/writePdf.js` | Copies original PDF objects and assembles split ZIP files |
| `src/convert/Convert.jsx`, `Settings.jsx`, `Output.jsx` | File loading, options, result previews, size comparison and downloads |
| `src/convert/helpers.js`, `jobs.js` | Image checks, page geometry, local rendering and text reconstruction |
| `src/convert/convert.worker.js`, `compress.js`, `write.js` | Cancellable PDF writing, qpdf WebAssembly and ZIP generation |
| `src/convert/convert.css` | Conversion layouts and mobile styles |
| `src/edit/Editor.jsx`, `Inspector.jsx`, `Signature.jsx` | Tools, file selection, settings, change history and signature pad |
| `src/edit/Paper.jsx`, `layout.js`, `editor.css` | Page overlay, pointer input, positions, font metrics, undo/redo and responsive styling |
| `src/edit/job.js`, `edit.worker.js`, `pdf.js` | Worker lifecycle, generated practice form and PDF export |
| `src/edit/forms.js`, `replace.js` | Supported form fields and narrow original text replacement |
| `src/security/Security.jsx`, `Controls.jsx`, `security.css` | Open files, choose options, check results and download |
| `src/security/Redactor.jsx`, `settings.js` | Pointer and keyboard selections, area history, input checks and labels |
| `src/security/client.js`, `security.worker.js` | One-page-at-a-time local rendering, worker tasks, progress and cancellation |
| `src/security/password.js`, `document.js`, `redaction.js` | qpdf password checks, metadata, separate watermark objects and masked RGB page export |
| `src/special/Special.jsx`, `Options.jsx`, `Source.jsx`, `special.css` | File selection, batch order, tool controls, page preview and OCR transcript |
| `src/special/settings.js`, `samples.js` | Options, validation, label grid, scan effect and practice files |
| `src/lib/readPixels.js`, `src/special/client.js` | Render a page or label, report progress and stop jobs |
| `src/special/ocr.js`, `special.worker.js`, `write.js` | Local OCR, image pages, invisible search text and label ZIP export |
| `scripts/ocr-assets.mjs` | Copy local OCR engines and language data from installed packages |
| `src/organise.css` | Responsive layout for the six page tools |
| `src/lib/theme.js` | Default colours, contrast and saved preferences |
| `src/index.css`, `src/reader.css` | Tailwind, glass surfaces, mobile layout and motion |
| `public/` | App manifest, installation icons, studio mark, two-page PDF example and dependency notices |
| `tests/` | Automated checks and a licence collection script |
| `CHECKS.md` | Checks performed on this release and the limits of testing |
| `dist/` | Ready-to-run copy created by Vite. Edit the source and rebuild to change it. |
| `scripts/package.mjs` | Collects the project files and checks that the archive can be read back |
| `serve.mjs` | Small local server for the files in dist |
| `index.html`, `vite.config.js` | HTML entry point and build settings |
| `package.json`, `package-lock.json` | Commands and dependency versions |
| `LICENSES.md` | Licences and provenance of the components and models |

This repository contains the PDF workspace. The separate PixelForge Studio project retains the Photo, Design and Video code.

## Nine phases

| Phase | Scope |
| --- | --- |
| 1 · Included | Responsive home page, glass transitions, four themes, search, file checks and the PDF viewer |
| 2 · Included | Merge with drag-to-reorder, split by pages or ranges, rotate, extract, remove and reorder pages with real thumbnails |
| 3 · Included | PDF to JPG/PNG with ZIP download, images to PDF, text extraction and three compression levels with before/after sizes |
| 4 · Included | Text, images, signatures, forms, reliable existing-text edits, highlights, drawings, notes, stamps, watermarks, page numbers, headers, footers, undo and redo |
| 5 · Included | Add a password, unlock with the correct password, true redaction, edit or clear metadata and remove supported separate watermark objects from your own files |
| 6 · Included | Batch shipping-label cropping, searchable OCR and scanned-look copies with tilt, grain and greyscale |
| 7 · Included | Local text extraction and OCR, OPUS-MT translation, side-by-side corrections and PDF/TXT exports labelled “Machine translation” |
| 8 · Included | Continue with another tool, offline installation, batches, shortcuts, favourite and recent tool names, instructions and FAQs |
| 9 · Current | Responsive and browser checks, faster initial script, About, Privacy, Contact, static search titles and Cloudflare Pages guide |
