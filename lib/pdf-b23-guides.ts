export const pdfB23Guides=[
 {
  "tool": "pdf-embedded-thumbnail-audit",
  "slug": "check-which-pages-carry-an-embedded-thumbnail",
  "title": "Find which handout pages carry an embedded thumbnail",
  "sampleAsset": "/samples/pdf-b23/check-preview-coverage.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Open the two-page example and choose Review embedded thumbnails.",
  "expected": "1 of 2 pages declare a thumbnail. Page 1 lists 4 × 3 pixels; page 2 is Not declared.",
  "interpretation": "A reader may still generate a thumbnail for page 2. This check identifies only previews stored in the file."
 },
 {
  "tool": "pdf-embedded-thumbnail-audit",
  "slug": "spot-a-thumbnail-that-points-to-the-wrong-kind-of-stream",
  "title": "Spot a preview that points to a vector form instead of an image",
  "sampleAsset": "/samples/pdf-b23/check-unusable-preview-reference.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Open the example and choose Review embedded thumbnails. Look at page 1.",
  "expected": "One thumbnail entry is declared, but page 1 says Not an indexed image stream and has no pixel dimensions.",
  "interpretation": "If embedded previews matter for delivery, regenerate the preview in your source application. The audit does not edit the PDF."
 },
 {
  "tool": "pdf-image-resource-dimensions",
  "slug": "check-whether-two-pages-reference-one-image-resource",
  "title": "Check whether two pages reference the same header image resource",
  "sampleAsset": "/samples/pdf-b23/reused-header-image.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Open the two-page example and choose List image pixel dimensions.",
  "expected": "One 4 × 2 image resource, 8 bits per component, lists pages 1 and 2 rather than two independent image streams.",
  "interpretation": "This demonstrates shared declarations. The report does not prove where, or whether, a resource is painted."
 },
 {
  "tool": "pdf-image-resource-dimensions",
  "slug": "compare-two-declared-image-sizes-without-viewing-pixels",
  "title": "Compare two stored image sizes before requesting higher resolution artwork",
  "sampleAsset": "/samples/pdf-b23/compare-image-resource-sizes.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Open the example and choose List image pixel dimensions. Compare both resource rows on page 1.",
  "expected": "Two resources declare 2 × 2 and 6 × 2 pixels. The non-image form resource is excluded.",
  "interpretation": "Use declared pixel sizes to decide which source asset warrants another look. The report does not calculate effective print DPI."
 },
 {
  "tool": "pdf-text-markup-geometry-audit",
  "slug": "find-highlight-points-outside-the-annotation-rectangle",
  "title": "Find an exported highlight that extends beyond its annotation rectangle",
  "sampleAsset": "/samples/pdf-b23/review-highlight-beyond-click-box.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Open the example and choose Check text markup geometry. Compare entries 1 and 2.",
  "expected": "Two highlights and one finding. Entry 2 has one quad outside its stored rectangle.",
  "interpretation": "The highlight coordinates reach x=50 while its rectangle stops at x=40. Check the note visually in the source PDF reader."
 },
 {
  "tool": "pdf-text-markup-geometry-audit",
  "slug": "separate-missing-quad-points-from-a-flat-markup-quad",
  "title": "Distinguish missing underline geometry from a flat strikeout quad",
  "sampleAsset": "/samples/pdf-b23/review-missing-and-flat-review-marks.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Open the example and choose Check text markup geometry, then download the JSON report.",
  "expected": "Two markup findings. Entry 2 has missing QuadPoints; entry 3 has a degenerate quad. The plain text note at entry 1 is not a text markup type.",
  "interpretation": "Both findings warrant visual review, but they describe different saved structures. The report contains no selected text or comment contents."
 }
] as const;
