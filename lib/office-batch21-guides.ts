export const officeBatch21Guides=[
  {
    "tool": "pptx-master-artwork-audit",
    "slug": "find-a-slide-that-suppresses-master-artwork",
    "title": "Find a slide that suppresses master artwork",
    "sampleAsset": "/samples/b21-find-a-slide-that-suppresses-master-artwork.pptx",
    "sampleLabel": "Download the PPTX example",
    "input": "Start with the training slide and check whether it explicitly hides the artwork inherited from its master. Open the sample and download the JSON report.",
    "expected": "{\n  \"scope\": \"Explicit slide-level master-shape visibility switches only. Null means undeclared. No layout inheritance, artwork, slide names or text.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"showMasterShapes\": false\n    }\n  ]\n}\n",
    "interpretation": "Slide 1 writes the switch off. The report does not verify how the final slide looks."
  },
  {
    "tool": "pptx-master-artwork-audit",
    "slug": "separate-an-explicit-master-artwork-switch-from-an-undeclared-one",
    "title": "Separate an explicit master artwork switch from an undeclared one",
    "sampleAsset": "/samples/b21-separate-an-explicit-master-artwork-switch-from-an-undeclared-one.pptx",
    "sampleLabel": "Download the PPTX example",
    "input": "Compare the intro and detail slide switches before standardizing a deck template. Open the sample and download the JSON report.",
    "expected": "{\n  \"scope\": \"Explicit slide-level master-shape visibility switches only. Null means undeclared. No layout inheritance, artwork, slide names or text.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"showMasterShapes\": true\n    },\n    {\n      \"slide\": 2,\n      \"showMasterShapes\": null\n    }\n  ]\n}\n",
    "interpretation": "Slide 1 writes the switch on. Slide 2 has no slide-level declaration, so it remains null rather than being treated as off."
  },
  {
    "tool": "xlsx-gridline-view-audit",
    "slug": "check-a-screen-view-that-hides-gridlines-but-keeps-headings",
    "title": "Check a screen view that hides gridlines but keeps headings",
    "sampleAsset": "/samples/b21-check-a-screen-view-that-hides-gridlines-but-keeps-headings.xlsx",
    "sampleLabel": "Download the XLSX example",
    "input": "Inspect the inventory template to see which screen decorations are intentionally switched off. Open the sample and download the JSON report.",
    "expected": "{\n  \"scope\": \"Explicit worksheet screen-view gridline and row/column header switches only. Null means undeclared. No print settings, cell values or worksheet names.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"views\": [\n        {\n          \"view\": 1,\n          \"showGridlines\": false,\n          \"showRowColumnHeaders\": true\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The first worksheet view hides gridlines but explicitly keeps row and column headings. Print gridlines are not checked."
  },
  {
    "tool": "xlsx-gridline-view-audit",
    "slug": "distinguish-hidden-worksheet-headings-from-an-unset-gridline-switch",
    "title": "Distinguish hidden worksheet headings from an unset gridline switch",
    "sampleAsset": "/samples/b21-distinguish-hidden-worksheet-headings-from-an-unset-gridline-switch.xlsx",
    "sampleLabel": "Download the XLSX example",
    "input": "Review a presentation worksheet that suppresses headings without setting gridline visibility. Open the sample and download the JSON report.",
    "expected": "{\n  \"scope\": \"Explicit worksheet screen-view gridline and row/column header switches only. Null means undeclared. No print settings, cell values or worksheet names.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"views\": [\n        {\n          \"view\": 1,\n          \"showGridlines\": null,\n          \"showRowColumnHeaders\": false\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Gridlines are null because their switch is absent. Row and column headings are explicitly off."
  },
  {
    "tool": "docx-line-numbering-audit",
    "slug": "check-every-fifth-line-in-a-continuously-numbered-section",
    "title": "Check every fifth line in a continuously numbered section",
    "sampleAsset": "/samples/b21-check-every-fifth-line-in-a-continuously-numbered-section.docx",
    "sampleLabel": "Download the DOCX example",
    "input": "Inspect a manuscript before comparing line-number references with an editor. Open the sample and download the JSON report.",
    "expected": "{\n  \"scope\": \"Explicit Word main-body section line-numbering settings only. Null means undeclared. No rendered line count, paragraph text or inherited settings.\",\n  \"sections\": [\n    {\n      \"section\": 1,\n      \"numbering\": {\n        \"countBy\": 5,\n        \"start\": 1,\n        \"distanceTwips\": 240,\n        \"restart\": \"continuous\"\n      }\n    }\n  ]\n}\n",
    "interpretation": "The only main-body section stores an increment of 5, start of 1, distance of 240 twips and a continuous restart rule. It does not count rendered lines."
  },
  {
    "tool": "docx-line-numbering-audit",
    "slug": "find-a-restarted-chapter-before-an-unconfigured-appendix",
    "title": "Find a restarted chapter before an unconfigured appendix",
    "sampleAsset": "/samples/b21-find-a-restarted-chapter-before-an-unconfigured-appendix.docx",
    "sampleLabel": "Download the DOCX example",
    "input": "Check whether a two-section document stores a numbering configuration in each section. Open the sample and download the JSON report.",
    "expected": "{\n  \"scope\": \"Explicit Word main-body section line-numbering settings only. Null means undeclared. No rendered line count, paragraph text or inherited settings.\",\n  \"sections\": [\n    {\n      \"section\": 1,\n      \"numbering\": {\n        \"countBy\": 2,\n        \"start\": null,\n        \"distanceTwips\": null,\n        \"restart\": \"newSection\"\n      }\n    },\n    {\n      \"section\": 2,\n      \"numbering\": null\n    }\n  ]\n}\n",
    "interpretation": "The first section requests a new-section restart and an increment of 2, with no start or distance written. The appendix has no line-numbering element."
  }
] as const;
