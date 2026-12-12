export const dataB43Guides=[
  {
    "tool": "csv-cross-list-interval-intersection",
    "slug": "compare-room-bookings-with-setup-windows",
    "title": "Find shared room time across two schedules",
    "input": "Key columns: site and room. List: side. Start: start. End: end.",
    "expected": "The intersecting record pairs are 1 + 2 at [8, 10) and 5 + 3 at [15, 18).",
    "steps": [
      "Download rooms.csv and choose it in the tool.",
      "Use the example settings if shown, run the check, then download the JSON report."
    ],
    "interpretation": "Records 1 and 3 only touch at 10, so they do not overlap. Room B is a different key, so its timing does not count.",
    "sampleAsset": "/samples/data-b43/rooms.csv",
    "sampleLabel": "Download rooms.csv"
  },
  {
    "tool": "csv-cross-list-interval-intersection",
    "slug": "align-sensor-overlaps-by-station-and-channel",
    "title": "Check two sensor runs only on the same station and channel",
    "input": "Key columns: station and channel. List: list. Start: from. End: to.",
    "expected": "Left record 2 intersects right record 1 at [26, 35) and right record 5 at [21, 23), in right-record order.",
    "steps": [
      "Download sensors.csv and choose it in the tool.",
      "Use the example settings if shown, run the check, then download the JSON report."
    ],
    "interpretation": "Literal, Unicode-aware keys must match as two separate cells. Embedded commas do not collapse different keys together.",
    "sampleAsset": "/samples/data-b43/sensors.csv",
    "sampleLabel": "Download sensors.csv"
  },
  {
    "tool": "csv-dependency-waves",
    "slug": "group-zine-work-by-prerequisite-stage",
    "title": "Plan waves for a zine release",
    "input": "Task column: task. Prerequisite column: requires.",
    "expected": "Prepare Edit, Art and Labels in wave 1, then Print in wave 2 and Pack in wave 3. No task is blocked.",
    "steps": [
      "Download zine.csv and choose it in the tool.",
      "Use the example settings if shown, run the check, then download the JSON report."
    ],
    "interpretation": "Print needs both Edit and Art. The repeated Print → Edit edge is counted once; this does not estimate duration or staffing.",
    "sampleAsset": "/samples/data-b43/zine.csv",
    "sampleLabel": "Download zine.csv"
  },
  {
    "tool": "csv-dependency-waves",
    "slug": "trace-blocked-exhibit-handoffs",
    "title": "Trace circular handoffs before an exhibit opens",
    "input": "Task column: step. Prerequisite column: needs.",
    "expected": "Measure and Signage appear in wave 1, then Order in wave 2. Measure is implicit. Mount, Approval and Inspect are blocked.",
    "steps": [
      "Download exhibit.csv and choose it in the tool.",
      "Use the example settings if shown, run the check, then download the JSON report."
    ],
    "interpretation": "Approval and Inspect wait on one another. Mount is downstream, not itself part of that cycle. An implicit task is mentioned only as a prerequisite.",
    "sampleAsset": "/samples/data-b43/exhibit.csv",
    "sampleLabel": "Download exhibit.csv"
  },
  {
    "tool": "json-unsafe-integer-literal-audit",
    "slug": "audit-catalog-identifiers-before-javascript-ingestion",
    "title": "Catch record IDs that lose precision in JavaScript",
    "input": "Load the JSON file without re-saving it through a JavaScript editor first.",
    "expected": "Three plain integer literals are checked. Findings: /rows/1/id above the safe range; /rows/3/id below it.",
    "steps": [
      "Download ids.json and choose it in the tool.",
      "Use the example settings if shown, run the check, then download the JSON report."
    ],
    "interpretation": "Numeric strings and fractional spellings are excluded. Out-of-range integers are not guaranteed to participate in exact integer arithmetic after JavaScript Number conversion.",
    "sampleAsset": "/samples/data-b43/ids.json",
    "sampleLabel": "Download ids.json"
  },
  {
    "tool": "json-unsafe-integer-literal-audit",
    "slug": "locate-large-counters-under-escaped-json-keys",
    "title": "Find a huge exported counter under a punctuation-heavy key",
    "input": "Load the unmodified JSON export. No settings are needed.",
    "expected": "Three plain integer literals are checked. The one finding is /samples/lab~1east~02/counter, above the safe range.",
    "steps": [
      "Download counters.json and choose it in the tool.",
      "Use the example settings if shown, run the check, then download the JSON report."
    ],
    "interpretation": "JSON Pointer escapes a slash as ~1 and a tilde as ~0. Exponent notation is outside this audit even when the represented number is large.",
    "sampleAsset": "/samples/data-b43/counters.json",
    "sampleLabel": "Download counters.json"
  }
];
