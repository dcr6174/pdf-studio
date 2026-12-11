export const channelsAndWedgesGuides=[
 {
  tool:'png-alpha-mirror-audit',slug:'verify-the-opacity-of-a-two-tone-seal-mirrors',title:'Verify the opacity of a two-tone seal mirrors',
  input:'Open balanced-seal.png. Set Mirror direction to Left / right and Alpha tolerance to 0. Select Audit alpha mirror.',
  sampleAsset:'/samples/channels-and-wedges/balanced-seal.png',sampleLabel:'Download the two-tone seal',
  expected:'Two reflected pixel pairs, no mismatches, maximum delta 0 and no mismatch bounds. The middle column is not compared against itself.',
  interpretation:'Red and blue can form a symmetric silhouette because only opacity is compared. Use the result to decide whether to adjust the seal outline, not to judge the paint colors.'
 },
 {
  tool:'png-alpha-mirror-audit',slug:'locate-a-north-south-opacity-difference-in-a-feather',title:'Locate a top-to-bottom opacity difference in a feather',
  input:'Open uneven-feather.png. Set Mirror direction to Top / bottom and Alpha tolerance to 16. Select Audit alpha mirror and download JSON.',
  sampleAsset:'/samples/channels-and-wedges/uneven-feather.png',sampleLabel:'Download the uneven feather proof',
  expected:'One of two pairs differs above tolerance, by 32 alpha levels. Zero-based bounds are left 1, top 0, right 1, bottom 2; the middle row is skipped.',
  interpretation:'The difference occupies the right column. The bounds cover both reflected positions, not the entire feather; increasing tolerance to 32 would make this pair pass.'
 },
 {
  tool:'png-rgb-channel-offset',slug:'move-red-right-by-one-pixel-on-a-print-proof',title:'Move red right by one pixel on a print proof',
  input:'Open print-stripes.png. Set red offset +1, green and blue 0. Select Offset RGB channels.',
  sampleAsset:'/samples/channels-and-wedges/print-stripes.png',sampleLabel:'Download the print stripe proof',
  expected:'The red row becomes 0, 20, 80, 140. Green and blue stay where they were; the original last red value 220 leaves the image.',
  interpretation:'The new left edge is zero-filled, not wrapped. Compare a trimmed interior proof if you want to assess the registration shift without the newly exposed edge.'
 },
 {
  tool:'png-rgb-channel-offset',slug:'move-green-and-blue-in-opposite-directions-for-a-filter-proof',title:'Move green and blue in opposite directions for a filter proof',
  input:'Open filter-test-row.png. Set red 0, green −1, blue +2. Select Offset RGB channels.',
  sampleAsset:'/samples/channels-and-wedges/filter-test-row.png',sampleLabel:'Download the filter proof row',
  expected:'The output RGB triples are (10,128,0), (20,255,0), (30,64,200), (40,0,100). Each stays fully opaque.',
  interpretation:'Green exposure ends at the last pixel while the first two blues are zero. Use the opposite offsets to check alignment visually before applying a similar effect to a larger layer.'
 },
 {
  tool:'css-conic-wedge-pattern',slug:'draw-four-sharp-compass-quadrants-in-css',title:'Draw four sharp compass quadrants in CSS',
  input:'4 0 #003366 #ffcc00',
  expected:'background-image: conic-gradient(from 0deg, #003366 0deg 90deg, #ffcc00 90deg 180deg, #003366 180deg 270deg, #ffcc00 270deg 360deg);',
  steps:['Enter four wedges at 0° with navy and gold. Select Build wedges and download CSS.','Apply the declaration to a square element with border-radius: 50% to reveal a round four-quadrant plate.'],
  interpretation:'Starting from the top, the top-right quadrant is dark. Adjacent stops meet at the same angle and do not form a color ramp.'
 },
 {
  tool:'css-conic-wedge-pattern',slug:'rotate-a-six-sector-dial-by-thirty-degrees',title:'Rotate a six-sector dial by thirty degrees',
  input:'6 30 #552244 #ee99aa',
  expected:'background-image: conic-gradient(from 30deg, #552244 0deg 60deg, #ee99aa 60deg 120deg, #552244 120deg 180deg, #ee99aa 180deg 240deg, #552244 240deg 300deg, #ee99aa 300deg 360deg);',
  steps:['Enter six wedges, a rotation of 30°, and the two pink HEX values. Select Build wedges.','Use the preview to align the dial against a top reference mark before copying the declaration.'],
  interpretation:'Each sector is 60° wide. The rotation changes where the first dark sector starts, not how much area each color takes; the design does not encode any measured values.'
 }
];
