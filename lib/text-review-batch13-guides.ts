export const textReviewBatch13Guides=[
  {
    "tool": "exact-text-context",
    "slug": "read-incident-lines-around-a-repeated-warning",
    "title": "Read incident lines around repeated warnings",
    "input": "1\nWARN\nStart\nWARN pump\nWARN valve\nNormal\nWARN bleed\nConfirm\nShutdown\nArchive",
    "expected": "1 | Start\n2 > WARN pump\n3 > WARN valve\n4 | Normal\n5 > WARN bleed\n6 | Confirm",
    "steps": [
      "Put 1 above the exact phrase WARN. Paste the log below it and get the context lines.",
      "Use the original line numbers to recover the lead-in and follow-up. The > marker identifies each match; the | marker identifies nearby lines."
    ],
    "interpretation": "The three windows overlap or touch and are merged, so no repeated lines appear."
  },
  {
    "tool": "exact-text-context",
    "slug": "extract-exact-name-lines-from-a-multilingual-note",
    "title": "Extract exact name lines from a multilingual note",
    "input": "0\nCafé\nCafé au lait\nಕಾಫಿ\ncafé noir\nCafé filtre",
    "expected": "1 > Café au lait\n...\n4 > Café filtre",
    "steps": [
      "Set a context count of 0 and enter Café exactly, including its accent and capital C.",
      "Check that the first and fourth source lines appear with a gap marker. Review included rows before sharing the excerpt."
    ],
    "interpretation": "The search is literal and case-sensitive. Lowercase café and the Kannada line do not match, but their source line numbers are not lost."
  },
  {
    "tool": "plain-text-side-by-side",
    "slug": "compare-two-building-sign-layouts-in-monospaced-text",
    "title": "Align two building sign layouts in monospaced text",
    "input": "NORTH\nEntry\n===RIGHT===\nSOUTH\nExit\nBay 3",
    "expected": "NORTH | SOUTH\nEntry | Exit\n      | Bay 3",
    "steps": [
      "Paste the NORTH sign copy, add a line containing only ===RIGHT===, and paste the SOUTH copy below it.",
      "Open the download in a monospaced editor. Confirm Bay 3 occupies a row opposite a blank left column."
    ],
    "interpretation": "The longest left line sets the left width at five characters. A missing row on one side is a blank column, not a missing row in the result."
  },
  {
    "tool": "plain-text-side-by-side",
    "slug": "align-two-checklists-with-a-missing-step",
    "title": "Align two checklists when one has a missing step",
    "input": "1. Tape\n\n3. Load\n===RIGHT===\n1. Labels\n2. Cart\n3. Pallet",
    "expected": "1. Tape | 1. Labels\n        | 2. Cart\n3. Load | 3. Pallet",
    "steps": [
      "Paste the left checklist with an actual empty line between steps 1 and 3. Enter the separator line, then the right checklist.",
      "Compare the two drafts by row. Verify the blank on the left is aligned with Cart instead of shifting Load upward."
    ],
    "interpretation": "Explicit empty lines count as rows. This tool lays out lines as-is; it does not find related items or compute differences."
  },
  {
    "tool": "markdown-footnote-audit",
    "slug": "find-missing-and-duplicate-footnote-definitions",
    "title": "Find missing and duplicate footnote definitions",
    "input": "Report[^sample] and reply[^missing].\nAgain[^sample].\n\n\n[^sample]: First source.\n[^unused]: Older source.\n[^sample]: Second source.",
    "expected": "{\n  \"referenceOccurrences\": 3,\n  \"definedLabels\": 2,\n  \"missing\": [\n    {\n      \"label\": \"missing\",\n      \"referenceLines\": [\n        1\n      ]\n    }\n  ],\n  \"unused\": [\n    {\n      \"label\": \"unused\",\n      \"definitionLines\": [\n        6\n      ]\n    }\n  ],\n  \"duplicate\": [\n    {\n      \"label\": \"sample\",\n      \"definitionLines\": [\n        5,\n        7\n      ]\n    }\n  ]\n}",
    "steps": [
      "Paste the source Markdown and audit it. Compare the missing label and line number with the published draft.",
      "Rename or consolidate the sample definitions at lines 5 and 7. Review unused before deciding whether to remove the definition."
    ],
    "interpretation": "The report shows label locations but omits definition text and surrounding sentences. Two references to sample are fine; duplicate definitions are the problem."
  },
  {
    "tool": "markdown-footnote-audit",
    "slug": "audit-real-footnotes-without-counting-examples",
    "title": "Audit real footnotes without counting examples",
    "input": "Preview `[^fake]`.\n~~~text\n[^skip]\n~~~\n\\[^escaped]\nClaim[^source].\n[^source]: Notes for the claim.",
    "expected": "{\n  \"referenceOccurrences\": 1,\n  \"definedLabels\": 1,\n  \"missing\": [],\n  \"unused\": [],\n  \"duplicate\": []\n}",
    "steps": [
      "Paste the note with its inline example, fenced block and escaped opening bracket. Audit the markers.",
      "Check that only the source reference and its definition count. Keep the code examples intact rather than adding fake source entries."
    ],
    "interpretation": "Single-line inline code, the fenced example and the escaped marker are skipped; only the plain-text source marker remains."
  }
];
