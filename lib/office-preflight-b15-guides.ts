export const officePreflightB15Guides=[
  {
    "tool": "pptx-legacy-comment-count",
    "slug": "locate-two-legacy-comments-before-sharing-a-deck",
    "title": "Locate two legacy comments before sharing a deck",
    "sampleAsset": "/samples/b15-locate-two-legacy-comments-before-sharing-a-deck.pptx",
    "sampleLabel": "Download b15-locate-two-legacy-comments-before-sharing-a-deck.pptx",
    "input": "Open the downloaded example in the tool. Download its report and compare the highlighted declarations with the checked JSON.",
    "expected": "{\n  \"scope\": \"Legacy slide comment parts only; excludes modern threads, author names, dates and comment text.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"legacyPartPresent\": false,\n      \"storedComments\": 0\n    },\n    {\n      \"slide\": 2,\n      \"legacyPartPresent\": true,\n      \"storedComments\": 2\n    },\n    {\n      \"slide\": 3,\n      \"legacyPartPresent\": false,\n      \"storedComments\": 0\n    }\n  ]\n}\n",
    "interpretation": "Only slide 2 contains legacy entries. The other slides have no legacy part; the report does not tell you whether a different commenting system was used."
  },
  {
    "tool": "pptx-legacy-comment-count",
    "slug": "distinguish-an-empty-comment-part-from-one-entry",
    "title": "Distinguish an empty comment part from one entry",
    "sampleAsset": "/samples/b15-distinguish-an-empty-comment-part-from-one-entry.pptx",
    "sampleLabel": "Download b15-distinguish-an-empty-comment-part-from-one-entry.pptx",
    "input": "Open the downloaded example in the tool. Download its report and compare the highlighted declarations with the checked JSON.",
    "expected": "{\n  \"scope\": \"Legacy slide comment parts only; excludes modern threads, author names, dates and comment text.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"legacyPartPresent\": true,\n      \"storedComments\": 0\n    },\n    {\n      \"slide\": 2,\n      \"legacyPartPresent\": true,\n      \"storedComments\": 1\n    }\n  ]\n}\n",
    "interpretation": "Slide 1 has a linked legacy part with zero entries, whereas slide 2 has one saved entry. Neither comment content nor its author is exported."
  },
  {
    "tool": "xlsx-print-margins-audit",
    "slug": "compare-margins-across-two-printed-worksheets",
    "title": "Compare margins across two printed worksheets",
    "sampleAsset": "/samples/b15-compare-margins-across-two-printed-worksheets.xlsx",
    "sampleLabel": "Download b15-compare-margins-across-two-printed-worksheets.xlsx",
    "input": "Open the downloaded example in the tool. Download its report and compare the highlighted declarations with the checked JSON.",
    "expected": "{\n  \"scope\": \"Stored worksheet margins only; inches, no inferred defaults, page layout or sheet data.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"marginsInches\": {\n        \"left\": 0.75,\n        \"right\": 0.25,\n        \"top\": 0.5,\n        \"bottom\": 0.5,\n        \"header\": 0.15,\n        \"footer\": 0.15\n      }\n    },\n    {\n      \"sheet\": 2,\n      \"marginsInches\": {\n        \"left\": 1,\n        \"right\": 1,\n        \"top\": 0.6,\n        \"bottom\": 0.6,\n        \"header\": 0.2,\n        \"footer\": 0.2\n      }\n    }\n  ]\n}\n",
    "interpretation": "The first sheet stores asymmetric side margins; the second stores equal 1-inch side margins. Use the workbook print preview to judge the visual result."
  },
  {
    "tool": "xlsx-print-margins-audit",
    "slug": "tell-undeclared-margins-from-an-explicit-zero",
    "title": "Tell undeclared margins from an explicit zero",
    "sampleAsset": "/samples/b15-tell-undeclared-margins-from-an-explicit-zero.xlsx",
    "sampleLabel": "Download b15-tell-undeclared-margins-from-an-explicit-zero.xlsx",
    "input": "Open the downloaded example in the tool. Download its report and compare the highlighted declarations with the checked JSON.",
    "expected": "{\n  \"scope\": \"Stored worksheet margins only; inches, no inferred defaults, page layout or sheet data.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"marginsInches\": null\n    },\n    {\n      \"sheet\": 2,\n      \"marginsInches\": {\n        \"left\": 0,\n        \"right\": 0.4,\n        \"top\": 0.5,\n        \"bottom\": 0.5,\n        \"header\": 0.1,\n        \"footer\": 0.1\n      }\n    }\n  ]\n}\n",
    "interpretation": "Sheet 1 has no stored margin element. Sheet 2 explicitly stores a 0-inch left margin; the tool does not substitute a printer or spreadsheet default."
  },
  {
    "tool": "docx-proofing-language-audit",
    "slug": "check-direct-script-language-tags-in-a-multilingual-note",
    "title": "Check direct script language tags in a multilingual note",
    "sampleAsset": "/samples/b15-check-direct-script-language-tags-in-a-multilingual-note.docx",
    "sampleLabel": "Download b15-check-direct-script-language-tags-in-a-multilingual-note.docx",
    "input": "Open the downloaded example in the tool. Download its report and compare the highlighted declarations with the checked JSON.",
    "expected": "{\n  \"scope\": \"Direct retained main-body run declarations only; no text, inherited styles, headers or effective proofing.\",\n  \"checkedRuns\": 3,\n  \"directLanguageRuns\": 2,\n  \"noProofOn\": 0,\n  \"noProofOff\": 0,\n  \"languages\": {\n    \"latin\": [\n      {\n        \"tag\": \"en-gb\",\n        \"runs\": 2\n      }\n    ],\n    \"eastAsia\": [\n      {\n        \"tag\": \"ja-jp\",\n        \"runs\": 1\n      }\n    ],\n    \"bidi\": [\n      {\n        \"tag\": \"ar-sa\",\n        \"runs\": 1\n      }\n    ]\n  }\n}\n",
    "interpretation": "Both Latin language tags normalize to en-gb. Japanese and Arabic are counted in their separate script columns; the third run has no direct declaration."
  },
  {
    "tool": "docx-proofing-language-audit",
    "slug": "audit-no-proof-switches-without-counting-deleted-text",
    "title": "Audit no-proof switches without counting deleted text",
    "sampleAsset": "/samples/b15-audit-no-proof-switches-without-counting-deleted-text.docx",
    "sampleLabel": "Download b15-audit-no-proof-switches-without-counting-deleted-text.docx",
    "input": "Open the downloaded example in the tool. Download its report and compare the highlighted declarations with the checked JSON.",
    "expected": "{\n  \"scope\": \"Direct retained main-body run declarations only; no text, inherited styles, headers or effective proofing.\",\n  \"checkedRuns\": 2,\n  \"directLanguageRuns\": 1,\n  \"noProofOn\": 1,\n  \"noProofOff\": 1,\n  \"languages\": {\n    \"latin\": [\n      {\n        \"tag\": \"fr-fr\",\n        \"runs\": 1\n      }\n    ],\n    \"eastAsia\": [],\n    \"bidi\": []\n  }\n}\n",
    "interpretation": "One kept run excludes proofing and one explicitly clears that setting. The deleted run is not counted. These are direct declarations, not Word’s effective proofing behavior."
  }
] as const;
