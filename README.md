<p align="center">
  <a href="https://pixelforge-pdf.newcrust512.chatgpt.site/"><img src="./studio.svg" alt="Open PixelForge Studio — PDF, image and document tools in your browser" width="100%"></a>
</p>

<p align="center">
  <strong><a href="https://pixelforge-pdf.newcrust512.chatgpt.site/">Open PixelForge</a></strong> &nbsp; · &nbsp;
  <a href="https://pixelforge-pdf.newcrust512.chatgpt.site/alltools">All 44 tools</a> &nbsp; · &nbsp;
  <a href="https://pixelforge-pdf.newcrust512.chatgpt.site/cyber-cafe">Cyber Café</a> &nbsp; · &nbsp;
  <a href="https://pixelforge-pdf.newcrust512.chatgpt.site/hi/tools">हिंदी</a> &nbsp; · &nbsp;
  <a href="#run-locally">Run locally</a>
</p>

# PixelForge Studio

Prepare an application photo, sign a form, or turn a scan into a searchable PDF. PixelForge processes files in your browser. **No account, payment or added watermark.**

**Try it without a personal document.** On the [home page](https://pixelforge-pdf.newcrust512.chatgpt.site/), choose **Try a sample**, then **Edit PDF**. Add a note or shape, preview the result and download your copy.

## Pick a task

| I want to… | Open this tool |
| --- | --- |
| Combine documents and put the pages in order | [Merge PDF](https://pixelforge-pdf.newcrust512.chatgpt.site/organise/merge) · [Reorder pages](https://pixelforge-pdf.newcrust512.chatgpt.site/organise/reorder) |
| Fill in a form, add a signature or highlight a paragraph | [PDF editor](https://pixelforge-pdf.newcrust512.chatgpt.site/edit/edit) · [Annotate](https://pixelforge-pdf.newcrust512.chatgpt.site/edit/pen) |
| Get a photo or signature ready for an exam form | [Exam sizes](https://pixelforge-pdf.newcrust512.chatgpt.site/forms) · [Resize](https://pixelforge-pdf.newcrust512.chatgpt.site/tools/resize) · [Compress](https://pixelforge-pdf.newcrust512.chatgpt.site/tools/squeeze) |
| Remove a portrait background and print a photo sheet | [Background remover](https://pixelforge-pdf.newcrust512.chatgpt.site/tools/background) · [Passport photo](https://pixelforge-pdf.newcrust512.chatgpt.site/tools/passport) |
| Read a scan or translate Hindi into English | [OCR](https://pixelforge-pdf.newcrust512.chatgpt.site/special/ocr) · [Translation](https://pixelforge-pdf.newcrust512.chatgpt.site/translate/hi-en) |
| Move between PDF, Word and spreadsheets | [PDF to Word](https://pixelforge-pdf.newcrust512.chatgpt.site/tools/word) · [DOCX to PDF](https://pixelforge-pdf.newcrust512.chatgpt.site/tools/docx) · [Excel or CSV to PDF](https://pixelforge-pdf.newcrust512.chatgpt.site/tools/sheet) |
| Format shipping labels or create a QR code | [Label cropper](https://pixelforge-pdf.newcrust512.chatgpt.site/special/crop) · [QR generator and reader](https://pixelforge-pdf.newcrust512.chatgpt.site/tools/qr) |

### Two ways to work faster

- **[Cyber Café](https://pixelforge-pdf.newcrust512.chatgpt.site/cyber-cafe)** groups common jobs on a retro desktop. Search in English or Hinglish, use the calculator and save temporary notes as a text file.
- **[Workflow Builder](https://pixelforge-pdf.newcrust512.chatgpt.site/workflow)** connects operations. Try **Web photo** to resize and compress in one pass. Save the recipe as JSON to use the same settings next time. Check watermark text before sharing recipes.

## Files and privacy

Documents, photos, QR decoding and model inference stay on the device. Your browser contacts the host for the app, fonts and processing files. It can remember theme preferences, favourite tools and recent tool names. Offline packs use browser storage. [Read the privacy guide](https://pixelforge-pdf.newcrust512.chatgpt.site/privacy).

- Keep the original. Download results before leaving a tool. On a shared computer, remove your downloaded copies when you finish.
- **Whiteout covers an area visually.** Use the dedicated redaction tool for sensitive information and inspect the exported pages before sending them.
- OCR and machine translation can make mistakes. Check names, numbers and dates. Word and spreadsheet conversion may change layout. Large jobs depend on device memory.

## Run locally

Install [Node.js](https://nodejs.org/en/download) 24.13 or later with npm. Use **Code → Download ZIP**, extract the folder and open a terminal beside `package.json`. Or clone the repository first.

```sh
git clone https://github.com/Omraj-1405/PixelForge.git
cd PixelForge
```

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

Open the address Vite prints. The first run needs an internet connection for about 116 MB of pinned translation files. The setup script verifies their checksums. In Windows PowerShell, use `npm.cmd` if scripts are restricted.

| Command | Result |
| --- | --- |
| `npm test` | Run the automated tests |
| `npm run verify` | Collect component notices, test, build and check the production site |
| `node serve.mjs 4209` | Serve the verified build at [127.0.0.1:4209](http://127.0.0.1:4209/) |
| `npm run bundle` | Verify and package the local project and the static website as separate ZIPs |

Press **Ctrl+C** to stop a local server. For a ZIP that already contains `dist`, start with `node serve.mjs 4209`.

## Project map

| Folder | What lives here |
| --- | --- |
| [src/suite](src/suite) | Catalogue, café, photos, Office conversion, QR and workflows |
| [src/edit](src/edit) · [src/security](src/security) | Editor, forms, protection and redaction |
| [src/convert](src/convert) · [src/special](src/special) · [src/translate](src/translate) | Conversion, OCR, labels and Hindi translation |
| [src/lib](src/lib) · [src/workers](src/workers) · [src/pro](src/pro) | PDF operations, background jobs and batches |
| [scripts](scripts) · [tests](tests) | Build, model verification, offline assets and test cases |

The interface uses React, Vite and Tailwind CSS. PDF.js renders pages, pdf-lib writes them and qpdf runs in WebAssembly. Tesseract.js reads scans and Transformers.js runs OPUS-MT locally.

[User guide](GUIDE.md) · [Verification](CHECKS.md) · [Hosting](HOSTING.md) · [Release notes](CHANGELOG.md) · [Report a problem](https://github.com/Omraj-1405/PixelForge/issues/new)

## Rights and support

The hosted tools are free to use. The original PixelForge source is published for inspection with [all rights reserved](LICENSE). Third-party components have their [own licences](LICENSES.md) and [notices](public/THIRD-PARTY-NOTICES.txt).

For a bug report, include the tool, browser, steps and expected result. Use the built-in example or invented data. **Never post personal documents, passwords or identity details in an issue.** Please read [SECURITY.md](SECURITY.md) before reporting a security issue.
