export const officeBatch17Guides=[
  {
    "tool": "pptx-slide-visibility-audit",
    "slug": "find-a-hidden-backup-slide-in-a-presenter-file",
    "title": "Find a hidden backup slide in a presenter file",
    "sampleAsset": "/samples/b17-find-a-hidden-backup-slide-in-a-presenter-file.pptx",
    "sampleLabel": "Download b17-find-a-hidden-backup-slide-in-a-presenter-file.pptx",
    "input": "Open the downloaded example locally, run the audit, then compare your saved JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Stored slide show flags in presentation order. Null means not explicitly declared; excludes custom shows, slide content and names.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"show\": false\n    },\n    {\n      \"slide\": 2,\n      \"show\": null\n    }\n  ]\n}\n",
    "interpretation": "Check the deck inventory before handing a presentation to a colleague. Slide 1 is explicitly hidden; slides with no saved flag remain null."
  },
  {
    "tool": "pptx-slide-visibility-audit",
    "slug": "tell-an-explicitly-shown-slide-from-an-undeclared-slide",
    "title": "Tell an explicitly shown slide from an undeclared slide",
    "sampleAsset": "/samples/b17-tell-an-explicitly-shown-slide-from-an-undeclared-slide.pptx",
    "sampleLabel": "Download b17-tell-an-explicitly-shown-slide-from-an-undeclared-slide.pptx",
    "input": "Open the downloaded example locally, run the audit, then compare your saved JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Stored slide show flags in presentation order. Null means not explicitly declared; excludes custom shows, slide content and names.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"show\": true\n    },\n    {\n      \"slide\": 2,\n      \"show\": null\n    }\n  ]\n}\n",
    "interpretation": "Compare a directly enabled slide with slides whose show flag is absent. True means explicitly shown; null is not the same as hidden."
  },
  {
    "tool": "xlsx-validation-scope-audit",
    "slug": "locate-two-noncontiguous-drop-down-ranges-in-a-template",
    "title": "Locate two noncontiguous drop down ranges in a template",
    "sampleAsset": "/samples/b17-locate-two-noncontiguous-drop-down-ranges-in-a-template.xlsx",
    "sampleLabel": "Download b17-locate-two-noncontiguous-drop-down-ranges-in-a-template.xlsx",
    "input": "Open the downloaded example locally, run the audit, then compare your saved JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Standard worksheet data validation types and stored A1 ranges only. No formula, allowed value, prompt, sheet name or cell value is exported.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"rules\": [\n        {\n          \"type\": \"list\",\n          \"ranges\": [\n            \"A2:A10\",\n            \"C2:C10\"\n          ]\n        }\n      ]\n    },\n    {\n      \"sheet\": 2,\n      \"rules\": []\n    }\n  ]\n}\n",
    "interpretation": "An intake template declares one list rule over two ranges. Both ranges belong to the same rule; no choices or cell data are exposed."
  },
  {
    "tool": "xlsx-validation-scope-audit",
    "slug": "find-the-date-and-whole-number-rules-before-reusing-a-sheet",
    "title": "Find the date and whole number rules before reusing a sheet",
    "sampleAsset": "/samples/b17-find-the-date-and-whole-number-rules-before-reusing-a-sheet.xlsx",
    "sampleLabel": "Download b17-find-the-date-and-whole-number-rules-before-reusing-a-sheet.xlsx",
    "input": "Open the downloaded example locally, run the audit, then compare your saved JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Standard worksheet data validation types and stored A1 ranges only. No formula, allowed value, prompt, sheet name or cell value is exported.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"rules\": [\n        {\n          \"type\": \"date\",\n          \"ranges\": [\n            \"B5:B9\"\n          ]\n        },\n        {\n          \"type\": \"whole\",\n          \"ranges\": [\n            \"D7\"\n          ]\n        }\n      ]\n    },\n    {\n      \"sheet\": 2,\n      \"rules\": []\n    }\n  ]\n}\n",
    "interpretation": "A review workbook shows date and whole-number checks in separate cells. Use the report to locate those cells without copying any allowed values."
  },
  {
    "tool": "docx-direct-tab-stop-audit",
    "slug": "find-dot-leaders-in-a-manually-aligned-word-section",
    "title": "Find dot leaders in a manually aligned word section",
    "sampleAsset": "/samples/b17-find-dot-leaders-in-a-manually-aligned-word-section.docx",
    "sampleLabel": "Download b17-find-dot-leaders-in-a-manually-aligned-word-section.docx",
    "input": "Open the downloaded example locally, run the audit, then compare your saved JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Direct tab declarations on top-level Word body paragraphs, in saved order. No text, style inheritance, default tabs or rendered positions.\",\n  \"checkedParagraphs\": 2,\n  \"paragraphs\": [\n    {\n      \"paragraph\": 1,\n      \"stops\": [\n        {\n          \"positionTwips\": 1440,\n          \"alignment\": \"right\",\n          \"leader\": \"dot\"\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "A hand-built listing sets a right-aligned stop at 1,440 twips (one inch), with dots. Direct formatting entries are reported without the paragraph text."
  },
  {
    "tool": "docx-direct-tab-stop-audit",
    "slug": "spot-a-cleared-tab-and-a-decimal-stop-in-a-word-template",
    "title": "Spot a cleared tab and a decimal stop in a word template",
    "sampleAsset": "/samples/b17-spot-a-cleared-tab-and-a-decimal-stop-in-a-word-template.docx",
    "sampleLabel": "Download b17-spot-a-cleared-tab-and-a-decimal-stop-in-a-word-template.docx",
    "input": "Open the downloaded example locally, run the audit, then compare your saved JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Direct tab declarations on top-level Word body paragraphs, in saved order. No text, style inheritance, default tabs or rendered positions.\",\n  \"checkedParagraphs\": 2,\n  \"paragraphs\": [\n    {\n      \"paragraph\": 1,\n      \"stops\": [\n        {\n          \"positionTwips\": 720,\n          \"alignment\": \"clear\",\n          \"leader\": null\n        },\n        {\n          \"positionTwips\": 2160,\n          \"alignment\": \"decimal\",\n          \"leader\": null\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The first entry clears a stop at 720 twips; the second declares a decimal stop at 2,160 twips. Null means the leader attribute is absent."
  }
] as const;
