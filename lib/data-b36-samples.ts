const samples={
  "csv-schedule-to-icalendar": [
    "utc-workshop.csv",
    "title,start,end,location\n\"Volunteer briefing, room A\",2026-06-15T09:00:00Z,2026-06-15T09:30:00Z,Hall; floor 2\nతెలుగు పఠనం తెలుగు పఠనం తెలుగు పఠనం తెలుగు పఠనం తెలుగు పఠనం తెలుగు పఠనం తెలుగు పఠనం తెలుగు పఠనం ,2026-06-15T10:00:00Z,2026-06-15T11:00:00Z,\n"
  ],
  "gpx-segment-distance-elevation": [
    "training-loop.gpx",
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<gpx xmlns=\"http://www.topografix.com/GPX/1/1\" version=\"1.1\" creator=\"PDF Studio fictional fixture\"><trk><name>Hidden name</name><trkseg><trkpt lat=\"0\" lon=\"1\"><ele>10</ele></trkpt><trkpt lat=\"0\" lon=\"1.001\"><ele>25</ele></trkpt><trkpt lat=\"0\" lon=\"1.002\"><ele>20</ele></trkpt></trkseg></trk></gpx>\n"
  ],
  "vcard-sharing-copy": [
    "private-roster.vcf",
    "BEGIN:VCARD\nVERSION:3.0\nFN:River Park\\, volunteer\nEMAIL:river@example.test\nTEL:+1 555 0100\nADR:;;Private-home;Hidden City;;;\nNOTE:Do not forward this\nURL:https://example.test/no-fetch\nEND:VCARD\n"
  ]
} as const;
export const dataB36Sample=(slug:keyof typeof samples)=>{const [name,contents]=samples[slug];return [new File([contents],name,{type:name.endsWith(".gpx")?"application/gpx+xml":name.endsWith(".vcf")?"text/vcard":"text/csv"})];};
