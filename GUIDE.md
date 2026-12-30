# PixelForge user guide

[Open PixelForge](https://pixelforge-pdf.newcrust512.chatgpt.site/) · [All tools](https://pixelforge-pdf.newcrust512.chatgpt.site/alltools) · [Back to the README](README.md)

## Studio

### Prepare a photo for an application

Check the requested size, units, background and file size on the actual form. Open [Exam sizes](https://pixelforge-pdf.newcrust512.chatgpt.site/forms), enter the requirements and select a photo. Review the crop before exporting. Inspect the saved file in [File Info](https://pixelforge-pdf.newcrust512.chatgpt.site/tools/info). Acceptance depends on the organisation reviewing it.

### Use Cyber Café

Open [Cyber Café](https://pixelforge-pdf.newcrust512.chatgpt.site/cyber-cafe) and find a counter or type a short task such as “photo resize”. The helper uses local keyword matching. The calculator and notepad are temporary. Save notes before you leave.

### Work with Office documents

Open [PDF to Word](https://pixelforge-pdf.newcrust512.chatgpt.site/tools/word) to get editable text. For scanned documents, select the appropriate OCR language. DOCX, XLSX, CSV and text tools rebuild a printable layout. Review fonts, page breaks, line wrapping, dates and numbers. Complex styling, macros and original page geometry may be lost.

### Save a workflow

Try **Web photo** in [Workflow Builder](https://pixelforge-pdf.newcrust512.chatgpt.site/workflow). Choose an image, adjust the resize and compression steps, then run and inspect the result. **Save recipe** downloads a settings file. **Open saved workflow** restores it. Recipes can include watermark text. Keep private text out of shared recipes.

## Batches, offline tools and shortcuts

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

1. Open [Hindi to English](https://pixelforge-pdf.newcrust512.chatgpt.site/translate/hi-en) or choose it under Convert. Select **Try a sample** to open a two-page Hindi scan made in the browser.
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

## Scans and labels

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

## Conversion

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
- The canvas viewer has page labels and keyboard controls. There is no selectable, screen-reader text layer yet. Find the complete catalogue in [All tools](https://pixelforge-pdf.newcrust512.chatgpt.site/alltools).
