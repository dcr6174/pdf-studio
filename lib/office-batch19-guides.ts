export const officeBatch19Guides=[
  {
    "tool": "pptx-layout-usage-audit",
    "slug": "find-a-slide-using-a-different-layout",
    "title": "Find a slide using a different layout",
    "sampleAsset": "/samples/b19-find-a-slide-using-a-different-layout.pptx",
    "sampleLabel": "Download the PPTX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Stored conventional slide layout relationships, grouped by first use. No layout files, names, paths, masters or slide contents are opened or exported.\",\n  \"layoutGroups\": 2,\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"layoutGroup\": 1,\n      \"relationship\": \"internal-declared\"\n    },\n    {\n      \"slide\": 2,\n      \"layoutGroup\": 1,\n      \"relationship\": \"internal-declared\"\n    },\n    {\n      \"slide\": 3,\n      \"layoutGroup\": 2,\n      \"relationship\": \"internal-declared\"\n    }\n  ]\n}\n",
    "interpretation": "The third slide belongs to a different layout group; the first two share one stored relationship target. These numbers are local identifiers in the report, not layout names."
  },
  {
    "tool": "pptx-layout-usage-audit",
    "slug": "check-which-layouts-repeat-in-a-short-deck",
    "title": "Check which layouts repeat in a short deck",
    "sampleAsset": "/samples/b19-check-which-layouts-repeat-in-a-short-deck.pptx",
    "sampleLabel": "Download the PPTX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Stored conventional slide layout relationships, grouped by first use. No layout files, names, paths, masters or slide contents are opened or exported.\",\n  \"layoutGroups\": 3,\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"layoutGroup\": 1,\n      \"relationship\": \"internal-declared\"\n    },\n    {\n      \"slide\": 2,\n      \"layoutGroup\": 2,\n      \"relationship\": \"internal-declared\"\n    },\n    {\n      \"slide\": 3,\n      \"layoutGroup\": 1,\n      \"relationship\": \"internal-declared\"\n    },\n    {\n      \"slide\": 4,\n      \"layoutGroup\": 3,\n      \"relationship\": \"internal-declared\"\n    }\n  ]\n}\n",
    "interpretation": "The first and third slides share layout group 1. The two intervening and trailing layout references do not get grouped by similar appearance."
  },
  {
    "tool": "xlsx-sheet-tab-color-audit",
    "slug": "tell-a-theme-color-from-a-fixed-tab-color",
    "title": "Tell a theme color from a fixed tab color",
    "sampleAsset": "/samples/b19-tell-a-theme-color-from-a-fixed-tab-color.xlsx",
    "sampleLabel": "Download the XLSX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Stored worksheet tab-color source and tint only. No color theme resolution, custom indexed palette, sheet names or cell values.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"color\": {\n        \"source\": \"theme\",\n        \"value\": 5,\n        \"tint\": 0.25\n      }\n    },\n    {\n      \"sheet\": 2,\n      \"color\": {\n        \"source\": \"rgb\",\n        \"value\": \"FF3366CC\",\n        \"tint\": null\n      }\n    }\n  ]\n}\n",
    "interpretation": "The first tab points at a theme slot with a tint; the second stores an ARGB value. The report does not compute either theme colors or effective tab appearance."
  },
  {
    "tool": "xlsx-sheet-tab-color-audit",
    "slug": "find-uncolored-tabs-in-a-workbook",
    "title": "Find uncolored tabs in a workbook",
    "sampleAsset": "/samples/b19-find-uncolored-tabs-in-a-workbook.xlsx",
    "sampleLabel": "Download the XLSX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Stored worksheet tab-color source and tint only. No color theme resolution, custom indexed palette, sheet names or cell values.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"color\": null\n    },\n    {\n      \"sheet\": 2,\n      \"color\": {\n        \"source\": \"indexed\",\n        \"value\": 4,\n        \"tint\": null\n      }\n    },\n    {\n      \"sheet\": 3,\n      \"color\": {\n        \"source\": \"auto\",\n        \"value\": true,\n        \"tint\": null\n      }\n    }\n  ]\n}\n",
    "interpretation": "The first worksheet stores no tab color. The second declares an indexed source; the third explicitly declares automatic color. Missing is not equivalent to automatic."
  },
  {
    "tool": "docx-paragraph-border-audit",
    "slug": "check-line-weight-and-spacing-on-a-callout",
    "title": "Check line weight and spacing on a callout",
    "sampleAsset": "/samples/b19-check-line-weight-and-spacing-on-a-callout.docx",
    "sampleLabel": "Download the DOCX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Direct border declarations on top-level Word paragraphs only. Styles are stored names, sizes are eighth-points and spacing is points. No colors, inherited styles, rendering or paragraph text.\",\n  \"checkedParagraphs\": 2,\n  \"paragraphs\": [\n    {\n      \"paragraph\": 2,\n      \"borders\": [\n        {\n          \"side\": \"top\",\n          \"style\": \"double\",\n          \"sizeEighthPoints\": 12,\n          \"spacePoints\": 4\n        },\n        {\n          \"side\": \"bottom\",\n          \"style\": \"single\",\n          \"sizeEighthPoints\": 8,\n          \"spacePoints\": 2\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Paragraph 2 declares a top double border of 12 eighth-points (1.5 pt) and a bottom single border of 8 eighth-points (1 pt) with different spacing. The report does not draw them."
  },
  {
    "tool": "docx-paragraph-border-audit",
    "slug": "distinguish-a-cleared-border-from-no-setting",
    "title": "Distinguish a cleared border from no setting",
    "sampleAsset": "/samples/b19-distinguish-a-cleared-border-from-no-setting.docx",
    "sampleLabel": "Download the DOCX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Direct border declarations on top-level Word paragraphs only. Styles are stored names, sizes are eighth-points and spacing is points. No colors, inherited styles, rendering or paragraph text.\",\n  \"checkedParagraphs\": 2,\n  \"paragraphs\": [\n    {\n      \"paragraph\": 1,\n      \"borders\": [\n        {\n          \"side\": \"left\",\n          \"style\": \"nil\",\n          \"sizeEighthPoints\": null,\n          \"spacePoints\": null\n        },\n        {\n          \"side\": \"between\",\n          \"style\": \"single\",\n          \"sizeEighthPoints\": 4,\n          \"spacePoints\": 1\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Only paragraph 1 stores a border group; its left border explicitly says nil and its between border stores a line. Paragraph 2 has no direct group."
  }
] as const;
