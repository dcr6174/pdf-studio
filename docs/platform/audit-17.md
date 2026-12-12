# December 12 follow-up review

This review supplements the [original platform inventory](README.md). The homepage now separates product figures, file handling and support. The header cup links to Buy Me a Coffee. My files is available from the navigation drawer on desktop and mobile. The sponsor area stays below the hero.

## Inventory after merging tool batches 27–31

The [inventory generator](../../checks/platform-inventory.mjs) found 3,363 addresses from 107 page templates, including 41 dynamic generators. The build registers 1,554 tools. Its 3,077 successful pages include all 3,074 sitemap addresses and three non-indexed pages. The remaining routes returned 246 permanent redirects, one temporary redirect, 38 retired pages and one owner-only response. The search metadata check confirmed distinct titles and descriptions on all 3,077 pages and direct links to all 1,243 utility tools.

## Audit cases

| Finding | Change and verification |
|---|---|
| 1 | Separate startup failures from local read errors. Simulate a revoked file, then select a fresh copy in the same session. The error must stay with its picker. Planning and business exports share the local download helper. |
| 2 | Preserve full article headings and use shorter search titles. Check the document title on every rendered route. |
| 3 | Check for distinct descriptions of 60–160 characters. Retain complete sentences and use task context for short snippets. |
| 4 | Give illustrations accessible names without additional title elements. Check all article titles for duplicates. |
| 5 | Compare sitemap tool paths with actual links on the utility index. Count nested guides separately. |
| 6 | Check how-to guidance and use cases on the five Lab pages. Mood canvas opens the guide in a dialog to preserve drawing space. |
| 7 | Overlay two PDFs after a failed second selection. Check both sets of text on every resulting page. |
| 8 | Check the eight-page insertion sequence and exact bytes of a separately embedded attachment. |
| 9 | Open an empty file, then a five-page untagged file. Check the first two pages of extracted text and the missing-tags explanation. |
| 10 | Check the background PDF text on every page of the exported file. |
| 11 | Export a visual comparison with five original and three revised pages. Check for paired images and two labelled missing pages. This is a raster review document. It does not detect changes or preserve interactive fields. Both input files remain intact. |
| 12 | Check exact input bytes for a document already below each of the 50, 100 and 200 KB targets. Hide the savings chart when nothing was saved. |
| 13 | Count only slide XML parts in the PPTX. A five-page PDF should give five image slides. Reject accidentally adding an identical input twice in one-document mode. |
| 14 | Validate a missing password, then unlock an encrypted test PDF with its known password and reopen it. |
| 15 | Drop a JPEG into Merge PDF and check that the file-type error appears in the viewport. |
| 16 | Decode the downloaded image and compare dimensions and file size against the test scan. |
| 17 | Check each theme swatch and the custom colour picker within the viewport. Exercise appearance persistence, contrast, sticky navigation and keyboard access. |

## Reproduction

After the production build, run these from the repository root using a temporary directory. Browser tests require Playwright and Chromium. File verification also uses PyMuPDF and Pillow. Set CHROMIUM_PATH if Chromium is installed outside Playwright.

```sh
d=$(mktemp -d)
node checks/platform-inventory.mjs "$d"
node checks/platform-worker.mjs "$d" capture
python checks/verify-audit-pages.py "$d"
python checks/platform-layout.py "$d"
node checks/platform-worker.mjs "$d" python checks/verify-audit-17-browser.py
node checks/platform-worker.mjs "$d" python checks/platform-regressions.py home-theme home-revamp studio-directory studio-forms
```

The browser tests exercise desktop and touch emulation. They cannot reproduce a specific Android file provider losing its permission. The error injection models the resulting read failure. Live production verification uses public pages only.
