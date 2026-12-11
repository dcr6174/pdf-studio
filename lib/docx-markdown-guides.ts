export const docxMarkdownGuides=[
 {tool:'docx-to-markdown',slug:'move-a-word-stock-table-into-a-markdown-wiki',title:'Move a Word stock table into a Markdown wiki',
  sampleAsset:'/samples/word-shift-handover-v1.docx',sampleLabel:'Download shift handover DOCX',
  input:'Choose the shift handover DOCX. Its first inventory row is marked as a header in Word. Convert, then download the Markdown. Open it in a preview that supports GitHub-style tables.',
  expected:'# Shift handover\n\nCheck supplies at 08&#58;30\n\n| Item | Count |\n| --- | --- |\n| Sealed kits | 12 |\n| Spare tags | 4 |\n\nNumbers confirmed\\.\n',
  interpretation:'The preview should show two columns and keep 12 on the Sealed kits row. The source escapes literal punctuation so it does not become Markdown syntax. The time remains readable, but its Word bold formatting is not reproduced. If the site’s renderer does not support pipe tables, paste the values into that wiki’s own table editor.'},
 {tool:'docx-to-markdown',slug:'publish-a-word-workshop-checklist-with-searchable-headings',title:'Turn the two pages of workshop notes into a searchable web handout',
  sampleAsset:'/samples/word-workshop-checklist-v1.docx',sampleLabel:'Download workshop checklist DOCX',
  input:'Choose the workshop DOCX. In Word, Room reset starts on a new page. Convert and check the headings and café in the Markdown preview before pasting it into your site.',
  expected:'# Workshop overview\n\nPrint a copy for the facilitator\\.\n\n## Room reset\n\nPlease return borrowed tools\\.\n\nReview the café area next\\.\n',
  interpretation:'The Word page break and centered layout do not survive. Room reset remains a second-level heading, the order of the notes stays the same, and café keeps its accented character. Check the heading hierarchy rather than comparing page numbers.'},
] as const;
