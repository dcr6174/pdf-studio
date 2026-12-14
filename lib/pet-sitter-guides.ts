export const petSitterGuides=[
 {tool:'pet-sitter-handoff-sheet',slug:'print-separate-feeding-instructions-for-two-pets',title:'Print separate feeding instructions for two pets',
  setupTitle:'Make clear that the amounts are for each pet, not shared',
  input:'Choose Try two pets. The fictional example feeds Milo 1/2 cup and Bean 1/4 cup at 08:00 and 18:00 in separate bowls.',
  expected:'An A4 PDF with one page. It says “Per feeding, for Milo only: 1/2 cup” and “Per feeding, for Bean only: 1/4 cup” on separate rows.',
  steps:['Review both pet cards. Check the amount, unit, times and food location for each pet separately. Replace the example with your own established routine before sharing.','Choose Download handoff PDF and open the page. Read each pet heading next to its amount and print if needed.'],
  interpretation:'The amounts are copied from the entries, not calculated or recommended. If meals have different portions, describe the exception in that pet’s routine notes.'},
 {tool:'pet-sitter-handoff-sheet',slug:'print-a-backup-contact-without-sharing-the-owner-details',title:'Print a backup contact without sharing the owner’s details',
  setupTitle:'Separate what the sitter needs from what should stay private',
  input:'Choose Try a backup contact. The fictional owner details are filled in but excluded, and Ari Backup is selected for printing.',
  expected:'One US Letter page. The contact order begins “1. Backup: Ari Backup” and the owner name and email do not appear.',
  steps:['Check that Include the owner is off and Include the backup is on. Confirm the preview only shows the backup, then choose Download handoff PDF.','Open the downloaded page and review the contact details and the next handoff. Share only with the sitter you intend to receive it.'],
  interpretation:'Contact inclusion controls the dedicated contact fields. Review any names or details you typed elsewhere. No SMS, email, home access or phone permission is used.'},
];
