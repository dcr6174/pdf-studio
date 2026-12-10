export const pdfPrintBleedGuides=[
 {
  tool:'pdf-print-bleed-audit',
  slug:'find-narrow-bleed-on-the-back-of-a-card',
  title:'Find a narrow bleed edge on the back of a two-sided card',
  sampleAsset:'/samples/print-bleed-two-card-sides.pdf',
  sampleLabel:'Download the two-sided card fixture',
  input:'Open the two-page sample below. Set “Minimum bleed on each edge” to 3 mm and choose Check print bleed.',
  expected:'1 of 2 pages need review.\nPage 1: 4.233 mm on every edge; CropBox hides parts of the BleedBox in ordinary page view.\nPage 2: left 1.764 mm; bottom, right and top 4.233 mm. Below target on left.',
  interpretation:'The front passes this box-geometry check even though ordinary page view hides part of its bleed. The back’s left edge is too narrow. Re-export that side and measure again; the report does not show whether the artwork reaches either box.',
 },
 {
  tool:'pdf-print-bleed-audit',
  slug:'review-missing-and-outside-bleed-boxes',
  title:'Tell missing bleed apart from a bleed box outside the page',
  sampleAsset:'/samples/print-bleed-missing-and-outside.pdf',
  sampleLabel:'Download the page-boundaries fixture',
  input:'Open the two-page sample below. Keep the 3 mm minimum, run the audit, and download the JSON report for a handoff.',
  expected:'2 of 2 pages need review.\nPage 1: no explicit BleedBox; no measurement is reported.\nPage 2: bleed margins are 9.878 mm left and 7.056 mm on the other edges, but BleedBox extends outside MediaBox.',
  interpretation:'The first page did not declare its bleed. The second page used a larger PDF user unit; its declared margin is ample but its left bleed boundary falls off the media. Request fresh exports instead of treating either page as print-ready. Edge names describe the unrotated PDF coordinate system.',
 },
];
