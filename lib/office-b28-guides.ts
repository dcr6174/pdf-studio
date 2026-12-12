export const officeB28Guides=[
  {
    "tool": "docx-text-box-to-txt",
    "slug": "extract-word-callouts-without-body-copy",
    "title": "Extract Word callouts without copying the body",
    "input": "Open the sample and choose Extract text boxes. Inspect the two headings and compare the callout wording without the cover or table.",
    "expected": "Text box 1\nCafé sign-off\nUse the revised edition.\n\nText box 2\nOwner: Ana\n",
    "interpretation": "These separately anchored and inline boxes keep document order, not their relative positions on the page. The compatibility fallback is not read a second time.",
    "sampleAsset": "/samples/office-b28/extract-editor-callouts.docx",
    "sampleLabel": "Download the Office example"
  },
  {
    "tool": "docx-text-box-to-txt",
    "slug": "retain-line-breaks-in-an-extracted-word-box",
    "title": "Retain line breaks in a Word text box",
    "input": "Extract the sample and open the downloaded TXT as UTF-8. Check the Telugu line and both English lines before moving the note to a plain-text system.",
    "expected": "Text box 1\nతెలుగు\nConfirm the receipt.\nPlease check again tomorrow.\n",
    "interpretation": "An explicit run break and a paragraph break each become a line break. Font, frame appearance and layout do not travel with the text.",
    "sampleAsset": "/samples/office-b28/multilingual-handoff-box.docx",
    "sampleLabel": "Download the Office example"
  },
  {
    "tool": "xlsx-number-format-profile",
    "slug": "spot-a-custom-format-in-a-shared-excel-tab",
    "title": "Spot a custom number format in a shared Excel tab",
    "input": "Profile worksheet 2. Check that two cells show built-in ID 9, one shows custom ID 164, and one has no explicit style.",
    "expected": "{\n  \"worksheet\": 2,\n  \"storedCells\": 4,\n  \"withoutExplicitStyle\": 1,\n  \"formats\": [\n    {\n      \"id\": 9,\n      \"source\": \"built-in ID\",\n      \"count\": 2\n    },\n    {\n      \"id\": 164,\n      \"source\": \"custom definition\",\n      \"count\": 1\n    }\n  ]\n}",
    "interpretation": "The report omits cell values, addresses and format strings. The unstyled stored cell is deliberately not classed as General.",
    "sampleAsset": "/samples/office-b28/audit-percent-and-custom.xlsx",
    "sampleLabel": "Download the Office example"
  },
  {
    "tool": "xlsx-number-format-profile",
    "slug": "distinguish-explicit-and-missing-excel-cell-styles",
    "title": "Distinguish explicit and missing Excel cell styles",
    "input": "Profile worksheet 1 and look for explicit General ID 0, date ID 14, and the separate count of two cells with no style reference.",
    "expected": "{\n  \"worksheet\": 1,\n  \"storedCells\": 4,\n  \"withoutExplicitStyle\": 2,\n  \"formats\": [\n    {\n      \"id\": 0,\n      \"source\": \"built-in ID\",\n      \"count\": 1\n    },\n    {\n      \"id\": 14,\n      \"source\": \"built-in ID\",\n      \"count\": 1\n    }\n  ]\n}",
    "interpretation": "The IDs are declared in stored styles. This is not a simulation of Excel’s effective number display, row or column defaults, or locale.",
    "sampleAsset": "/samples/office-b28/separate-default-date.xlsx",
    "sampleLabel": "Download the Office example"
  },
  {
    "tool": "pptx-animated-slide-finder",
    "slug": "find-slide-object-animation-not-transitions",
    "title": "Find slide-object animation, not transitions",
    "input": "Scan both slides. Verify slide 2 is the only match. Compare its click and with-effect counts.",
    "expected": "{\n  \"slidesReviewed\": 2,\n  \"slides\": [\n    {\n      \"slide\": 2,\n      \"hidden\": false,\n      \"behaviorCount\": 2,\n      \"starts\": {\n        \"clickEffect\": 1,\n        \"withEffect\": 1,\n        \"afterEffect\": 0,\n        \"notClassified\": 0\n      }\n    }\n  ]\n}",
    "interpretation": "Slide 1 contains a transition, but no animation behavior. Each output count refers to saved behavior declarations, not a prediction of how many effects viewers will see.",
    "sampleAsset": "/samples/office-b28/transition-is-not-animation.pptx",
    "sampleLabel": "Download the Office example"
  },
  {
    "tool": "pptx-animated-slide-finder",
    "slug": "find-animation-on-a-hidden-backup-slide",
    "title": "Find animation on a hidden backup slide",
    "input": "Scan both slides. Check that slide 1 is marked hidden and its second behavior is not classified.",
    "expected": "{\n  \"slidesReviewed\": 2,\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"hidden\": true,\n      \"behaviorCount\": 2,\n      \"starts\": {\n        \"clickEffect\": 0,\n        \"withEffect\": 0,\n        \"afterEffect\": 1,\n        \"notClassified\": 1\n      }\n    }\n  ]\n}",
    "interpretation": "A hidden slide can still contain a timing tree. The unclassified entry lacks one of the three recognized start-group labels; playback time is not inferred.",
    "sampleAsset": "/samples/office-b28/hidden-animation-check.pptx",
    "sampleLabel": "Download the Office example"
  }
] as const;
