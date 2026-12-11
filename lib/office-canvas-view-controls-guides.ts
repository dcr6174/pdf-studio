export const officeCanvasViewControlsGuides=[
  {
    "tool": "pptx-show-setup-audit",
    "slug": "check-a-looping-kiosk-range-before-a-lobby-handoff",
    "title": "Check a looping kiosk range before a lobby handoff",
    "sampleAsset": "/samples/b14-check-a-looping-kiosk-range-before-a-lobby-handoff.pptx",
    "sampleLabel": "Download b14-check-a-looping-kiosk-range-before-a-lobby-handoff.pptx",
    "input": "Choose the sample file below, open it in the audit, then compare its JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Stored slide-show setup only; does not play slides, apply defaults or inspect transition timing.\",\n  \"slideCount\": 4,\n  \"settings\": {\n    \"mode\": \"kiosk\",\n    \"selection\": {\n      \"kind\": \"range\",\n      \"first\": 2,\n      \"last\": 4\n    },\n    \"loop\": true,\n    \"useTimings\": true,\n    \"showAnimation\": null,\n    \"showNarration\": null\n  }\n}\n",
    "interpretation": "This four-slide deck asks for kiosk mode, selects slides 2–4 and enables looping and timings. Check actual playback separately; this test only reads saved setup."
  },
  {
    "tool": "pptx-show-setup-audit",
    "slug": "check-a-manual-presenter-deck-with-narration-disabled",
    "title": "Check a manual presenter deck with narration disabled",
    "sampleAsset": "/samples/b14-check-a-manual-presenter-deck-with-narration-disabled.pptx",
    "sampleLabel": "Download b14-check-a-manual-presenter-deck-with-narration-disabled.pptx",
    "input": "Choose the sample file below, open it in the audit, then compare its JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Stored slide-show setup only; does not play slides, apply defaults or inspect transition timing.\",\n  \"slideCount\": 2,\n  \"settings\": {\n    \"mode\": \"present\",\n    \"selection\": {\n      \"kind\": \"all\"\n    },\n    \"loop\": false,\n    \"useTimings\": false,\n    \"showAnimation\": true,\n    \"showNarration\": false\n  }\n}\n",
    "interpretation": "This two-slide deck selects all slides and does not use saved timings or narration. Animations are enabled. These switches do not prove presentation behavior."
  },
  {
    "tool": "xlsx-custom-view-audit",
    "slug": "tell-a-print-view-from-a-filter-view",
    "title": "Tell a print view from a filter view",
    "sampleAsset": "/samples/b14-tell-a-print-view-from-a-filter-view.xlsx",
    "sampleLabel": "Download b14-tell-a-print-view-from-a-filter-view.xlsx",
    "input": "Choose the sample file below, open it in the audit, then compare its JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Stored workbook custom-view switches only; null means undeclared. Omits view names, IDs, sheet data and worksheet-level settings.\",\n  \"views\": [\n    {\n      \"view\": 1,\n      \"includesPrintSettings\": true,\n      \"includesHiddenRowsColumnsAndFilters\": false,\n      \"showsSheetTabs\": null\n    },\n    {\n      \"view\": 2,\n      \"includesPrintSettings\": false,\n      \"includesHiddenRowsColumnsAndFilters\": true,\n      \"showsSheetTabs\": true\n    }\n  ]\n}\n",
    "interpretation": "The first view records print settings but excludes hidden rows, columns and filters. The second shows the opposite. Missing switches are not treated as false."
  },
  {
    "tool": "xlsx-custom-view-audit",
    "slug": "check-for-custom-views-before-sharing-a-template",
    "title": "Check for custom views before sharing a template",
    "sampleAsset": "/samples/b14-check-for-custom-views-before-sharing-a-template.xlsx",
    "sampleLabel": "Download b14-check-for-custom-views-before-sharing-a-template.xlsx",
    "input": "Choose the sample file below, open it in the audit, then compare its JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Stored workbook custom-view switches only; null means undeclared. Omits view names, IDs, sheet data and worksheet-level settings.\",\n  \"views\": []\n}\n",
    "interpretation": "No workbook-level legacy custom view is stored. This does not rule out normal worksheet display settings or newer saved view types."
  },
  {
    "tool": "docx-content-control-audit",
    "slug": "find-locked-and-bound-fields-in-an-intake-template",
    "title": "Find locked and bound fields in an intake template",
    "sampleAsset": "/samples/b14-find-locked-and-bound-fields-in-an-intake-template.docx",
    "sampleLabel": "Download b14-find-locked-and-bound-fields-in-an-intake-template.docx",
    "input": "Choose the sample file below, open it in the audit, then compare its JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Recognized controls in the main body only; text, aliases, IDs, bindings and other parts are not exported.\",\n  \"controls\": [\n    {\n      \"control\": 1,\n      \"type\": \"text\",\n      \"nested\": false,\n      \"lock\": \"sdtLocked\",\n      \"hasDataBinding\": true\n    },\n    {\n      \"control\": 2,\n      \"type\": \"date\",\n      \"nested\": false,\n      \"lock\": null,\n      \"hasDataBinding\": false\n    }\n  ]\n}\n",
    "interpretation": "The first is a text control with a stored lock and a binding declaration. Neither its contents nor the binding target appears in the output. The date control has neither."
  },
  {
    "tool": "docx-content-control-audit",
    "slug": "distinguish-a-group-from-its-nested-editable-control",
    "title": "Distinguish a group from its nested editable control",
    "sampleAsset": "/samples/b14-distinguish-a-group-from-its-nested-editable-control.docx",
    "sampleLabel": "Download b14-distinguish-a-group-from-its-nested-editable-control.docx",
    "input": "Choose the sample file below, open it in the audit, then compare its JSON with the checked result.",
    "expected": "{\n  \"scope\": \"Recognized controls in the main body only; text, aliases, IDs, bindings and other parts are not exported.\",\n  \"controls\": [\n    {\n      \"control\": 1,\n      \"type\": \"group\",\n      \"nested\": false,\n      \"lock\": null,\n      \"hasDataBinding\": false\n    },\n    {\n      \"control\": 2,\n      \"type\": \"richText\",\n      \"nested\": true,\n      \"lock\": \"unlocked\",\n      \"hasDataBinding\": false\n    }\n  ]\n}\n",
    "interpretation": "There are two control declarations, but only the rich-text declaration is nested. The report reflects the stored unlocked switch, not effective editing permissions."
  }
] as const;
