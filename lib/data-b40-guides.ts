export const dataB40Guides=[
  {
    "tool": "csv-resource-coverage-gaps",
    "slug": "find-free-inspection-windows-for-two-stations",
    "title": "Find free inspection windows for two stations",
    "sampleAsset": "/samples/data-b40/stations.csv",
    "sampleLabel": "Download stations.csv",
    "input": "Set Resource column to station, Start column to start, End column to end and window to 0–60.",
    "expected": "North: 30–45. South: 0–35. The three overlapping or clipped North reservations count as coverage.",
    "steps": [
      "Load the reservation sheet and use the full 0–60 inspection window.",
      "Find uncovered spans. Open the JSON report and check each station separately before assigning an inspection."
    ],
    "interpretation": "Overlapping reservations and intervals that extend beyond the window do not produce false gaps."
  },
  {
    "tool": "csv-resource-coverage-gaps",
    "slug": "locate-uncovered-shelves-without-counting-touching-spans",
    "title": "Locate uncovered shelves without counting touching spans",
    "sampleAsset": "/samples/data-b40/shelf-bays.csv",
    "sampleLabel": "Download shelf-bays.csv",
    "input": "Set Resource column to aisle, Start column to from, End column to to and window to 10–20.",
    "expected": "తెలుగు is uncovered from 16–20; East has no coverage in the window, so its missing span is 10–20.",
    "steps": [
      "Open the shelf fixture and enter the narrower 10–20 window.",
      "Read the gap endpoints in the JSON report. The space between positions is measured without including the ending boundary."
    ],
    "interpretation": "Resources with records only outside the window still appear; unknown resources with no input records do not."
  },
  {
    "tool": "csv-fill-numeric-gaps",
    "slug": "estimate-missing-sensor-readings-between-known-rows",
    "title": "Estimate missing sensor readings between known rows",
    "sampleAsset": "/samples/data-b40/sensor.csv",
    "sampleLabel": "Download sensor.csv",
    "input": "Set Numeric column to reading.",
    "expected": "The missing readings at rows for 02 and 03 become 1 and 3. The leading and trailing blanks remain.",
    "steps": [
      "Open the sensor fixture in time order. The row order substitutes for a regular time grid.",
      "Download the resulting CSV and verify 1 and 3. Leave blanks at the edges for separate review."
    ],
    "interpretation": "The tool interpolates only between observed anchors, never extrapolates or reads the minute field."
  },
  {
    "tool": "csv-fill-numeric-gaps",
    "slug": "fill-a-survey-gap-without-reinterpreting-notes",
    "title": "Fill a survey gap without reinterpreting notes",
    "sampleAsset": "/samples/data-b40/survey.csv",
    "sampleLabel": "Download survey.csv",
    "input": "Set Numeric column to height.",
    "expected": "The midpoint, 0.0000005, rounds to 0.000001. The copied formula-like note gets an apostrophe; 002 remains a literal CSV field.",
    "steps": [
      "Open the three-row survey sample and choose the height column, not point.",
      "Download CSV and import ID/note columns as text if using a spreadsheet. Read the second height and compare the adjacent note."
    ],
    "interpretation": "Inferred values round to six decimal places, with exact halves rounded away from zero. Formula-like text in other columns is protected."
  },
  {
    "tool": "json-field-value-frequencies",
    "slug": "distinguish-a-missing-shipment-status-from-null",
    "title": "Distinguish a missing shipment status from null",
    "sampleAsset": "/samples/data-b40/shipping.json",
    "sampleLabel": "Download shipping.json",
    "input": "Set Field name to status.",
    "expected": "One missing field. Counts are ready (string) 2, null 1, false (boolean) 1, and false (string) 1.",
    "steps": [
      "Open the shipment feed and select the exact status property.",
      "Download the JSON tally and compare the missing count to the explicit null row."
    ],
    "interpretation": "Absent values and JSON null often mean different things. Other properties are not returned."
  },
  {
    "tool": "json-field-value-frequencies",
    "slug": "count-large-reading-tokens-without-number-rounding",
    "title": "Count large reading tokens without number rounding",
    "sampleAsset": "/samples/data-b40/reading-codes.json",
    "sampleLabel": "Download reading-codes.json",
    "input": "Set Field name to code.",
    "expected": "The number token 9007199254740993 appears twice. Its quoted string appears once. The number spellings 1e0 and 1 are separate entries.",
    "steps": [
      "Open the reading fixture and select code.",
      "Download the tally and inspect each entry’s type and value together, without converting number text to floating-point."
    ],
    "interpretation": "Numbers are grouped by literal spelling, and their tokens are exported as text with type number. It is not a numerical histogram."
  }
];
