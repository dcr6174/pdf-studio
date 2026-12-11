export const textPreservationB20Guides=[
  {
    "tool": "format-markdown-pipe-table",
    "slug": "align-a-messy-table-in-a-project-readme",
    "title": "Align a messy table in a project README",
    "input": "|Item|Units|\n|---|---:|\n|Pen|2|",
    "expected": "| Item | Units |\n| ---- | ----: |\n| Pen  | 2     |",
    "steps": [
      "Paste the table from the README.",
      "Run the formatter and compare the right-alignment colon."
    ],
    "interpretation": "The alignment declaration stays in place and the source becomes easier to scan."
  },
  {
    "tool": "format-markdown-pipe-table",
    "slug": "retain-an-escaped-pipe-in-a-label-table",
    "title": "Retain an escaped pipe in a label table",
    "input": "|Name|Area|\n|:---:|---|\n|A\\|B|東京|",
    "expected": "| Name  | Area |\n| :---: | ---- |\n| A\\|B  | 東京   |",
    "steps": [
      "Paste the table with an escaped pipe in the first value.",
      "Verify the separator stays centered and the pipe stays part of the label."
    ],
    "interpretation": "Alignment counts Unicode code points in source; visual columns can differ for wide characters."
  },
  {
    "tool": "audit-latin-greek-cyrillic-boundaries",
    "slug": "find-an-adjacent-greek-letter-in-an-ocr-transcript",
    "title": "Find an adjacent Greek letter in an OCR transcript",
    "input": "NewAβ\nReport γ",
    "expected": "{\n  \"total\": 1,\n  \"omitted\": 0,\n  \"transitions\": [\n    {\n      \"line\": 1,\n      \"column\": 5,\n      \"from\": \"Latin\",\n      \"to\": \"Greek\"\n    }\n  ]\n}",
    "steps": [
      "Paste the two sample OCR lines.",
      "Review line 1, column 5 next to the original text."
    ],
    "interpretation": "A space before the Greek letter on line 2 ends the prior run; only the adjacent transition on line 1 is reported."
  },
  {
    "tool": "audit-latin-greek-cyrillic-boundaries",
    "slug": "review-script-boundaries-after-combining-diacritics",
    "title": "Review script boundaries after combining diacritics",
    "input": "άDЖ\n🌍AБ",
    "expected": "{\n  \"total\": 3,\n  \"omitted\": 0,\n  \"transitions\": [\n    {\n      \"line\": 1,\n      \"column\": 3,\n      \"from\": \"Greek\",\n      \"to\": \"Latin\"\n    },\n    {\n      \"line\": 1,\n      \"column\": 4,\n      \"from\": \"Latin\",\n      \"to\": \"Cyrillic\"\n    },\n    {\n      \"line\": 2,\n      \"column\": 3,\n      \"from\": \"Latin\",\n      \"to\": \"Cyrillic\"\n    }\n  ]\n}",
    "steps": [
      "Paste the accented sample and open the JSON result.",
      "Use one-based code-point columns to find each change."
    ],
    "interpretation": "The combining accent does not reset the prior Greek letter. The emoji occupies one code-point column."
  },
  {
    "tool": "normalize-markdown-unordered-markers",
    "slug": "standardize-real-bullets-without-touching-a-rule",
    "title": "Standardize real bullets without touching a rule",
    "input": "-\n* Open\n  + Follow up\n* * *\n1. Finish",
    "expected": "- Open\n  - Follow up\n* * *\n1. Finish",
    "steps": [
      "Enter - on line one above the pasted list.",
      "Check the unordered bullets and compare the horizontal rule and ordered line."
    ],
    "interpretation": "The selected basic unordered bullets change without rewriting the horizontal rule or the ordered item."
  },
  {
    "tool": "normalize-markdown-unordered-markers",
    "slug": "preserve-a-list-example-inside-a-fenced-tutorial",
    "title": "Preserve a list example inside a fenced tutorial",
    "input": "+\n- Prepare\n~~~md\n* Example\n~~~\n<!--\n- Hidden\n-->\n* Finish",
    "expected": "+ Prepare\n~~~md\n* Example\n~~~\n<!--\n- Hidden\n-->\n+ Finish",
    "steps": [
      "Enter + above the Markdown tutorial.",
      "Check that the code example and the comment remain untouched."
    ],
    "interpretation": "The visible introductory and closing bullets use plus markers; the illustrative and hidden bullets retain their original syntax."
  }
];
