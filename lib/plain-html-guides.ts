export const plainHtmlGuides=[
 {tool:'html-to-text',slug:'turn-an-html-delivery-update-into-a-plain-text-message',title:'Turn an HTML delivery update into plain text',
  setupTitle:'Try the delivery example',input:'Select Try sample. It contains a heading, an ampersand entity, and two pickup details separated by a break.',
  expected:'The text reads “Delivery update”, then “Two boxes & three folders.”, then “Pickup: Tuesday” and “Entrance: north gate” on separate lines.',
  steps:['Keep Keep line breaks selected and choose Extract text. Check the ampersand and the last two lines.','Copy text for a message or choose Download TXT to save a local copy.'],
  interpretation:'Helpful for reusing a formatted note without carrying HTML or a linked destination into the new message.'},
 {tool:'html-to-text',slug:'extract-a-one-line-handover-from-a-local-html-file',title:'Extract a one-line handover from a local HTML file',
  setupTitle:'Make an HTML file with two short sections',input:'Save <h2>Morning shift</h2><p>Check the café seating.<br>Log the spare keys.</p> as handover.html in UTF-8.',
  expected:'With line breaks turned off, the result is “Morning shift Check the café seating. Log the spare keys.”',
  steps:['Choose HTML file and open handover.html. Turn off Keep line breaks.','Select Extract text, then Download TXT. Open the file to check that café kept its accent and the result fits on a single line.'],
  interpretation:'Flattening is useful for a single text field that does not accept newlines. Leave the option on when paragraph boundaries matter.'},
];
