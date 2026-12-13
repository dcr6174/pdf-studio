export const returnWarrantyGuides=[
 {
  tool:'return-warranty-desk',slug:'keep-the-warranty-when-you-stop-tracking-a-return',
  title:'Keep the warranty when you stop tracking a return',
  setupTitle:'Try return and warranty dates',
  input:'The sample review date is 29 February 2028. The USB hub’s return date is today; its warranty date is 28 February 2029. The headphones’ return deadline is 2 March 2028.',
  expected:'The USB hub appears under both deadlines at first. Mark it Keeping and only its return deadline disappears. The headphones still show their own dates.',
  steps:['Review the four dates and their item names. Compare what is due today with dates later this week and next year.','Mark the USB hub as Keeping. Check that it no longer needs a return reminder but still has its warranty date.','Download a calendar file for just the upcoming deadline you want to save.'],
  interpretation:'The item status changes this checklist, not a merchant’s records. Dates come from what you enter, not a warranty or returns policy database.',
 },
 {
  tool:'return-warranty-desk',slug:'export-a-warranty-date-without-purchase-details',
  title:'Export a warranty date without purchase details',
  setupTitle:'Try a private calendar export',
  input:'The compact keyboard is kept, with a warranty entered for 5 March 2028. The desk chair was returned. The keyboard has a retailer and an example order note.',
  expected:'One upcoming event is available. With item names hidden, the calendar title is just “Warranty deadline”; no keyboard name, shop name or order note appears.',
  steps:['Select only the keyboard warranty and choose Hide item names. Download the calendar file.','Open the file or import it into your calendar. Check 5 March 2028 is an all-day event with the generic title.','The backup includes private notes for restoring your own records. Keep it separate from anything you share.'],
  interpretation:'Calendar import is your choice. No event is added automatically and the site does not send background reminders.',
 },
];
