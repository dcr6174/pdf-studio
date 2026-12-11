export const officeSharingAuditGuides=[
  {
    "tool": "pptx-picture-alt-audit",
    "slug": "find-undescribed-pictures-in-training-slides",
    "title": "Find undescribed pictures in training slides",
    "sampleAsset": "/samples/b10-find-undescribed-pictures-in-training-slides.pptx",
    "sampleLabel": "Download b10-find-undescribed-pictures-in-training-slides.pptx",
    "input": "Download and choose the deck. Run Audit picture descriptions and inspect the slide and picture numbers in the JSON report.",
    "expected": "{\n  \"scope\": \"Stored picture descriptions only; not accessibility certification\",\n  \"pictures\": 2,\n  \"missingDescriptions\": 1,\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"hidden\": false,\n      \"pictures\": 2,\n      \"withoutDescription\": [\n        2\n      ]\n    }\n  ]\n}\n",
    "interpretation": "Picture 2 has only a title and a whitespace description. Look at that picture in the editor and write a useful description if the picture conveys information."
  },
  {
    "tool": "pptx-picture-alt-audit",
    "slug": "find-a-missing-description-on-a-hidden-backup-slide",
    "title": "Find a missing description on a hidden backup slide",
    "sampleAsset": "/samples/b10-find-a-missing-description-on-a-hidden-backup-slide.pptx",
    "sampleLabel": "Download b10-find-a-missing-description-on-a-hidden-backup-slide.pptx",
    "input": "Download and choose the deck. Run Audit picture descriptions and inspect the slide and picture numbers in the JSON report.",
    "expected": "{\n  \"scope\": \"Stored picture descriptions only; not accessibility certification\",\n  \"pictures\": 2,\n  \"missingDescriptions\": 1,\n  \"slides\": [\n    {\n      \"slide\": 1,\n      \"hidden\": false,\n      \"pictures\": 1,\n      \"withoutDescription\": []\n    },\n    {\n      \"slide\": 2,\n      \"hidden\": true,\n      \"pictures\": 1,\n      \"withoutDescription\": [\n        1\n      ]\n    }\n  ]\n}\n",
    "interpretation": "The visible slide has a stored description. The backup slide also contains a picture, but lacks a description. The report does not judge whether a picture is decorative or whether any wording is useful."
  },
  {
    "tool": "xlsx-defined-name-scope",
    "slug": "check-workbook-and-sheet-names-before-merging-sheets",
    "title": "Check workbook and sheet names before merging sheets",
    "sampleAsset": "/samples/b10-check-workbook-and-sheet-names-before-merging-sheets.xlsx",
    "sampleLabel": "Download b10-check-workbook-and-sheet-names-before-merging-sheets.xlsx",
    "input": "Download and choose the workbook. Run Map name scopes and compare the entries by scope, sheet number and hidden flag.",
    "expected": "{\n  \"scope\": \"Declared names only; targets, cell values and expressions omitted\",\n  \"nameCount\": 2,\n  \"names\": [\n    {\n      \"name\": \"TaxCode\",\n      \"scope\": \"workbook\",\n      \"sheet\": null,\n      \"hidden\": false\n    },\n    {\n      \"name\": \"TaxCode\",\n      \"scope\": \"worksheet\",\n      \"sheet\": 1,\n      \"hidden\": false\n    }\n  ]\n}\n",
    "interpretation": "The same spelling appears at workbook level and on the first worksheet. Check the intended scope in Excel before copying a sheet; this report does not resolve a formula."
  },
  {
    "tool": "xlsx-defined-name-scope",
    "slug": "locate-a-hidden-defined-name-in-a-reused-workbook",
    "title": "Locate a hidden defined name in a reused workbook",
    "sampleAsset": "/samples/b10-locate-a-hidden-defined-name-in-a-reused-workbook.xlsx",
    "sampleLabel": "Download b10-locate-a-hidden-defined-name-in-a-reused-workbook.xlsx",
    "input": "Download and choose the workbook. Run Map name scopes and compare the entries by scope, sheet number and hidden flag.",
    "expected": "{\n  \"scope\": \"Declared names only; targets, cell values and expressions omitted\",\n  \"nameCount\": 2,\n  \"names\": [\n    {\n      \"name\": \"VisibleAnchor\",\n      \"scope\": \"workbook\",\n      \"sheet\": null,\n      \"hidden\": false\n    },\n    {\n      \"name\": \"HiddenAnchor\",\n      \"scope\": \"worksheet\",\n      \"sheet\": 2,\n      \"hidden\": true\n    }\n  ]\n}\n",
    "interpretation": "HiddenAnchor is a hidden name associated with the second worksheet. The defined name’s hidden flag is separate from the visibility of the worksheet itself."
  },
  {
    "tool": "docx-field-type-map",
    "slug": "find-mail-merge-placeholders-without-reading-customer-values",
    "title": "Find mail-merge placeholders without reading customer values",
    "sampleAsset": "/samples/b10-find-mail-merge-placeholders-without-reading-customer-values.docx",
    "sampleLabel": "Download b10-find-mail-merge-placeholders-without-reading-customer-values.docx",
    "input": "Download and choose the Word document. Run Map field types. Check the kind and main-body block number for each field.",
    "expected": "{\n  \"scope\": \"Main body field types only; instructions, arguments and displayed values omitted\",\n  \"completeFields\": 2,\n  \"unfinishedFields\": 0,\n  \"unmatchedBoundaryMarkers\": 0,\n  \"fields\": [\n    {\n      \"block\": 1,\n      \"kind\": \"MERGEFIELD\",\n      \"encoding\": \"simple\"\n    },\n    {\n      \"block\": 2,\n      \"kind\": \"DOCPROPERTY\",\n      \"encoding\": \"simple\"\n    }\n  ]\n}\n",
    "interpretation": "The report distinguishes merge placeholders from document properties and does not show the fields’ arguments or the example customer string."
  },
  {
    "tool": "docx-field-type-map",
    "slug": "spot-linked-fields-beside-a-page-number-field",
    "title": "Spot linked fields beside a page-number field",
    "sampleAsset": "/samples/b10-spot-linked-fields-beside-a-page-number-field.docx",
    "sampleLabel": "Download b10-spot-linked-fields-beside-a-page-number-field.docx",
    "input": "Download and choose the Word document. Run Map field types. Check the kind and main-body block number for each field.",
    "expected": "{\n  \"scope\": \"Main body field types only; instructions, arguments and displayed values omitted\",\n  \"completeFields\": 2,\n  \"unfinishedFields\": 0,\n  \"unmatchedBoundaryMarkers\": 0,\n  \"fields\": [\n    {\n      \"block\": 1,\n      \"kind\": \"INCLUDETEXT\",\n      \"encoding\": \"complex\"\n    },\n    {\n      \"block\": 2,\n      \"kind\": \"PAGE\",\n      \"encoding\": \"complex\"\n    }\n  ]\n}\n",
    "interpretation": "A linked-text field is declared in the first block and a page field in the second. The tool neither opens the linked document nor recalculates a page number."
  }
] as const;
