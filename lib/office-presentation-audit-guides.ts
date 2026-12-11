export const officePresentationAuditGuides=[
  {
    "tool": "pptx-transition-map",
    "slug": "verify-auto-advance-for-a-kiosk-deck",
    "title": "Verify auto-advance settings for a kiosk deck",
    "sampleAsset": "/samples/b11-verify-auto-advance-for-a-kiosk-deck.pptx",
    "sampleLabel": "Download b11-verify-auto-advance-for-a-kiosk-deck.pptx",
    "input": "Open the sample deck, select Map slide transitions, and review each slide’s timing declarations in the report.",
    "expected": "{\n  \"scope\": \"Stored per-slide transition declarations; not playback timing\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"hidden\": false,\n      \"transition\": {\n        \"effect\": \"fade\",\n        \"speed\": \"med\",\n        \"advanceAfterMs\": 4500,\n        \"advanceOnClick\": false\n      }\n    },\n    {\n      \"slide\": 2,\n      \"hidden\": false,\n      \"transition\": null\n    }\n  ]\n}\n",
    "interpretation": "Slide 1 declares a 4,500 ms timer and advance on click off. Slide 2 has no per-slide transition declarations. This is not a timed presentation rehearsal."
  },
  {
    "tool": "pptx-transition-map",
    "slug": "find-a-hidden-backup-slides-transition",
    "title": "Find a hidden backup slide’s transition",
    "sampleAsset": "/samples/b11-find-a-hidden-backup-slides-transition.pptx",
    "sampleLabel": "Download b11-find-a-hidden-backup-slides-transition.pptx",
    "input": "Open the sample deck, select Map slide transitions, and review each slide’s timing declarations in the report.",
    "expected": "{\n  \"scope\": \"Stored per-slide transition declarations; not playback timing\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"hidden\": false,\n      \"transition\": null\n    },\n    {\n      \"slide\": 2,\n      \"hidden\": true,\n      \"transition\": {\n        \"effect\": \"wipe\",\n        \"speed\": \"fast\",\n        \"advanceAfterMs\": null,\n        \"advanceOnClick\": true\n      }\n    }\n  ]\n}\n",
    "interpretation": "The backup slide is hidden and stores a wipe effect with advance on click enabled. A hidden slide does not necessarily play in a normal slideshow."
  },
  {
    "tool": "xlsx-pane-layout-audit",
    "slug": "check-frozen-labels-in-a-shared-inventory-sheet",
    "title": "Check frozen labels in a shared inventory sheet",
    "sampleAsset": "/samples/b11-check-frozen-labels-in-a-shared-inventory-sheet.xlsx",
    "sampleLabel": "Download b11-check-frozen-labels-in-a-shared-inventory-sheet.xlsx",
    "input": "Open the workbook and select Audit worksheet panes. Check the displayed amounts, units and pane state.",
    "expected": "{\n  \"scope\": \"Stored worksheet pane settings; no cell contents or sheet names\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"views\": [\n        {\n          \"view\": 1,\n          \"pane\": {\n            \"state\": \"frozen\",\n            \"horizontalSplit\": 1,\n            \"verticalSplit\": 2,\n            \"unit\": \"cells\",\n            \"topLeftCell\": \"B3\",\n            \"activePane\": \"bottomRight\"\n          }\n        }\n      ]\n    },\n    {\n      \"sheet\": 2,\n      \"views\": [\n        {\n          \"view\": 1,\n          \"pane\": null\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The first sheet freezes one column and two rows. The second sheet declares a view without a pane. The report does not include sheet names or inventory values."
  },
  {
    "tool": "xlsx-pane-layout-audit",
    "slug": "distinguish-a-scroll-split-from-frozen-sheet-headings",
    "title": "Distinguish a scroll split from frozen sheet headings",
    "sampleAsset": "/samples/b11-distinguish-a-scroll-split-from-frozen-sheet-headings.xlsx",
    "sampleLabel": "Download b11-distinguish-a-scroll-split-from-frozen-sheet-headings.xlsx",
    "input": "Open the workbook and select Audit worksheet panes. Check the displayed amounts, units and pane state.",
    "expected": "{\n  \"scope\": \"Stored worksheet pane settings; no cell contents or sheet names\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"views\": [\n        {\n          \"view\": 1,\n          \"pane\": {\n            \"state\": \"split\",\n            \"horizontalSplit\": 1350.5,\n            \"verticalSplit\": 0,\n            \"unit\": \"twips\",\n            \"topLeftCell\": \"D1\",\n            \"activePane\": \"topRight\"\n          }\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Sheet 1 declares a horizontal scroll split in twips. It is not a request to freeze 1,350 columns. The top-right pane is active."
  },
  {
    "tool": "docx-list-instance-audit",
    "slug": "see-which-paragraphs-share-a-numbered-word-list",
    "title": "See which paragraphs share a numbered Word list",
    "sampleAsset": "/samples/b11-see-which-paragraphs-share-a-numbered-word-list.docx",
    "sampleLabel": "Download b11-see-which-paragraphs-share-a-numbered-word-list.docx",
    "input": "Open the DOCX, select Audit list instances and compare the counts and the declared flags.",
    "expected": "{\n  \"scope\": \"Direct main-body numbered paragraphs only; no text, inherited styles or displayed numbers\",\n  \"numberedParagraphs\": 4,\n  \"disabledParagraphs\": 0,\n  \"instances\": [\n    {\n      \"id\": 1,\n      \"declared\": true,\n      \"levels\": [\n        {\n          \"level\": 0,\n          \"paragraphs\": 2\n        },\n        {\n          \"level\": 1,\n          \"paragraphs\": 1\n        }\n      ]\n    },\n    {\n      \"id\": 2,\n      \"declared\": true,\n      \"levels\": [\n        {\n          \"level\": 0,\n          \"paragraphs\": 1\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Three paragraphs share instance 1, with one nested at level 1. A separate instance is declared for the last paragraph. The report does not reproduce the numbering labels."
  },
  {
    "tool": "docx-list-instance-audit",
    "slug": "spot-a-missing-list-instance-in-an-imported-word-file",
    "title": "Spot a missing list instance in an imported Word file",
    "sampleAsset": "/samples/b11-spot-a-missing-list-instance-in-an-imported-word-file.docx",
    "sampleLabel": "Download b11-spot-a-missing-list-instance-in-an-imported-word-file.docx",
    "input": "Open the DOCX, select Audit list instances and compare the counts and the declared flags.",
    "expected": "{\n  \"scope\": \"Direct main-body numbered paragraphs only; no text, inherited styles or displayed numbers\",\n  \"numberedParagraphs\": 2,\n  \"disabledParagraphs\": 1,\n  \"instances\": [\n    {\n      \"id\": 1,\n      \"declared\": true,\n      \"levels\": [\n        {\n          \"level\": 0,\n          \"paragraphs\": 1\n        }\n      ]\n    },\n    {\n      \"id\": 99,\n      \"declared\": false,\n      \"levels\": [\n        {\n          \"level\": 0,\n          \"paragraphs\": 1\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The intentionally broken sample refers to undeclared instance 99. The last paragraph explicitly disables inherited numbering (instance 0), so it is not included among numbered paragraphs."
  }
] as const;
