export const textStructureB17Guides=[
  {
    "tool": "markdown-section-extract",
    "slug": "share-one-setup-section-with-its-substeps",
    "title": "Share one setup section with its substeps",
    "input": "2\n# Manual\n## Setup\nOpen the package.\n### Install\nPress Start.\n## Cleanup\nRemove packing.",
    "expected": "## Setup\nOpen the package.\n### Install\nPress Start.",
    "steps": [
      "Type 2 on line one; Setup is the second recognized heading.",
      "Run the tool and export the Setup and Install section only."
    ],
    "interpretation": "The next level-two Cleanup heading ends the excerpt; it is not included."
  },
  {
    "tool": "markdown-section-extract",
    "slug": "pull-a-release-section-with-a-fenced-heading-example",
    "title": "Pull a release section with a fenced heading example",
    "input": "1\n# Release\n~~~md\n# Example\n~~~\nReady.\n# Old\nArchive.",
    "expected": "# Release\n~~~md\n# Example\n~~~\nReady.",
    "steps": [
      "Select heading 1 and include the full Markdown document after it.",
      "Check that the fenced Example line remains inside the copy and Old does not."
    ],
    "interpretation": "The hash inside the fence does not end the selected section."
  },
  {
    "tool": "trailing-whitespace-audit",
    "slug": "find-spaces-that-trigger-a-diff-warning",
    "title": "Find spaces that trigger a diff warning",
    "input": "alpha  \nbeta\ngamma ",
    "expected": "{\n  \"lines\": 3,\n  \"spans\": [\n    {\n      \"line\": 1,\n      \"spaces\": 2,\n      \"tabs\": 0\n    },\n    {\n      \"line\": 3,\n      \"spaces\": 1,\n      \"tabs\": 0\n    }\n  ]\n}",
    "steps": [
      "Paste the lines without trimming the final spaces.",
      "Run the audit and review lines 1 and 3 in your editor."
    ],
    "interpretation": "Spaces inside lines do not count. The source text is absent from the report."
  },
  {
    "tool": "trailing-whitespace-audit",
    "slug": "check-tabs-in-a-copied-handoff-note",
    "title": "Check tabs in a copied handoff note",
    "input": "Keep\n\t \nSend\t",
    "expected": "{\n  \"lines\": 3,\n  \"spans\": [\n    {\n      \"line\": 2,\n      \"spaces\": 1,\n      \"tabs\": 1\n    },\n    {\n      \"line\": 3,\n      \"spaces\": 0,\n      \"tabs\": 1\n    }\n  ]\n}",
    "steps": [
      "Paste the note, keeping the whitespace-only middle line.",
      "Check lines 2 and 3 to separate mixed padding from a trailing tab."
    ],
    "interpretation": "Whitespace-only lines count as a whole trailing span; the tool does not rewrite them."
  },
  {
    "tool": "markdown-quote-depth-audit",
    "slug": "find-nested-quote-markers-in-a-review",
    "title": "Find nested quote markers in a review",
    "input": "Opening\n> Comment\n> > Earlier reply\nClosing",
    "expected": "{\n  \"quotedLines\": 2,\n  \"maxDepth\": 2,\n  \"markers\": [\n    {\n      \"line\": 2,\n      \"depth\": 1\n    },\n    {\n      \"line\": 3,\n      \"depth\": 2\n    }\n  ]\n}",
    "steps": [
      "Paste the review with both quote lines.",
      "Review line 3 for the second explicit quote level."
    ],
    "interpretation": "The report counts only markers on the same line and omits the comments."
  },
  {
    "tool": "markdown-quote-depth-audit",
    "slug": "count-real-quotes-without-counting-fenced-examples",
    "title": "Count real quotes without counting fenced examples",
    "input": "~~~md\n>>> Demonstration\n~~~\n > Live note\nContinuation",
    "expected": "{\n  \"quotedLines\": 1,\n  \"maxDepth\": 1,\n  \"markers\": [\n    {\n      \"line\": 4,\n      \"depth\": 1\n    }\n  ]\n}",
    "steps": [
      "Paste the five lines including the tilde fence.",
      "Check that the report shows line 4 and not the example on line 2."
    ],
    "interpretation": "Unmarked continuation lines are not assigned a depth."
  }
];
