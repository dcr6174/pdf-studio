# Utility, guide and invoice release

This review uses the source tree based on batch 35. For earlier evidence see the [original review](README.md) and [17 reported cases](audit-17.md).

## Coverage

The [previous ledger](coverage.csv) lists 3,138 addresses. The [additional paths](utility-additions.csv) cover the next 135 utilities and 270 examples. All 3,543 paths come from the build, the registry, the static and dynamic routes, the redirects and the retired paths. The registry includes 1,614 tools. The sitemap lists 3,254 URLs. The [template ledger](templates.csv) identifies the earlier dependencies for the 107 templates, including 41 generators. Changes to those dependencies are listed below.

| Route family | Surface and issue | Components and states | Interaction evidence |
|---|---|---|---|
| /business/invoice | A single text block made the invoice hard to verify. | InvoiceStudio, InvoiceSheet, prepareBusinessDocument and invoicePDF. Empty or sample draft, brand and parties, due date, edit, duplicate, remove, undo, discount, tax, payment, invalid values, paged PDF and download status. | Real PDF contents, logo, table flow, balance and bounds at 320, 390 and 1280. Arithmetic tests include maximum input values. |
| /business/* | Two headings competed with the return action. | BusinessDocumentWorkspace and the dedicated expense report, rent receipt and salary slip pages now have compact return navigation. | Quote, receipt and packing slip downloads. |
| /planning and /planning/* | The directory required a long scroll and related links formed an unstructured wall. | PlanningBrowse and PlanningWorkspace. Category and text filters, live calculation, errors, sample reset, export and a searchable disclosure after four suggestions. | Grade and shift calculations, reset, search, keyboard reveal and download. |
| /utilities and /utilities/* | Input and output controls lacked a consistent hierarchy. | Utility layout and utility-surfaces.css, UtilityNotes and StudioGlyph. Directory, editor, processing, output, contextual links and status. Dedicated tools retain their own logic. | File input, invalid input, presentation export, gear and Unicode results. |
| /utilities/guides/* and /planning/guides/* | Examples and expected values were difficult to distinguish. | GuideSample and the worked guide templates. Input, expected output, copy feedback, optional assets and related examples. | Design, date, gear and Unicode guide navigation and sample values. |
| /lab/* image workspaces | Standalone headers lost the site navigation. | ImageWorkspace wraps StudioHeader and the tool picker. Settings sheet, actions, fullscreen and keyboard dismissal. | Tool switcher and settings dialog on mobile, and desktop navigation. |
| PDF result views | Repeating motion competed with the download. | ResultCard and ExportStamp. Completion, optional replay, reduced motion, preview and download. | Fillable PDF creation, replay, reduced motion, download and reopened PDF fields. |

The additional paths use the family tests above. A successful HTTP response or layout check does not certify every interaction on a particular page. The preview summarizes the invoice contents. The exported PDF determines pagination. Tax rates are manual and payments record amounts already received. There is no payment collection or remote storage of invoices.

## Results

The built Worker returned HTTP 200 for all 3,254 sitemap URLs and three other pages. The other responses were 246 permanent redirects, one temporary redirect, 38 retired addresses and the restricted owner page. Every internal link target collected from the HTML resolved to a route or an existing build asset.

The 16-template browser pass included 320, 360, 390, 430, 768, 844 landscape, 1024, 1280, 1440 and 1920 pixel widths. No page had horizontal overflow. The axe scan of ten representative pages at 390 and 1440 pixels returned no violations. These are emulated browser checks. The six-page text editing fixture passed at all ten sizes, including one simulated Android save.

## Reproduction

Build with `npm run build` and set `CHROMIUM_PATH` to a local Chromium executable. Use a temporary directory as `$QA`. The first three commands produce the detailed route, component, style and rendered action manifests, with the results of the nine-width check. The browser checks use Playwright and PyMuPDF. Use synthetic fixtures only.

```sh
node checks/platform-inventory.mjs "$QA"
node checks/platform-worker.mjs "$QA" capture
python checks/platform-layout.py "$QA"
node checks/verify-invoice-studio.mjs
node checks/verify-business-documents.mjs
node checks/verify-public-cache.mjs
node checks/platform-worker.mjs "$QA" sh -ec '
  for case in studio-refresh business-documents planning-ui office-utility design-calendar-guides practical-utility-guides
  do
    python "checks/verify-$case-browser.py" "$STUDIO_TEST_URL"
  done
'
```
