export const textLayoutBatch12Guides=[
  {
    "tool": "unwrap-prose-paragraphs",
    "slug": "repair-line-wrap-in-a-copied-project-note",
    "title": "Repair line wraps in a copied project note",
    "input": "Open the sample\nand check the total.\n\nWrite down the result\nfor tomorrow.",
    "expected": "Open the sample and check the total.\n\nWrite down the result for tomorrow.",
    "steps": [
      "Paste the four short lines and leave the empty line in place. Run Unwrap paragraphs.",
      "Check that the two new paragraphs still separate today's instructions from tomorrow's work."
    ],
    "interpretation": "Single line breaks disappear inside each paragraph; a blank line keeps the two jobs separate."
  },
  {
    "tool": "unwrap-prose-paragraphs",
    "slug": "reuse-a-multilingual-wall-label-without-losing-spacing",
    "title": "Reuse a multilingual wall label without losing paragraph spacing",
    "input": "ગુજરાતી\nપંક્તિ\n\n\nCafé-\nbar opens Tuesday.",
    "expected": "ગુજરાતી પંક્તિ\n\n\nCafé- bar opens Tuesday.",
    "steps": [
      "Paste the multilingual label with the larger gap intact. Unwrap paragraphs.",
      "Check both scripts against the original. If the source meant Café-bar with no space, remove the space manually."
    ],
    "interpretation": "The two blank lines and both scripts remain. The tool does not guess whether a hyphen belongs in the word."
  },
  {
    "tool": "text-tab-stop-expander",
    "slug": "match-a-four-column-log-layout-in-plain-text",
    "title": "Match a four-column tab stop in a plain-text log",
    "input": "4\nID\tName\n123\tGo",
    "expected": "ID  Name\n123 Go",
    "steps": [
      "Put 4 on the first line. Paste the rows below it and choose Expand tabs.",
      "Open the download in a monospaced editor. Confirm Name and Go both start in column 5."
    ],
    "interpretation": "The rows need two spaces and one space respectively, not four spaces per tab."
  },
  {
    "tool": "text-tab-stop-expander",
    "slug": "keep-two-tab-stops-in-an-ascii-mockup",
    "title": "Keep two tab stops in an ASCII mockup",
    "input": "8\n\tA\tB\n12345678\tC",
    "expected": "        A       B\n12345678        C",
    "steps": [
      "Put 8 on the first line. Paste the mockup, keeping the tab before A.",
      "Check A in column 9. B and C should both begin in column 17."
    ],
    "interpretation": "A tab after exactly eight characters moves one full tab stop. Each line starts its own count."
  },
  {
    "tool": "plain-text-bracket-audit",
    "slug": "find-the-first-wrong-bracket-in-a-copied-formula",
    "title": "Find the first wrong bracket in a copied formula",
    "input": "outer([1,2)]",
    "expected": "{\n  \"balanced\": false,\n  \"matchedPairs\": 0,\n  \"issue\": {\n    \"line\": 1,\n    \"column\": 11,\n    \"kind\": \"mismatched-closer\",\n    \"found\": \")\",\n    \"expected\": \"]\"\n  }\n}",
    "steps": [
      "Paste the formula and run Check brackets. Compare the reported found and expected characters.",
      "Correct the bracket order in your source and run again. Check for two matched pairs."
    ],
    "interpretation": "The audit stops at the first wrong closing bracket and does not validate formula syntax."
  },
  {
    "tool": "plain-text-bracket-audit",
    "slug": "find-an-unclosed-brace-in-a-two-line-template",
    "title": "Find an unclosed brace in a two-line template",
    "input": "Title 🐾\n{section [Summary]",
    "expected": "{\n  \"balanced\": false,\n  \"matchedPairs\": 1,\n  \"issue\": {\n    \"line\": 2,\n    \"column\": 1,\n    \"expected\": \"}\",\n    \"kind\": \"unclosed-opener\"\n  }\n}",
    "steps": [
      "Paste the two-line template and run Check brackets. Find the opening brace at line 2, column 1.",
      "Add its closing brace to the source and check again. Share the JSON location report rather than the source excerpt."
    ],
    "interpretation": "Square brackets matched. The remaining opener is reported without quoting the source."
  }
];
