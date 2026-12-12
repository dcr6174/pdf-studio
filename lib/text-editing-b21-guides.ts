export const textEditingB21Guides=[
  {
    "tool": "alternate-text-block-lines",
    "slug": "pair-a-list-of-prompt-lines-with-replies",
    "title": "Pair prompt lines with their replies",
    "input": "Question one\nQuestion two\n---\nReply one\nReply two",
    "expected": "Question one\nReply one\nQuestion two\nReply two",
    "steps": [
      "Enter prompts first, then a bare --- separator and replies.",
      "Download the interleaved text and check each prompt is followed by its reply."
    ],
    "interpretation": "Lines pair by position; the original text is unchanged."
  },
  {
    "tool": "alternate-text-block-lines",
    "slug": "interleave-bilingual-handout-lines-with-an-extra-note",
    "title": "Interleave bilingual handout lines with an extra note",
    "input": "入口\n出口\nStaff note\n---\nEntrance\nExit",
    "expected": "入口\nEntrance\n出口\nExit\nStaff note",
    "steps": [
      "Paste the original and translated lines with a separator.",
      "Check the unpaired staff note remains at the end without a fabricated translation."
    ],
    "interpretation": "This aligns positions only; it does not translate."
  },
  {
    "tool": "ascii-punctuation-run-audit",
    "slug": "find-a-duplicate-comma-in-a-pasted-release-note",
    "title": "Find a duplicate comma in a pasted release note",
    "input": "🌱Ready,, steady.\nShip!!",
    "expected": "{\n  \"total\": 2,\n  \"omitted\": 0,\n  \"matches\": [\n    {\n      \"line\": 1,\n      \"column\": 7,\n      \"mark\": \",\",\n      \"count\": 2\n    },\n    {\n      \"line\": 2,\n      \"column\": 5,\n      \"mark\": \"!\",\n      \"count\": 2\n    }\n  ]\n}",
    "steps": [
      "Paste the copied release note.",
      "Use the one-based columns to review the comma and exclamation runs."
    ],
    "interpretation": "The emoji occupies one column in this report."
  },
  {
    "tool": "ascii-punctuation-run-audit",
    "slug": "distinguish-an-ellipsis-from-a-mixed-question-mark-run",
    "title": "Distinguish an ellipsis from a mixed question-mark run",
    "input": "Wait... Now?!\nNext??",
    "expected": "{\n  \"total\": 2,\n  \"omitted\": 0,\n  \"matches\": [\n    {\n      \"line\": 1,\n      \"column\": 5,\n      \"mark\": \".\",\n      \"count\": 3\n    },\n    {\n      \"line\": 2,\n      \"column\": 5,\n      \"mark\": \"?\",\n      \"count\": 2\n    }\n  ]\n}",
    "steps": [
      "Audit the sample punctuation.",
      "Keep the intentional ellipsis and review the duplicate question marks."
    ],
    "interpretation": "Mixed punctuation such as ?! is not a repeat of one mark."
  },
  {
    "tool": "markdown-hard-break-audit",
    "slug": "spot-a-markdown-break-before-a-soft-wrap",
    "title": "Spot a Markdown break before a soft wrap",
    "input": "Keep this  \nSecond\nFolded\nline",
    "expected": "{\n  \"total\": 1,\n  \"omitted\": 0,\n  \"matches\": [\n    {\n      \"line\": 1,\n      \"kind\": \"trailing-spaces\"\n    }\n  ]\n}",
    "steps": [
      "Paste the source without trimming trailing spaces.",
      "Inspect the reported first line in an editor that shows invisible spaces."
    ],
    "interpretation": "The plain line wrap after ‘Folded’ is not explicitly marked as a hard break."
  },
  {
    "tool": "markdown-hard-break-audit",
    "slug": "check-a-backslash-break-outside-a-fenced-example",
    "title": "Check a backslash break outside a fenced example",
    "input": "```md\nIgnore\\\nme\n```\nKeep\\\nnext\nEscaped\\\\\nend",
    "expected": "{\n  \"total\": 1,\n  \"omitted\": 0,\n  \"matches\": [\n    {\n      \"line\": 5,\n      \"kind\": \"backslash\"\n    }\n  ]\n}",
    "steps": [
      "Paste the example including its fence lines.",
      "Review the single candidate at line 5."
    ],
    "interpretation": "Backslashes inside the fence and the escaped pair remain unreported."
  }
];
