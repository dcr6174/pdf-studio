export const pdfB22Guides=[
 {
  "tool": "pdf-attachment-location-audit",
  "slug": "find-one-attachment-referenced-in-two-places",
  "title": "Find the same attachment in the sidebar and on a page",
  "sampleAsset": "/samples/pdf-b22/one-stream-two-entry-points.pdf",
  "sampleLabel": "Download the one stream two entry points example",
  "input": "Open the example and choose Map attachment references.",
  "expected": "2 references to 1 file specification and 1 embedded stream. The panel reference and page 1 annotation both say Embedded.",
  "interpretation": "The same bytes are shared, not stored twice. A recipient may see a page attachment icon even if they do not open the sidebar. This is a location report, not a removal step."
 },
 {
  "tool": "pdf-attachment-location-audit",
  "slug": "distinguish-an-associated-file-from-an-external-reference",
  "title": "Distinguish an associated file from an external reference",
  "sampleAsset": "/samples/pdf-b22/associated-files-without-panel.pdf",
  "sampleLabel": "Download the associated files without panel example",
  "input": "Open the example and choose Map attachment references. Compare Document associated files and Page associated files.",
  "expected": "2 references, 2 specifications, 1 embedded stream. The document reference says Embedded; the page 1 reference says No embedded file declared. Neither appears in the attachment panel.",
  "interpretation": "Review how the two references should be handled before forwarding. The audit does not visit remote locations or display their addresses; no extraction is required."
 },
 {
  "tool": "pdf-artwork-bounds-audit",
  "slug": "compare-declared-artwork-to-the-visible-crop",
  "title": "Compare two declared artwork boxes with their visible crop",
  "sampleAsset": "/samples/pdf-b22/artboard-within-and-outside-crop.pdf",
  "sampleLabel": "Download the artboard within and outside crop example",
  "input": "Open the two-page example and choose Check artwork bounds. Compare the two status lines.",
  "expected": "Page 1 is Within CropBox. Page 2 Extends beyond CropBox: its left art coordinate is 0 while the crop starts at 10.",
  "interpretation": "Check the second page in the source design before repackaging it. The report keeps unrotated file coordinates, so its left edge need not match the left edge on a rotated screen preview."
 },
 {
  "tool": "pdf-artwork-bounds-audit",
  "slug": "spot-a-trim-only-page-in-an-artwork-delivery",
  "title": "Spot a trim-only page in an artwork delivery",
  "sampleAsset": "/samples/pdf-b22/undeclared-art-and-media-fallback.pdf",
  "sampleLabel": "Download the undeclared art and media fallback example",
  "input": "Open the example without a CropBox, choose Check artwork bounds, then download the JSON to check the coordinate units.",
  "expected": "Page 1 says No explicit ArtBox even though a trim box is present. Page 2 is within the MediaBox fallback and declares nonstandard user units.",
  "interpretation": "Ask the creator whether an artwork rectangle is required for page 1. For page 2 do not treat each coordinate unit as one standard PDF point."
 },
 {
  "tool": "pdf-widget-appearance-audit",
  "slug": "find-a-form-widget-without-a-normal-drawing",
  "title": "Find a form widget without a normal drawing",
  "sampleAsset": "/samples/pdf-b22/one-widget-without-normal-drawing.pdf",
  "sampleLabel": "Download the one widget without normal drawing example",
  "input": "Open the example and choose Check widget appearances. Look at the two widget entries for page 1.",
  "expected": "2 widgets, 1 needs review. Entry 1 has a Normal stream present; entry 2 says No normal appearance. The adjacent sticky note is not counted.",
  "interpretation": "Inspect the second control in the intended PDF viewer before distribution. A viewer may supply a drawing; the report only says what the document stores."
 },
 {
  "tool": "pdf-widget-appearance-audit",
  "slug": "check-a-checkbox-with-an-unmatched-appearance-state",
  "title": "Check a checkbox whose appearance state has no drawing",
  "sampleAsset": "/samples/pdf-b22/widget-selected-state-missing.pdf",
  "sampleLabel": "Download the widget selected state missing example",
  "input": "Open the paired checkbox example and choose Check widget appearances. Compare the selected-state findings without editing the form.",
  "expected": "Both widgets have 2 normal state streams. Entry 1 has a Selected state stream present; entry 2 says Selected state has no stream. No field or state names appear.",
  "interpretation": "Ask the form creator to fix the second control’s appearance mapping. The report does not prove a particular reader will display it as checked or unchecked."
 }
] as const;
