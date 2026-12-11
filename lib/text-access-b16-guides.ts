export const textAccessB16Guides=[
  {
    "tool": "markdown-image-alt-audit",
    "slug": "locate-an-undescribed-chart-before-publishing-notes",
    "title": "Locate an undescribed chart before publishing notes",
    "input": "![Map](map.png)\nDiscussion\n![](chart.png)",
    "expected": "{\n  \"images\": 2,\n  \"emptyAltCount\": 1,\n  \"lines\": [\n    3\n  ]\n}",
    "steps": [
      "Paste the three lines, keeping the empty brackets on line 3.",
      "Run the audit and check the original chart rather than exporting its path."
    ],
    "interpretation": "The chart on line 3 may need a short explanation. The report does not say whether an image is decorative."
  },
  {
    "tool": "markdown-image-alt-audit",
    "slug": "ignore-an-image-syntax-example-in-a-writing-guide",
    "title": "Ignore an image syntax example in a writing guide",
    "input": "~~~md\n![](example.png)\n~~~\n![ ](diagram.png)\n![Finished workflow](final.png)",
    "expected": "{\n  \"images\": 2,\n  \"emptyAltCount\": 1,\n  \"lines\": [\n    4\n  ]\n}",
    "steps": [
      "Paste the guide, including both tilde fences.",
      "Review line 4 as the live diagram; the example on line 2 stays out of the count."
    ],
    "interpretation": "Whitespace-only text counts as empty. Image destinations are omitted from the report."
  },
  {
    "tool": "markdown-repeated-heading-audit",
    "slug": "find-a-repeated-overview-in-merged-meeting-notes",
    "title": "Find a repeated overview in merged meeting notes",
    "input": "## Overview\nMeeting summary\n### Tasks\n## OVERVIEW ##",
    "expected": "{\n  \"headings\": 3,\n  \"repeatGroups\": [\n    [\n      1,\n      4\n    ]\n  ]\n}",
    "steps": [
      "Paste both section headings with their hash marks.",
      "Inspect the line pair before deciding whether to rename or merge those sections."
    ],
    "interpretation": "Case and optional closing hashes do not prevent a match. The report does not reveal the heading labels."
  },
  {
    "tool": "markdown-repeated-heading-audit",
    "slug": "exclude-demo-headings-in-an-onboarding-document",
    "title": "Exclude demo headings in an onboarding document",
    "input": "### Setup\n~~~md\n## Setup\n~~~\n#  setup\n# Review",
    "expected": "{\n  \"headings\": 3,\n  \"repeatGroups\": [\n    [\n      1,\n      5\n    ]\n  ]\n}",
    "steps": [
      "Keep the fenced Markdown snippet intact when pasting the document.",
      "Check the report for lines 1 and 5 only, then update the duplicate heading in the source."
    ],
    "interpretation": "Heading levels may differ. A raw example inside a fence does not create a repeat."
  },
  {
    "tool": "decimal-digit-set-audit",
    "slug": "find-mixed-digit-sets-in-a-bilingual-catalog",
    "title": "Find mixed digit sets in a bilingual catalog",
    "input": "Item 12\nసరుకు ౧౨\nBatch 7",
    "expected": "{\n  \"decimalDigits\": 5,\n  \"mixedSets\": true,\n  \"digitSets\": [\n    {\n      \"zero\": \"U+0030\",\n      \"lines\": [\n        1,\n        3\n      ]\n    },\n    {\n      \"zero\": \"U+0C66\",\n      \"lines\": [\n        2\n      ]\n    }\n  ]\n}",
    "steps": [
      "Paste these three sample lines without transliterating their digits.",
      "Read the digit-set codes and review line 2 before copying IDs into another system."
    ],
    "interpretation": "The output shows two Unicode decimal sets and never includes the original ID numbers."
  },
  {
    "tool": "decimal-digit-set-audit",
    "slug": "separate-fullwidth-digits-from-ordinary-item-numbers",
    "title": "Separate fullwidth digits from ordinary item numbers",
    "input": "Desk １２\nDesk ４２\nDesk 42",
    "expected": "{\n  \"decimalDigits\": 6,\n  \"mixedSets\": true,\n  \"digitSets\": [\n    {\n      \"zero\": \"U+0030\",\n      \"lines\": [\n        3\n      ]\n    },\n    {\n      \"zero\": \"U+FF10\",\n      \"lines\": [\n        1,\n        2\n      ]\n    }\n  ]\n}",
    "steps": [
      "Paste the desk labels as written; they may look similar in condensed fonts.",
      "Use the line positions to inspect the wider forms separately from the ordinary digits."
    ],
    "interpretation": "Fullwidth and ordinary digits remain unchanged in the text. This does not audit circled numbers or Roman numerals."
  }
];
