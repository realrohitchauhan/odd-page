# ODD PAGE — Local PDF Workbench

**Live App:** https://realrohitchauhan.github.io/odd-page/

**ODD PAGE** is a browser-only PDF utility built to remove daily task caps, subscriptions, and server uploads. Everything runs inside your browser tab using locally bundled JS/WASM engines (`pdf-lib`, `pdf.js`, `JSZip`) — **0 KB is ever uploaded**.

## Zero Server Storage & Instant Memory Wipe (Privacy Guarantee)
Your documents are treated as sensitive by default:
- **No Backend, No Database, No Cloud Queue:** Files are never sent over the network — not even for compression or redaction. You can verify `0 KB` sent inside your browser's Network tab (`F12`).
- **Zero External CDNs:** All dependencies (`pdf-lib`, `pdf.js`, `JSZip`, and `standard_fonts`) live directly in `./vendor/` inside this repo and work completely offline via Service Worker caching.
- **Temporary Browser RAM Only:** Files exist only in temporary browser memory (`ArrayBuffer` / `Blob`) while you work.
- **One-Click `Wipe Memory` & Auto-Erase:** After downloading your exported PDF, click **`Wipe Memory`** (or simply close the tab via `pagehide`) to immediately clear all file buffers, canvas previews, and temporary download URLs from browser RAM.

## Core Tools (Ordered by Daily Usage)
1. **Merge & Organize:** Combine multiple PDFs and JPG/PNG/WebP images, drag or button-reorder individual pages, rotate 90°, and delete unwanted pages.
2. **Exact-KB Target Compress (`100 KB / 200 KB / Custom`):** Built for government exams, visas, and job portals — binary-search optimization automatically tunes DPI and JPEG quality locally to hit the clearest PDF strictly below your exact KB limit.
3. **Images → PDF:** Convert JPG, PNG, and WebP photos/scans into A4, US Letter, or Fit-to-Image PDFs with margin and orientation controls.
4. **Split & Extract:** Click page thumbnails or type ranges (`1-3, 5`) and export as one PDF or individual PDFs inside a `.zip`.
5. **PDF → Images (`.zip`):** Render pages at `1.5x`, `2x`, or `3x` quality into PNG or JPG inside a `.zip`.
6. **True Pixel-Flattened Redact & Metadata Scrub:** Draw black boxes over sensitive info (PAN, Aadhaar, bank numbers). Export burns redactions directly into pixels and wipes `Author`, `Creator`, `Title`, and `Keywords` metadata so **0% hidden text remains copyable**.

## Local Preview
```bash
python -m http.server 8781
```
Open `http://localhost:8781/`.

## License
MIT
