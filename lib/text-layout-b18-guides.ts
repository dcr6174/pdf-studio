export const textLayoutB18Guides=[
  {
    "tool": "text-line-ending-audit",
    "slug": "locate-a-line-ending-change-in-a-vendor-note",
    "title": "Locate a line-ending change in a vendor note",
    "input": "ID\r\nA17\nA18\nA19",
    "expected": "{\n  \"counts\": {\n    \"LF\": 2,\n    \"CRLF\": 1,\n    \"CR\": 0\n  },\n  \"mixed\": true,\n  \"finalLineHasEnding\": false,\n  \"spans\": [\n    {\n      \"ending\": \"CRLF\",\n      \"firstLine\": 1,\n      \"lastLine\": 1\n    },\n    {\n      \"ending\": \"LF\",\n      \"firstLine\": 2,\n      \"lastLine\": 3\n    }\n  ]\n}",
    "steps": [
      "Download the exact UTF-8 fixture, then open it using the tool’s file picker.",
      "Run the audit and look for the first LF on line 2."
    ],
    "interpretation": "The last record has no terminator, and its bytes do not appear in the report.",
    "sampleAsset": "/samples/text-layout-b18/locate-a-line-ending-change-in-a-vendor-note.txt"
  },
  {
    "tool": "text-line-ending-audit",
    "slug": "confirm-cr-endings-in-a-legacy-log-copy",
    "title": "Confirm CR endings in a legacy log copy",
    "input": "start\rstop\r",
    "expected": "{\n  \"counts\": {\n    \"LF\": 0,\n    \"CRLF\": 0,\n    \"CR\": 2\n  },\n  \"mixed\": false,\n  \"finalLineHasEnding\": true,\n  \"spans\": [\n    {\n      \"ending\": \"CR\",\n      \"firstLine\": 1,\n      \"lastLine\": 2\n    }\n  ]\n}",
    "steps": [
      "Download the exact UTF-8 fixture, then open it using the tool’s file picker.",
      "Download the audit and check the CR count and final-terminator flag."
    ],
    "interpretation": "This file has one consistent legacy line-ending style.",
    "sampleAsset": "/samples/text-layout-b18/confirm-cr-endings-in-a-legacy-log-copy.txt"
  },
  {
    "tool": "limit-blank-line-runs",
    "slug": "reduce-spacing-in-a-copied-meeting-note",
    "title": "Reduce spacing in a copied meeting note",
    "input": "1\nAgenda\n \n\t\n\nDecision\n",
    "expected": "Agenda\n \nDecision\n",
    "steps": [
      "Enter 1 on line one above the copied note.",
      "Run the limiter and check that the first blank separator remains."
    ],
    "interpretation": "Later blanks in the same run are dropped without rewriting Decision."
  },
  {
    "tool": "limit-blank-line-runs",
    "slug": "strip-empty-records-from-a-device-label-list",
    "title": "Strip empty records from a device label list",
    "input": "0\r\n\r\n  Alpha  \r\n\t\rBeta",
    "expected": "  Alpha  \r\nBeta",
    "steps": [
      "Download the exact UTF-8 fixture, then open it using the tool’s file picker.",
      "Export the labels and verify that Alpha keeps its outer spaces."
    ],
    "interpretation": "The CRLF after Alpha remains; neither the whitespace-only row nor an invented final newline is included.",
    "sampleAsset": "/samples/text-layout-b18/strip-empty-records-from-a-device-label-list.txt"
  },
  {
    "tool": "markdown-setext-candidate-audit",
    "slug": "find-underlined-titles-in-an-imported-readme",
    "title": "Find underlined titles in an imported README",
    "input": "Guide\n=====\n\nInstall options\n---------------\n\n- Ignore this\n-----",
    "expected": "{\n  \"candidates\": [\n    {\n      \"textLine\": 1,\n      \"underlineLine\": 2,\n      \"level\": 1\n    },\n    {\n      \"textLine\": 4,\n      \"underlineLine\": 5,\n      \"level\": 2\n    }\n  ]\n}",
    "steps": [
      "Paste the imported Markdown exactly as shown.",
      "Find the two title line pairs without copying the title text."
    ],
    "interpretation": "The list item and following rule are outside this conservative detector."
  },
  {
    "tool": "markdown-setext-candidate-audit",
    "slug": "separate-documented-underline-syntax-from-real-headings",
    "title": "Separate documented underline syntax from real headings",
    "input": "~~~md\nExample\n====\n~~~\n\n<!--\nFake\n----\n-->\n\nRelease note\n----",
    "expected": "{\n  \"candidates\": [\n    {\n      \"textLine\": 11,\n      \"underlineLine\": 12,\n      \"level\": 2\n    }\n  ]\n}",
    "steps": [
      "Run the audit on the Markdown help draft.",
      "Verify that only the real Release note is reported."
    ],
    "interpretation": "Top-level fenced examples and comments are skipped; the one reported entry is level 2."
  }
];
