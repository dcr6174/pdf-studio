export const dataB34Guides=[
  {
    "tool": "ics-events-to-csv",
    "slug": "make-an-overnight-rehearsal-timetable",
    "title": "Make an overnight rehearsal timetable from an ICS event",
    "input": "Turn a venue export into a compact handoff for the late crew.",
    "expected": "One UTC event crosses midnight and spans 4,500 seconds (75 minutes). The title stays Stage, sound.",
    "interpretation": "Read the Start and End exclusive columns before comparing duration. The earlier date in Start is not an error. Alarm details and descriptions are not exported.",
    "steps": [
      "Open the fixture in Calendar Events to CSV.",
      "Export CSV and compare the two UTC calendar dates before checking Duration seconds.",
      "Open the CSV as comma-separated text to see that Stage, sound is one title field."
    ],
    "sampleAsset": "/samples/data-b34/overnight-rehearsal.ics",
    "sampleLabel": "Download overnight-rehearsal.ics"
  },
  {
    "tool": "ics-events-to-csv",
    "slug": "make-an-all-day-school-closure-roster",
    "title": "Read all-day closure dates without an off-by-one error",
    "input": "Turn a date-only school closure into a compact staffing roster without creating a calendar account.",
    "expected": "The row starts Dec 19 and ends exclusively Dec 22. That covers Dec 19–21, for 259,200 seconds across three calendar dates.",
    "interpretation": "The end-date value is the first day not covered. An all-day value is not a midnight time in your zone.",
    "steps": [
      "Upload the all-day fixture and export the CSV.",
      "Find the first and exclusive end dates; list the three covered dates in the staffing roster.",
      "Do not subtract another day from the start or treat the end as an included closure date."
    ],
    "sampleAsset": "/samples/data-b34/school-closure.ics",
    "sampleLabel": "Download school-closure.ics"
  },
  {
    "tool": "vcard-contacts-to-json",
    "slug": "check-a-business-contact-handoff",
    "title": "Check both email addresses in a contact handoff",
    "input": "Review a fictional studio contact before handing the details to a colleague.",
    "expected": "One contact named Wei, Lin keeps both email addresses in the original order. The organization records Studio, East and Production separately.",
    "interpretation": "A comma in a name or organization does not split the contact. TYPE and preference labels are not included.",
    "steps": [
      "Choose the fictional studio VCF and export JSON.",
      "Open the output in a text editor and find both items in the emails array.",
      "Read the nested organizations array to distinguish the studio label from its team."
    ],
    "sampleAsset": "/samples/data-b34/studio-contact.vcf",
    "sampleLabel": "Download studio-contact.vcf"
  },
  {
    "tool": "vcard-contacts-to-json",
    "slug": "reconcile-a-multilingual-contact-backup",
    "title": "Check names and phone numbers from a multilingual backup",
    "input": "Recover the details of two fictional contacts without syncing the backup to a device.",
    "expected": "The first Telugu name keeps both plus-prefixed phones and an empty email list. Camille Noël keeps one email and an empty phone list.",
    "interpretation": "The converter keeps records separate even when one type of field is missing. It does not export notes or photos.",
    "steps": [
      "Upload the two-contact backup and export JSON.",
      "Check both records and compare their phones and emails arrays before you copy any values.",
      "Do not interpret an empty array as a new blank contact."
    ],
    "sampleAsset": "/samples/data-b34/multilingual-contacts.vcf",
    "sampleLabel": "Download multilingual-contacts.vcf"
  },
  {
    "tool": "opml-subscriptions-to-csv",
    "slug": "inventory-a-nested-design-subscription",
    "title": "Inventory an RSS feed from nested design folders",
    "input": "Record the exact folder hierarchy before consolidating a design reading list.",
    "expected": "Type Notes comes from the path [\"Design & Type\",\"Print\"]. The feed URL keeps both of its query parameters.",
    "interpretation": "The path is a JSON array inside a CSV cell, so folder separators and punctuation remain unambiguous. The feed is not visited.",
    "steps": [
      "Upload the nested design OPML and export CSV.",
      "Check the folder path cell for both levels in order.",
      "Read the complete feed URL as text and keep its two query parameters when comparing your inventory."
    ],
    "sampleAsset": "/samples/data-b34/nested-design.opml",
    "sampleLabel": "Download nested-design.opml"
  },
  {
    "tool": "opml-subscriptions-to-csv",
    "slug": "keep-two-contexts-for-one-rss-feed",
    "title": "Review the same feed in two reading-list folders",
    "input": "Find duplicate subscriptions without losing the folder context for either copy.",
    "expected": "The CSV has two data rows. Both use the same URL, but News has Morning, Edition while Research has Daily.",
    "interpretation": "The converter does not deduplicate subscriptions. A feed label with a comma remains one CSV field.",
    "steps": [
      "Upload the two-folder OPML and export CSV.",
      "Compare the two Feed URL fields, then compare both folder and label fields.",
      "Decide which folder you want in your reader separately. The CSV never changes a subscription."
    ],
    "sampleAsset": "/samples/data-b34/duplicate-subscription-contexts.opml",
    "sampleLabel": "Download duplicate-subscription-contexts.opml"
  }
];
