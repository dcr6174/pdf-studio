export const officeBatch20Guides=[
  {
    "tool": "pptx-slide-placeholder-audit",
    "slug": "check-title-and-content-placeholders-before-copying-a-slide",
    "title": "Check title and content placeholders before copying a slide",
    "sampleAsset": "/samples/b20-check-title-and-content-placeholders-before-copying-a-slide.pptx",
    "sampleLabel": "Download the PPTX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Explicit slide placeholder type and index declarations only. Null means the attribute was not written. No layout inheritance, slide text or names.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"placeholders\": [\n        {\n          \"type\": \"title\",\n          \"index\": null\n        },\n        {\n          \"type\": null,\n          \"index\": 1\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The title placeholder writes its type but no index. The content placeholder writes index 1 but no type. No missing value is inferred from layout."
  },
  {
    "tool": "pptx-slide-placeholder-audit",
    "slug": "count-explicit-title-placeholders-across-two-slides",
    "title": "Count explicit title placeholders across two slides",
    "sampleAsset": "/samples/b20-count-explicit-title-placeholders-across-two-slides.pptx",
    "sampleLabel": "Download the PPTX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Explicit slide placeholder type and index declarations only. Null means the attribute was not written. No layout inheritance, slide text or names.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"placeholders\": [\n        {\n          \"type\": \"ctrTitle\",\n          \"index\": null\n        },\n        {\n          \"type\": \"subTitle\",\n          \"index\": 1\n        }\n      ]\n    },\n    {\n      \"slide\": 2,\n      \"placeholders\": []\n    }\n  ]\n}\n",
    "interpretation": "Slide 1 declares a centered title plus a subtitle indexed at 1. Slide 2 has no explicit placeholders. Text written in other shapes is not counted."
  },
  {
    "tool": "xlsx-row-height-audit",
    "slug": "compare-default-height-and-a-tall-row-in-a-report",
    "title": "Compare default height and a tall row in a report",
    "sampleAsset": "/samples/b20-compare-default-height-and-a-tall-row-in-a-report.xlsx",
    "sampleLabel": "Download the XLSX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Explicit worksheet default height and height-related row declarations, in points. No hidden status, effective rendering, sheet names or cell values.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"defaultHeightPoints\": 16,\n      \"rows\": [\n        {\n          \"row\": 4,\n          \"heightPoints\": 29.5,\n          \"customHeight\": true\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The worksheet writes a default of 16 points and row 4 is explicitly 29.5 points, with its custom flag set. This is stored height, not rendered output."
  },
  {
    "tool": "xlsx-row-height-audit",
    "slug": "find-a-height-flag-without-an-explicit-height",
    "title": "Find a height flag without an explicit height",
    "sampleAsset": "/samples/b20-find-a-height-flag-without-an-explicit-height.xlsx",
    "sampleLabel": "Download the XLSX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Explicit worksheet default height and height-related row declarations, in points. No hidden status, effective rendering, sheet names or cell values.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"defaultHeightPoints\": 15,\n      \"rows\": [\n        {\n          \"row\": 3,\n          \"heightPoints\": null,\n          \"customHeight\": false\n        },\n        {\n          \"row\": 7,\n          \"heightPoints\": 18,\n          \"customHeight\": true\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Row 3 explicitly turns custom height off without writing a height; row 7 writes 18 points with the flag on. The two declarations are not the same."
  },
  {
    "tool": "docx-direct-hidden-run-audit",
    "slug": "find-direct-hidden-runs-in-a-draft-before-sharing",
    "title": "Find direct hidden runs in a draft before sharing",
    "sampleAsset": "/samples/b20-find-direct-hidden-runs-in-a-draft-before-sharing.docx",
    "sampleLabel": "Download the DOCX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Explicit hidden-text switches on direct runs of top-level Word paragraphs only. Switch on means hidden is declared. No text, styles, nested content or inherited visibility.\",\n  \"checkedParagraphs\": 2,\n  \"paragraphs\": [\n    {\n      \"paragraph\": 1,\n      \"directHiddenOn\": 2,\n      \"directHiddenOff\": 0\n    }\n  ]\n}\n",
    "interpretation": "Paragraph 1 writes two on switches on separate direct runs; paragraph 2 has no declarations. The report exports counts, not the hidden draft text."
  },
  {
    "tool": "docx-direct-hidden-run-audit",
    "slug": "distinguish-a-hidden-switch-from-an-explicit-off-switch",
    "title": "Distinguish a hidden switch from an explicit off switch",
    "sampleAsset": "/samples/b20-distinguish-a-hidden-switch-from-an-explicit-off-switch.docx",
    "sampleLabel": "Download the DOCX example",
    "input": "Open the example in the tool, download the JSON and compare with the checked output.",
    "expected": "{\n  \"scope\": \"Explicit hidden-text switches on direct runs of top-level Word paragraphs only. Switch on means hidden is declared. No text, styles, nested content or inherited visibility.\",\n  \"checkedParagraphs\": 2,\n  \"paragraphs\": [\n    {\n      \"paragraph\": 1,\n      \"directHiddenOn\": 1,\n      \"directHiddenOff\": 1\n    },\n    {\n      \"paragraph\": 2,\n      \"directHiddenOn\": 0,\n      \"directHiddenOff\": 1\n    }\n  ]\n}\n",
    "interpretation": "Paragraph 1 writes both on and off, and paragraph 2 writes off only. Check styles separately; the report does not infer actual visibility."
  }
] as const;
