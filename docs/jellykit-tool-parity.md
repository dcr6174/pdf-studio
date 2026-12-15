# JellyKit coverage benchmark

Inventory snapshot: 2026-12-10. This is a feature benchmark, not a plan to copy another
site's code, branding, text or design. The [row-by-row inventory](jellykit-tool-parity.tsv)
lists the 549 distinct canonical tool URLs in JellyKit’s December 10 sitemap. The same
URL can appear in multiple categories. Career points to a sponsor, so it is not
a tool. Sponsor links, presets and renamed variants are not independent workflow
counts for our 2,000+ distinct verified workflow goal.

The list begins a feature audit. A matching slug is not proof of parity.
Source matches have a plausible counterpart in PDF Studio but are not necessarily
tested against all inputs/settings. Partial means the stated scope differs;
review before marking a tool equivalent. Only verify a workflow after comparing
file formats, input options, output and limitations, then running an example on
desktop and mobile. No placeholders, no external forwarding pages counted as tools.

## December 14 official index refresh

The official [All tools index](https://jellykit.site/tools/) listed 552 unique
`/tools/` links after normalizing paths and collapsing repeated category links.
The previous row-level ledger had 551; all were still present. HEIC to JPG is
the one newly observed row. The Universal Converter source registers local
HEIC → JPEG. A source match is not full parity: compare image variants,
orientation, output dimensions, multi-file handling and supported browsers.
No extra paid processing or upload path is used to fill gaps.

## Contact sheets (December 14)

| Reference workflow | PDF Studio | Verified behavior and remaining scope |
| --- | --- | --- |
| [Contact Sheet](https://jellykit.site/tools/contact-sheet/) | [Image Contact Sheet](https://pdf-studio.in/lab/image-contact-sheet) | Live PNG exports verified at phone and desktop widths. Use filename captions, ordered numbers, or no captions; removing an image invalidates the old download. Compare memory limits and formats separately. Numbered labels do not redact photo content. |
| [Video Thumbnails](https://jellykit.site/tools/video-thumbnails/) | [Video Contact Sheet](https://pdf-studio.in/media/video-contact-sheet) | Existing local engine makes a timestamped PNG of 2–16 evenly spaced frame samples from compatible video, up to 64 MiB. Explicit generation avoids decoding on every edit; no claim of continuous preview or identical codec scope. The sample clip and clearer export action are a tested upgrade to this route, not another tool; pending a public output check at time of writing. |

## Other reference catalogs

Use the [ToolsAdda parity ledger](toolsadda-tool-parity.tsv) alongside this JellyKit
ledger. The December 10 public inventories come from [ToolsAdda.com’s sitemap](https://toolsadda.com/sitemap.xml)
and [ToolAdda.online’s sitemap](https://tooladda.online/sitemap.xml). They are separate
sites. The snapshot removes known home, information, and guide URLs. Its remaining
entries are **audit candidates**, not independent tool counts. Same-slug mappings
are hints, and one confirmed workflow still counts only once across all reference
sites. Rent Receipt Maker is staged with narrower scope than the reference; there
is no annual batch, signature capture or tax-eligibility calculation. The
December 10 snapshot has 293 ToolsAdda.com and 160 ToolAdda.online candidates
after those filters, 85 provisional same-slug matches and no full parity claims.
The staged salary slip prints amounts entered by the user (no deductions rules or
bulk payroll). Markdown-to-PNG renders a bounded inert subset locally rather than
loading remote images, script, raw HTML, website content or CSS.

## Office converter first pass

| Direction | PDF Studio path | Current behavior |
| --- | --- | --- |
| PDF → Word | /tools/pdf-to-word | Generates DOCX. Editable mode rebuilds supported text/basic styles; appearance mode embeds page images. |
| Word → PDF | /tools/word-to-pdf | Supports DOCX text reflow, not legacy DOC or full Word design. |
| PDF → Excel | /tools/pdf-to-spreadsheet | Generates XLSX from selectable text rows; layout is heuristic. |
| Excel → PDF | /tools/spreadsheet-to-pdf | Accepts XLSX, XLS, CSV; exports selected sheet text rows. Charts, pictures and original formatting are not reconstructed. |
| PDF → PowerPoint | /tools/pdf-to-powerpoint | Generates a PPTX with page images on slides, not editable source graphics. |
| PowerPoint → PDF | /utilities/pptx-text-to-pdf and /utilities/pptx-visual-to-pdf | The existing local text export remains. The staged visual route supports a strict subset: visible blank layouts with explicit backgrounds, supported text, simple geometry and embedded PNG/JPEG. Complex decks are rejected, not approximated silently; use a native Office export for full fidelity. |

Next: test complex Office fixtures (multipage reports, merged cells, formula
results, image-only presentations, multilingual text); improve the highest-value
gaps without promising layout fidelity or sending documents to a server. Expand
beyond Office with true image and media format support, archive handling, business
documents and social graphics. Check type decoding and real downloaded bytes for
each new format; use distinct routes only for distinct work.

## Current release queue

The December 8 benchmark listed 548 top-level tool routes. The December 10
sitemap added one: Excel to PDF. Registry aliases, translated routes and repeated
category links are not additional tools. The PDF Studio sitemap is only a route
discovery aid; existing formats and results still have to be compared.

Batch 01 went live on December 10, 2026: 15 browser-local workflows and 30
guides returned HTTP 200 and their canonical URLs were checked. This is a
deployment milestone, not full JellyKit or ToolsAdda parity.
`live-needs-parity-review` marks a live counterpart whose exact reference equivalence
remains unverified. `partially-matched-live` marks a live implementation with known
scope differences. Neither status means `verified-live` against the reference.

- Audio Joiner exports stereo WAV from 2–12 browser-decodable clips, with
  reorder, silent gaps and crossfades. The additional WAV Audio Tempo changes
  timing without deliberately changing pitch; scope is bounded PCM16 WAV.
- Audio Fade remains split into two existing PCM16 WAV routes; compare formats
  and setting both ends in one operation before declaring a match.
- QR Scanner reads a photo or screenshot or uses an optional camera preview.
  It stops the camera on success and never opens decoded URLs automatically.
  QR Generator handles links, text, guest Wi-Fi and vCard in one workflow, with
  PNG and SVG export. A Wi-Fi barcode exposes the credential inside it.
- Waveform Viewer exports a timed channel-oriented PNG, not a spectrogram,
  loudness report or metadata inspector. Audio Inspector separately reports
  supported WAV/MP3 fields and tags as JSON.
- Sprite Sheet Generator uses still PNG/JPEG/WebP without rescaling, and
  exports a PNG or ZIP with CSS/JSON positions. Other input/animation options
  have not been verified against the reference.

## PDF Inspector image color declarations

[JellyKit’s reference](https://jellykit.site/tools/pdf-color-space/) describes
image color spaces and annotation types. PDF Studio already had annotation and
image-dimension reports. The additional **Image color spaces** check in
[PDF Inspector](https://pdf-studio.in/tools/pdf-inspector) is staged, not counted
as a new tool. It shows stored RGB, CMYK and gray declarations plus supported
calibrated, indexed, ICC-component and spot declarations. It distinguishes
absent declarations and unresolved spaces rather than guessing. Classic
unlocked PDF ≤8 MiB only; no pixels, inline images, ICC payload or printed
color is inspected.

## Existing PDF workflows to test

December 10 audit: the TSV now maps 19 reference jobs to existing PDF Studio
routes. `source-match` means a corresponding job was located, not that its
outputs or every option have been verified. These rows do not add new tools to
the 15-tool batch. The December 10 sitemap matches the previous inventory plus
one Excel-to-PDF route. The PDF category now links 63 tools. The existing PDF
Studio spreadsheet exporter covers the basic task, but chart and layout fidelity
remain unverified against the reference.

- Compare PDFs is an upgrade to the existing route. PDF Studio has a
  side-by-side view and optional swipe; JellyKit also documents overlay,
  blink, difference and per-page scores. Use two synthetic files: page 1
  unchanged, a revised amount on page 2, and one extra revised page. Check
  that changed regions are visible and that an unpaired page is not scored
  as unchanged. A visual score must not imply semantic equivalence.
- For attachment extraction, embed a fictional TXT and tiny PNG with known
  bytes. Check both names and exact bytes in the ZIP, and test the empty
  case. Separately check individual downloads and additional attachment
  types before claiming full feature parity.
- Compare form flattening to the dedicated **Flatten form fields** route,
  not the full-document rasterization tool. Compare automatic crop to the
  separate **Crop PDF to content** workflow, and rendered PNG/JPG pages to
  page export, not embedded-image extraction.
- Compare the version checker against PDF Document Info with separate
  fixtures for tagging, encryption and fast web view. Treat color-space
  inspection as a candidate gap, not a new tool until existing inspection
  behavior has been checked.

### ToolAdda gap covered in part

- [ToolAdda’s QR & Barcode Label Sheets](https://tooladda.online/qr-barcode-label-sheet-generator.html)
  maps to the staged QR Label Sheet Maker at `/utilities/qr-label-sheet`.
  It prints multiple QR values or copies into a vector PDF on A4 or US Letter,
  with three cut-out layouts. One-dimensional barcode layouts and CSV file
  import are not implemented. Count the multi-label print job once, separately
  from the single-code generator. The physical output still needs a print proof.

### CSV Charts and status checks

- CSV Charts has bar, line, histogram, scatter and pie views, an
  exact-values table and local SVG export or printing. It accepts UTF-8 CSV
  by paste or file, up to 256 KiB, 200 data rows and 32 columns. Large-file
  worker coverage remains open; the route is staged only.
- `partially-matched-staged` identifies a usable staging implementation with
  known limits relative to the reference, not a live claim. After building,
  run `node checks/verify-jellykit-coverage.mjs` to catch malformed rows, duplicate
  reference URLs and missing canonical routes for staged/live entries.

- [ToolAdda's OMR sheet maker](https://tooladda.online/omr-sheet-generator.html)
  maps in part to the staged, browser-local OMR Practice Sheet Maker. It makes
  printable A4 and Letter PDFs with 1–200 questions and 2–6 choices; it is for
  practice and manual marking, not an optical-scanner template or a grading
  tool. It is not a JellyKit inventory row or a live claim.

- `/media/audio-tempo` supports browser-local tempo changes and pitch shifts
  with WAV output. The scoped audio-input upgrade adds browser-decoded MP3,
  M4A, and Ogg/Opus input; the 8 MiB input and PCM limits, mono/stereo, and
  0.25–90 second duration limits still apply. WAV input remains PCM16 at
  16–48 kHz. JellyKit also takes video and has a live adjustment preview,
  so both ledger matches remain partial. This is a capability upgrade, not
  a new counted tool.

- The [ToolAdda Exam Seating Planner](https://tooladda.online/exam-seating-planner.html)
  maps in part to the staged browser-local Exam Seating Planner. It assigns
  IDs to desks deterministically, with optional alternate-desk spacing,
  printable room views and CSV. It does not verify same-class separation
  and does not offer attendance, door notices, a separate roll index or
  fairness guarantees. Use short IDs instead of names.
- CSV Pseudonymizer is an additional privacy-first workflow, not a JellyKit
  denominator row. It replaces chosen values consistently within one CSV,
  does not export a lookup file, and flags likely formulas in retained
  cells. Repeated patterns and untouched columns can still identify people.
  This is not anonymization.

- PDF Reading Order Review compares PDF.js extracted text order with the
  order of linked text runs in a page's tag tree. It is a separate local
  review action, not a generic document info preset. It does not assess
  alternative text, keyboard tab sequence or screen-reader behavior,
  repair tags, or certify accessibility. Partial and untagged results
  are shown explicitly.

- Folder Inspector is a picker-based browser-local review of file and byte
  totals, largest relative names and grouped extensions. The JSON report
  includes filenames, never file contents, and may omit empty folders or
  items withheld by the browser. Physical phone folder selection remains
  browser-dependent.
- Purchase Order Maker is the buyer-to-supplier document workflow, separate
  from a seller's quote or invoice. It exports a searchable PDF with
  itemized costs, manual tax and shipping, and does not send or place orders.

### Scope notes after batch 06

- **File Inspector** overlaps three existing local pages: [File information](/utilities/file-information)
  uses the browser-reported type, [File signature inspector](/utilities/file-signature)
  matches known signatures from leading bytes, and [Binary hex viewer](/utilities/file-hex-preview)
  displays up to the first 4,096 bytes. This is split coverage, not a complete
  metadata or forensic analyzer.
- **Video Metadata** is partly covered by [MP4 Track Inspector](/utilities/mp4-track-inspector):
  it reads bounded, declared track metadata from nonfragmented MP4 and reports
  encoded dimensions, not display rotation. It does not decode or preview the
  video and does not accept WebM or MOV.
- **ToolAdda's Worksheet Generator** is partly covered by
  [Arithmetic Worksheet Maker](/utilities/arithmetic-worksheet-maker), which
  exports a separate answer key. The reference also offers handwriting and
  other printable worksheet types.


Batch 39 confirmed two scoped counterparts already live, not new tools.
[Image Contact Sheet](https://pdf-studio.in/lab/image-contact-sheet) locally exports a PNG grid and
optional filename captions. The verified sample types were PNG, JPEG, WebP,
GIF, BMP and SVG; broader captions, format and layout parity are not claimed.
[Giant Poster](/lab/giant-poster) tiles an image to measured PDF sheets with
overlap and page labels. Native output size, image coverage and overlap were
checked; ToolAdda's complete trim, assembly and calibration options were not.


Batch 40 independently checked two existing, partial ToolAdda matches. The
[QR Label Sheet](/utilities/qr-label-sheet) produced 18 independently scanned
labels across A4 and Letter PDFs, including Unicode, captions and ordering.
The [Retail Barcode Label Sheet](/utilities/retail-barcode-label-sheet) covers
EAN-13 and UPC-A; the reference’s full barcode, template and export choices
are not matched. The [Music Manuscript PDF](/utilities/music-manuscript-pdf)
and [Coordinate Graph Paper](/utilities/printable-coordinate-graph-paper)
produce measured vector layouts; only those shared paper workflows are
verified, not all reference formatting, clefs, hex or Cornell modes. These
are not new tools.

Batch 41 verified an existing partial match for ToolAdda’s passport photo
maker. [Passport Photo Layout](/lab/passport-photo) produces a manual crop
and a 6 × 4 inch layout. At 35 × 45 mm and a 300 DPI input, the checked
outputs are 413 × 531 and 1,800 × 1,200 pixels. This workflow does not set
PNG DPI metadata or certify government acceptance. This existing route was
not counted as a new tool.

Two further existing ToolAdda matches were checked. [Local Teleprompter](/utilities/local-teleprompter)
sets reading pace and a mirror mode without leaving the device; remote
control, heading navigation and richer import are not verified equivalents.
[Random Name Picker](/utilities/random-name-picker) supports simple,
nonrepeating classroom picks; weighted raffles and multiple winners are not
part of the verified scope. Neither existing workflow was counted again.

Batch 42 independently checked two existing, partial reference matches.
[ODT Text to PDF](/utilities/odt-text-to-pdf) creates selectable PDF text
from supported Writer content; the verified scope is simple text, not
faithful full document layout, large documents, or archival compliance.
[Image Size Reducer](/lab/image-size-reducer) checks a maximum size and
dimensions for one image. Native checks covered JPEG size ceilings and
PNG transparency; batch ZIP, minimum-size limits and HEIC coverage are
not claimed. Neither existing tool is counted again.


Batch 43 checked two existing partial counterparts. JellyKit's File Size
Analyzer overlaps [Folder Inspector](/utilities/folder-inspector), which
totals file sizes by top-level folder and extension, lists the 10 largest
relative paths and downloads local JSON. It uses a browser folder picker,
not loose-file drop, and only sees files the browser makes available.

ToolAdda's Bingo Card Generator overlaps
[Custom Bingo Maker](/lab/custom-bingo): one to 40 unique, seeded 5 × 5
word cards with optional free centre and A4 or Letter PDF export. Numeric
and picture presets, batch PNG ZIP and the generator's integrated caller
are not matched by that page. Neither existing page counts as a Batch 43
addition.


Batch 44 checked an existing partial ToolAdda overlap. [PowerPoint text to
PDF](/utilities/pptx-text-to-pdf) extracts searchable slide text in order
and reflows it into PDF pages, without slide graphics or original layout.
It uses a smaller local file limit and does not promise one page per
slide or publication settings. [Simple PowerPoint slides to
PDF](/utilities/pptx-visual-to-pdf) is a separate, already available
renderer for basic blank-layout slides; its verified shapes and pictures
do not imply full JellyKit fidelity for charts or complex designs.
Both routes were already live and are not new additions.

Batch 44 stages a partial ToolsAdda Word-to-ODT counterpart. The browser
creates a new editable Writer file with supported body paragraphs, headings
and flat lists; it does not copy Word layout, hyperlink targets, artwork or
tables. Independent Writer reopening checked the scope on worked samples.
