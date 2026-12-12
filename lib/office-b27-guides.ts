export const officeB27Guides=[
  {
    "tool": "docx-table-to-csv",
    "slug": "share-only-the-second-word-table",
    "title": "Share only the second Word table",
    "sampleAsset": "/samples/office-b27/second-table-owners.docx",
    "sampleLabel": "Download the Office example",
    "input": "Choose table 2, then export CSV. Import the file in a spreadsheet as UTF-8 text, and check that the status label with a comma remains one cell.",
    "expected": "Owner,Status\r\nCatarina,\"Café, ready\"\r\nAna,\"Review \"\"two\"\"\"\r\n",
    "interpretation": "The cover table and body paragraphs are not copied. CSV quoting protects cell boundaries; it does not preserve colors or Word styles."
  },
  {
    "tool": "docx-table-to-csv",
    "slug": "preserve-a-multiline-word-cell-in-a-csv-import",
    "title": "Preserve a multiline Word cell in a CSV import",
    "sampleAsset": "/samples/office-b27/keep-paragraphs-in-cell.docx",
    "sampleLabel": "Download the Office example",
    "input": "Keep table 1. After downloading, import with comma delimiter and double-quote text handling. Verify that the Telugu row has two text lines within the same Handoff cell.",
    "expected": "Region,Handoff\r\nతెలుగు,\"Inventory checked\nConfirm by Friday\"\r\nZürich,\r\n",
    "interpretation": "Line breaks between cell paragraphs are stored inside one quoted CSV field. The final empty cell remains empty rather than disappearing."
  },
  {
    "tool": "xlsx-cell-hyperlink-audit",
    "slug": "review-two-kinds-of-spreadsheet-links",
    "title": "Review two kinds of spreadsheet links",
    "sampleAsset": "/samples/office-b27/external-and-internal-links.xlsx",
    "sampleLabel": "Download the Office example",
    "input": "Choose worksheet 2, then export the JSON report. Compare A2 with the internal destination reported for the range B4:B5.",
    "expected": "{\n  \"worksheet\": 2,\n  \"links\": [\n    {\n      \"cells\": \"A2\",\n      \"kind\": \"external\",\n      \"target\": \"https://example.invalid/manual?q=ready&v=1\",\n      \"location\": null\n    },\n    {\n      \"cells\": \"B4:B5\",\n      \"kind\": \"internal\",\n      \"target\": null,\n      \"location\": \"'Draft'!A1\"\n    }\n  ]\n}",
    "interpretation": "The tool classifies stored declarations without opening external sites, resolving names, or reporting link labels or cell data."
  },
  {
    "tool": "xlsx-cell-hyperlink-audit",
    "slug": "separate-missing-sheet-destinations-from-local-references",
    "title": "Separate missing sheet destinations from local references",
    "sampleAsset": "/samples/office-b27/incomplete-link-review.xlsx",
    "sampleLabel": "Download the Office example",
    "input": "Inspect worksheet 1 and download the JSON. Check which cell needs a link repaired and which has a stored internal target.",
    "expected": "{\n  \"worksheet\": 1,\n  \"links\": [\n    {\n      \"cells\": \"C3\",\n      \"kind\": \"unresolved\",\n      \"target\": null,\n      \"location\": null\n    },\n    {\n      \"cells\": \"D5\",\n      \"kind\": \"internal\",\n      \"target\": null,\n      \"location\": \"Summary!B10\"\n    }\n  ]\n}",
    "interpretation": "An internal target is a declaration, not proof that the named sheet or cell exists. This synthetic file intentionally has a missing relationship and may not open in every spreadsheet editor. An unresolved link is not an invitation to look for a similarly named entry."
  },
  {
    "tool": "pptx-slide-picture-export",
    "slug": "collect-an-image-used-twice-on-one-slide",
    "title": "Collect an image used twice on one slide",
    "sampleAsset": "/samples/office-b27/reused-slides-artwork.pptx",
    "sampleLabel": "Download the Office example",
    "input": "Choose slide 1 and download the ZIP. The blue illustration appears twice on the slide but should only be archived once.",
    "expected": "{\n  \"slide\": 1,\n  \"files\": [\n    \"picture-01.png\"\n  ],\n  \"reusedPlacements\": 1,\n  \"skippedPlacements\": 0\n}",
    "interpretation": "The archive contains one original picture file, not two screenshots. There is no attempt to reproduce cropping, rotation, scale or slide effects."
  },
  {
    "tool": "pptx-slide-picture-export",
    "slug": "exclude-linked-pictures-from-a-selected-slide-handoff",
    "title": "Exclude linked pictures from a selected slide handoff",
    "sampleAsset": "/samples/office-b27/selected-slide-only-pictures.pptx",
    "sampleLabel": "Download the Office example",
    "input": "Choose slide 2 and export its pictures. Verify the ZIP has one JPEG and no artwork from slide 1. Note the skipped linked item in the report.",
    "expected": "{\n  \"slide\": 2,\n  \"files\": [\n    \"picture-01.jpg\"\n  ],\n  \"reusedPlacements\": 0,\n  \"skippedPlacements\": 1\n}",
    "interpretation": "The original embedded JPEG is copied exactly. It can contain its original metadata; export is not a privacy scrub. External linked images are never requested."
  }
] as const;
