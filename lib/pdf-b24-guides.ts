export const pdfB24Guides=[
 {
  "tool": "pdf-initial-view-audit",
  "slug": "review-a-handbook-opening-spread-and-bookmarks",
  "title": "Review a handbook’s opening spread and bookmarks panel",
  "sampleAsset": "/samples/pdf-b24/reader-spread-and-bookmarks.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Compare the page layout, panel and opening request in the example. Choose Review initial view.",
  "expected": "Two-page spread, odd pages on left; Bookmarks panel. Fit window = No; Center window and Display title = Yes. Opening request is a destination array.",
  "interpretation": "The layout and panel are stored requests. The audit does not resolve the destination or open the document."
 },
 {
  "tool": "pdf-initial-view-audit",
  "slug": "find-full-screen-without-a-forced-page-layout",
  "title": "Find a presentation that requests full screen without forcing a page layout",
  "sampleAsset": "/samples/pdf-b24/reader-full-screen-with-undeclared-layout.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Check whether the page layout is set independently of full screen; inspect the window and title switches. Choose Review initial view.",
  "expected": "Opening panel = Full screen; Page layout and Center window are Not declared. Fit window = Yes; Display title = No. No opening request is declared.",
  "interpretation": "Fullscreen is a saved request, not a prediction of what the reader permits."
 },
 {
  "tool": "pdf-page-transparency-group-audit",
  "slug": "compare-a-cover-group-with-an-undeclared-body-page",
  "title": "Compare a cover transparency group with an undeclared body page",
  "sampleAsset": "/samples/pdf-b24/cover-and-body-transparency-declarations.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Open the two-page example and compare the cover row with page 2. Choose Find page transparency groups.",
  "expected": "1 of 2 pages declares a group. Page 1 = Device RGB, isolated Yes and knockout No. Page 2 = Not declared.",
  "interpretation": "A missing group does not prove a page has no transparent artwork. Nested elements are not inspected."
 },
 {
  "tool": "pdf-page-transparency-group-audit",
  "slug": "spot-a-blending-space-change-between-proof-pages",
  "title": "Spot a blending space change between proof pages",
  "sampleAsset": "/samples/pdf-b24/check-two-page-blending-spaces.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Open the proof example and compare both direct page groups. Choose Find page transparency groups.",
  "expected": "2 of 2 pages declare groups. Page 1 = Device gray with both flags Not declared. Page 2 = Device CMYK, isolated No and knockout Yes.",
  "interpretation": "Use the declaration differences as a cue for visual print proofing, not a quality or compliance verdict."
 },
 {
  "tool": "pdf-link-action-type-audit",
  "slug": "separate-handbook-navigation-from-web-links",
  "title": "Separate handbook navigation from web links without exposing addresses",
  "sampleAsset": "/samples/pdf-b24/internal-menu-and-web-link.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Inspect which link entries point inside the file versus declare a web address. Choose Classify link declarations.",
  "expected": "2 link entries: 1 internal and 1 URI. The ordinary note annotation is excluded, and no destination or address is included.",
  "interpretation": "Internal means the file declares an in-document destination structure, not that it works."
 },
 {
  "tool": "pdf-link-action-type-audit",
  "slug": "find-an-external-manual-and-unset-links",
  "title": "Find an external manual reference and two link entries that need review",
  "sampleAsset": "/samples/pdf-b24/external-manual-and-incomplete-link.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Review the three annotation entries in order without opening any links. Choose Classify link declarations.",
  "expected": "Entry 1 is an external-document action, entry 2 has no recognized destination declaration, and entry 3 has both action and destination declarations.",
  "interpretation": "Return to the editable source if these declarations were unintended. No linked documents or websites are opened."
 }
] as const;
