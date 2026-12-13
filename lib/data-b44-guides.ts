export const dataB44Guides=[
  {
    "tool": "csv-weekly-availability-intersection",
    "slug": "find-rehearsal-windows-on-two-weekdays",
    "title": "Find volunteer rehearsal windows across two evenings",
    "input": "Choose the sample; no settings required.",
    "expected": "Monday is 18:30–19:00 and 20:00–20:30. Wednesday is 18:45–19:30. Other days have no shared time.",
    "steps": [
      "Download rehearsal.csv and choose it in the tool.",
      "Apply the listed settings, run the check, and compare the downloaded JSON to the expected results."
    ],
    "interpretation": "Different windows in one cell are separated with a semicolon. Days are on a single clock; no time-zone shifts are inferred.",
    "sampleAsset": "/samples/data-b44/rehearsal.csv",
    "sampleLabel": "Download rehearsal.csv"
  },
  {
    "tool": "csv-weekly-availability-intersection",
    "slug": "find-lab-handoff-hours-around-midnight",
    "title": "Find repeatable late-week lab handoffs",
    "input": "Use the late-week sample with split windows around midnight.",
    "expected": "Friday 23:30–24:00 and Saturday 00:15–00:45 are shared. Sunday has no overlap where two windows only touch.",
    "steps": [
      "Download lab-night.csv and choose it in the tool.",
      "Apply the listed settings, run the check, and compare the downloaded JSON to the expected results."
    ],
    "interpretation": "Midnight is a boundary, not an automatic overnight span. Friday late and Saturday early are returned as separate weekday windows.",
    "sampleAsset": "/samples/data-b44/lab-night.csv",
    "sampleLabel": "Download lab-night.csv"
  },
  {
    "tool": "csv-grouped-pair-checklist",
    "slug": "check-toolkit-stock-at-each-depot",
    "title": "Find absent and repeated stock checks across depots",
    "input": "Use headers depot and part. Groups: East|West. Items: Kit|Tape.",
    "expected": "Three of four expected pairs are covered. West/Tape is missing, East/Kit is repeated on records 1–2, and West/Glue is unexpected.",
    "steps": [
      "Download stock-count.csv and choose it in the tool.",
      "Apply the listed settings, run the check, and compare the downloaded JSON to the expected results."
    ],
    "interpretation": "The two explicit lists specify every required pairing, so an entirely unobserved depot can still be reported.",
    "sampleAsset": "/samples/data-b44/stock-count.csv",
    "sampleLabel": "Download stock-count.csv"
  },
  {
    "tool": "csv-grouped-pair-checklist",
    "slug": "check-language-coverage-for-an-empty-section",
    "title": "Find a section missing all of its translation checks",
    "input": "Use headers section and locale. Groups: Intro|Help. Items: te|en.",
    "expected": "Intro/en and both Help pairs are missing. Intro/hi is unexpected. No expected pair is duplicated.",
    "steps": [
      "Download translations.csv and choose it in the tool.",
      "Apply the listed settings, run the check, and compare the downloaded JSON to the expected results."
    ],
    "interpretation": "A group does not have to occur in the file to be checked. Codes are matched literally without case folding.",
    "sampleAsset": "/samples/data-b44/translations.csv",
    "sampleLabel": "Download translations.csv"
  },
  {
    "tool": "json-reverse-lookup-audit",
    "slug": "find-cupboard-labels-that-name-the-same-location",
    "title": "Catch shared cupboard labels before indexing by location",
    "input": "Open the flat JSON dictionary with no settings.",
    "expected": "Three keys have two distinct values. The North value is used by cupboard-a and cupboard-b.",
    "steps": [
      "Download cupboards.json and choose it in the tool.",
      "Apply the listed settings, run the check, and compare the downloaded JSON to the expected results."
    ],
    "interpretation": "An exact value can map back to several keys. This report identifies collisions but does not choose a winning key.",
    "sampleAsset": "/samples/data-b44/cupboards.json",
    "sampleLabel": "Download cupboards.json"
  },
  {
    "tool": "json-reverse-lookup-audit",
    "slug": "verify-translated-labels-before-reversing-a-dictionary",
    "title": "Check translated display labels for reverse-lookup ambiguity",
    "input": "Load the flat UTF-8 dictionary.",
    "expected": "The first two keys share the decoded Telugu value దారి. The English value Path is not a collision.",
    "steps": [
      "Download captions.json and choose it in the tool.",
      "Apply the listed settings, run the check, and compare the downloaded JSON to the expected results."
    ],
    "interpretation": "Escaped and literal Unicode spellings decode to the same string. Case and whitespace are otherwise matched exactly.",
    "sampleAsset": "/samples/data-b44/captions.json",
    "sampleLabel": "Download captions.json"
  }
];
