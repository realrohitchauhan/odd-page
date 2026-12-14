# ODD PAGE — Offline PDF Studio

**Live App:** https://realrohitchauhan.github.io/odd-page/

**ODD PAGE** is a zero-upload, offline-capable PDF utility built to eliminate daily task caps, subscriptions, and privacy risks. Every PDF tool runs 100% locally inside your browser using self-bundled libraries (`pdf-lib`, `pdf.js`, `JSZip`) — **zero external CDN calls and 0 KB uploaded**.

## What Makes ODD PAGE Different
- **Exact-KB Target Compression:** Stop guessing vague *Low / Medium / High* options. Pick **Under 100 KB**, **Under 200 KB**, **Under 500 KB**, or any **Custom KB** for exam, visa, and job forms — automatic binary-search optimization finds the sharpest readable output strictly under your limit.
- **True Pixel-Flattened Redact & Metadata Scrub:** Unlike tools that only draw rectangles on top of selectable text, ODD PAGE burns redactions directly into rasterized pixels and strips `Author`, `Creator`, `Title`, and `Keywords` metadata so **0% hidden text remains copyable**.
- **Visual Merge & Organize:** Mix PDFs and JPG/PNG/WebP images, drag or arrow-reorder individual pages, rotate 90°, or delete extras.
- **Split & Extract / Images ↔ PDF:** Click cards or type ranges (`1-3, 5`) and export single PDFs or `.zip` archives.
- **Zero-CDN Offline Architecture:** All dependencies live in `./vendor/` and cache via `sw.js` for genuine offline use.

## Tech Stack
- Vanilla HTML5, CSS3, ES Modules JavaScript
- Self-bundled `pdf-lib`, `pdfjs-dist` (`pdf.min.mjs`, `pdf.worker.min.mjs`, `standard_fonts`), and `JSZip`
- Service Worker offline PWA support (`manifest.json`, `sw.js`)

## Local Preview
```bash
python -m http.server 8781
```
Open `http://localhost:8781/`.

## License
MIT
