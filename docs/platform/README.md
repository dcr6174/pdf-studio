# PDF Studio release review

[Updated utility, guide and invoice coverage through batch 35](utility-release.md)

Review date 12 December 2026. The screenshots compare the original experience at 7543240 with the redesign. The integration combines the utility discoveries in #399 with #415 and includes batches 23 to 25 through 81bd02e plus batch 26 from #419 at 00c9409. All document checks use local synthetic files.

[Route coverage](coverage.csv) · [Page templates and dependencies](templates.csv) · [Counts and exceptions](summary.json) · [Screenshots](screens)

## What changed

| Area | Observed problem | Implemented treatment |
| --- | --- | --- |
| Discovery | PDF conversion dominated the entry points and directions were hard to distinguish. | Search, favourite tools, grid and list views, two-way conversion groups, format artwork and an editing-first shortcut. Keep the existing illustration and brand lockup. |
| Navigation | Finding all families required moving between directories. The header crowded the logo. | Separate branding, navigation and actions. Keep the header pinned, show a compact phone menu and link the site map from the top of the menu and the footer. Include name, format and first-letter filtering. Retain XML discovery and historic links. |
| Home and support | Sponsors, contact and product actions competed for attention. | Integrate the counts, privacy link, coffee, contact and email icon into the hero. Keep eight labelled sponsor positions below it. The first links to [SpeakFlew](https://speakflew.com/) with its locally served [microphone](https://speakflew.com/icon.svg). The 300K+ figure is supplied by the owner. |
| Text editing | A 900px minimum page width clipped phones while typing. Page switches and zoom made the draft hard to follow. | Keep the page fitted and the active region marked, put a typing field above the phone preview, and keep the draft through zoom. Add an explicit finish action, undo, redo, search, reviewed replacements, page thumbnails and fullscreen. |
| Fillable forms | Phone users could reach an empty screen with label input hidden in the settings sheet. | Put the label input and field buttons in the main workspace. Verify exports by filling a text field and checkbox and reopening the saved result. |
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

## How the evidence was combined

The route counts, links and dependency list come from the integrated application. The ledger retains the prior checks on unchanged workflows at 9fcafa5. Their results are cumulative across the redesign. All 60 newly released utilities, the previously unlisted Filename Collision Audit, menu, site map, home, form creation and PDF text editing were exercised in this integration. The intake checks cover 62 existing PDF tools and 25 specialist interfaces at 390 and 1,280px, including three also tested by other methods. For 84 tools this establishes entry or control behavior plus separate processing evidence. It does not establish every setting or export path end to end.

Batch 26 adds controls for ordering animation frames, stacking subtitle tracks and inspecting Office files. The integration retains the earlier keyboard and file controls. Five browser suites exercise the new guides, including GIF and PNG downloads, spreadsheet formula text, timer settings and local audio.

The whole-platform layout run includes the new utility list and sponsor strip. After the phone form fix and the last sketch icon, the changed surfaces were checked again at the nine widths. The additional accessibility run covered the form, sketch tool, home, site map and text editor at 390 and 1,440px. The [workflow index](workflows.md) connects the route families to their controls, state transitions and limits.

## What the checks establish

| Measure | Evidence |
| --- | --- |
| Discovery | 3,138 addresses, 107 page templates, 41 dynamic generators, 380 TSX files, 132 stylesheets and 5 separate analytics endpoints |
| UI rollout | 2,852 HTTP 200 pages with the shared interface, including 2,849 indexed URLs and three non-indexed pages. This is shared design-system reach. It does not count individual page rewrites. |
| Routing | 246 permanent redirects, one temporary redirect, 38 deliberately retired addresses and one owner-only analytics route. No broken local page or asset paths among 3,536 distinct link targets. Seven synthetic unknown paths returned 404. |
| Layout | 25,668 checks at 320, 360, 390, 430, 768, 1,024, 1,280, 1,440 and 1,920px. Zero document-level width or missing H1 exceptions. |
| Catalogued workflows | 1,479 registered tool addresses. Some share an engine. Each has a recorded browser interaction at both phone and desktop widths. The rows below distinguish the depth of testing. |
| Browser evidence | 1,222 sample or reset workflows, 95 action workflows, 78 through named browser suites and 84 with a browser intake or control check plus a separate processing test. Eight additional PDF aliases have separate end-to-end checks. |
| Validation | The #415 baseline passed 54 browser suites and 63 processing and source suites. The integration added or repeated 26 browser suites and 43 processing and source suites. Counts overlap. See the lists in [summary.json](summary.json). |
| Editor | Ten viewport configurations, 22 interaction groups listed below and six-page PDF comparisons. One simulated Android Downloads integration. |

The browser sample runs open each utility on the built Worker and check for a result, ready output or notice, then clear when available. The planning test checks the initial calculation and reset. The action tests check the real interface and output with independent reads for supported formats. The other browser suites include specialist and cross-page workflows. The processing tests exercise underlying behavior separately. A passing sample does not establish every permutation of settings or the correctness of every possible input.

- The route ledger distinguishes browser sample, browser action, browser suite, processing test, HTTP and links, redirect, retired and owner-gated paths. Desktop and mobile layout columns mean the actual server markup and built CSS were measured in Chromium, including H1 presence and document-level overflow. Only the sampled screenshot column indicates a separate hydrated accessibility run.
- Every standalone PDF action was exercised at 390 and 1,280px with a malformed PDF followed by a valid six-page PDF, a long filename, document settings, extra inputs where needed, export, a downloaded artifact and a return to intake. ZIP integrity, JSON syntax, text output, page counts and rendering were checked where applicable. Eight alternate PDF routes also produced downloads at both widths.
- The text editor used six-page fixtures at all nine widths and 844 × 390 landscape. The test replaced actual text, reversed and reapplied the change, navigated away and back, downloaded and reopened the document. It verified the old string was gone, the replacement was selectable, page dimensions were identical and the other five pages were pixel-identical. At 320px the fitted page measured 296px during typing.
- The 22 editor interaction groups are open, select, replace, cancel, zoom, overflow recovery, bold, italic, apply, re-edit, undo, redo, find, review matches, replace across pages, thumbnail navigation, previous and next page, delete and confirm, fullscreen, escape, export and reopen. An additional 390 and 1,280px overlay check saved two lines and confirmed that both lines and the original text were present. The additional desktop editor test covers cancel, zoom with a live draft, a rejected oversized replacement, bold and italic styling, saved font inspection, a second edit, keyboard history, document search, review and replacement of five matches, page selection, deletion confirmation, undo and fullscreen escape. Engine checks cover rotated content, paragraph boundaries, missing glyphs and rollback. The annotation path has separate caret, empty text, multiline, styling, bounds and export tests.
- All 62 sampled hydrated checks had a single H1, no captured page errors, no page overflow and no automated axe findings for the configured WCAG A/AA rules. The original run flagged directory contrast and inline link distinction. The layout test caught three overflowing phone tools before the fixes. Those were image comparison, text favicon and the image palette.
- The PDF fixture suite exercised 56 processing modes and 49 extra correctness checks, including original byte preservation, encryption, cancellation, rotation and CropBox positioning. The compression suite also checks 50, 100 and 200 KB targets, impossible targets, lossless inputs, forms and links.
- The original long-running Chromium session exhausted its page resources. The repeatable sample runner now recycles pages in batches. Older tests were reconciled with current branded archive paths, local fonts, PDFium, named form fields, warning thresholds and the eighth business template. Failed cases were repeated after the fixes.

## Loading costs

| Route | JS before | JS after | CSS before | CSS after |
| --- | ---: | ---: | ---: | ---: |
| / | 2,689,897 | 2,797,877 | 677,704 | 693,345 |
| /tools/edit-pdf-text | 2,707,196 | 2,815,176 | 709,860 | 725,501 |
| /lab/image-studio | 770,939 | 788,750 | 435,257 | 448,386 |
| /utilities/json-formatter | 1,079,824 | 1,140,474 | 418,702 | 434,290 |

The earlier column predates the addition of 75 tools and 150 guides. These are decoded resource bytes in the 390px runs, measured against the integrated build with batch 26. Network compression, caching and device speed affect the load time. The new code and catalogue increased the initial payload. No external document service or runtime dependency was added. The legacy CSS layers and the size of the shared JavaScript remain optimization targets.

## Limitations and rollout

The current PDF text engine works on supported selectable text. Complex font encodings, unavailable glyphs, rotations, dense content and limited space can block a change or require a replacement font. Scan-only text needs OCR. New annotation text overlays existing content. Whiteout hides content visually and is unsuitable for removing confidential material. The tool intentionally rejects changes it cannot fit safely.

The tests use Chromium and generated documents. A 320px run emulates the Capacitor save bridge and reopens the bytes it receives. No physical Android keyboard, native file manager, actual camera, live speech service, Safari, Firefox or manual screen reader session was exercised. Owner analytics remained behind its access boundary. The tests cover representative operations and real document structure. They do not certify every supported state, document, ad delivery mode, gesture, language, browser, full WCAG conformance or Office rendering fidelity. No confidential document was used.

Release through a reviewed branch after the required checks pass. Verify the deployed home screen, map and existing-text route. The web release also supplies the Capacitor client. A regression can be reverted using the merge commit’s first parent as the rollback target through a new pull request, retaining the tool batches already on main and reapplying #419 if needed. No schema or data migration is involved.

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
