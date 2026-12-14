export const contactDuplicateReviewGuides=[
 {tool:'contact-duplicate-review',slug:'leave-exact-contact-copies-out-of-a-vcard-export',title:'Leave exact contact copies out of a vCard export',
  setupTitle:'Start with a backup, not the contact list on your phone',
  input:'Choose Try exact copies. The sample has three records: two identical Mira Sen cards with a work number and note, and one Design reception card.',
  expected:'One exact-copy group. The reviewed .vcf contains Mira Sen and Design reception in their original order, including the work phone label and note.',
  steps:['In Exact copies, check the Mira Sen group. Check that the tool shows one copy selected.','Choose Review new copy. Confirm it says two contacts, then choose Download reviewed .vcf. Keep the original backup. If you uncheck the group, the download preview clears.'],
  interpretation:'The tool leaves out later identical records in each selected group. It never changes the file you opened or your device address book.'},
 {tool:'contact-duplicate-review',slug:'check-contacts-that-share-a-desk-phone-without-merging',title:'Check contacts that share a desk phone without merging',
  setupTitle:'Treat shared details as clues, not proof of a duplicate',
  input:'Choose Try a shared number. Design reception and Design deliveries list the same desk number with different punctuation and different emails.',
  expected:'Two records, zero exact-copy groups and one shared phone. Both contacts remain untouched.',
  steps:['Expand the Phone entry under Shared details. Compare the two names and their email addresses.','Check Exact copies. With no exact group, there is no changed copy to download. Keep both original records.'],
  interpretation:'Phone comparisons ignore spaces, parentheses, dots and hyphens. The tool does not infer country codes or treat names, extensions or these hints as a reason to merge records.'},
];
