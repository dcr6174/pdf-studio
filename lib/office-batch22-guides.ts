export const officeBatch22Guides=[
  {
    "tool": "pptx-table-merge-audit",
    "slug": "check-a-wide-label-before-editing-a-slide-table",
    "title": "Check a wide label before editing a slide table",
    "sampleAsset": "/samples/office-b22/wide-label.pptx",
    "sampleLabel": "Download the PPTX example",
    "input": "Open the sample deck and choose Check table merges. Confirm which grid cell starts the two-column label before adding a column.",
    "expected": "{\n  \"scope\": \"Stored PowerPoint table grid dimensions, span declarations and merge continuation flags in slide order. No cell text or rendered layout.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"tables\": [\n        {\n          \"table\": 1,\n          \"rows\": 2,\n          \"columns\": 3,\n          \"spanRecords\": [\n            {\n              \"row\": 1,\n              \"column\": 1,\n              \"rowSpan\": 1,\n              \"columnSpan\": 2,\n              \"continuation\": false\n            }\n          ],\n          \"horizontalContinuations\": 1,\n          \"verticalContinuations\": 0\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The first row starts a two-column span at column 1, with one horizontal continuation. The grid still contains three columns."
  },
  {
    "tool": "pptx-table-merge-audit",
    "slug": "compare-unmerged-and-rectangular-merged-slide-tables",
    "title": "Compare unmerged and rectangular merged slide tables",
    "sampleAsset": "/samples/office-b22/two-slide-table.pptx",
    "sampleLabel": "Download the PPTX example",
    "input": "Open the sample deck and choose Check table merges. Compare the first slide’s plain grid with the second slide’s larger block.",
    "expected": "{\n  \"scope\": \"Stored PowerPoint table grid dimensions, span declarations and merge continuation flags in slide order. No cell text or rendered layout.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"tables\": [\n        {\n          \"table\": 1,\n          \"rows\": 2,\n          \"columns\": 2,\n          \"spanRecords\": [],\n          \"horizontalContinuations\": 0,\n          \"verticalContinuations\": 0\n        }\n      ]\n    },\n    {\n      \"slide\": 2,\n      \"tables\": [\n        {\n          \"table\": 1,\n          \"rows\": 3,\n          \"columns\": 3,\n          \"spanRecords\": [\n            {\n              \"row\": 1,\n              \"column\": 1,\n              \"rowSpan\": 2,\n              \"columnSpan\": 2,\n              \"continuation\": false\n            },\n            {\n              \"row\": 1,\n              \"column\": 2,\n              \"rowSpan\": 2,\n              \"columnSpan\": 1,\n              \"continuation\": true\n            },\n            {\n              \"row\": 2,\n              \"column\": 1,\n              \"rowSpan\": 1,\n              \"columnSpan\": 2,\n              \"continuation\": true\n            }\n          ],\n          \"horizontalContinuations\": 2,\n          \"verticalContinuations\": 2\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Only slide 2 has merge declarations. Its upper-left cell starts a two-row, two-column span. Continuations can store their own span records, so this is not a count of independent merged regions."
  },
  {
    "tool": "xlsx-error-cell-audit",
    "slug": "locate-saved-errors-before-sharing-a-shipment-sheet",
    "title": "Locate saved errors before sharing a shipment sheet",
    "sampleAsset": "/samples/office-b22/shipping-cells.xlsx",
    "sampleLabel": "Download the XLSX example",
    "input": "Open the sample workbook and choose Find saved errors. Write down the affected addresses before reviewing the worksheet in Excel.",
    "expected": "{\n  \"scope\": \"Cells explicitly typed as errors in stored worksheet XML. No error values, sheet names, formula text or recalculation.\",\n  \"storedErrorCells\": 2,\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"state\": \"visible\",\n      \"errorCells\": 2,\n      \"withFormulaRecords\": 0,\n      \"firstLocations\": [\n        {\n          \"address\": \"B4\",\n          \"hasFormula\": false\n        },\n        {\n          \"address\": \"C4\",\n          \"hasFormula\": false\n        }\n      ],\n      \"omittedLocations\": 0\n    }\n  ]\n}\n",
    "interpretation": "B4 and C4 are stored as errors without formula records. The report leaves out error values, names and unrelated notes."
  },
  {
    "tool": "xlsx-error-cell-audit",
    "slug": "check-hidden-worksheet-for-saved-formula-errors",
    "title": "Check a hidden worksheet for saved formula errors",
    "sampleAsset": "/samples/office-b22/hidden-checks.xlsx",
    "sampleLabel": "Download the XLSX example",
    "input": "Open the sample workbook and choose Find saved errors. Compare the visible worksheet with the very hidden check sheet, including the formula-record switch.",
    "expected": "{\n  \"scope\": \"Cells explicitly typed as errors in stored worksheet XML. No error values, sheet names, formula text or recalculation.\",\n  \"storedErrorCells\": 2,\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"state\": \"visible\",\n      \"errorCells\": 0,\n      \"withFormulaRecords\": 0,\n      \"firstLocations\": [],\n      \"omittedLocations\": 0\n    },\n    {\n      \"sheet\": 2,\n      \"state\": \"veryHidden\",\n      \"errorCells\": 2,\n      \"withFormulaRecords\": 1,\n      \"firstLocations\": [\n        {\n          \"address\": \"D9\",\n          \"hasFormula\": true\n        },\n        {\n          \"address\": \"E9\",\n          \"hasFormula\": false\n        }\n      ],\n      \"omittedLocations\": 0\n    }\n  ]\n}\n",
    "interpretation": "The visible sheet has no saved errors. On the very hidden sheet, D9 has a formula record and E9 does not. Neither cell is recalculated, and the error values are not shown."
  },
  {
    "tool": "docx-comment-anchor-audit",
    "slug": "check-if-a-word-review-anchor-stays-in-one-paragraph",
    "title": "Check if a Word review anchor stays in one paragraph",
    "sampleAsset": "/samples/office-b22/section-review.docx",
    "sampleLabel": "Download the DOCX example",
    "input": "Open the sample document and choose Find comment anchors. Compare the reported start and end positions before splitting the opening paragraph.",
    "expected": "{\n  \"scope\": \"Stored range starts, ends and run references in top-level Word body paragraphs only. Marker IDs, authors, comments and text are omitted; comment records are not checked.\",\n  \"checkedParagraphs\": 2,\n  \"anchors\": [\n    {\n      \"anchor\": 1,\n      \"startParagraphs\": [\n        1\n      ],\n      \"endParagraphs\": [\n        1\n      ],\n      \"referenceParagraphs\": [\n        1\n      ]\n    }\n  ]\n}\n",
    "interpretation": "All three stored markers are in paragraph 1. The report identifies the marker group without opening comments or showing comment contents."
  },
  {
    "tool": "docx-comment-anchor-audit",
    "slug": "separate-a-cross-paragraph-word-review-from-a-local-note",
    "title": "Separate a cross-paragraph Word review from a local note",
    "sampleAsset": "/samples/office-b22/handoff-review.docx",
    "sampleLabel": "Download the DOCX example",
    "input": "Open the sample document and choose Find comment anchors. Separate the marker group spanning the handoff from the follow-up marker group.",
    "expected": "{\n  \"scope\": \"Stored range starts, ends and run references in top-level Word body paragraphs only. Marker IDs, authors, comments and text are omitted; comment records are not checked.\",\n  \"checkedParagraphs\": 3,\n  \"anchors\": [\n    {\n      \"anchor\": 1,\n      \"startParagraphs\": [\n        1\n      ],\n      \"endParagraphs\": [\n        2\n      ],\n      \"referenceParagraphs\": [\n        2\n      ]\n    },\n    {\n      \"anchor\": 2,\n      \"startParagraphs\": [\n        3\n      ],\n      \"endParagraphs\": [\n        3\n      ],\n      \"referenceParagraphs\": [\n        3\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The first group starts in paragraph 1 and ends in paragraph 2. All markers for the second group appear in paragraph 3. The group numbers are report labels, not Word comment IDs."
  }
] as const;
