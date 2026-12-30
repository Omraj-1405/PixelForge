# PixelForge Phase 9 test report

**30 December 2026 · 120 tests passed, 0 failed, 0 skipped.** A clean Windows install rebuilt the model from the packaged parts, verified the pinned digests and reproduced all 107 site files byte for byte. The 112 starting project files matched the tested [Phase 8 release](https://github.com/Omraj-1405/PixelForge/tree/cc65f9d612bc39d3dca239307160c8e1d53c0450). See also the [Phase 8 report](https://github.com/Omraj-1405/PixelForge/blob/cc65f9d612bc39d3dca239307160c8e1d53c0450/CHECKS.md).

## Repeat the checks

From a source folder containing package.json, use Node.js 24.13 or newer. The verification machine used Windows, Node.js 26.15.1 and npm 11.21.3.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run verify
node serve.mjs 4209
```

The prebuilt release ZIP needs only the last command. Open [Home](http://127.0.0.1:4209/). The commands `node --test tests/launch.test.mjs` and `node scripts/check-launch.mjs` repeat the six new tests and the production output checks respectively. The second command needs a completed build.

## Measurements and automated checks

| Check | Result |
| --- | --- |
| Main JavaScript file | 687,178 bytes in Phase 8 and 359,431 in Phase 9, down 47.7% before compression. Node gzip produces 118,272 bytes for Phase 9. This is a size comparison, not a timing measurement. |
| Initial and optional assets | The service worker prepares 9,234,261 bytes of core assets after startup. The OCR pack is 16,155,595 bytes and translation is 138,238,852 bytes. The optional packs stay separate. |
| Page titles and descriptions | 30 unique public URLs including the 25 tools, Batch, Home and three information pages. Verified each generated HTML title, description, social title and social description. Referenced entry files resolve on this site. |
| Cloudflare Pages | 107 website files. The largest is 21,596,019 bytes. The build checks the dashboard's 1,000-file and 25 MiB per-file limits. No production account or deployment was used. |
| Model integrity | Both original 51 MB and 58 MB model weights are split into four parts each, up to 16 MiB. The release check reads them with the same loader as the browser and verifies SHA-256 for all six pinned model files. Short reads and unexpected paths are covered. |
| Offline and privacy | Simulated the clean URL cache and tested old bookmarks. Checked the allowed names and fields of the message generator. The service worker still ignores user documents, unknown URLs, queries, cross-origin requests and form submissions. |

## Browser exercises on the local production build

- In the in-app browser, opened **all 30 public pages** directly at 360 × 800 CSS pixels. Every page had a heading, loaded images, a distinct tab title and no page-level horizontal overflow. No console error was recorded during this pass.
- Checked Home and Contact at 390 pixels, then About, Privacy, Contact, the old Rotate bookmark, a two-page sample and the result at 320 pixels. Checked the Contact and About pages at 768 pixels in light mode, then restored System. These are responsive desktop viewport tests.
- Selected a topic and tool, entered a sample question and checked the support preview. Copied a dummy draft, compared the clipboard with the preview and checked the reset action. Confirmed the external link targets the public developer profile. No message was sent.
- In desktop Google Chrome, loaded About directly, chose Merge, used two local examples and observed a four-page PDF result. Opened Privacy from the header and checked the title. No console errors appeared in that test.
- In the in-app browser, cached the workspace and both optional packs. Stopped the server and confirmed a fresh direct request failed with connection refused. Reloaded the Hindi translation route, opened the two-page scanned example and ran OCR and translation. The reviewed page reported 92% OCR confidence. The English result read “India is a beautiful country. New Delhi is the capital of India.” The result preview showed the machine translation label. Continued to Compress with the English PDF, which had two pages. Compression correctly kept the original when the output was no smaller. Removed both optional test packs afterwards.

## What remains unverified

Both browser environments use Chromium. Physical phones, Safari, Firefox, native app installation, a live public deployment and search engine indexing have not been verified. Check the actual HTTPS site on your intended devices before a broad release. [Hosting and phone checklist](HOSTING.md).

This test uses examples. It cannot guarantee OCR accuracy, translation quality, editing compatibility or available memory for every document. Review the final PDF and keep the original. npm warned about an environment proxy option and a deprecated transitive boolean package. Vite externalised the Node-only qpdf imports. Transformers.js warned about potential Marian tokenizer inaccuracies. These warnings did not prevent verification.
