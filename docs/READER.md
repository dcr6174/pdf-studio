# PDF Studio Reader

The independent `/read` route shares the installed PDF Studio app, the one-use homepage handoff and the PDF rendering queue. The existing PDF editor and viewer keep their routes.

## How to read

Choose a file or drop it onto the reader. Search with Ctrl or Cmd + F, change zoom with + and −, turn pages with the arrows, and use F to hide controls. Escape or the on-screen exit button brings them back. In paged mode, swipe to turn pages at normal zoom. Pinch inside the reading area to zoom from 50% to 1000%. The gesture keeps the point between your fingers in view within scroll bounds. Reflow, text wrapping and content edges can shift it. **More** contains local saving, OCR on supported pages, and the full toolbar on mobile.

Use **Aa** for themes, type, margins, layout and page filters. PDF typography requires reflow. Custom TTF, OTF, WOFF and WOFF2 fonts are available for the current session. **Eye comfort** adjusts the rendered page and offers a ruler or a spotlight. It does not change hardware brightness.

Open **Auto-scroll**, choose 5–200 pixels per second, and press Start. Gentle acceleration eases up to speed over 1.25 seconds. Auto-scroll switches to vertical continuous reading. Touch, manual scrolling, opening a menu, switching tabs and reaching the end pause motion. **Read aloud** uses voices the browser reports as local. If none are available, install a device voice. The sleep timer stops narration. Resume starts at the current sentence.

Select text to highlight, underline or comment. Use **Notes & bookmarks** to rename a bookmark, undo a change or export JSON or Markdown. Annotations use the page, text offsets and a quote match. For original PDF pages and images, choose **Draw & annotate** under **More**. PDF files also support exporting an annotated copy.

## Phase 1 reading controls

- Open the first document and choose **Open in new tab** or **More → Open another file** to add another. You can also drop a file onto the reader. An identical document activates its existing tab. Close a tab to release its document. A reload closes the open tabs. Saving a local copy still requires **Save to bookshelf**.
- Select **Split view** after opening two documents. For a particular pair use **More → Compare with**. Phones stack the panes and wide screens place them alongside each other. Use the chain button to follow the active pane by page number and fraction down the page. A shorter document stops at its last page. Link mode does not attempt to match paragraphs across editions.
- **Contents** includes a PDF thumbnail grid, outline, page entry and Back and Forward buttons for the last 50 jumps. Normal page turns do not fill the jump history. Thumbnail canvases are allocated near the visible part of the grid.
- **Appearance → Horizontal** scrolls continuously across pages. Vertical scrolling still pans tall pages. For single-page, spread and manga modes, swipes and arrows turn pages. Disable animated turns in Appearance or use the device’s reduced motion setting.
- On phones, use **More → Reading space**. Choose the left or right hand to turn pages from that edge or switch edge taps off. At normal zoom in paged layouts, tap high on the edge to go back or lower down to advance. The center toggles focus in the single phone view. **More → Fullscreen** uses the browser’s fullscreen capability when available.
- Reading space also provides Rain, Waves and Fire sounds synthesized locally on demand. Audio stops on tab close and pauses when hidden. Time left uses the selected words per minute and approximate progress through readable text. Scans without text and text with few word separators can give incomplete estimates.
- Under **Appearance**, System follows OS changes and Scheduled switches between Paper at 7 am and Dark at 7 pm in device time. Scheduled nights also apply the Night PDF filter. **Eye comfort** has independent Daylight, Evening and Bedtime presets.

The Android shell’s default PDF reader destination is `/read`. The dedicated editing and signing actions still open their respective tools. The browser PWA does not register as a universal Android share target.

## Phase 2 reading and annotation tools

- Open **Tide Call**, **Moon Run** or **Sun Fist** under **Try a sample** alongside the three short reads. Each 13-page CBZ has an opening comic and 12 illustrated story pages. Preparing the offline bundle caches all three.
- Reading view joins likely line wraps and common line-end hyphenations. Search, selection and speech map back to the original PDF text offsets. The saved page is prepared before background indexing starts. Scanned pages without text keep their original view.
- Reflow shows detected artwork near the first recognized figure caption or below the text on its page. Tap **Figures & original layout** to inspect the source page. Automatic cropping, reading order and paragraph boundaries are approximate, particularly on multi-column layouts. Original pages remain available in Appearance.
- EPUB navigation uses the publication's navigation document or NCX when available, then chapter headings. The main chapter list links to reading sections. **Show all sections** exposes the remaining locations, including untitled content.
- Reader uses a PDF’s title and author when available. Use **More → Document title → Rename** to change the local display title. This leaves the source file and its metadata intact. The title persists with saved reading data or a saved book. Duplicate tab titles use their filenames.
- Phones up to 740 CSS pixels wide start with a single scrolling column at 100% width. Layout and zoom are remembered separately for phones and wider screens. The bottom controls include zoom buttons. A pan hint resets an enlarged spread.
- Select text to highlight, underline, strike through or comment. **Notes & bookmarks** searches notes and highlighted text and offers undo, redo, JSON, Markdown and annotated PDF export.
- Draw on original PDF or image pages with Pen, Pencil, Highlighter or Marker. Pen and Pencil use pressure if the device reports it. Other tools include line, arrow, rectangle, ellipse, callout and sticky note. Pick a color and thickness, drag on a page, then tap the checkmark to resume navigation. The eraser removes a drawing by touch. Notes can also be removed in the notes panel.
- **Export annotated PDF** creates a separate copy. Highlights, underlines, strikeouts and sticky notes use PDF annotation objects. Strokes, shapes and callouts are embedded as transparent artwork. Bookmarks and passages without reliable coordinates are included as page notes. PDF export requires an unencrypted PDF that fits in device memory. It may invalidate digital signatures on the copy. Keep the original and export JSON for editable annotation data.

## Phase 3 workspace

Use **Studio tools** in the toolbar or under **More** on a phone. Read, annotate and recognize text inside the Reader. PDF tools open in a new same-origin tab with a one-use local transfer. The Reader stays open. Choose whether to include annotations. Each tool has its own format, file-size and password limits. Download changed files and open the resulting copies in Reader to continue with those edits.

- **Edit** connects to existing text editing, images, links and metadata. The page inspector can replace direct page image resources and web link targets in an unlocked PDF. A repeated image resource changes at every placement on the selected page. Form XObjects, inline pictures and nested actions are outside its scope. Old data may remain in the file. Use Redact for private material.
- **Pages**, **Sign & fill**, **Convert** and **Protect** open the corresponding local Studio tool. Visual signatures, supported form fields and page-image PowerPoint slides have the same limits as those tools.
- **Ask this document** ranks passages and annotation quotes by matching words, with a page shortcut. Results are excerpts from the current document. No remote language model receives text.

## Phase 4 scanning and OCR

- Choose **Scan pages** on the Reader home screen. Take a photo using a supported camera picker or select JPG, PNG or WebP files. Check each preview. Edge detection works best on bright paper against a dark surface. Straightening handles small text tilts and shadow reduction converts to monochrome. Turn off unwanted adjustments and reapply them from the original photo. Rotate or remove individual scans before opening the PDF.
- Use **More → Recognize text (OCR)** to recognize one page or a whole book. A single worker processes pages in order. By default a batch skips searchable PDF pages and previously reviewed text. Stop to retain completed pages. English, Hindi, Telugu, Tamil, Kannada, Malayalam, French and Spanish packs are served from this site. Use a pack online once before relying on offline OCR.
- Review and correct the text for each recognized page. Spaced handwritten capitals can work in the experimental mode. Cursive and complex layouts require manual review. Corrections affect search and the invisible text layer only. Export the text or a separate searchable PDF before closing. Existing text can be duplicated if you force a second layer on a page that already has one. Encrypted PDFs and files exceeding available export memory may fail.
- Scroll updates keep the current page stable during indexing. Auto-scroll uses fractional movement, and a short offscreen buffer avoids clearing pages during quick direction changes.

## Phase 5 private study

Open **More → Private study** or use the graduation cap on desktop. Select text and choose **Study selection** to start with a particular passage.

- **Ask** ranks matching sentences and notes. Tap a citation to open its source page. **Summary** extracts key sentences from the whole book, a chapter or a page. Longer documents are sampled. Wait for indexing or recognize scanned pages first.
- **Explain** shows the surrounding text, key terms and related passages. A compatible browser can also generate an explanation, a summary or an answer using its own on-device language model. **Translate** uses the browser’s on-device translator for the selected pair. Both require browser and device support. Reader asks before starting a model that might need a download. It has no online model fallback. Review model output against the source.
- **Flashcards** and **Practice** hide words in source sentences for recall. **Revision** exports passages, your annotations, questions and answers to Markdown.
- **Tables** detects columns from positioning, spacing and delimiters on the current page. Check the preview before downloading CSV. Complex grids and image-only tables may need manual work. The export quotes cells and escapes potential spreadsheet formulas.
- **Compare** uses an earlier version in another Reader tab. It counts added and removed sentences, including repeat occurrences. It ignores order and layout, shows up to 75 examples per side and supports up to four million text characters across both files.

## Phase 6 personal library

- Choose **More → Save to bookshelf** for a local copy. Continue reading shows the three most recently opened saved books. **My bookshelf → Books** lets you favorite, group, sort and search them. Use the folder button to assign a collection or clear the name to remove the assignment.
- **Activity** shows recent positions, a daily target and a week of reading time. A minute of reading counts toward a streak. Tracking pauses in hidden windows and after three idle minutes. Turn off **Remember progress and notes** to pause new progress and activity records. Opening a history item without a saved copy requires picking the original file.
- Choose **Study selection → Save word** for vocabulary. Add a meaning or example, review it under **Words**, mark it learned or revisit a saved source.
- **Profiles** separates local libraries, preferences and activity. The existing library remains the default. Profiles have no passwords and anyone using this browser can switch between them.
- Under **Profiles**, download a private, unencrypted `.psreader` backup with or without saved books. It includes reading positions, marks, vocabulary, goals and activity. Device preferences, temporary OCR and custom fonts stay out. Saved files are checked by fingerprint on restore. Restoration creates a separate profile and needs enough free browser storage. The metadata index has a 32 MB limit. Keep original files separately.

## Format limits

| Input | Reading experience |
| --- | --- |
| PDF | Original page, selection layer, internal destinations, safe links and optional text reflow. Supported encrypted PDFs prompt for a password in memory. |
| EPUB | Unencrypted spine in publication order with local raster images. Fixed layouts, embedded fonts, publisher CSS, scripts and DRM are unsupported. |
| DOCX and ODT | Text, headings and supported local images in reading order. Tables may flatten. |
| PPTX and XLSX | Slide text in numeric part order and stored spreadsheet cell values. Formulas are never evaluated. |
| Markdown, HTML, TXT, CSV, TSV | Inert reading blocks, code or plain text. UTF-8 or UTF-16 with a byte order mark. Remote resources are discarded. |
| CBZ, JPG, PNG, WebP | Image pages with natural filename order for comics. Choose Manga for right-to-left spreads. |

The Reader accepts files through 500 MB (500 × 1,024 × 1,024 bytes) and up to 3,000 pages. It reads PDFs larger than 32 MB through local byte ranges. PDF export requires more memory than viewing. Plain text and markup have a 4 MB limit. ZIP-derived formats use classic ZIP, up to 4,000 entries, 32 MB per entry, 160 MB total expansion and 24 MB of markup. Images are limited to 30 megapixels, 30 MB and 16,000 pixels per side. Device memory can impose lower practical limits. Search lists up to 2,000 matches and progressively indexes up to 16 million PDF characters. OCR processes the current page or a full book sequentially in one chosen language. Compare recognized text with the original, especially for low confidence. OCR text is held in memory and needs to be regenerated to restore its highlights.

## Privacy and offline use

The Reader has no ad slots. Its policy restricts connections and scripts to the app and local resources. A hosting provider can inject an analytics script tag into served HTML. A blocked Cloudflare beacon may therefore appear in a browser console. Check the request outcome when verifying a deployment. The Reader denies inline event handlers. The framework currently uses inline script blocks for hydration, and local OCR needs WebAssembly. PDF.js and OCR workers, OCR language data, UI fonts and libraries are hosted on the same origin. Optional on-device AI models and translation packs are managed by the browser. The reader constructs text elements from parsed blocks. It never mounts imported HTML, styles or scripts. Following a PDF or EPUB web link explicitly leaves the app.

Use **More → Download original** for an unchanged file. **Print original PDF** renders a separate local preview for up to 150 pages. Print larger files from the downloaded original. Annotations and corrected OCR text have separate exports.

Unsaved files must be reopened to resume. Clearing a Reader profile removes that profile’s saved books and reading records. Other profiles, My Files and editor drafts have independent controls. Expired transfers are swept while the sending page is open and when the Reader is visited again.

The source file stays in memory unless saved. The homepage handoff briefly uses IndexedDB with a random single-use ticket and a three-minute expiry. The Reader database separates file copies, shelf metadata and reading state keyed by SHA-256. For newly supported files over 128 MB, the identifier covers the file length and ordered SHA-256 digests of all 8 MB chunks. Progress and annotations, including selected quotes, are saved by default. Turn off **Remember progress and notes** for session-only reading. Existing entries remain until explicitly removed. IndexedDB is local browser storage, not an encrypted vault. Do not rely on it as the only copy.

On the production host, install PDF Studio using the browser menu when available. Once the service worker is active, use **Privacy & offline → Prepare for offline reading**. Open the intended document and any required OCR language once online. Reopen `/read` with the original local file or a retained book. Storage eviction and browser restrictions can remove offline assets. Clearing the extra bundle leaves shared caches and reading records alone.

## Verification

1. Run `npm ci`, `npm run lint` and `npm run build`. The build includes `node --experimental-strip-types checks/verify-reading-room.mjs` and prepares the public Reader page.
2. With Playwright Python and Chromium installed, run `python checks/verify-reading-room-browser.py http://localhost:5173` against the dev server. Set `CHROMIUM_PATH` for a system browser. The check uses synthetic documents, verifies local exports, scroll and resume, tests narrow controls and inspects outgoing requests.
3. After deployment, check the live canonical URL, a homepage handoff in two tabs, and an offline reload with the production service worker. Test OS voices and fullscreen on physical Android and iOS devices before claiming device compatibility.
4. For Phase 2, install Python Playwright and PyMuPDF, then run `python checks/verify-reader-phase-two.py http://localhost:5173`. Add `--large` for the optional 500 MB size boundary test. The fixture has one readable page and a large padding stream. This tests file size independently from rendering complexity.
5. Run `python checks/verify-reader-studio.py http://localhost:5173` with the same dependencies. This opens all 39 illustrated pages, recognizes two synthetic scans, inspects a corrected searchable PDF, replaces a web link and image, and checks the local transfer to Organize. Repeat offline preparation after deployment and confirm that all three comics open without connectivity.
6. Run `python checks/verify-reader-all.py http://localhost:5173 --large` against a single build for all six phases. This includes the study and profile tests, backup corruption checks and all earlier Reader checks above. Device model contracts use test doubles for deterministic tests. Check actual model availability, download consent and quality separately on supported hardware.
7. Future work includes precise EPUB CFI positions, fixed-layout EPUB, dictionary packs, broader OCR language coverage and device performance profiling. Keep each addition behind format and capability checks.


## Reader QA regression

Run `python checks/verify-reader-qa.py http://localhost:5173` against a local instance using Python Playwright, Chromium and PyMuPDF. The test creates a ten-page PDF and a two-chapter EPUB. It compares original bytes, prints the preview into a PDF, checks each printed page, follows a highlight and a chapter link, tests invalid navigation and confirms that corrupt text shows a message. The print dialog is intercepted. No physical printer is needed.
