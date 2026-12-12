# PDF Studio release review

Review date 12 December 2026. The screenshots compare the original experience at 7543240 with the redesign. The final build includes batch 22 from f542f30. All document checks use local synthetic files.

[Route coverage](coverage.csv) · [Page templates and dependencies](templates.csv) · [Counts and exceptions](summary.json) · [Screenshots](screens)

## What changed

| Area | Observed problem | Implemented treatment |
| --- | --- | --- |
| Discovery | PDF conversion dominated the entry points and directions were hard to distinguish. | Search, favourite tools, grid and list views, two-way conversion groups, format artwork and an editing-first shortcut. Keep the existing illustration and brand lockup. |
| Navigation | Finding all families required moving between directories. The header crowded the logo. | Separate branding, navigation and actions. Give the searchable HTML site map a dedicated footer link beside the brand. Retain XML discovery and historic links. |
| Home and support | Sponsors, contact and product actions competed for attention. | Label eight placements in a right-hand rectangle at wide widths. Move the group below the copy on narrow screens. Keep the support links and counts in one row that wraps. The 300K+ figure is supplied by the owner. |
| Text editing | A 900px minimum page width clipped phones while typing. Page switches and zoom made the draft hard to follow. | Keep the page fitted and the active region marked, put a typing field above the phone preview, and keep the draft through zoom. Add an explicit finish action, undo, redo, search, reviewed replacements, page thumbnails and fullscreen. |
| PDF actions | New text and modifications to original text were easy to confuse. Empty pages could break backgrounds and booklet creation. | Separate text modes at intake. Show the limits of whiteout, preserve unmodified files when flattening has no work to do and handle missing content streams when embedding empty pages. |
| Utility workspaces | Small file controls, unclear result status, narrow settings, filenames and error messages that could overflow. | Improve file drop and removal, keyboard submission, result feedback, wrapping and phone layouts. Use measured progress when reported and elapsed time for work in progress. Report download dispatch separately from an Android save acknowledgement. |
| Reading and support pages | Keyboard focus, muted labels and inline links were inconsistent. | Shared focus rings, accent controls, responsive type, revised image and PDF directory contrast, underlined inline navigation and motion preferences. |

## Design system

The global entry point is [app/layout.tsx](../../app/layout.tsx). [Tokens](../../app/studio-tokens.css) define the semantic palette, accent-aware interaction colors, dark mode, surfaces, font stacks and geometry. [Interactions](../../app/studio-interactions.css) apply those values across the shared shell. Keep canvas units and printed page coordinates independent of interface sizing.

- Use a 4px base with 8, 12, 16, 20, 24 and 32px steps. The normal content radius is 14px, the control radius is 10px and large sheets use 20px. Prefer 44px interactive targets.
- Use the display face for headings. Compact labels default to 14px and secondary captions to 13px. Keep long text within a 74-character measure where appropriate. Workspaces can use 1,320px of content width.
- Use the semantic action color for the current theme. Keep the native focus indicator visible with an offset 3px outline. Selection uses text, icons, outlines or pressed state as well as color. Reduce motion to zero on request.
- Keep format identity and tool pictures in [StudioGlyph](../../components/studio-glyph.tsx), the tool icon registry and [DocumentFormat](../../components/document-format.tsx). Related operations intentionally share symbols. Distinguish Word, spreadsheets, presentations, images and PDF using labels and color. The existing specialized visual editors and their local styles remain in place.
- The editor uses inline controls on wide screens and an accessible separate typing area on small screens. The page strip requests at most five nearby previews and skips expensive thumbnails over 12 MiB. Page numbers remain usable.

### Interaction references

The team can compare the discovery and shortcut patterns with [JellyKit](https://jellykit.site/), the local-processing message with [iHatePDF](https://www.ihatepdf.cv/), and tool families with [iLovePDF](https://www.ilovepdf.com/) and [Smallpdf](https://smallpdf.com/edit-pdf). The editor separates original text, annotation and export actions. Relevant interaction references include [Acrobat](https://www.adobe.com/acrobat/online/pdf-editor.html), [PDFgear](https://www.pdfgear.com/edit-pdf/), [Word](https://support.microsoft.com/en-gb/word/use-the-mini-toolbar-to-format-text), [Docs](https://support.google.com/docs/answer/179738?hl=en), [Canva](https://www.canva.com/en_in/help/add-and-edit-text/), [Figma](https://help.figma.com/hc/en-us/articles/360039831974-Explore-the-navigation-bar-and-left-sidebar), [Linear](https://linear.app/docs/display-options) and [Notion](https://www.notion.com/help/keyboard-shortcuts).

## What the checks establish

| Measure | Evidence |
| --- | --- |
| Discovery | 2,958 addresses, 107 page templates, 41 dynamic generators, 374 TSX files, 127 stylesheets and 5 separate analytics endpoints |
| UI rollout | 2,672 HTTP 200 pages with the shared interface, including 2,669 indexed URLs and three non-indexed pages. This is shared design-system reach. It does not count individual page rewrites. |
| Routing | 246 permanent redirects, one temporary redirect, 38 deliberately retired addresses and one owner-only analytics route. No broken local page or asset paths among 3,300 distinct link targets. Seven synthetic unknown paths returned 404. |
| Layout | 24,048 checks at 320, 360, 390, 430, 768, 1,024, 1,280, 1,440 and 1,920px. Zero document-level width or missing H1 exceptions. |
| Catalogued workflows | 1,418 tool and preset URLs. 1,333 have browser checks and 85 have processing checks only. A preset can share an engine with another tool. |
| Browser evidence | 1,178 sample or reset workflows, 95 action workflows and 60 further workflows covered through specialist suites. Eight additional PDF aliases have separate end-to-end checks. |
| Validation | Production build with TypeScript, lint, technical and rendered SEO, 54 repository browser suites and 63 engine and source suites passed. Zero outstanding failures in the recorded checks. |
| Editor | Ten viewport configurations, 22 interaction groups listed below and six-page PDF comparisons. One simulated Android Downloads integration. |

The browser sample runs open each utility on the built Worker and check for a result, ready output or notice, then clear when available. The planning test checks the initial calculation and reset. The action tests check the real interface and output with independent reads for supported formats. The other browser suites include specialist and cross-page workflows. The processing tests exercise underlying behavior separately. A passing sample does not establish every permutation of settings or the correctness of every possible input.

- The route ledger distinguishes browser sample, browser action, browser suite, processing test, HTTP and links, redirect, retired and owner-gated paths. Desktop and mobile layout columns mean the actual server markup and built CSS were measured in Chromium, including H1 presence and document-level overflow. Only the sampled screenshot column indicates a separate hydrated accessibility run.
- Every standalone PDF action was exercised at 390 and 1,280px with a malformed PDF followed by a valid six-page PDF, a long filename, document settings, extra inputs where needed, export, a downloaded artifact and a return to intake. ZIP integrity, JSON syntax, text output, page counts and rendering were checked where applicable. Eight alternate PDF routes also produced downloads at both widths.
- The text editor used six-page fixtures at all nine widths and 844 × 390 landscape. The test replaced actual text, reversed and reapplied the change, navigated away and back, downloaded and reopened the document. It verified the old string was gone, the replacement was selectable, page dimensions were identical and the other five pages were pixel-identical. At 320px the fitted page measured 296px during typing.
- The 22 editor interaction groups are open, select, replace, cancel, zoom, overflow recovery, bold, italic, apply, re-edit, undo, redo, find, review matches, replace across pages, thumbnail navigation, previous and next page, delete and confirm, fullscreen, escape, export and reopen. An additional 390 and 1,280px overlay check saved two lines and confirmed that both lines and the original text were present. The additional desktop editor test covers cancel, zoom with a live draft, a rejected oversized replacement, bold and italic styling, saved font inspection, a second edit, keyboard history, document search, review and replacement of five matches, page selection, deletion confirmation, undo and fullscreen escape. Engine checks cover rotated content, paragraph boundaries, missing glyphs and rollback. The annotation path has separate caret, empty text, multiline, styling, bounds and export tests.
- All 44 sampled hydrated checks had a single H1, no captured page errors, no page overflow and no automated axe findings for the configured WCAG A/AA rules. The original run flagged directory contrast and inline link distinction. The layout test caught three overflowing phone tools before the fixes. Those were image comparison, text favicon and the image palette.
- The PDF fixture suite exercised 56 processing modes and 49 extra correctness checks, including original byte preservation, encryption, cancellation, rotation and CropBox positioning. The compression suite also checks 50, 100 and 200 KB targets, impossible targets, lossless inputs, forms and links.
- The original long-running Chromium session exhausted its page resources. The repeatable sample runner now recycles pages in batches. Older tests were reconciled with current branded archive paths, local fonts, PDFium, named form fields, warning thresholds and the eighth business template. Failed cases were repeated after the fixes.

## Loading costs

| Route | JS before | JS after | CSS before | CSS after |
| --- | ---: | ---: | ---: | ---: |
| / | 2,689,897 | 2,717,459 | 677,704 | 688,511 |
| /tools/edit-pdf-text | 2,707,196 | 2,734,758 | 709,860 | 720,667 |
| /lab/image-studio | 770,939 | 774,892 | 435,257 | 443,198 |
| /utilities/json-formatter | 1,079,824 | 1,096,624 | 418,702 | 429,102 |

The before column predates the addition of 15 tools and 30 guides in batch 22. On the last build before integrating those tools, home JavaScript measured 2,700,572 decoded bytes and CSS measured 688,511 bytes.

These values are decoded browser resource bytes for the same routes, before compression on the network. They are a size comparison, not a latency benchmark. Shared style and editor code increased the initial payload. No external document service or new runtime package was added. The legacy layered CSS and the size of the shared JavaScript remain optimization targets.

## Limitations and rollout

The current PDF text engine works on supported selectable text. Complex font encodings, unavailable glyphs, rotations, dense content and limited space can block a change or require a replacement font. Scan-only text needs OCR. New annotation text overlays existing content. Whiteout hides content visually and is unsuitable for removing confidential material. The tool intentionally rejects changes it cannot fit safely.

The tests use Chromium and generated documents. A 320px run emulates the Capacitor save bridge and reopens the bytes it receives. No physical Android keyboard, native file manager, actual camera, live speech service, Safari, Firefox or manual screen reader session was exercised. Owner analytics remained behind its access boundary. The tests cover representative operations and real document structure. They do not certify every supported state, document, ad delivery mode, gesture, language, browser, full WCAG conformance or Office rendering fidelity. No confidential document was used.

Release through a reviewed branch after the required checks pass. Verify the deployed home screen, map and existing-text route. The web release also supplies the Capacitor client. A regression can be reverted by reverting the squash commit through a new branch and PR while retaining batch 22. No schema or data migration is involved.

## Reproducing the review

Use a clean checkout, Node 24, Python with Playwright and PyMuPDF, Chromium, FFmpeg and Poppler. Install the locked dependencies. Run the production build before browser tests. Some legacy fixture generators rewrite tracked samples, so isolate the review in a disposable checkout.

```sh
npm ci
npm run build
npm run lint
npm run verify:seo
npm run verify:seo:rendered
export CHROMIUM_PATH=/path/to/chromium
python checks/platform-replay.py /tmp/studio-review/after
```

For comparisons, use the same inventory, Worker capture, layout and hydrated browser scripts on the baseline build and retain the matching outputs in a sibling directory named `before`. Run `python checks/platform-report.py /tmp/studio-review/after` to regenerate the ledger, summary and dependency list. The generator creates a local diagnostic archive in the run directory. It contains route descriptions, actions, imports, source locations, conditional branches, style declarations, motion and breakpoint values, and the individual test records. It is excluded from version control. The component inventory is a static analysis of reachable UI and is separate from interaction coverage.

## Screenshots

| View | Before | After |
| --- | --- | --- |
| Phone editing | [Before](screens/before-draft-390.png) | [After](screens/after-draft-390.png) |
| Desktop editing | [Before](screens/before-draft-1280.png) | [After](screens/after-draft-1280.png) |
| Phone home | [Before](screens/before-home-390.png) | [After](screens/after-home-390.png) |
| Desktop home | [Before](screens/before-home-1440.png) | [After](screens/after-home-1440.png) |
| New map and output | [Site map](screens/sitemap-390.png) | [PDF download](screens/output-390.png) |
