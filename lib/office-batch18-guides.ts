export const officeBatch18Guides=[
  {
    "tool": "pptx-embedded-chart-map",
    "slug": "find-chart-objects-in-a-quarterly-deck",
    "title": "Find chart objects in a quarterly deck",
    "sampleAsset": "/samples/b18-find-chart-objects-in-a-quarterly-deck.pptx",
    "sampleLabel": "Download the PPTX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Conventional chart references on slide graphic frames only. Counts declarations, not chart parts, linked workbook contents or target validity. No relationship target is opened or exported.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"internalReferences\": 0,\n      \"externalReferences\": 0,\n      \"unresolvedReferences\": 0\n    },\n    {\n      \"slide\": 2,\n      \"internalReferences\": 2,\n      \"externalReferences\": 0,\n      \"unresolvedReferences\": 0\n    }\n  ]\n}\n",
    "interpretation": "Slide 2 has two internal chart references and slide 1 has none. Count the references, not the underlying workbook contents."
  },
  {
    "tool": "pptx-embedded-chart-map",
    "slug": "flag-chart-links-before-sending-a-review-copy",
    "title": "Flag chart links before sending a review copy",
    "sampleAsset": "/samples/b18-flag-chart-links-before-sending-a-review-copy.pptx",
    "sampleLabel": "Download the PPTX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Conventional chart references on slide graphic frames only. Counts declarations, not chart parts, linked workbook contents or target validity. No relationship target is opened or exported.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"internalReferences\": 0,\n      \"externalReferences\": 1,\n      \"unresolvedReferences\": 0\n    },\n    {\n      \"slide\": 2,\n      \"internalReferences\": 0,\n      \"externalReferences\": 0,\n      \"unresolvedReferences\": 1\n    }\n  ]\n}\n",
    "interpretation": "One frame is explicitly linked externally and the other has no matching relationship. Check those slides before sharing; no target is opened or exported."
  },
  {
    "tool": "xlsx-sheet-protection-audit",
    "slug": "identify-sheets-with-stored-protection-switches",
    "title": "Identify sheets with stored protection switches",
    "sampleAsset": "/samples/b18-identify-sheets-with-stored-protection-switches.xlsx",
    "sampleLabel": "Download the XLSX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Explicit worksheet protection switches only. No inferred defaults, effective permissions, encryption, passwords, hashes, cell data or sheet names.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"storedProtection\": true,\n      \"switches\": {\n        \"sheet\": true,\n        \"formatRows\": false\n      }\n    },\n    {\n      \"sheet\": 2,\n      \"storedProtection\": false,\n      \"switches\": {}\n    }\n  ]\n}\n",
    "interpretation": "The first sheet stores sheet protection plus an explicit false formatRows value; the second has no protection declaration. This does not infer effective permissions."
  },
  {
    "tool": "xlsx-sheet-protection-audit",
    "slug": "distinguish-a-disabled-switch-from-an-absent-switch",
    "title": "Distinguish a disabled switch from an absent switch",
    "sampleAsset": "/samples/b18-distinguish-a-disabled-switch-from-an-absent-switch.xlsx",
    "sampleLabel": "Download the XLSX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Explicit worksheet protection switches only. No inferred defaults, effective permissions, encryption, passwords, hashes, cell data or sheet names.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"storedProtection\": true,\n      \"switches\": {\n        \"sheet\": false,\n        \"sort\": true\n      }\n    },\n    {\n      \"sheet\": 2,\n      \"storedProtection\": true,\n      \"switches\": {}\n    }\n  ]\n}\n",
    "interpretation": "The first sheet stores sheet false and sort true. The second has a declaration but no stored switches; a missing value is not false."
  },
  {
    "tool": "docx-table-grid-audit",
    "slug": "check-a-merged-cell-against-a-declared-grid",
    "title": "Check a merged cell against a declared grid",
    "sampleAsset": "/samples/b18-check-a-merged-cell-against-a-declared-grid.docx",
    "sampleLabel": "Download the DOCX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Declared grid widths and direct row/grid span values on top-level Word tables only. No layout inference, nested tables or cell text.\",\n  \"tables\": [\n    {\n      \"table\": 1,\n      \"columnWidthsTwips\": [\n        1200,\n        1800,\n        2400\n      ],\n      \"rows\": [\n        {\n          \"row\": 1,\n          \"gridBefore\": 0,\n          \"cellsSpan\": 3,\n          \"gridAfter\": 0,\n          \"coveredGridUnits\": 3\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "A merged cell covers two grid units and the second cell covers one. The three widths are declarations in twips, not rendered positions."
  },
  {
    "tool": "docx-table-grid-audit",
    "slug": "review-grid-units-before-and-after-a-short-row",
    "title": "Review grid units before and after a short row",
    "sampleAsset": "/samples/b18-review-grid-units-before-and-after-a-short-row.docx",
    "sampleLabel": "Download the DOCX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Declared grid widths and direct row/grid span values on top-level Word tables only. No layout inference, nested tables or cell text.\",\n  \"tables\": [\n    {\n      \"table\": 1,\n      \"columnWidthsTwips\": [\n        800,\n        1600,\n        800\n      ],\n      \"rows\": [\n        {\n          \"row\": 1,\n          \"gridBefore\": 1,\n          \"cellsSpan\": 1,\n          \"gridAfter\": 1,\n          \"coveredGridUnits\": 3\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The row omits one grid unit before and after its only cell. Its nested table does not enter the main-body inventory."
  }
] as const;
