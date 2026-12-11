export const textEditingB19Guides=[
  {
    "tool": "markdown-fence-language-audit",
    "slug": "check-language-tags-before-publishing-a-dev-note",
    "title": "Check language tags before publishing a dev note",
    "input": "~~~JS\nconsole.log(1)\n~~~\n\n~~~\nprivate example\n~~~",
    "expected": "{\n  \"fences\": [\n    {\n      \"openingLine\": 1,\n      \"closingLine\": 3,\n      \"language\": \"javascript\"\n    },\n    {\n      \"openingLine\": 5,\n      \"closingLine\": 7,\n      \"language\": \"missing\"\n    }\n  ]\n}",
    "steps": [
      "Paste the Markdown note and run the audit.",
      "Fix the missing language tag on line 5 in your source."
    ],
    "interpretation": "The JS alias resolves to JavaScript without including either fenced block’s content."
  },
  {
    "tool": "markdown-fence-language-audit",
    "slug": "locate-a-private-fence-tag-and-unclosed-example",
    "title": "Locate a private fence tag and an unclosed example",
    "input": "<!--\n~~~js\nx=1\n~~~\n-->\n\n~~~InternalSourceName\ntext",
    "expected": "{\n  \"fences\": [\n    {\n      \"openingLine\": 7,\n      \"closingLine\": null,\n      \"language\": \"unrecognized\"\n    }\n  ]\n}",
    "steps": [
      "Paste the draft with the example inside the comment.",
      "Review the unclosed fence at line 7 without copying its custom tag."
    ],
    "interpretation": "Commented examples are skipped. A null closing line means no matching closing fence was found."
  },
  {
    "tool": "repair-discretionary-soft-hyphens",
    "slug": "join-a-marked-word-in-a-copied-pdf-guide",
    "title": "Join a marked word in a copied PDF guide",
    "input": "inter­\noperable and well-known",
    "expected": "interoperable and well-known",
    "steps": [
      "Paste text copied from a PDF containing a real U+00AD before the line break.",
      "Run the repair and compare the joined word and visible hyphen."
    ],
    "interpretation": "The soft separator is removed; the visible hyphen is not touched."
  },
  {
    "tool": "repair-discretionary-soft-hyphens",
    "slug": "remove-an-invisible-in-word-break-without-reflowing-a-note",
    "title": "Remove an invisible in-word break without reflowing a note",
    "input": "co­operate\nunmarked wrap\nvisible-break\nUnchanged",
    "expected": "cooperate\nunmarked wrap\nvisible-break\nUnchanged",
    "steps": [
      "Paste the note with explicit discretionary breaks.",
      "Run the repair, then verify that the regular line breaks remain."
    ],
    "interpretation": "The repair is limited to explicit in-word soft hyphens."
  },
  {
    "tool": "collapse-exact-adjacent-paragraphs",
    "slug": "clean-a-doubled-instruction-after-merging-notes",
    "title": "Clean a doubled instruction after merging notes",
    "input": "Open the lid.\nKeep the tag.\n\nOpen the lid.\nKeep the tag.\n\nClose the box.",
    "expected": "Open the lid.\nKeep the tag.\n\nClose the box.",
    "steps": [
      "Paste the notes with a blank separator between paragraphs.",
      "Run the tool and check that the two-line instruction appears once."
    ],
    "interpretation": "The later unrelated paragraph stays in place."
  },
  {
    "tool": "collapse-exact-adjacent-paragraphs",
    "slug": "keep-a-repeated-refrain-when-another-paragraph-intervenes",
    "title": "Keep a repeated refrain when another paragraph intervenes",
    "input": "Refrain\n\nRefrain\n\nAside\n\nRefrain\n",
    "expected": "Refrain\n\nAside\n\nRefrain\n",
    "steps": [
      "Paste the draft with consecutive and separated repeats.",
      "Check that the refrain after Aside remains."
    ],
    "interpretation": "Only identical adjacent paragraphs collapse; this is not a global deduplicator."
  }
];
