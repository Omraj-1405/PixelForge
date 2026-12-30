# Put PixelForge on Cloudflare Pages for free

These steps are optional. Nothing is published by running the local server. The GitHub repository and the hosted website are separate. The site will be public once deployed, so visitors can inspect the JavaScript and public models delivered to their browsers.

## Pick the right files

| What you have | What to do |
| --- | --- |
| `PixelForge-Studio-Web.zip` | Upload this ZIP directly. Its first level contains `index.html`, `_headers`, `sw.js` and the other website files. |
| `PixelForge-Studio.zip` | Extract it and drag only the inner **pixelforge → dist** folder. The source ZIP is for local use. |
| GitHub source | Extract the source. Open a terminal in the folder with `package.json`. Run the commands below. Upload the resulting **dist** folder. |

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run verify
```

Node.js 24.13 or newer is required to build from source. The build downloads the public translation model if needed. A successful build ends with **Launch checks passed**. Use `npm run bundle` instead of the second command if you want both ZIP files. Move any older ZIPs with those names aside before bundling.

## Publish when you are ready

1. Sign in to the [Cloudflare dashboard](https://dash.cloudflare.com/) and use the Free plan. A custom domain is optional. The provided `pages.dev` address is enough.
2. Open **Workers & Pages** → **Create application**. In the **Pages** section, select **Get started** → **Drag and drop your files**. If the interface offers Workers first, look for the Pages option. This guide uses **Pages Direct Upload**.
3. Choose an available project name. Drop the deployment ZIP or the **dist** folder from the table above. Confirm that `index.html` appears at the top level. Never include a personal PDF, source archive, secret or installed dependency folder.
4. Check for upload warnings. Keep the complete `portrait`, `runtime`, `models`, `assets` and `ocr` folders. If any file fails, correct the build or reselect the complete package before publishing.
5. Choose **Deploy site** or **Save and Deploy**. Copy the HTTPS URL shown for your project. This is the address you can share. Your laptop can be switched off after hosting.
6. In a new browser window, visit the address and use **Try a sample**. Refresh the **Rotate PDF** tool and the **Privacy** page. Open **Contact**, copy a test message, and confirm the developer link goes to Omraj-1405. The contact page does not deliver messages.
7. Open **Offline and install**. Save both optional language packs if you want offline OCR and translation. Try the Hindi sample and check the **Machine translation** label. Test on your phone using the HTTPS address. A laptop's 127.0.0.1 address only works on that laptop.

## Updates and limits

- In the same Pages project, choose **Create a new deployment**. Choose **Preview** for a test or **Production** to update the public address, then upload the complete new build. This workflow does not connect your repository. Cloudflare requires a new project to switch a Direct Upload site to Git integration.
- Download unsaved work before closing all PixelForge tabs for an update. Reopen the site and check offline status. Optional packs may need saving again.
- The dashboard limit is 1,000 files and 25 MiB per file. The build checks these limits and splits the two larger model files into 16 MiB parts. The translation worker joins the parts in memory, and the release tests compare all original model digests. Never upload the unprocessed `public` directory.
- Cloudflare can serve a file such as `organise/rotate.html` at `/organise/rotate`. Preserve these pages and `_headers`. Place the app at the project root. For a blank page, check the folder you uploaded first, then check saved browser data. Clear site data only after saving any work.
- A static host receives ordinary web requests including network information. PixelForge processes your documents locally. Do not enable an upload service, form capture or tracking scripts for this build. Check any hosting terms, current limits and your rights to redistribute third-party assets before publishing. Search titles help describe pages but do not guarantee indexing.

## Official references

- [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
- [Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
- [Clean HTML URLs](https://developers.cloudflare.com/pages/configuration/serving-pages/)
- [Response headers](https://developers.cloudflare.com/pages/configuration/headers/)
