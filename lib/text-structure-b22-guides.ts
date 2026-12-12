export const textStructureB22Guides=[
  {
    "tool": "extract-email-quoted-lines",
    "slug": "recover-quoted-requirements-without-a-new-email-reply",
    "title": "Recover quoted requirements without the new reply",
    "input": "Reply: Confirmed.\n> Keep the existing labels.\n>\n> Preserve tab order.\nSent from this device.",
    "expected": "Keep the existing labels.\n\nPreserve tab order.",
    "steps": [
      "Paste a plain-text copy of the exchange.",
      "Extract the quoted lines and compare the two requirements and their blank separator."
    ],
    "interpretation": "The unquoted reply and signature never appear in the result. Review the extracted lines before sharing."
  },
  {
    "tool": "extract-email-quoted-lines",
    "slug": "preserve-a-nested-quote-from-a-bilingual-thread",
    "title": "Preserve a nested quote from a bilingual thread",
    "input": "New message\n> Próxima revisión\n>> 旧メモ\n> Confirmed",
    "expected": "Próxima revisión\n> 旧メモ\nConfirmed",
    "steps": [
      "Paste a plain-text inline reply with two quoting levels.",
      "Extract the quote and check that the earlier Japanese note still has one > marker."
    ],
    "interpretation": "One quote layer is removed. The output does not infer which person wrote each line."
  },
  {
    "tool": "markdown-front-matter-split",
    "slug": "separate-a-project-note-header-from-a-body-rule",
    "title": "Separate a project note header from a body rule",
    "input": "---\ntitle: Private notes\n---\n# Agenda\n\n---\n\nDecisions",
    "expected": "{\n  \"frontMatter\": \"title: Private notes\",\n  \"body\": \"# Agenda\\n\\n---\\n\\nDecisions\",\n  \"closingLine\": 3\n}",
    "steps": [
      "Paste the document including its opening separator.",
      "Download JSON and compare the header text, closing line and body rule."
    ],
    "interpretation": "The later --- is a body rule, not a second closing fence."
  },
  {
    "tool": "markdown-front-matter-split",
    "slug": "export-a-front-matter-block-closed-by-three-dots",
    "title": "Export a front matter block closed by three dots",
    "input": "---\ncaption: |\n  বাংলা\n  Español\n...\n",
    "expected": "{\n  \"frontMatter\": \"caption: |\\n  বাংলা\\n  Español\",\n  \"body\": \"\",\n  \"closingLine\": 5\n}",
    "steps": [
      "Paste the bilingual metadata-only note.",
      "Check that indentation remains and the body is empty in the JSON export."
    ],
    "interpretation": "The tool splits raw source only. It does not validate or execute YAML."
  },
  {
    "tool": "ordered-text-step-audit",
    "slug": "confirm-release-steps-with-notes-between-them",
    "title": "Confirm release steps with notes between them",
    "input": "Build complete\nQA note: narrow screen checked\nApproved\nQA note: user copy checked\nPublished\n===STEPS===\nBuild complete\nApproved\nPublished",
    "expected": "{\n  \"complete\": true,\n  \"required\": 3,\n  \"matched\": [\n    {\n      \"step\": 1,\n      \"line\": 1\n    },\n    {\n      \"step\": 2,\n      \"line\": 3\n    },\n    {\n      \"step\": 3,\n      \"line\": 5\n    }\n  ],\n  \"firstUnmatchedStep\": null\n}",
    "steps": [
      "Paste the event record and list the three expected lines below the divider.",
      "Check that recorded positions 1, 3 and 5 are returned in the report."
    ],
    "interpretation": "The notes are skipped. The report proves line order only, not that the external actions occurred."
  },
  {
    "tool": "ordered-text-step-audit",
    "slug": "detect-a-missing-second-signoff-in-a-hand-over",
    "title": "Detect a missing second sign-off in a handover",
    "input": "Reviewed\nReviewer note\nHanded over\n===STEPS===\nReviewed\nReviewed\nHanded over",
    "expected": "{\n  \"complete\": false,\n  \"required\": 3,\n  \"matched\": [\n    {\n      \"step\": 1,\n      \"line\": 1\n    }\n  ],\n  \"firstUnmatchedStep\": 2\n}",
    "steps": [
      "Place both required review lines above the handover step in the expected list.",
      "Run the audit and check that one source record cannot count as both reviews."
    ],
    "interpretation": "The report stops at the first missing required step. A later matching line does not make the sequence complete."
  }
];
