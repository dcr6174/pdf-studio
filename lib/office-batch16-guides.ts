export const officeBatch16Guides=[
  {
    "tool": "pptx-picture-crop-audit",
    "slug": "compare-a-cropped-hero-image-with-its-uncropped-copy",
    "title": "Compare a cropped hero image with its uncropped copy",
    "sampleAsset": "/samples/b16-compare-a-cropped-hero-image-with-its-uncropped-copy.pptx",
    "sampleLabel": "Download b16-compare-a-cropped-hero-image-with-its-uncropped-copy.pptx",
    "input": "Open the example deck and select Check picture crops. Compare slide 1 with slide 2 before replacing the hero image.",
    "expected": "{\n  \"scope\": \"Direct slide pictures and pictures in groups only; stored source rectangle percentages, not the rendered crop. No images, names or links are exported.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"pictures\": [\n        {\n          \"picture\": 1,\n          \"cropPercent\": {\n            \"left\": 12.5,\n            \"right\": 0,\n            \"top\": 0,\n            \"bottom\": 25\n          }\n        }\n      ]\n    },\n    {\n      \"slide\": 2,\n      \"pictures\": [\n        {\n          \"picture\": 1,\n          \"cropPercent\": null\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Slide 1 records a 12.5% left crop and 25% bottom crop. Slide 2 has no source rectangle. The report does not compare the underlying images or their rendered size."
  },
  {
    "tool": "pptx-picture-crop-audit",
    "slug": "check-a-negative-source-edge-on-a-grouped-picture",
    "title": "Check a negative source edge on a grouped picture",
    "sampleAsset": "/samples/b16-check-a-negative-source-edge-on-a-grouped-picture.pptx",
    "sampleLabel": "Download b16-check-a-negative-source-edge-on-a-grouped-picture.pptx",
    "input": "Open the example deck and run the crop audit. Read both picture entries on slide 1 before deciding whether to ungroup artwork.",
    "expected": "{\n  \"scope\": \"Direct slide pictures and pictures in groups only; stored source rectangle percentages, not the rendered crop. No images, names or links are exported.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"pictures\": [\n        {\n          \"picture\": 1,\n          \"cropPercent\": {\n            \"left\": 0,\n            \"right\": 12.5,\n            \"top\": -25,\n            \"bottom\": 0\n          }\n        },\n        {\n          \"picture\": 2,\n          \"cropPercent\": {\n            \"left\": 2,\n            \"right\": 0,\n            \"top\": 0,\n            \"bottom\": 0\n          }\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The picture inside the group has a signed −25% top value. The separate picture uses a 2% left crop. Negative numbers are stored offsets, not a prediction of visible pixels."
  },
  {
    "tool": "xlsx-hidden-dimension-audit",
    "slug": "spot-hidden-entry-rows-before-sharing-a-workbook",
    "title": "Spot hidden entry rows before sharing a workbook",
    "sampleAsset": "/samples/b16-spot-hidden-entry-rows-before-sharing-a-workbook.xlsx",
    "sampleLabel": "Download b16-spot-hidden-entry-rows-before-sharing-a-workbook.xlsx",
    "input": "Open the example workbook and select Find hidden dimensions. Read the sheet numbers and stored row indices instead of scrolling through cells.",
    "expected": "{\n  \"scope\": \"Explicit hidden row flags and column ranges in stored worksheet declarations; no cell values, sheet names or inferred effective visibility.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"hiddenRows\": [\n        5,\n        12\n      ],\n      \"hiddenColumnRanges\": []\n    },\n    {\n      \"sheet\": 2,\n      \"hiddenRows\": [\n        8\n      ],\n      \"hiddenColumnRanges\": []\n    }\n  ]\n}\n",
    "interpretation": "The first sheet explicitly hides rows 5 and 12, while the second hides row 8. Row 7 is visible and absent from the list. No cells are exported."
  },
  {
    "tool": "xlsx-hidden-dimension-audit",
    "slug": "find-a-hidden-group-of-helper-columns-before-handoff",
    "title": "Find a hidden group of helper columns before handoff",
    "sampleAsset": "/samples/b16-find-a-hidden-group-of-helper-columns-before-handoff.xlsx",
    "sampleLabel": "Download b16-find-a-hidden-group-of-helper-columns-before-handoff.xlsx",
    "input": "Use Find hidden dimensions on the template. Compare the endpoints on sheet 1 with the empty list on sheet 2.",
    "expected": "{\n  \"scope\": \"Explicit hidden row flags and column ranges in stored worksheet declarations; no cell values, sheet names or inferred effective visibility.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"hiddenRows\": [],\n      \"hiddenColumnRanges\": [\n        {\n          \"from\": 2,\n          \"through\": 2\n        },\n        {\n          \"from\": 4,\n          \"through\": 6\n        }\n      ]\n    },\n    {\n      \"sheet\": 2,\n      \"hiddenRows\": [],\n      \"hiddenColumnRanges\": []\n    }\n  ]\n}\n",
    "interpretation": "The ranges identify B and D–F on sheet 1. Sheet 2 has no explicit hidden dimensions. Both column endpoints are included."
  },
  {
    "tool": "docx-explicit-page-break-audit",
    "slug": "trace-two-inserted-page-breaks-in-a-word-draft",
    "title": "Trace two inserted page breaks in a Word draft",
    "sampleAsset": "/samples/b16-trace-two-inserted-page-breaks-in-a-word-draft.docx",
    "sampleLabel": "Download b16-trace-two-inserted-page-breaks-in-a-word-draft.docx",
    "input": "Open the example draft and select Find explicit page breaks. Review which paragraph contains the manual page breaks before reformatting.",
    "expected": "{\n  \"scope\": \"Explicit retained main-body page breaks and paragraph switches only; excludes automatic pagination, inherited styles, rendered break markers and text.\",\n  \"checkedParagraphs\": 3,\n  \"paragraphs\": [\n    {\n      \"paragraph\": 1,\n      \"pageBreakBefore\": null,\n      \"manualPageBreaks\": 2\n    }\n  ]\n}\n",
    "interpretation": "Only paragraph 1 has two retained manual page breaks. The ordinary line break in paragraph 2 and the page break inside deleted text in paragraph 3 are excluded."
  },
  {
    "tool": "docx-explicit-page-break-audit",
    "slug": "tell-a-page-break-before-switch-from-an-inline-break",
    "title": "Tell a page-break-before switch from an inline break",
    "sampleAsset": "/samples/b16-tell-a-page-break-before-switch-from-an-inline-break.docx",
    "sampleLabel": "Download b16-tell-a-page-break-before-switch-from-an-inline-break.docx",
    "input": "Open the example Word document and run the audit. Read the paragraph switches and manual break counts separately before copying template formatting.",
    "expected": "{\n  \"scope\": \"Explicit retained main-body page breaks and paragraph switches only; excludes automatic pagination, inherited styles, rendered break markers and text.\",\n  \"checkedParagraphs\": 3,\n  \"paragraphs\": [\n    {\n      \"paragraph\": 1,\n      \"pageBreakBefore\": true,\n      \"manualPageBreaks\": 0\n    },\n    {\n      \"paragraph\": 2,\n      \"pageBreakBefore\": false,\n      \"manualPageBreaks\": 0\n    }\n  ]\n}\n",
    "interpretation": "Paragraph 1 explicitly enables Page break before; paragraph 2 disables it. Neither inserts an inline break. Paragraph 3 has no stored switch or manual page break."
  }
] as const;
