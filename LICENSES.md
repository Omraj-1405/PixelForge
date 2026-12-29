# Open-source components

The names below refer to the third-party projects and assets. They do not change the ownership of the PDFs you open. Keep the applicable licence notices with redistributed builds. Run `node tests/collect-notices.mjs` after installation to generate `public/THIRD-PARTY-NOTICES.txt`. Rebuild to include the notices in `dist/`.

## Included through Phase 6

| Component | Version | Licence | Use |
| --- | --- | --- | --- |
| [React and React DOM](https://github.com/facebook/react/blob/v18.3.1/LICENSE) | 18.3.1 | MIT | Page and controls |
| [React Router and React Router DOM](https://github.com/remix-run/react-router/blob/main/LICENSE.md) | 7.18.8 | MIT | Browser navigation between home, viewer, Organise, Convert, Edit, Security and Phase 6 tools |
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

The existing PixelForge Studio mark is reused from the local project. The interface icons, folder illustration and both sample documents were made for this project. The practice label layouts and the scan example also come from this project. No translation model is bundled.

## OCR in Phase 6

| Component | Version | Licence | Purpose |
| --- | --- | --- | --- |
| [Tesseract.js](https://github.com/naptha/tesseract.js/blob/master/LICENSE.md) | 7.0.0 | Apache-2.0 | Browser worker and recognition API |
| [tesseract.js-core](https://github.com/naptha/tesseract.js-core) and [Tesseract](https://github.com/tesseract-ocr/tesseract/blob/main/LICENSE) | npm core 7.0.0 | Apache-2.0 | WebAssembly LSTM OCR, including SIMD variants |
| [English and Hindi distribution packages](https://github.com/naptha/tessdata/blob/gh-pages/README.md) | @tesseract.js-data/eng and @tesseract.js-data/hin 1.0.0 | MIT per npm package metadata | Only compressed training data is copied to the browser build |
| [tessdata_best](https://github.com/tesseract-ocr/tessdata_best/blob/main/LICENSE) English and Hindi | 4.0.0_best_int via naptha/tessdata | Apache-2.0 | Integer versions of the upstream trained models |

The Tesseract worker and core files are copied without modifications. The browser selects one compatible core and loads only the selected languages. The worker licence comments and licence files from the installed packages are included in the full notices. The deployed model weights retain the upstream licence. The distribution packages contain no separate licence text.

The OCR dependency tree also includes **MIT** packages bmp-js, is-url, node-fetch, opencollective-postinstall, regenerator-runtime, tr46, whatwg-url and zlibjs. **Apache-2.0** applies to idb-keyval and wasm-feature-detect. webidl-conversions is **BSD-2-Clause**. The build includes attribution for worker dependencies buffer and base64-js under **MIT**, and ieee754 under **BSD-3-Clause**. These last three are pinned as development dependencies for notice collection. The Node-only tr46 package declares MIT but omits a licence file and is excluded from browser output.

## Proposed for later phases

| Project or model | Licence | Intended role |
| --- | --- | --- |
| [Transformers.js](https://github.com/huggingface/transformers.js/blob/main/LICENSE) | Apache-2.0 | Local translation inference |
| [Helsinki-NLP/opus-mt-hi-en](https://huggingface.co/Helsinki-NLP/opus-mt-hi-en) | Apache-2.0 per model card | Hindi-to-English machine translation |

Before each phase, check the specific release, bundled WebAssembly dependencies, models, fonts and any converted weights. A model's licence does not guarantee compatibility with a browser inference library. Phase 7 still needs a tested browser-compatible conversion and a quality review. No additional package is installed just to fill a future tool card.
