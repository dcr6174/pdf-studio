export const textSharingB15Guides=[
  {
    "tool": "mask-text-line-range",
    "slug": "share-a-ticket-without-the-internal-handoff",
    "title": "Share a ticket without the internal handoff",
    "input": "2-3\nCase 18\nOwner: sample@example.test\nPrivate callback note\nStatus: open",
    "expected": "Case 18\n[REDACTED]\n[REDACTED]\nStatus: open",
    "steps": [
      "Enter 2-3 in Line range and paste the four ticket lines into Source text.",
      "Mask selected lines and download the copy. Confirm the header and status remain at their original lines."
    ],
    "interpretation": "Two labels occupy lines 2 and 3. Check the remaining lines yourself; this tool does not find private data automatically."
  },
  {
    "tool": "mask-text-line-range",
    "slug": "hide-one-answer-in-a-multilingual-practice-sheet",
    "title": "Hide one answer in a multilingual practice sheet",
    "input": "3-3\nపాఠం\nQuestion A\nతెలుగు సమాధానం\nQuestion B",
    "expected": "పాఠం\nQuestion A\n[REDACTED]\nQuestion B",
    "steps": [
      "Set the range to 3-3 to withhold a single answer. Paste the four source lines into Source text.",
      "Check that the Telugu heading still reads పాఠం and that the answer is replaced on line 3."
    ],
    "interpretation": "The tool does not normalize surrounding letters. The answer text is absent from the new copy; the original input is unchanged."
  },
  {
    "tool": "extract-markdown-fenced-block",
    "slug": "take-a-shell-example-after-a-configuration-block",
    "title": "Take a shell example after a configuration block",
    "input": "2\n~~~ini\nmode=review\n~~~\nFor setup:\n~~~sh\nmkdir draft\necho ready\n~~~",
    "expected": "mkdir draft\necho ready",
    "steps": [
      "Set Fenced block number to 2 and paste the Markdown into Source text, keeping both blocks and their fences.",
      "Extract the second block and check that neither the settings lines nor the surrounding instructions appear."
    ],
    "interpretation": "Only text inside the second closed fence is returned. The language tag is discarded and the commands are not run."
  },
  {
    "tool": "extract-markdown-fenced-block",
    "slug": "recover-code-with-literal-shorter-backticks",
    "title": "Recover code with literal shorter backticks",
    "input": "1\n````text\nFirst line\n```\nLast line\n````\nAppendix",
    "expected": "First line\n```\nLast line",
    "steps": [
      "Choose block 1. Preserve the four-backtick enclosing fence and the shorter internal line.",
      "Extract and confirm that the shorter backtick line remains between First line and Last line."
    ],
    "interpretation": "A closer must use the same fence character and at least the opening length. The inner three backticks are literal content."
  },
  {
    "tool": "outline-indentation-audit",
    "slug": "find-skipped-levels-in-a-release-outline",
    "title": "Find skipped levels in a release outline",
    "input": "2\nLaunch\n  Draft\n      Confirm\n    Publish",
    "expected": "{\n  \"spacesPerLevel\": 2,\n  \"checkedLines\": 4,\n  \"issues\": [\n    {\n      \"line\": 3,\n      \"reason\": \"skips-a-level\"\n    }\n  ]\n}",
    "steps": [
      "Set Spaces per indentation level to 2, then paste the four lines into Source text. Keep their existing leading spaces.",
      "Run the audit and inspect line 3. Its six spaces jump from level 1 to level 3."
    ],
    "interpretation": "Line 4 drops back one level, so it is not an additional jump. The report includes positions without the task wording."
  },
  {
    "tool": "outline-indentation-audit",
    "slug": "spot-tabs-and-partial-indent-in-an-edited-agenda",
    "title": "Spot tabs and partial indent in an edited agenda",
    "input": "4\nAgenda\n\tOpening\n\n  Update\n    Close",
    "expected": "{\n  \"spacesPerLevel\": 4,\n  \"checkedLines\": 4,\n  \"issues\": [\n    {\n      \"line\": 2,\n      \"reason\": \"tab-in-indent\"\n    },\n    {\n      \"line\": 4,\n      \"reason\": \"not-a-whole-level\"\n    }\n  ]\n}",
    "steps": [
      "Set Spaces per indentation level to 4 and paste the agenda. Keep a literal tab before Opening, the blank separator and two spaces before Update.",
      "Audit and read the reasons on lines 2 and 4. Check that the blank line remains part of the numbering."
    ],
    "interpretation": "A tab is flagged rather than expanded. The partially indented line is not used as a parent level for the next valid line."
  }
];
