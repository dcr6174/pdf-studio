# Edit existing PDF text

Open **Edit existing text** and click a word on the page. Double-click to select a word, type the correction, then choose **Done**, click clear space on the page, or press Ctrl/Command + Enter. Escape cancels a draft. Download also commits the current edit. The editor uses PDFium in a browser worker. PDF data and recovery copies stay on the device.

## Editing options

- Each new selection starts in Line mode. A line can use clear space before the next text or graphic. Automatic shrinking is off for native edits. Enable **Fit text** under editing controls to allow a smaller size, then check **Preview**.
- **Text object** limits the selection to one part of a line. Choose **Paragraph** before typing to work on compatible lines together. Enter inserts a line break. It does not expand the selection. Leave room below for additional lines. Other objects stay in place.
- On supported horizontal text, drag the left handle to reposition the text or the right handle to adjust the width. Focus a handle and use arrow keys for fine adjustments. Use the toolbar to change the font, size, colour, alignment or underline. Bold and italic use Noto Sans variants. More options include spacing, text direction and uploading an embeddable TTF or OTF.
- **Preview** renders the proposed PDF and compares it with the current page. Choose **Use this change** or **Keep editing**. On desktop, **Compare original** compares the whole current page with its initial state. On narrow screens, use **Style** for the formatting panel.
- **Find** searches visible text including phrases split across adjacent styles. Enable **Search all pages** to review a batch of replacements. If an edit cannot fit, the batch is rolled back.
- For a scan, choose the recognition language and **Recognize text**. Verify the words before applying. Reconstruction flattens that page and removes its links and form fields. Recognition cannot recover the original font from pixels.

## Boundaries

Edits can invalidate digital signatures. Use Redact for sensitive material. Fixed-position edits have fewer options on rotated or clipped objects and offset crop boxes. Some embedded fonts contain only a subset of characters. A fallback font can change spacing or appearance. Verify the saved file in your target PDF reader. The on-page typing field approximates the font. Preview uses the exported rendering.

## Checks

Run `npm run verify:text`, `node checks/verify-horizontal-flow.mjs` and `npm run build`. Use `node checks/verify-text-worker-build.mjs` to verify that the production browser worker loads from the same origin.

For browser checks, create a temporary output directory and run the following with Chromium, Python Playwright, PyMuPDF and Poppler installed.

```sh
mkdir -p work/text-review
node checks/platform-worker.mjs work/text-review python checks/platform-edit-natural.py
node checks/platform-worker.mjs work/text-review python checks/platform-typing.py
node checks/platform-worker.mjs work/text-review python checks/platform-editor.py
```

The first check builds a synthetic document and verifies cursor placement, paragraph selection, mixed-style search, the original font sizes in the download, reading order and unchanged neighbouring pages. The others cover mobile and desktop widths, a simulated Android download bridge, zoom, draft recovery after overflow, history and batch replacement. Physical keyboards and touch keyboards should also be checked on real devices.

## Dependencies

The engine uses the pinned @embedpdf/pdfium package. The install and build steps copy the WASM and the upstream PDFium and third-party license notices to the local vendor directory. No external document processing service is required.
