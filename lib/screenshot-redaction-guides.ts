export const screenshotRedactionGuides=[
 {tool:'screenshot-redactor',slug:'black-out-a-receipt-reference-before-sharing',title:'Black out a receipt reference before sharing',
  setupTitle:'Use the sample receipt screenshot',sampleAsset:'/samples/screenshot-redaction/receipt-reference.png',sampleLabel:'Download the receipt example',
  input:'Open the example PNG. It measures 320 × 220 and shows an order reference above a visible order status.',
  expected:'The 320 × 220 PNG has a solid black rectangle over the reference. The order status remains visible and the original screenshot is unchanged.',
  steps:['Choose screenshot and open the example. Select Draw a box, then drag from just outside the top-left corner of the reference block to just outside its bottom-right corner.','Review the entire screenshot and check that only the reference block is covered. Select Download redacted PNG and reopen the new image before sharing.'],
  interpretation:'Solid black replaces pixels inside the box. It does not remove details in unselected areas or change copies you shared before.'},
 {tool:'screenshot-redactor',slug:'cover-an-exact-region-in-a-transparent-png-overlay',title:'Cover an exact region in a transparent PNG overlay',
  setupTitle:'Use coordinates without dragging',sampleAsset:'/samples/screenshot-redaction/overlay-reference.png',sampleLabel:'Download the transparent overlay',
  input:'Open the example PNG. Set Left to 18, Top to 20, Width to 145, and Height to 70 pixels.',
  expected:'Pixels from x 18 through 162 and y 20 through 89 are opaque black. Transparent areas outside that rectangle, including x 163 at y 89, remain transparent.',
  steps:['Enter the four values in Add a box by coordinates. Choose Add box. Check that the separate overlay title below the box is still visible.','Download the redacted PNG. Open it over a contrasting background to confirm that outside transparency is kept and nothing beneath the black box shows through.'],
  interpretation:'Starting at zero, width and height count the number of covered pixels, not the final coordinate. The new PNG does not include the original file’s comment metadata.'},
];
