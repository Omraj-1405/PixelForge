# Open-source components

The names below refer to the third-party projects and assets. They do not change the ownership of the PDFs you open. Keep the applicable licence notices with redistributed builds. Run `node tests/collect-notices.mjs` after installation to generate `public/THIRD-PARTY-NOTICES.txt`. Rebuild to include the notices in `dist/`.

## Core dependencies

| Component | Version | Licence | Use |
| --- | --- | --- | --- |
| [React and React DOM](https://github.com/facebook/react/blob/v18.3.1/LICENSE) | 18.3.1 | MIT | Page and controls |
| [React Router and React Router DOM](https://github.com/remix-run/react-router/blob/main/LICENSE.md) | 7.18.8 | MIT | Browser navigation between home, viewer, Organise, Convert, Edit, Security, special tools and translation |
| [Vite](https://github.com/vitejs/vite/blob/v8.4.6/LICENSE.md) | 8.4.6 | MIT | Development and build |
| [Tailwind CSS and @tailwindcss/vite](https://github.com/tailwindlabs/tailwindcss/blob/v4.3.5/LICENSE) | 4.3.5 | MIT | Layout and styling |
| [Framer Motion](https://github.com/motiondivision/motion/blob/main/LICENSE.md) | 12.43.0 | MIT | Transitions and reduced motion |
| [PDF.js / pdfjs-dist](https://github.com/mozilla/pdf.js/blob/v6.5.438/LICENSE) | 6.5.438 | Apache-2.0 | Local parsing and rendering workers |
| [Inter font](https://github.com/rsms/inter/blob/master/LICENSE.txt) via @fontsource-variable/inter | 5.2.8 | SIL Open Font License 1.1 | Local Latin font |
| [pdf-lib](https://github.com/Hopding/pdf-lib/blob/v1.17.1/LICENSE.md) | 1.17.1 | MIT | PDFs, annotations, images, text, fields, properties and image-only redaction |
| [@pdf-lib/standard-fonts](https://github.com/Hopding/standard-fonts) | 1.0.0 | MIT | Measure text and check which glyphs can be written |
| [fflate](https://github.com/101arrowz/fflate/blob/master/LICENSE) | 0.8.2 | MIT | ZIP files for split results and page images |
| [@arshad-shah/qpdf-wasm](https://github.com/arshad-shah/qpdf-wasm) | 0.1.0 | MIT | JavaScript interface to local qpdf workers |
| [qpdf](https://github.com/qpdf/qpdf) | 12.2.0 | Apache-2.0 | Optimisation, AES-256, opening with a known password and PDF rewrites |
| zlib in qpdf-wasm | 1.3.1 | zlib | Stream compression |
| libjpeg-turbo in qpdf-wasm | 3.1.0 | BSD, IJG and zlib terms as applicable | Image compression |
| Emscripten runtime | Bundled with qpdf-wasm | MIT / NCSA | WebAssembly support |

This software is based in part on the work of the Independent JPEG Group. The qpdf-wasm package's `LICENSE` and `THIRD_PARTY_LICENSES` are included in [the full notices](public/THIRD-PARTY-NOTICES.txt). Compression and security tasks use browser workers. They load the same bundled WASM asset from the local site. Phase 6 reuses the same qpdf build.

The PDF helper @pdf-lib/upng is MIT. Pako is provided under MIT and Zlib. The helper packages cookie, set-cookie-parser, js-tokens, loose-envify, motion-dom, motion-utils and scheduler are MIT. PixelForge does not set cookies. The tslib package is 0BSD. See the notices for their exact versions. The lockfile lists the other build-time and platform-specific dependencies with their declared licences. Node.js is a separate prerequisite, with its own [MIT and bundled third-party notices](https://github.com/nodejs/node/blob/main/LICENSE).

The existing PixelForge Studio mark is reused from the local project. The interface icons, folder illustration and both sample documents were made for this project. The practice label layouts and the scan example also come from this project. The GitHub source excludes model weights. Setup prepares the local model described below.

## OCR in Phase 6

| Component | Version | Licence | Purpose |
| --- | --- | --- | --- |
| [Tesseract.js](https://github.com/naptha/tesseract.js/blob/master/LICENSE.md) | 7.0.0 | Apache-2.0 | Browser worker and recognition API |
| [tesseract.js-core](https://github.com/naptha/tesseract.js-core) and [Tesseract](https://github.com/tesseract-ocr/tesseract/blob/main/LICENSE) | npm core 7.0.0 | Apache-2.0 | WebAssembly LSTM OCR, including SIMD variants |
| [English and Hindi distribution packages](https://github.com/naptha/tessdata/blob/gh-pages/README.md) | @tesseract.js-data/eng and @tesseract.js-data/hin 1.0.0 | MIT per npm package metadata | Only compressed training data is copied to the browser build |
| [tessdata_best](https://github.com/tesseract-ocr/tessdata_best/blob/main/LICENSE) English and Hindi | 4.0.0_best_int via naptha/tessdata | Apache-2.0 | Integer versions of the upstream trained models |

The Tesseract worker and core files are copied without modifications. The browser selects one compatible core and loads only the selected languages. The worker licence comments and licence files from the installed packages are included in the full notices. The deployed model weights retain the upstream licence. The distribution packages contain no separate licence text.

The OCR dependency tree also includes **MIT** packages bmp-js, is-url, node-fetch, opencollective-postinstall, regenerator-runtime, tr46, whatwg-url and zlibjs. **Apache-2.0** applies to idb-keyval and wasm-feature-detect. webidl-conversions is **BSD-2-Clause**. The build includes attribution for worker dependencies buffer and base64-js under **MIT**, and ieee754 under **BSD-3-Clause**. These last three are pinned as development dependencies for notice collection. The Node-only tr46 package declares MIT but omits a licence file and is excluded from browser output.

## Translation in Phase 7

| Component | Version or source | Licence | Use |
| --- | --- | --- | --- |
| [Transformers.js](https://github.com/huggingface/transformers.js/tree/3.8.1) | @huggingface/transformers 3.8.1 | Apache-2.0 | OPUS-MT inference and tokenisation |
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime/tree/89f8206ba4f1c22c39e0297fb55272e8ce8cd7d0) | 1.22.0-dev.20250409-89f8206ba4 | MIT | Browser WebAssembly runtime shipped with Transformers.js |
| [Noto Sans Devanagari](https://fontsource.org/fonts/noto-sans-devanagari) | @fontsource/noto-sans-devanagari 6.0.0 | SIL Open Font License 1.1 | Editable source and image-only example |
| [Helsinki-NLP/opus-mt-hi-en](https://huggingface.co/Helsinki-NLP/opus-mt-hi-en) | OPUS-MT Hindi → English | Apache-2.0 per the original model card | Original translation model |
| [Xenova/opus-mt-hi-en](https://huggingface.co/Xenova/opus-mt-hi-en/tree/99853100ed9d932987a6816e8cf7b1b6742a6116) | Revision 99853100ed9d932987a6816e8cf7b1b6742a6116 | Links to the Apache-2.0 base model, with no separate licence field on the conversion card | Quantised ONNX encoder and merged decoder, tokenizer and configuration |

The application uses six unchanged files from the specified conversion. Their sizes total about 116 MB. See [the model manifest](scripts/translation-files.mjs) for the exact paths and digests. The browser bundle and its two runtime assets come from the installed Transformers.js distribution. Node-based inference in tests uses ONNX Runtime Node (MIT). The browser uses WebAssembly.

Microsoft's [licence](scripts/onnx-license.txt) and [third-party notices](scripts/onnx-notices.txt) are included from the ONNX Runtime Web commit above. The package lock and [combined notices](public/THIRD-PARTY-NOTICES.txt) record additional dependencies. The conversion card identifies the original project. The original licence and conversion metadata are reported separately so that the difference is visible before redistribution.

## Offline and batch features in Phase 8

Phase 8 adds no npm dependency, external service or model. Installation, offline caching and shortcuts use built-in browser features. Batch exports reuse the libraries listed above. The installation icons are local PNG versions of PixelForge’s existing vector mark.

## Static hosting in Phase 9

This release adds no npm dependency, model, paid service or third-party font. Routing uses the existing React Router package. Build checks use Node.js built-ins. The OPUS-MT weights are partitioned for transfer and checked against the same six pinned file digests. The model provenance and qualifications above still apply. Retain the bundled third-party notices when hosting or redistributing the app.

## Image, document and café update

The new browser modules use qrcode-generator (MIT), jsQR (Apache-2.0), UTIF.js (MIT), gifenc (MIT), @jsquash/avif (Apache-2.0) and Google's @mediapipe/selfie_segmentation distribution (Apache-2.0 package, including its supplied portrait models). Models run locally. No external inference service is called. The package declares its licence for the distribution and supplies no separate model licence file. DOCX and XLSX parsing and the generated OOXML package use fflate (MIT). QR Code is a registered trademark of DENSO WAVE INCORPORATED. The REA CLI (MIT) is a separate development tool and is excluded from the site.
