export const officeSharingScopeGuides=[
  {
    "tool": "pptx-media-relationship-audit",
    "slug": "spot-a-linked-picture-on-a-hidden-backup-slide",
    "title": "Spot a linked picture on a hidden backup slide",
    "sampleAsset": "/samples/b12-spot-a-linked-picture-on-a-hidden-backup-slide.pptx",
    "sampleLabel": "Download b12-spot-a-linked-picture-on-a-hidden-backup-slide.pptx",
    "input": "Choose this sample in the workspace. Run the audit and compare the downloaded JSON with the result below.",
    "expected": "{\n  \"scope\": \"Direct slide media relationships only; targets and contents omitted. Counts are not distinct assets.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"hidden\": false,\n      \"relationships\": [\n        {\n          \"kind\": \"image\",\n          \"internal\": 1,\n          \"external\": 0\n        }\n      ]\n    },\n    {\n      \"slide\": 2,\n      \"hidden\": true,\n      \"relationships\": [\n        {\n          \"kind\": \"image\",\n          \"internal\": 0,\n          \"external\": 1\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Slide 2 is hidden but has an external picture dependency. Review it before sharing the deck offline. The report does not contact the link or test whether it works."
  },
  {
    "tool": "pptx-media-relationship-audit",
    "slug": "distinguish-video-relationship-records-from-movie-counts",
    "title": "Distinguish video relationship records from movie counts",
    "sampleAsset": "/samples/b12-distinguish-video-relationship-records-from-movie-counts.pptx",
    "sampleLabel": "Download b12-distinguish-video-relationship-records-from-movie-counts.pptx",
    "input": "Choose this sample in the workspace. Run the audit and compare the downloaded JSON with the result below.",
    "expected": "{\n  \"scope\": \"Direct slide media relationships only; targets and contents omitted. Counts are not distinct assets.\",\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"hidden\": false,\n      \"relationships\": [\n        {\n          \"kind\": \"image\",\n          \"internal\": 1,\n          \"external\": 0\n        },\n        {\n          \"kind\": \"office-media\",\n          \"internal\": 1,\n          \"external\": 0\n        },\n        {\n          \"kind\": \"video\",\n          \"internal\": 1,\n          \"external\": 0\n        }\n      ]\n    },\n    {\n      \"slide\": 2,\n      \"hidden\": false,\n      \"relationships\": []\n    }\n  ]\n}\n",
    "interpretation": "A single movie declares both a video and an Office media relationship; its poster adds an image relationship. Two movie-related records do not mean two movies. Slide 2 is blank."
  },
  {
    "tool": "xlsx-conditional-format-scope",
    "slug": "check-rule-priority-before-changing-a-stock-alert",
    "title": "Check rule priority before changing a stock alert",
    "sampleAsset": "/samples/b12-check-rule-priority-before-changing-a-stock-alert.xlsx",
    "sampleLabel": "Download b12-check-rule-priority-before-changing-a-stock-alert.xlsx",
    "input": "Choose this sample in the workspace. Run the audit and compare the downloaded JSON with the result below.",
    "expected": "{\n  \"scope\": \"Standard conditional formatting declarations only; rules are not evaluated. Formulas, names and cell values omitted.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"visibility\": \"visible\",\n      \"extendedRulesPresent\": false,\n      \"groups\": [\n        {\n          \"ranges\": [\n            \"B2:B12\"\n          ],\n          \"rules\": [\n            {\n              \"kind\": \"cellIs\",\n              \"priority\": 1,\n              \"stopIfTrue\": true\n            },\n            {\n              \"kind\": \"cellIs\",\n              \"priority\": 2,\n              \"stopIfTrue\": false\n            }\n          ]\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Both rules cover B2:B12; the first has priority 1 and stops lower-priority evaluation when true. Look in Excel for the formula, which this report omits."
  },
  {
    "tool": "xlsx-conditional-format-scope",
    "slug": "find-disjoint-formatting-ranges-on-a-hidden-template",
    "title": "Find disjoint formatting ranges on a hidden template",
    "sampleAsset": "/samples/b12-find-disjoint-formatting-ranges-on-a-hidden-template.xlsx",
    "sampleLabel": "Download b12-find-disjoint-formatting-ranges-on-a-hidden-template.xlsx",
    "input": "Choose this sample in the workspace. Run the audit and compare the downloaded JSON with the result below.",
    "expected": "{\n  \"scope\": \"Standard conditional formatting declarations only; rules are not evaluated. Formulas, names and cell values omitted.\",\n  \"sheets\": [\n    {\n      \"sheet\": 1,\n      \"visibility\": \"visible\",\n      \"extendedRulesPresent\": false,\n      \"groups\": []\n    },\n    {\n      \"sheet\": 2,\n      \"visibility\": \"hidden\",\n      \"extendedRulesPresent\": false,\n      \"groups\": [\n        {\n          \"ranges\": [\n            \"D3:D8\",\n            \"F3:F8\"\n          ],\n          \"rules\": [\n            {\n              \"kind\": \"expression\",\n              \"priority\": 1,\n              \"stopIfTrue\": false\n            }\n          ]\n        },\n        {\n          \"ranges\": [\n            \"G3:G8\"\n          ],\n          \"rules\": [\n            {\n              \"kind\": \"colorScale\",\n              \"priority\": 2,\n              \"stopIfTrue\": false\n            }\n          ]\n        }\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The visible summary has no stored groups. A formula rule on hidden sheet 2 covers D3:D8 and F3:F8, skipping column E. The separate color scale covers G3:G8."
  },
  {
    "tool": "docx-table-header-audit",
    "slug": "verify-two-leading-headers-in-a-word-price-table",
    "title": "Verify two leading headers in a Word price table",
    "sampleAsset": "/samples/b12-verify-two-leading-headers-in-a-word-price-table.docx",
    "sampleLabel": "Download b12-verify-two-leading-headers-in-a-word-price-table.docx",
    "input": "Choose this sample in the workspace. Run the audit and compare the downloaded JSON with the result below.",
    "expected": "{\n  \"scope\": \"Direct main-body tables and row declarations only; no pagination, nested tables or cell contents.\",\n  \"tables\": [\n    {\n      \"table\": 1,\n      \"rows\": 7,\n      \"leadingHeaderRows\": 2,\n      \"nonLeadingMarkedRows\": [],\n      \"explicitlyOffRows\": []\n    },\n    {\n      \"table\": 2,\n      \"rows\": 3,\n      \"leadingHeaderRows\": 0,\n      \"nonLeadingMarkedRows\": [],\n      \"explicitlyOffRows\": []\n    }\n  ]\n}\n",
    "interpretation": "Table 1 declares two consecutive headers from its first row; table 2 has none. Check actual page breaks in Word Print Preview after editing."
  },
  {
    "tool": "docx-table-header-audit",
    "slug": "find-late-header-flags-left-in-a-copied-word-table",
    "title": "Find late header flags left in a copied Word table",
    "sampleAsset": "/samples/b12-find-late-header-flags-left-in-a-copied-word-table.docx",
    "sampleLabel": "Download b12-find-late-header-flags-left-in-a-copied-word-table.docx",
    "input": "Choose this sample in the workspace. Run the audit and compare the downloaded JSON with the result below.",
    "expected": "{\n  \"scope\": \"Direct main-body tables and row declarations only; no pagination, nested tables or cell contents.\",\n  \"tables\": [\n    {\n      \"table\": 1,\n      \"rows\": 5,\n      \"leadingHeaderRows\": 1,\n      \"nonLeadingMarkedRows\": [\n        3\n      ],\n      \"explicitlyOffRows\": [\n        2\n      ]\n    },\n    {\n      \"table\": 2,\n      \"rows\": 3,\n      \"leadingHeaderRows\": 0,\n      \"nonLeadingMarkedRows\": [\n        2\n      ],\n      \"explicitlyOffRows\": []\n    }\n  ]\n}\n",
    "interpretation": "The first table has one leading header because row 2 turns repetition off. Row 3 is marked too late. Table 2 has no leading header and only row 2 is marked. Fix the row settings rather than the font styling."
  }
] as const;
