# PixelForge

**Phase 3 · Convert and compress**

PixelForge is a free, browser-based PDF workspace. PDF.js renders the pages, pdf-lib writes new documents, fflate bundles downloads and qpdf optimises PDFs in a local Web Worker. Processing runs on your device. The app only remembers theme preferences.

## Start from GitHub

Select the `phase-3-convert` branch to try Phase 3. The default `main` branch has the earlier release until these changes are merged.

Clone this repository or use **Code → Download ZIP** and extract it. Open the folder containing `package.json` in a terminal. Use Node.js 24.13 or later in the 24.x series with npm.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To test and build a production copy, stop the development server with Ctrl+C and run the following commands.

```sh
npm run verify
node serve.mjs 4175
```

Open [PixelForge locally](http://127.0.0.1:4175/). The GitHub source archive excludes generated builds and installed dependencies. The separate release ZIP created by `npm run bundle` includes the built site.

See [test results](CHECKS.md), [component licences](LICENSES.md) and the [nine-phase roadmap](#nine-phases).

## How to use PixelForge

Merge, split, rotate, extract, remove and reorder pages in your browser. Open the **Organise** group and choose a tool, or start with **Try a sample** on the home page and choose a tool in the viewer. A tool keeps your changes in this tab until you leave it. Save the result before navigating away.

## Run the prebuilt release ZIP on Windows

1. Right-click the ZIP, select **Extract All** and open the extracted **pixelforge** folder. Check that `serve.mjs` and the `dist` folder are visible.
2. Type `cmd` in File Explorer’s address bar and press Enter. In Command Prompt, run `node --version`. Use Node.js 24.13 or later in the 24.x line. If the command is missing, install [Node.js with npm](https://nodejs.org/en/download) and reopen Command Prompt.
3. Run the server with the command below. The included build works without installing any npm packages.

```bat
node serve.mjs 4175
```

Open [PixelForge on this computer](http://127.0.0.1:4175/). Leave Command Prompt open. Press Ctrl+C when finished. If the port is busy, use `node serve.mjs 4176` and visit [port 4176](http://127.0.0.1:4176/). The local server serves only this website. Double-clicking index.html cannot start the PDF workers.

Choose **Try a sample**, then **Reorder**. Drag the dotted handle on page 2 over page 1. Click **Preview result**. You should see “Seabirds in flight” first. Download the PDF and open it to check.

## Run tests or edit the source

Use Command Prompt in the same folder. The first command installs packages using the lockfile and needs internet or a populated npm cache. Run one command at a time. If any command fails, stop and read the message.

```bat
npm ci
npm test
npm run dev
```

Open the local address Vite prints, usually [port 5173](http://127.0.0.1:5173/). Edit files under `src` and save to see updates. Press Ctrl+C to stop. In PowerShell, type `npm.cmd` if the npm script does not run.

Run `npm run verify` to collect dependency notices, test and rebuild. Use `npm run bundle` to also create `PixelForge-Phase-3.zip` in the project folder. The packaging script checks that every ZIP entry can be read back. Move any previous ZIP aside first. It refuses to overwrite an existing archive.

## Try the four Convert tools

Select **Convert** on the home page. Each tool has **Try a sample**. You can also drop a PDF on the home page and use the viewer shortcuts. For JPG and PNG input, open **Images to PDF** first.

| Tool | Try this | What to check |
| --- | --- | --- |
| PDF to JPG/PNG | Select PNG, enter `2, 1` and choose **Preview result**. Try JPG with the quality slider too. | The first preview shows source page 2. Switch pages and save the current image or download the ZIP. File names retain the original page numbers. Some ZIP viewers sort by file name. |
| Images to PDF | Add two different JPG or PNG pictures. Move the second one earlier with the handle or arrow button. Select A4, Letter or Original. | Check both pages of the result. Auto chooses the orientation per picture. Original uses 96 pixels per inch. Pictures fit without cropping or stretching. |
| Text Extract | Enter a page range and choose a blank line or page break. Select **Preview result**. | Compare the text, then copy it or download the UTF-8 TXT. The tool reports pages without selectable text. |
| Compress PDF | Try a PDF with large photographs. Choose Low, Medium or High and **Compress and compare**. | Check both byte counts, the saving and the preview. **Back to options** lets you compare another setting using the same source. If the file would grow or stay the same size you can download the unchanged original. |

Low repacks the file without reducing image quality. Medium and High also let qpdf recompress suitable images at JPEG quality 82 and 52 respectively. A text-only PDF may have the same size at every level. High can blur fine detail. Always keep signed originals. Rewriting a PDF can invalidate a digital signature.

Text extraction follows the PDF's internal reading order, which can differ from what you see in columns and tables. Scans, outlines and fonts without a usable text mapping need OCR or manual review. OCR is planned for Phase 6.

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

The automated tests use temporary pages with individual letters, widths and rotation. They reopen the exported bytes with PDF.js and compare the text and page order. They also compare ZIP entries with the generated PDFs. These checks are separate from a live browser test. The password-error unit test simulates an error. The malformed-file test may print a PDF.js warning about indexing all PDF objects.

## Limits and privacy

- Page tools copy PDF page objects into new documents. They do not stamp branding or rasterise the pages. The original files are left alone. Review the output, especially with unusual fonts, links, forms, signatures, tags, bookmarks, layers or attachments. Document-level features can disappear, fail to copy or lose validity.
- Removing or extracting pages is **not secure redaction**. Linked objects or other hidden content may remain. Never rely on these tools to remove secrets.
- The app rejects encrypted inputs that require a password. Some protected files can open in the viewer but fail when copied. Choose a legitimately unlocked source.
- Files are read locally. The reader can load large PDFs in sections. The writer needs enough memory for source files, output files and any ZIP. A very large job can exhaust the browser before an error can appear. Try smaller batches. No page quota or upload service is used.
- Thumbnails appear near the visible area. Browser workers handle PDF parsing, PDF generation, ZIP creation and compression. The browser draws each page and encodes the image locally. Only your theme is saved in local storage. A PDF opened on the home page stays available until you remove, replace or reload it. Files added inside a tool and unsaved results are released on leaving that tool.
- The canvas viewer has page labels and keyboard controls. There is no selectable, screen-reader text layer yet. Six Organise tools and four Convert tools have active links. Later phases are listed for planning.

## Folder guide

| Where | What it does |
| --- | --- |
| `src/pages/Home.jsx` | The headline, file area and catalogue |
| `src/pages/Preview.jsx` | Page navigation, zoom, fit, rendering and download |
| `src/App.jsx`, `src/main.jsx` | Router, document lifetime, theme and transitions |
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
| `src/organise.css` | Responsive layout for the six page tools |
| `src/lib/theme.js` | Default colours, contrast and saved preferences |
| `src/index.css`, `src/reader.css` | Tailwind, glass surfaces, mobile layout and motion |
| `public/` | Studio mark, two-page PDF example and dependency notices |
| `tests/` | Automated checks and a licence collection script |
| `CHECKS.md` | Checks performed on this release and the limits of testing |
| `dist/` | Ready-to-run copy created by Vite. Edit the source and rebuild to change it. |
| `scripts/package.mjs` | Collects the project files and checks that the archive can be read back |
| `serve.mjs` | Small local server for the files in dist |
| `index.html`, `vite.config.js` | HTML entry point and build settings |
| `package.json`, `package-lock.json` | Commands and dependency versions |
| `LICENSES.md` | Licences, links and proposed components for later phases |

This repository contains the PDF workspace. The separate PixelForge Studio project retains the Photo, Design and Video code.

## Nine phases

| Phase | Scope |
| --- | --- |
| 1 · Included | Responsive home page, glass transitions, four themes, search, file checks and the PDF viewer |
| 2 · Included | Merge with drag-to-reorder, split by pages or ranges, rotate, extract, remove and reorder pages with real thumbnails |
| 3 · Current | PDF to JPG/PNG with ZIP download, images to PDF, text extraction and three compression levels with before/after sizes |
| 4 · Edit | Text, images, signatures, forms, reliable existing-text edits, highlights, drawings, notes, stamps, watermarks, page numbers, headers, footers, undo and redo |
| 5 · Security | Add a password, unlock with the correct password, true redaction, edit or clear metadata and remove supported separate watermark objects from your own files |
| 6 · Special tools | Batch shipping-label cropping, searchable OCR and scanned-look copies with tilt, grain and greyscale |
| 7 · Hindi to English | Local text extraction and OCR, OPUS-MT translation, side-by-side corrections and PDF/TXT exports labelled “Machine translation” |
| 8 · Pro touches | Continue with another tool, offline installation, batches, shortcuts, favourite and recent tool names, instructions and FAQs |
| 9 · Launch | Physical phone and multi-browser checks, speed, privacy/about/contact pages, page titles and free hosting instructions for Cloudflare Pages or Netlify |
