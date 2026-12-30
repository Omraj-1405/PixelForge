# Reporting a security concern

Please keep sensitive reports private. Do not post passwords, identity documents, private keys, original files or working exploits in a public issue.

1. If GitHub offers **Security → Report a vulnerability** on this repository, use that private form.
2. Otherwise [check the maintainer’s profile](https://github.com/Omraj-1405) for a private contact option. If none is available, open an issue asking only for a private reporting channel. Leave out the details.
3. In private, describe the affected version, browser, tool, expected behaviour and what happened. Use a small synthetic example. Remove personal details from screenshots.

## Before sharing a file

Use the dedicated redaction tool for sensitive information. A white rectangle, a highlight or a cropped view can leave underlying content in a PDF. Open the exported file in another reader and review every page. Keep original files and generated downloads off public issue trackers.

## Local development

Run the dependency and test commands in [the README](README.md). The translation setup checks the pinned model files before use. If a checksum fails, stop and investigate. Do not disable the check. Keep personal files, credentials, hosting configuration and build caches outside commits.
