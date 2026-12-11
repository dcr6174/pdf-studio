export const textLineWorkflowGuides=[
  {
    "tool": "extract-text-line-range",
    "slug": "export-a-short-incident-window-by-line-number",
    "title": "Export a short incident window by line number",
    "input": "2-4\nWarmup\nWarning A\n\nRecovery\nNormal",
    "expected": "Warning A\n\nRecovery",
    "steps": [
      "Enter 2-4 above the five source lines, keeping the empty line between Warning A and Recovery.",
      "Extract the range and compare with lines 2 through 4 of the source. Keep the empty line as a gap in the handoff."
    ],
    "interpretation": "The first setting line is not counted. Range endpoints are inclusive, and a blank source line still has a position."
  },
  {
    "tool": "extract-text-line-range",
    "slug": "take-one-multilingual-signoff-line",
    "title": "Take one multilingual sign-off line",
    "input": "3-3\nCover\nApproved\nవిడుదల ✓\nArchive",
    "expected": "విడుదల ✓",
    "steps": [
      "Enter 3-3 on the first line and paste the source beneath it.",
      "Download the selected text and confirm the exact sign-off and tick remain; no other lines should be included."
    ],
    "interpretation": "Matching start and end gives a one-line selection. Letter forms are not normalized or translated."
  },
  {
    "tool": "markdown-task-status-audit",
    "slug": "count-open-release-tasks-without-sharing-notes",
    "title": "Count open release tasks without sharing notes",
    "input": "Release review\n- [ ] Recheck export\n- [x] Publish tests\n- [X] Check notices",
    "expected": "{\n  \"open\": [\n    2\n  ],\n  \"complete\": [\n    3,\n    4\n  ],\n  \"total\": 3\n}",
    "steps": [
      "Paste the release checklist. Run the task status audit.",
      "Read open line 2 and completed lines 3–4. Share the JSON only if the line locations are appropriate for the recipient."
    ],
    "interpretation": "The report keeps only source line numbers. Both lowercase x and uppercase X mark completed tasks."
  },
  {
    "tool": "markdown-task-status-audit",
    "slug": "exclude-example-tasks-from-a-setup-checklist",
    "title": "Exclude example tasks from a setup checklist",
    "input": "~~~md\n- [ ] Placeholder\n~~~\n1) [ ] Install\n  - [x] Nested example\n2. [x] Verify",
    "expected": "{\n  \"open\": [\n    4\n  ],\n  \"complete\": [\n    6\n  ],\n  \"total\": 2\n}",
    "steps": [
      "Include the fenced example with the actual setup checklist.",
      "Confirm only lines 4 and 6 count: one open and one complete. Nested lines are outside the audit."
    ],
    "interpretation": "Top-level list markers can be bullets or decimal labels. Fence contents and indented items are deliberately excluded."
  },
  {
    "tool": "renumber-text-ordered-blocks",
    "slug": "fix-sequence-after-reordering-a-packing-list",
    "title": "Fix the sequence after reordering a packing list",
    "input": "Packing supplies\n6. Tape\n4. Cartons\n4. Labels\n\nLoading\n9. Ramp\n3. Straps",
    "expected": "Packing supplies\n1. Tape\n2. Cartons\n3. Labels\n\nLoading\n1. Ramp\n2. Straps",
    "steps": [
      "Paste the edited packing notes with their original imperfect labels.",
      "Renumber and verify each continuous list starts from 1. The headings and separator are unchanged."
    ],
    "interpretation": "An intervening non-list line ends a block. The tool fixes the numbering without sorting or deleting items."
  },
  {
    "tool": "renumber-text-ordered-blocks",
    "slug": "keep-example-numbers-in-a-training-handout",
    "title": "Keep example numbers in a training handout",
    "input": "8) Review\n  9) Nested\n5) Verify\n~~~text\n12) Sample\n~~~\n0. Print\n8. Share",
    "expected": "1) Review\n  9) Nested\n1) Verify\n~~~text\n12) Sample\n~~~\n1. Print\n2. Share",
    "steps": [
      "Paste the training content with its indented and fenced examples.",
      "Check that the indented 9 and fenced 12 remain exactly as supplied. The real Print and Share lines should read 1 and 2."
    ],
    "interpretation": "Indented and fenced lines are not rewritten. An indented line breaks a top-level run; this is not a nested-list parser."
  }
];
