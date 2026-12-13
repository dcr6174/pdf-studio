# PDF Studio Reader

The independent `/read` route shares the installed PDF Studio app, the one-use homepage handoff and the PDF rendering queue. The existing PDF editor and viewer keep their routes.

## How to read

Choose a file or drop it onto the reader. Search with Ctrl or Cmd + F, change zoom with + and −, turn pages with the arrows, and use F to hide controls. Escape or the on-screen exit button brings them back. In paged mode, swipe to turn pages at normal zoom. The operating system controls pinch zoom. **More** contains local saving, OCR on supported pages, and the full toolbar on mobile.

Use **Aa** for themes, type, margins, layout and page filters. PDF typography requires reflow. Custom TTF, OTF, WOFF and WOFF2 fonts are available for the current session. **Eye comfort** adjusts the rendered page and offers a ruler or a spotlight. It does not change hardware brightness.

Open **Auto-scroll**, choose 5–200 pixels per second, and press Start. Touch, manual scrolling, opening a menu, switching tabs and reaching the end pause motion. **Read aloud** uses voices the browser reports as local. If none are available, install a device voice. The sleep timer stops narration. Resume starts at the current sentence.

Select text to highlight, underline or comment. Use **Notes & bookmarks** to rename a bookmark, undo a change or export JSON or Markdown. Annotations use the page, text offsets and a quote match. Ink and writing annotations back into the PDF are outside this release.

## Format limits

| Input | Reading experience |
| --- | --- |
| PDF | Original page, selection layer, internal destinations, safe links and optional text reflow. Supported encrypted PDFs prompt for a password in memory. |
| EPUB | Unencrypted spine in publication order with local raster images. Fixed layouts, embedded fonts, publisher CSS, scripts and DRM are unsupported. |
| DOCX and ODT | Text, headings and supported local images in reading order. Tables may flatten. |
| PPTX and XLSX | Slide text in numeric part order and stored spreadsheet cell values. Formulas are never evaluated. |
| Markdown, HTML, TXT, CSV, TSV | Inert reading blocks, code or plain text. UTF-8 or UTF-16 with a byte order mark. Remote resources are discarded. |
| CBZ, JPG, PNG, WebP | Image pages with natural filename order for comics. Choose Manga for right-to-left spreads. |

Files are capped at 128 MB and 3,000 pages. Plain text and markup have a 4 MB limit. ZIP-derived formats use classic ZIP, up to 4,000 entries, 32 MB per entry, 160 MB total expansion and 24 MB of markup. Images are limited to 30 megapixels. Device memory can impose lower practical limits. Search lists up to 2,000 matches and progressively indexes up to 16 million PDF characters. OCR reads one selected scan at a time in English, Hindi or Telugu. Compare recognized text with the original, especially for low confidence. OCR text is held in memory and needs to be regenerated to restore its highlights.

## Privacy and offline use

The page excludes ad slots and third-party network destinations. PDF.js and OCR workers, language models, UI fonts and libraries are hosted on the same origin. The reader constructs text elements from parsed blocks. It never mounts imported HTML, styles or scripts. Following a PDF web link explicitly leaves the app.

The source file stays in memory unless saved. The homepage handoff briefly uses IndexedDB with a random single-use ticket and a three-minute expiry. The Reader database separates file copies, shelf metadata and reading state keyed by SHA-256. Progress and annotations, including selected quotes, are saved by default. Turn off **Remember progress and notes** for session-only reading. Existing entries remain until explicitly removed. IndexedDB is local browser storage, not an encrypted vault. Do not rely on it as the only copy.

On the production host, install PDF Studio using the browser menu when available. Once the service worker is active, use **Privacy & offline → Prepare for offline reading**. Open the intended document and any required OCR language once online. Reopen `/read` with the original local file or a retained book. Storage eviction and browser restrictions can remove offline assets. Clearing the extra bundle leaves shared caches and reading records alone.

## Verification and next phases

1. Run `npm ci`, `npm run lint` and `npm run build`. The build includes `node --experimental-strip-types checks/verify-reading-room.mjs` and prepares the public Reader page.
2. With Playwright Python and Chromium installed, run `python checks/verify-reading-room-browser.py http://localhost:5173` against the dev server. Set `CHROMIUM_PATH` for a system browser. The check uses synthetic documents, verifies local exports, scroll and resume, tests narrow controls and inspects outgoing requests.
3. After deployment, check the live canonical URL, a homepage handoff in two tabs, and an offline reload with the production service worker. Test OS voices and fullscreen on physical Android and iOS devices before claiming device compatibility.
4. Future work includes precise EPUB CFI positions, fixed-layout EPUB, drawing annotations, dictionary packs, broader OCR language coverage and device performance profiling. Keep each addition behind format and capability checks.
