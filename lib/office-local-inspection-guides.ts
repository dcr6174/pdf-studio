export const officeInspectionGuides=[
 {
  "tool": "pptx-slide-outline",
  "slug": "move-a-workshop-deck-into-an-editable-agenda",
  "title": "Turn workshop slides into an editable agenda",
  "sampleAsset": "/samples/office-workshop-outline-v1.pptx",
  "sampleLabel": "Download workshop deck",
  "input": "Choose the sample PPTX and select Extract outline. Download the plain text and open it in a notes app.",
  "expected": "Slide 1: Workshop plan\n• Set up the room\n• Check tool kits\n\nSlide 2: Wrap-up\n• Return the signs\n",
  "interpretation": "The workshop and wrap-up remain separate sections. Paste them into an agenda and add timing there. The deck’s design is not reproduced."
 },
 {
  "tool": "pptx-slide-outline",
  "slug": "verify-slide-order-with-an-editable-outline",
  "title": "Check slide order and spot a hidden slide before presenting",
  "sampleAsset": "/samples/office-reordered-budget-v1.pptx",
  "sampleLabel": "Download reordered budget deck",
  "input": "Choose the reordered deck. Its budget slide was moved ahead of the hidden archive slide. Extract the outline to see which one is listed first.",
  "expected": "Slide 1: Budget café\n• Check the dated notes\n\nSlide 2 [hidden]: Archive\n• Compare last month\n",
  "interpretation": "Budget café comes first even though its internal part is slide2.xml. Archive is still included and marked hidden; review that slide in PowerPoint before sharing the actual deck."
 },
 {
  "tool": "xlsx-formula-inventory",
  "slug": "locate-budget-formulas-before-overwriting-cells",
  "title": "Locate budget formulas before pasting over cells",
  "sampleAsset": "/samples/office-budget-formulas-v1.xlsx",
  "sampleLabel": "Download sample budget XLSX",
  "input": "Choose the workbook and select Find formula records. Compare the Budget and Archive rows in the result.",
  "expected": "{\n  \"formulaRecords\": 2,\n  \"sheets\": [\n    {\n      \"name\": \"Budget\",\n      \"state\": \"visible\",\n      \"formulaRecords\": 2,\n      \"kinds\": {\n        \"normal\": 2,\n        \"shared\": 0,\n        \"array\": 0,\n        \"dataTable\": 0,\n        \"other\": 0\n      },\n      \"firstLocations\": [\n        \"B2\",\n        \"C2\"\n      ],\n      \"omittedLocations\": 0\n    },\n    {\n      \"name\": \"Archive\",\n      \"state\": \"visible\",\n      \"formulaRecords\": 0,\n      \"kinds\": {\n        \"normal\": 0,\n        \"shared\": 0,\n        \"array\": 0,\n        \"dataTable\": 0,\n        \"other\": 0\n      },\n      \"firstLocations\": [],\n      \"omittedLocations\": 0\n    }\n  ]\n}\n",
  "interpretation": "Check the Budget tab before pasting over B2 or C2. B1 contains only a value and Archive has no stored formula records. This does not validate the math."
 },
 {
  "tool": "xlsx-formula-inventory",
  "slug": "find-array-formula-anchor-on-a-hidden-sheet",
  "title": "Find an array formula anchor on a hidden worksheet",
  "sampleAsset": "/samples/office-hidden-array-formula-v1.xlsx",
  "sampleLabel": "Download hidden calculation example",
  "input": "Choose the workbook and open the report. It contains a visible Source sheet and a hidden Calculations sheet with a B1:B2 array formula.",
  "expected": "{\n  \"formulaRecords\": 1,\n  \"sheets\": [\n    {\n      \"name\": \"Source\",\n      \"state\": \"visible\",\n      \"formulaRecords\": 0,\n      \"kinds\": {\n        \"normal\": 0,\n        \"shared\": 0,\n        \"array\": 0,\n        \"dataTable\": 0,\n        \"other\": 0\n      },\n      \"firstLocations\": [],\n      \"omittedLocations\": 0\n    },\n    {\n      \"name\": \"Calculations\",\n      \"state\": \"hidden\",\n      \"formulaRecords\": 1,\n      \"kinds\": {\n        \"normal\": 0,\n        \"shared\": 0,\n        \"array\": 1,\n        \"dataTable\": 0,\n        \"other\": 0\n      },\n      \"firstLocations\": [\n        \"B1\"\n      ],\n      \"omittedLocations\": 0\n    }\n  ]\n}\n",
  "interpretation": "The report counts the formula anchor at B1 once, not every covered cell. Unhide Calculations in a spreadsheet editor if you need to inspect the array or its outputs."
 },
 {
  "tool": "docx-revision-audit",
  "slug": "spot-unaccepted-word-edits-before-sharing",
  "title": "Spot an unaccepted insertion and deletion before sharing a Word file",
  "sampleAsset": "/samples/office-shipment-revisions-v1.docx",
  "sampleLabel": "Download sample shipment draft",
  "input": "Choose the sample draft and select Check revision markers. The opening paragraph contains a replacement saved as two tracked markers.",
  "expected": "{\n  \"scope\": \"Main document body only\",\n  \"markerCount\": 2,\n  \"counts\": {\n    \"insertions\": 1,\n    \"deletions\": 1,\n    \"moveFrom\": 0,\n    \"moveTo\": 0,\n    \"propertyChanges\": 0,\n    \"cellChanges\": 0\n  },\n  \"firstLocations\": [\n    {\n      \"bodyBlock\": 1,\n      \"marker\": \"del\"\n    },\n    {\n      \"bodyBlock\": 1,\n      \"marker\": \"ins\"\n    }\n  ],\n  \"omittedLocations\": 0\n}\n",
  "interpretation": "Two markers appear in the first body block. Open the original in Word and use Review → Track Changes to accept or reject them. Rejecting or accepting is not done by this audit."
 },
 {
  "tool": "docx-revision-audit",
  "slug": "check-for-format-only-word-revisions",
  "title": "Check whether a Word draft still stores a tracked formatting change",
  "sampleAsset": "/samples/office-agenda-properties-v1.docx",
  "sampleLabel": "Download sample formatted agenda",
  "input": "Choose the agenda. It has a paragraph property change without a tracked insertion or deletion. Check revision markers.",
  "expected": "{\n  \"scope\": \"Main document body only\",\n  \"markerCount\": 1,\n  \"counts\": {\n    \"insertions\": 0,\n    \"deletions\": 0,\n    \"moveFrom\": 0,\n    \"moveTo\": 0,\n    \"propertyChanges\": 1,\n    \"cellChanges\": 0\n  },\n  \"firstLocations\": [\n    {\n      \"bodyBlock\": 1,\n      \"marker\": \"pPrChange\"\n    }\n  ],\n  \"omittedLocations\": 0\n}\n",
  "interpretation": "The document can show no insertions or deletions and still contain a stored formatting revision. Check formatting changes in Word’s Review settings. This report does not examine headers or comments."
 }
] as const;
