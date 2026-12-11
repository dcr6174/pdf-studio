export const officeStructureGuides=[
  {
    "tool": "pptx-section-inventory",
    "slug": "count-two-stored-sections-before-handing-off-a-deck",
    "title": "Count two stored sections before handing off a deck",
    "sampleAsset": "/samples/b13-count-two-stored-sections-before-handing-off-a-deck.pptx",
    "sampleLabel": "Download b13-count-two-stored-sections-before-handing-off-a-deck.pptx",
    "input": "Choose this sample in the tool. Run the audit, then compare the displayed and downloaded JSON against the worked result.",
    "expected": "{\n  \"scope\": \"Stored PowerPoint 2010 section list only; titles, content and section names omitted.\",\n  \"slideCount\": 4,\n  \"sections\": [\n    {\n      \"section\": 1,\n      \"slides\": [\n        1,\n        2\n      ]\n    },\n    {\n      \"section\": 2,\n      \"slides\": [\n        3,\n        4\n      ]\n    }\n  ],\n  \"unassignedSlides\": []\n}\n",
    "interpretation": "Slides 1 and 2 belong to the first section; slides 3 and 4 belong to the second. The audit uses deck order, not XML file numbering, and omits section names."
  },
  {
    "tool": "pptx-section-inventory",
    "slug": "spot-an-appended-slide-without-a-section",
    "title": "Spot an appended slide without a section",
    "sampleAsset": "/samples/b13-spot-an-appended-slide-without-a-section.pptx",
    "sampleLabel": "Download b13-spot-an-appended-slide-without-a-section.pptx",
    "input": "Choose this sample in the tool. Run the audit, then compare the displayed and downloaded JSON against the worked result.",
    "expected": "{\n  \"scope\": \"Stored PowerPoint 2010 section list only; titles, content and section names omitted.\",\n  \"slideCount\": 3,\n  \"sections\": [\n    {\n      \"section\": 1,\n      \"slides\": [\n        1,\n        2\n      ]\n    }\n  ],\n  \"unassignedSlides\": [\n    3\n  ]\n}\n",
    "interpretation": "The imported deck has three slides but only its first two are recorded under a section. Check PowerPoint’s section controls for slide 3 instead of assuming a new slide inherited a label."
  },
  {
    "tool": "xlsx-print-break-inventory",
    "slug": "separate-row-and-column-breaks-in-an-inventory-workbook",
    "title": "Separate row and column breaks in an inventory workbook",
    "sampleAsset": "/samples/b13-separate-row-and-column-breaks-in-an-inventory-workbook.xlsx",
    "sampleLabel": "Download b13-separate-row-and-column-breaks-in-an-inventory-workbook.xlsx",
    "input": "Choose this sample in the tool. Run the audit, then compare the displayed and downloaded JSON against the worked result.",
    "expected": "{\n  \"scope\": \"Stored worksheet page break records only. No print area, computed pagination, sheet names or cell values.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"rowBreaks\": [\n        {\n          \"after\": 12,\n          \"spanStart\": 1,\n          \"spanEnd\": 16384,\n          \"manual\": true,\n          \"pivot\": false\n        }\n      ],\n      \"columnBreaks\": [\n        {\n          \"after\": 3,\n          \"spanStart\": 1,\n          \"spanEnd\": 1048576,\n          \"manual\": true,\n          \"pivot\": false\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The row break follows row 12 across all columns. The column break follows column C across all rows. Print scaling can alter actual pages; review a print preview before sending the workbook."
  },
  {
    "tool": "xlsx-print-break-inventory",
    "slug": "identify-a-flagged-partial-break-on-a-hidden-sheet",
    "title": "Identify a flagged partial break on a hidden sheet",
    "sampleAsset": "/samples/b13-identify-a-flagged-partial-break-on-a-hidden-sheet.xlsx",
    "sampleLabel": "Download b13-identify-a-flagged-partial-break-on-a-hidden-sheet.xlsx",
    "input": "Choose this sample in the tool. Run the audit, then compare the displayed and downloaded JSON against the worked result.",
    "expected": "{\n  \"scope\": \"Stored worksheet page break records only. No print area, computed pagination, sheet names or cell values.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"rowBreaks\": [],\n      \"columnBreaks\": []\n    },\n    {\n      \"sheet\": 2,\n      \"rowBreaks\": [\n        {\n          \"after\": 24,\n          \"spanStart\": 2,\n          \"spanEnd\": 5,\n          \"manual\": false,\n          \"pivot\": true\n        }\n      ],\n      \"columnBreaks\": []\n    }\n  ]\n}\n",
    "interpretation": "The second sheet stores a pivot-flagged break after row 24 across columns B through E. It is not marked manual; the report does not infer why the break is present or whether it prints."
  },
  {
    "tool": "docx-section-header-footer-map",
    "slug": "find-a-previous-section-header-in-a-word-report",
    "title": "Find a previous-section header in a Word report",
    "sampleAsset": "/samples/b13-find-a-previous-section-header-in-a-word-report.docx",
    "sampleLabel": "Download b13-find-a-previous-section-header-in-a-word-report.docx",
    "input": "Choose this sample in the tool. Run the audit, then compare the displayed and downloaded JSON against the worked result.",
    "expected": "{\n  \"scope\": \"Direct main-body section references and candidate previous-section lineage. Does not determine rendered pages, settings or target contents.\",\n  \"sections\": [\n    {\n      \"section\": 1,\n      \"headers\": [\n        {\n          \"variant\": \"default\",\n          \"state\": \"direct-reference\",\n          \"sourceSection\": 1\n        },\n        {\n          \"variant\": \"first\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        },\n        {\n          \"variant\": \"even\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        }\n      ],\n      \"footers\": [\n        {\n          \"variant\": \"default\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        },\n        {\n          \"variant\": \"first\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        },\n        {\n          \"variant\": \"even\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        }\n      ]\n    },\n    {\n      \"section\": 2,\n      \"headers\": [\n        {\n          \"variant\": \"default\",\n          \"state\": \"candidate-inherited-reference\",\n          \"sourceSection\": 1\n        },\n        {\n          \"variant\": \"first\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        },\n        {\n          \"variant\": \"even\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        }\n      ],\n      \"footers\": [\n        {\n          \"variant\": \"default\",\n          \"state\": \"direct-reference\",\n          \"sourceSection\": 2\n        },\n        {\n          \"variant\": \"first\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        },\n        {\n          \"variant\": \"even\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Section 1 has a default header. Section 2 has no new default header reference, so section 1 is its candidate source. Section 2 declares a new default footer. Verify actual pages and Link to Previous in Word."
  },
  {
    "tool": "docx-section-header-footer-map",
    "slug": "tell-a-new-default-header-from-a-carried-cover-reference",
    "title": "Tell a new default header from a carried cover reference",
    "sampleAsset": "/samples/b13-tell-a-new-default-header-from-a-carried-cover-reference.docx",
    "sampleLabel": "Download b13-tell-a-new-default-header-from-a-carried-cover-reference.docx",
    "input": "Choose this sample in the tool. Run the audit, then compare the displayed and downloaded JSON against the worked result.",
    "expected": "{\n  \"scope\": \"Direct main-body section references and candidate previous-section lineage. Does not determine rendered pages, settings or target contents.\",\n  \"sections\": [\n    {\n      \"section\": 1,\n      \"headers\": [\n        {\n          \"variant\": \"default\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        },\n        {\n          \"variant\": \"first\",\n          \"state\": \"direct-reference\",\n          \"sourceSection\": 1\n        },\n        {\n          \"variant\": \"even\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        }\n      ],\n      \"footers\": [\n        {\n          \"variant\": \"default\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        },\n        {\n          \"variant\": \"first\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        },\n        {\n          \"variant\": \"even\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        }\n      ]\n    },\n    {\n      \"section\": 2,\n      \"headers\": [\n        {\n          \"variant\": \"default\",\n          \"state\": \"direct-reference\",\n          \"sourceSection\": 2\n        },\n        {\n          \"variant\": \"first\",\n          \"state\": \"candidate-inherited-reference\",\n          \"sourceSection\": 1\n        },\n        {\n          \"variant\": \"even\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        }\n      ],\n      \"footers\": [\n        {\n          \"variant\": \"default\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        },\n        {\n          \"variant\": \"first\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        },\n        {\n          \"variant\": \"even\",\n          \"state\": \"no-prior-reference\",\n          \"sourceSection\": null\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Section 1 declares a first-page header; section 2 adds its own default header but has no new first-page reference. Inspect the candidate source separately, and confirm whether Word actually enables the first-page variant."
  }
] as const;
