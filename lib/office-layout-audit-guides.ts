export const officeLayoutAuditGuides=[
  {
    "tool": "pptx-canvas-inspector",
    "slug": "measure-a-wide-training-deck-before-screen-export",
    "title": "Measure a wide training deck before screen export",
    "sampleAsset": "/samples/b09-measure-a-wide-training-deck-before-screen-export.pptx",
    "sampleLabel": "Download b09-measure-a-wide-training-deck-before-screen-export.pptx",
    "input": "Download the sample, choose it in Slide Canvas Inspector and run the check. Compare the displayed ratio and the millimetre sizes with the target.",
    "expected": "{\n  \"widthEmu\": 12192000,\n  \"heightEmu\": 6858000,\n  \"widthMm\": 338.67,\n  \"heightMm\": 190.5,\n  \"exactRatio\": \"16:9\",\n  \"orientation\": \"landscape\"\n}\n",
    "interpretation": "Use the aspect ratio to choose a 16:9 canvas before exporting artwork. This reads the declared size; it does not check whether slide objects will crop."
  },
  {
    "tool": "pptx-canvas-inspector",
    "slug": "verify-portrait-slide-canvas-for-a-display-poster",
    "title": "Verify a portrait slide canvas for a display poster",
    "sampleAsset": "/samples/b09-verify-portrait-slide-canvas-for-a-display-poster.pptx",
    "sampleLabel": "Download b09-verify-portrait-slide-canvas-for-a-display-poster.pptx",
    "input": "Download the sample, choose it in Slide Canvas Inspector and run the check. Compare the displayed ratio and the millimetre sizes with the target.",
    "expected": "{\n  \"widthEmu\": 7315200,\n  \"heightEmu\": 10972800,\n  \"widthMm\": 203.2,\n  \"heightMm\": 304.8,\n  \"exactRatio\": \"2:3\",\n  \"orientation\": \"portrait\"\n}\n",
    "interpretation": "Those are 8 × 12 inches and a portrait 2:3 ratio. Orientation is derived from the dimensions, not from a preset name."
  },
  {
    "tool": "xlsx-merged-range-map",
    "slug": "check-spanning-headings-before-a-csv-export",
    "title": "Check spanning headings before a CSV export",
    "sampleAsset": "/samples/b09-check-spanning-headings-before-a-csv-export.xlsx",
    "sampleLabel": "Download b09-check-spanning-headings-before-a-csv-export.xlsx",
    "input": "Choose the sample workbook and inventory its merged ranges. Read the sheet visibility and compare the reported rows and columns.",
    "expected": "{\n  \"mergedRangeRecords\": 2,\n  \"worksheets\": [\n    {\n      \"name\": \"Orders\",\n      \"visibility\": \"visible\",\n      \"ranges\": [\n        {\n          \"range\": \"A1:C1\",\n          \"rows\": 1,\n          \"columns\": 3\n        },\n        {\n          \"range\": \"A4:A5\",\n          \"rows\": 2,\n          \"columns\": 1\n        }\n      ]\n    },\n    {\n      \"name\": \"Readme\",\n      \"visibility\": \"visible\",\n      \"ranges\": []\n    }\n  ]\n}\n",
    "interpretation": "A one-row heading spans three columns, and A4:A5 spans two rows. Unmerge or redesign these headers in Excel before expecting one value per CSV column."
  },
  {
    "tool": "xlsx-merged-range-map",
    "slug": "find-merged-cells-on-a-hidden-working-sheet",
    "title": "Find merged cells on a hidden working sheet",
    "sampleAsset": "/samples/b09-find-merged-cells-on-a-hidden-working-sheet.xlsx",
    "sampleLabel": "Download b09-find-merged-cells-on-a-hidden-working-sheet.xlsx",
    "input": "Choose the sample workbook and inventory its merged ranges. Read the sheet visibility and compare the reported rows and columns.",
    "expected": "{\n  \"mergedRangeRecords\": 1,\n  \"worksheets\": [\n    {\n      \"name\": \"Summary\",\n      \"visibility\": \"visible\",\n      \"ranges\": []\n    },\n    {\n      \"name\": \"Template\",\n      \"visibility\": \"hidden\",\n      \"ranges\": [\n        {\n          \"range\": \"B2:E4\",\n          \"rows\": 3,\n          \"columns\": 4\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The visible Summary has no merged ranges. Template hides a three-row, four-column block. Audit hidden layout sheets before reusing the workbook template."
  },
  {
    "tool": "docx-bookmark-map",
    "slug": "find-where-a-word-review-bookmark-spans-two-paragraphs",
    "title": "Find where a Word review bookmark spans two paragraphs",
    "sampleAsset": "/samples/b09-find-where-a-word-review-bookmark-spans-two-paragraphs.docx",
    "sampleLabel": "Download b09-find-where-a-word-review-bookmark-spans-two-paragraphs.docx",
    "input": "Choose the sample in Word Bookmark Map and run the audit. Compare the start and end block numbers in the JSON report.",
    "expected": "{\n  \"scope\": \"Main body only; block numbers are not page numbers\",\n  \"bookmarkStarts\": 2,\n  \"unpairedStarts\": 0,\n  \"unmatchedEndMarkers\": 0,\n  \"bookmarks\": [\n    {\n      \"name\": \"JumpIntro\",\n      \"startBlock\": 1,\n      \"endBlock\": 1\n    },\n    {\n      \"name\": \"ReviewNotes\",\n      \"startBlock\": 2,\n      \"endBlock\": 3\n    }\n  ]\n}\n",
    "interpretation": "JumpIntro is confined to one block, while ReviewNotes spans two. Use Word to inspect or edit the selection; the report has no page numbers or document text."
  },
  {
    "tool": "docx-bookmark-map",
    "slug": "audit-an-unclosed-bookmark-in-a-word-template",
    "title": "Audit an unclosed bookmark in a Word template",
    "sampleAsset": "/samples/b09-audit-an-unclosed-bookmark-in-a-word-template.docx",
    "sampleLabel": "Download b09-audit-an-unclosed-bookmark-in-a-word-template.docx",
    "input": "Choose the sample in Word Bookmark Map and run the audit. Compare the start and end block numbers in the JSON report.",
    "expected": "{\n  \"scope\": \"Main body only; block numbers are not page numbers\",\n  \"bookmarkStarts\": 2,\n  \"unpairedStarts\": 1,\n  \"unmatchedEndMarkers\": 0,\n  \"bookmarks\": [\n    {\n      \"name\": \"ReceiptAnchor\",\n      \"startBlock\": 1,\n      \"endBlock\": 1\n    },\n    {\n      \"name\": \"SignatureAnchor\",\n      \"startBlock\": 2,\n      \"endBlock\": null\n    }\n  ]\n}\n",
    "interpretation": "The sample deliberately has a start marker without an end marker for SignatureAnchor. Check the template in an editor, re-create the bookmark and rerun the audit."
  }
] as const;
