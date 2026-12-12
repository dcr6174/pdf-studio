export const dataB38Guides=[
  {
    "tool": "csv-expand-integer-ranges",
    "slug": "expand-a-rack-label-run-and-a-single-id",
    "title": "Expand a rack label run and a single ID",
    "sampleAsset": "/samples/data-b38/rack-ids.csv",
    "sampleLabel": "Download rack-ids.csv",
    "input": "Choose start and end as the endpoint headers.",
    "expected": "Four rows: Blue values 3, 4 and 5, then the single Teal value 9. The original section, start and end fields are repeated.",
    "steps": [
      "Download the example file, then select it in the linked tool.",
      "Run the tool, download the result and compare it with the expected example."
    ],
    "interpretation": "Use this to prepare one row per rack label without manually filling a series."
  },
  {
    "tool": "csv-expand-integer-ranges",
    "slug": "expand-calibration-steps-with-signed-and-large-integers",
    "title": "Expand signed calibration steps and large archival IDs",
    "sampleAsset": "/samples/data-b38/calibration-steps.csv",
    "sampleLabel": "Download calibration-steps.csv",
    "input": "Choose start and end again, including endpoints beyond JavaScript’s safe integer range.",
    "expected": "Rows contain −2, −1, 0, 9007199254740993 and 9007199254740994. The risky =Review label and copied negative endpoint receive apostrophes.",
    "steps": [
      "Download the example file, then select it in the linked tool.",
      "Run the tool, download the result and compare it with the expected example."
    ],
    "interpretation": "Import as text if you need all original digits in a spreadsheet; spreadsheet automatic number types may round these archived IDs."
  },
  {
    "tool": "html-table-grid-to-csv",
    "slug": "flatten-a-class-table-with-merged-headers",
    "title": "Flatten a class table with merged headers",
    "sampleAsset": "/samples/data-b38/class-grid.html",
    "sampleLabel": "Download class-grid.html",
    "input": "Use the supplied plain table with a two-column header and a two-row Art cell.",
    "expected": "Three rows with Group & room repeated in columns one and two, Art repeated in the first column of both body rows, and seats 12 and 15.",
    "steps": [
      "Download the example file, then select it in the linked tool.",
      "Run the tool, download the result and compare it with the expected example."
    ],
    "interpretation": "The visual spans become repeated cell values in the CSV; the caption itself is not exported."
  },
  {
    "tool": "html-table-grid-to-csv",
    "slug": "export-a-multilingual-exhibit-grid-as-csv",
    "title": "Export a multilingual exhibit grid as CSV",
    "sampleAsset": "/samples/data-b38/exhibit-grid.html",
    "sampleLabel": "Download exhibit-grid.html",
    "input": "Use a plain grid containing Telugu, an encoded picture symbol and a formula-like section label.",
    "expected": "Telugu and 🖼 remain intact, and both repeated =Check values receive a leading apostrophe.",
    "steps": [
      "Download the example file, then select it in the linked tool.",
      "Run the tool, download the result and compare it with the expected example."
    ],
    "interpretation": "Copying the plain grid does not execute anything. Import untrusted spreadsheet cells as text."
  },
  {
    "tool": "json-patch-generator-local",
    "slug": "prepare-a-nested-station-config-update-patch",
    "title": "Prepare an exact patch for a station configuration",
    "sampleAsset": "/samples/data-b38/station-old.json",
    "sampleLabel": "Download station-old.json",
    "input": "Place station-old.json in the Original JSON picker and station-new.json in the Updated JSON picker.",
    "expected": "Remove /a~1b/retired, replace /a~1b/~0mode with live, and add /a~1b/threshold as the number token 9007199254740993.",
    "steps": [
      "Download the example files. Choose the original JSON and then the updated JSON in the separate pickers.",
      "Run the tool, download the result and compare it with the expected example."
    ],
    "interpretation": "Unchanged reading is omitted. The patch preserves digits and uses RFC 6901 pointer escapes; it does not run or upload the patch.",
    "sampleAsset2": "/samples/data-b38/station-new.json",
    "sampleLabel2": "Download station-new.json"
  },
  {
    "tool": "json-patch-generator-local",
    "slug": "transfer-a-rotated-root-array-using-a-patch",
    "title": "Transfer a reordered root array with a JSON Patch",
    "sampleAsset": "/samples/data-b38/rotation-old.json",
    "sampleLabel": "Download rotation-old.json",
    "input": "Compare the original and updated time-slot arrays.",
    "expected": "One replace operation at the empty root pointer, using the entire updated array and the exact large token.",
    "steps": [
      "Download the example files. Choose the original JSON and then the updated JSON in the separate pickers.",
      "Run the tool, download the result and compare it with the expected example."
    ],
    "interpretation": "A changed array is replaced as a whole to keep index ordering predictable, not decomposed into moves.",
    "sampleAsset2": "/samples/data-b38/rotation-new.json",
    "sampleLabel2": "Download rotation-new.json"
  }
];
