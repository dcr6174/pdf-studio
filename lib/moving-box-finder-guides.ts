export const movingBoxFinderGuides=[
 {tool:'moving-box-finder',slug:'find-first-night-essentials-after-a-move',title:'Find first-night essentials after a move',
  setupTitle:'Try the sample move',
  input:'Open Try sample. The sample includes KIT-01 for the kettle, tea bags and two mugs, KIT-12 for baking gear, and BED-03 for bedding.',
  expected:'Searching for kettle returns KIT-01. A Kitchen and open-first filter leaves KIT-01. Its printable label includes KIT-01, Kitchen and OPEN FIRST, without listing tea bags or mugs.',
  steps:['Search for kettle. Note the box code, then clear the search. Open the filters and choose Kitchen and Show only boxes marked open first.','Download matching labels, open the HTML file, and print from the browser. Once the kettle is put away, choose Unpack on KIT-01 and check that the box status reads Unpacked.'],
  interpretation:'Look up the contents in the private list. The outside label identifies where the box goes without listing what is inside.'},
 {tool:'moving-box-finder',slug:'keep-a-searchable-inventory-of-unopened-storage-boxes',title:'Keep a searchable inventory of unopened storage boxes',
  setupTitle:'Log one storage box before sealing it',
  input:'Enter STO-07, Storage, and Winter scarves on one line and Spare gloves on another. Set the box status to Packed and add the box.',
  expected:'The local backup reopens with the exact code, room, status and both contents lines. Searching for winter scarves returns STO-07.',
  steps:['Choose Save backup. Save the JSON file somewhere you can find later. You may clear the move after confirming the download.','Open backup, choose your JSON file, and confirm Open this backup. Search for winter scarves. Update the box record after taking items out, then download a fresh backup.'],
  interpretation:'The backup contains your whole inventory. The tool does not save or sync changes automatically, so keep the newest backup on your device.'},
];
