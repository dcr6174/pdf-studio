const samples={
  "gpx-track-points-to-csv": [
    [
      "precision-survey.gpx",
      "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<gpx xmlns=\"http://www.topografix.com/GPX/1/1\" version=\"1.1\" creator=\"PDF Studio sample\">\n<trk><trkseg><trkpt lat=\"12.000001\" lon=\"25.700000\"><ele>18.5</ele><time>2026-11-02T12:15:00Z</time></trkpt><trkpt lat=\"12.000002\" lon=\"25.700004\"><ele>19</ele><time>2026-11-02T12:16:00Z</time></trkpt></trkseg></trk>\n</gpx>\n"
    ]
  ],
  "csv-complete-daily-rows": [
    [
      "lab-leap-week.csv",
      "group,date,value\nLab,2024-03-01,0\nLab,2024-02-28,\n"
    ]
  ],
  "csv-effective-date-lookup": [
    [
      "calibration-readings.csv",
      "group,date\nS,2026-04-20\nS,2026-04-05\nS,2026-04-01\n"
    ],
    [
      "calibration-history.csv",
      "group,date,value\nS,2026-04-10,gain2\nS,2026-04-05,gain1\n"
    ]
  ]
} as const;
export const dataB35Sample=(slug:keyof typeof samples)=>samples[slug].map(([name,contents])=>new File([contents],name,{type:name.endsWith(".gpx")?"application/gpx+xml":"text/csv"}));
