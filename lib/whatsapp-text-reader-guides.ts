export const whatsAppTextReaderGuides=[
 {tool:'whatsapp-text-export-reader',slug:'find-a-train-ticket-message-in-a-text-chat',title:'Find a train ticket message in a text chat',
  setupTitle:'Open the trip planning sample',
  input:'Choose Trip planning. The sample includes two dated chat messages and an introductory notice. A ticket reminder spans two lines.',
  expected:'Searching for tickets returns one entry on 18 May 2026. It keeps the second line, “Meet by the east gate.” The JSON contains only that selected entry.',
  steps:['Choose Trip planning. In Words to find, type tickets and select Search chat. Check that the whole two-line reminder appears.','Choose Download JSON. Check that it includes the original source line and no unrelated entries. Return to the reader and choose Clear reader when finished.'],
  interpretation:'The search reads only the chosen text export. Clear reader empties the view without changing the original chat or deleting the downloaded file.'},
 {tool:'whatsapp-text-export-reader',slug:'choose-date-order-and-export-one-day-of-chat',title:'Choose date order and export one day of chat',
  setupTitle:'Open the date order sample',
  input:'Choose Date order. The first timestamp starts 05/06/26, which can mean 5 June or May 6. This sample uses month first.',
  expected:'Month-first dates show Mia’s message on 7 May 2026. Filtering for Mia on that day gives one entry, “Add one item.”',
  steps:['Choose Month first · May 6. Open Filter by sender or date, enter Mia under Sender, set From and Through to 7 May 2026, then select Search chat.','Check the date on the single result and download it. The JSON date is 2026-05-07. If your own file uses day first, choose that option instead of assuming your current browser locale matches the original device.'],
  interpretation:'The reader uses the date order you choose. It does not assign a timezone to timestamps or restore messages into WhatsApp.'},
];
