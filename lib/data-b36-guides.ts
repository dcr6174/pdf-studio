export const dataB36Guides=[
  {
    "tool": "csv-schedule-to-icalendar",
    "slug": "publish-a-two-session-utc-workshop-calendar",
    "title": "Make a two-session workshop calendar from a CSV",
    "input": "A volunteer workshop uses explicit UTC slots. The second title contains Telugu; the first has punctuation in the title and location.",
    "expected": "Two UTC VEVENT records: 09:00–09:30Z and 10:00–11:00Z on June 15, 2026. Room punctuation and the full Telugu title survive.",
    "interpretation": "A calendar viewer may display these instants in your device time zone. Import into a private test calendar to check; this export does not send invitations.",
    "steps": [
      "Choose the workshop CSV and build the calendar.",
      "Download the .ics and check that DTSTART values are 20260615T090000Z and 20260615T100000Z.",
      "In a calendar viewer check the second event title; folded UTF-8 lines combine into one title."
    ],
    "sampleAsset": "/samples/data-b36/utc-workshop.csv",
    "sampleLabel": "Download utc-workshop.csv"
  },
  {
    "tool": "csv-schedule-to-icalendar",
    "slug": "mark-a-leap-day-room-closure-in-a-calendar",
    "title": "Mark a two-day reading-room closure that includes leap day",
    "input": "The room will close for February 28 and 29 in 2028 but should reopen March 1. Use date-only values.",
    "expected": "The ICS has DTSTART;VALUE=DATE:20280228 and DTEND;VALUE=DATE:20280301. The display covers Feb 28 and Feb 29 only.",
    "interpretation": "An all-day end is exclusive. Midnight UTC timestamps are not a substitute for date-only events when the same dates must show everywhere.",
    "steps": [
      "Choose the room-closure CSV and build the calendar.",
      "Open the .ics as text to confirm both VALUE=DATE values.",
      "Review in a private calendar; March 1 is not included."
    ],
    "sampleAsset": "/samples/data-b36/room-closure.csv",
    "sampleLabel": "Download room-closure.csv"
  },
  {
    "tool": "gpx-segment-distance-elevation",
    "slug": "summarize-horizontal-distance-and-elevation-on-a-training-track",
    "title": "Separate training-track distance from ascent and descent",
    "input": "A fictional equatorial training track has three equally spaced points, with elevations 10, 25 and 20 metres.",
    "expected": "The report is 222.4 m horizontal, 15 m ascent and 5 m descent across two elevation edges. It contains no track label or coordinates.",
    "interpretation": "Horizontal distance uses great-circle segments on a sphere. It is neither three-dimensional path length nor a survey-grade distance.",
    "steps": [
      "Choose the training sample and make the summary.",
      "Open the JSON and read horizontal_m, ascent_m and descent_m.",
      "Check there are three points, two known elevation edges and no missing elevation edges."
    ],
    "sampleAsset": "/samples/data-b36/training-loop.gpx",
    "sampleLabel": "Download training-loop.gpx"
  },
  {
    "tool": "gpx-segment-distance-elevation",
    "slug": "measure-an-antimeridian-track-with-a-recording-gap",
    "title": "Measure track sections without inventing a path across a recording gap",
    "input": "Two separate segments include a short antimeridian crossing and an unrelated waypoint. One elevation is missing.",
    "expected": "Segment distances are 222.4 m and 111.2 m; total is 333.6 m. Only the second segment contributes 2 m ascent. The first has one missing elevation edge.",
    "interpretation": "The calculation never joins the end of one segment to the start of another, and it does not interpolate missing elevation. Waypoints are not measured.",
    "steps": [
      "Choose the recording-gap GPX and make the summary.",
      "Check the first segment has horizontal_m around 222.4 and ascent_m null.",
      "Compare both segment distances with the total; the separate waypoint does not count."
    ],
    "sampleAsset": "/samples/data-b36/recording-gap.gpx",
    "sampleLabel": "Download recording-gap.gpx"
  },
  {
    "tool": "vcard-sharing-copy",
    "slug": "export-a-volunteer-roster-without-contact-details",
    "title": "Share only volunteer names from a contact file",
    "input": "The original card has a home address, a private note, a phone number, an email and a link. Forward only the formatted name.",
    "expected": "The exported vCard 4.0 contains one FN: River Park, volunteer. It has no email, phone, address, URL or private note.",
    "interpretation": "Names are still personal data. Check the formatted name itself before sharing; the tool does not redact words inside a name.",
    "steps": [
      "Choose the private-roster sample and leave Fields to keep at Names only.",
      "Build and download the sharing copy.",
      "Open it as text to confirm one FN and no ADR, NOTE, EMAIL or TEL."
    ],
    "sampleAsset": "/samples/data-b36/private-roster.vcf",
    "sampleLabel": "Download private-roster.vcf"
  },
  {
    "tool": "vcard-sharing-copy",
    "slug": "hand-off-work-email-and-phone-without-hidden-card-metadata",
    "title": "Hand off email and phone while dropping profile metadata",
    "input": "Two fictional contact records contain grouped email, a telephone URI, a Telugu name, and unneeded photos, birth date and organization.",
    "expected": "The two formatted names, two emails and two phones remain in the new vCard. The GROUP label, TEL URI wrapper, PHOTO, BDAY, ORG and private property are not carried over.",
    "interpretation": "Kept channels and names are disclosed in the exported file. The source is never changed and the browser does not fetch contact photo links.",
    "steps": [
      "Choose the contact-handoff sample.",
      "Select Names, email and phone and build the sharing copy.",
      "Check that both records import in a test contact viewer and no extra metadata is present."
    ],
    "sampleAsset": "/samples/data-b36/contact-handoff.vcf",
    "sampleLabel": "Download contact-handoff.vcf"
  }
];
