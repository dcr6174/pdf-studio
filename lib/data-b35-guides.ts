export const dataB35Guides=[
  {
    "tool": "gpx-track-points-to-csv",
    "slug": "preserve-gpx-survey-position-digits",
    "title": "Check exact coordinate digits from a GPX survey",
    "input": "A fictional survey device recorded two points one minute apart. Keep the saved decimal digits in the handoff.",
    "expected": "Rows 1,1,1 and 1,1,2 contain latitude 12.000001 and 12.000002, with longitude 25.700000 and 25.700004. Elevation is 18.5 and 19 metres.",
    "interpretation": "Both points belong to the same track segment. This checks the stored numbers, not GPS accuracy. The CSV contains exact locations; review before sharing.",
    "steps": [
      "Open the sample GPX in GPX Track Points to CSV and export the CSV.",
      "Open the downloaded CSV as plain text or import coordinates as text to preserve trailing zeroes.",
      "Compare the two original time_utc values: 12:15:00Z and 12:16:00Z."
    ],
    "sampleAsset": "/samples/data-b35/precision-survey.gpx",
    "sampleLabel": "Download precision-survey.gpx"
  },
  {
    "tool": "gpx-track-points-to-csv",
    "slug": "separate-gpx-track-recording-gaps",
    "title": "Keep GPX recording gaps separate in a CSV",
    "input": "The first recording resumed in a new segment after a device gap. The file also has a second recording and an unrelated saved waypoint.",
    "expected": "Find coordinates -12,25 at 1,1,1; -11.9,25.1 at 1,2,1; and 7,-0.02 at 2,1,1. Blank elevations and times remain blank. The waypoint is absent.",
    "interpretation": "Point numbering starts anew in each segment. Group by the track and segment columns before drawing lines; do not join segments through gaps.",
    "steps": [
      "Choose the two-recording sample GPX and export CSV.",
      "Read the first three columns to label the independent segments.",
      "Check that the only populated elevation is 14 and only the last point has a time."
    ],
    "sampleAsset": "/samples/data-b35/two-recordings-with-a-gap.gpx",
    "sampleLabel": "Download two-recordings-with-a-gap.gpx"
  },
  {
    "tool": "csv-complete-daily-rows",
    "slug": "mark-an-unmeasured-leap-day",
    "title": "Mark a missing leap day without changing measured zero",
    "input": "A lab logged an existing blank Feb 28 and a measured zero March 1, but did not record leap day.",
    "expected": "Lab,2024-02-28,,0 · Lab,2024-02-29,,1 · Lab,2024-03-01,0,0. Only the middle row is added.",
    "interpretation": "The existing blank was observed, the blank on Feb 29 was inserted, and 0 is a real source value. Treat those cases separately in the lab report.",
    "steps": [
      "Choose the sample CSV.",
      "Enter group and date as the column headings. Set the first date to 2024-02-28 and the final date to 2024-03-01.",
      "Complete the rows and review the row_added column in the downloaded CSV. The tool never fills a measurement."
    ],
    "sampleAsset": "/samples/data-b35/lab-leap-week.csv",
    "sampleLabel": "Download lab-leap-week.csv"
  },
  {
    "tool": "csv-complete-daily-rows",
    "slug": "complete-two-groups-across-new-year",
    "title": "Complete two CSV reporting groups across New Year",
    "input": "Prepare two rows per site before comparing the year-end inventory.",
    "expected": "Group B appears first with its observed Dec 31 row, retaining 002, and a blank Jan 1 row. Group A follows with a blank Dec 31 row and its observed Jan 1 row.",
    "interpretation": "Group order follows first appearance, then dates increase inside each group. An added day never borrows a value from the other group.",
    "steps": [
      "Choose the sample CSV.",
      "Enter group and date as the column headings. Set the first date to 2026-12-31 and the final date to 2027-01-01.",
      "Complete the rows and review the row_added column in the downloaded CSV. The tool never fills a measurement."
    ],
    "sampleAsset": "/samples/data-b35/groups-at-year-end.csv",
    "sampleLabel": "Download groups-at-year-end.csv"
  },
  {
    "tool": "csv-effective-date-lookup",
    "slug": "join-a-calibration-history-by-reading-date",
    "title": "Attach the calibration in effect on each reading date",
    "input": "The calibration history arrived out of date order. Use the version active when the sample sensor reading was taken.",
    "expected": "Apr 20 matches Apr 10 and gain2. Apr 5 matches Apr 5 and gain1. Apr 1 has no match; reading rows stay in their original order.",
    "interpretation": "Earlier readings cannot match future settings. Exact-date changes apply that day. Compare the matched dates before using the calibration column.",
    "steps": [
      "Choose the first sample as the target CSV and the second as the effective-date reference.",
      "Use group and date for both files, and value as the reference value column.",
      "Leave maximum age blank. Match the rows and check matched_date and matched_value in the CSV."
    ],
    "sampleAsset": "/samples/data-b35/calibration-readings.csv",
    "sampleLabel": "Download calibration-readings.csv",
    "sampleAsset2": "/samples/data-b35/calibration-history.csv",
    "sampleLabel2": "Download calibration-history.csv"
  },
  {
    "tool": "csv-effective-date-lookup",
    "slug": "exclude-expired-assignments-in-a-date-join",
    "title": "Exclude stale assignments with a two-day lookup window",
    "input": "Match fictional training sessions to assignments made at most two calendar days earlier.",
    "expected": "A May 5 has no match; B May 5 gets guide from May 4; A May 3 gets mentor from May 1 exactly at the age limit.",
    "interpretation": "Maximum age is inclusive. A newer date in another group does not rescue an expired match.",
    "steps": [
      "Choose the first sample as the target CSV and the second as the effective-date reference.",
      "Use group and date for both files, and value as the reference value column.",
      "Set maximum age to 2 days. Match the rows and check matched_date and matched_value in the CSV."
    ],
    "sampleAsset": "/samples/data-b35/training-sessions.csv",
    "sampleLabel": "Download training-sessions.csv",
    "sampleAsset2": "/samples/data-b35/training-assignments.csv",
    "sampleLabel2": "Download training-assignments.csv"
  }
];
