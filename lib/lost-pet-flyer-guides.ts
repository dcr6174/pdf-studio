export const lostPetFlyerGuides=[
 {tool:'lost-pet-flyer',slug:'print-a-missing-cat-flyer-with-a-photo',title:'Print a missing cat flyer with a photo',
  setupTitle:'Make the pet easy to recognize at a glance',
  input:'Choose Try photo flyer. The fictional example includes Miso, a cat illustration, the north gate of Maple Gardens, and sightings@example.com.',
  expected:'One A4 page with the missing-cat heading, a visible image, the November 22, 2026 sighting date, and the contact address you selected.',
  steps:['Review the image and identifying details. Use a recent photo of just your pet when replacing the example. Use a public landmark rather than your home address.','Choose Review printable PDF, check the details, and download the PDF. In your viewer select A4 and print one copy to check readability.'],
  interpretation:'Processing stays in the browser. The photo is re-encoded; the original photo file and metadata are not embedded. This tool does not post the flyer or send a message.'},
 {tool:'lost-pet-flyer',slug:'print-a-text-only-missing-pet-flyer-without-your-contact',title:'Print a text-only lost pet flyer without your contact',
  setupTitle:'Share the location and description without printing personal contact details',
  input:'Choose Try text-only flyer. Pepper has one white paw and was last seen around the library and Birch Square. The fictional private contact is entered but not selected for print.',
  expected:'One US Letter page with Pepper’s name, identifying details and last-seen area. There is no image, contact section or private@example.com in the PDF.',
  steps:['Confirm that no photo is selected and Include this contact in the public PDF is unchecked. Do not put any private details in the description or area.','Review the printable PDF, download it, and reopen it. Check the landmark, date and identifying detail before sharing.'],
  interpretation:'The toggle controls the dedicated contact field only. It does not redact other text. If someone needs a way to reach you, choose a contact you intend to make public and review the revised export.'},
];
