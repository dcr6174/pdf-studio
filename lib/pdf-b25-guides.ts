export const pdfB25Guides=[
 {
  "tool": "pdf-tab-order-audit",
  "slug": "compare-tab-order-across-a-two-page-form",
  "title": "Compare tab-order declarations across a two-page form",
  "sampleAsset": "/samples/pdf-b25/form-navigation-with-two-orders.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Check whether the first page and continuation page declare the same order. Choose Check tab-order declarations.",
  "expected": "Page 1 declares row order with one link and one widget. Page 2 declares column order with no links and one widget.",
  "interpretation": "Try the tab sequence in your reader separately; these counts do not say that every annotation is focusable."
 },
 {
  "tool": "pdf-tab-order-audit",
  "slug": "spot-an-undeclared-keyboard-order-on-a-handout",
  "title": "Spot an undeclared keyboard order on a handout",
  "sampleAsset": "/samples/pdf-b25/handout-with-one-undeclared-order.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Compare the first page’s stored order with the page containing the return link. Choose Check tab-order declarations.",
  "expected": "Page 1 declares structure order and has no links or widgets. Page 2 has one link but no declared order.",
  "interpretation": "An unset order is not proof that keyboard navigation fails or that the reader has no default."
 },
 {
  "tool": "pdf-print-preset-audit",
  "slug": "check-a-selective-double-sided-print-preset",
  "title": "Check a selective double-sided print preset",
  "sampleAsset": "/samples/pdf-b25/print-only-cover-and-answer-key.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Compare the preset page positions, number of copies and flipping edge. Choose Review print presets.",
  "expected": "Pages 1 and 3 are selected as two separate ranges. Two copies, long-edge duplex and paper-tray selection by PDF size are declared.",
  "interpretation": "These settings may initialize a print dialog; you can still choose different settings before printing."
 },
 {
  "tool": "pdf-print-preset-audit",
  "slug": "catch-an-outdated-page-range-after-shortening-a-proof",
  "title": "Catch an outdated page range after shortening a proof",
  "sampleAsset": "/samples/pdf-b25/print-range-exceeds-shortened-proof.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Check the print dialog values after removing a page from the proof. Choose Review print presets.",
  "expected": "A 1–3 range exceeds the two-page file and is reported invalid. The stored zero copy count is invalid. Single-sided is still declared.",
  "interpretation": "Fix the preset in the editable source instead of assuming the printer will adjust the range for you."
 },
 {
  "tool": "pdf-presentation-timing-audit",
  "slug": "check-a-timed-opening-with-an-untimed-ending",
  "title": "Check a timed opening with an untimed ending",
  "sampleAsset": "/samples/pdf-b25/timed-loop-with-manual-ending.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Compare the first page’s advance time with its effect duration. Choose Review page timing.",
  "expected": "Page 1 declares a 4.5-second advance and a 0.5-second fade. Page 2 declares neither advance nor transition.",
  "interpretation": "Do not add the durations to predict what the audience sees; the reader controls playback behavior."
 },
 {
  "tool": "pdf-presentation-timing-audit",
  "slug": "distinguish-a-wipe-from-an-automatic-page-advance",
  "title": "Distinguish a wipe from an automatic page advance",
  "sampleAsset": "/samples/pdf-b25/transition-is-not-an-advance-time.pdf",
  "sampleLabel": "Download the PDF example",
  "input": "Check which page has a transition without a timing request and which has invalid values. Choose Review page timing.",
  "expected": "Page 1 declares a 1.25-second wipe but no advance. Page 2 declares invalid advance and transition durations and an unrecognized effect.",
  "interpretation": "An effect can exist without automatic page advance. Unrecognized values are flagged without exposing their raw names."
 }
] as const;
