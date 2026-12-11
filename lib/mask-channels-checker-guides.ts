export const maskChannelsCheckerGuides=[
 {
  tool:'png-export-opacity-mask',slug:'turn-soft-decal-opacity-into-a-grayscale-mask',title:'Turn soft decal edges into an editable opacity mask',
  input:'Open soft-decal.png and select Export opacity mask.',sampleAsset:'/samples/mask-channels/soft-decal.png',sampleLabel:'Download the soft decal',
  expected:'The opaque 3 × 1 output has grayscale values 0, 128 and 255 from left to right.',
  interpretation:'The gray middle pixel records the original partial opacity. You can use the exported mask with a separate opaque layer of the same size.'
 },
 {
  tool:'png-export-opacity-mask',slug:'recover-a-two-by-two-binary-opacity-stencil',title:'Recover a binary stencil from opaque and clear cells',
  input:'Open opacity-stencil.png and select Export opacity mask.',sampleAsset:'/samples/mask-channels/opacity-stencil.png',sampleLabel:'Download the 2 × 2 opacity stencil',
  expected:'The opaque 2 × 2 result has two rows of white then black. Original red, green and blue information is absent.',
  interpretation:'Focus on the allowed and excluded cells. The original image is not modified, and recoloring the stencil can be done separately.'
 },
 {
  tool:'png-rgb-channel-remap',slug:'swap-red-and-blue-for-an-opaque-texture-layout',title:'Swap red and blue for a different texture channel layout',
  input:'Open texture-channels.png. Choose Blue for Output red, Green for Output green and Red for Output blue. Select Remap RGB.',sampleAsset:'/samples/mask-channels/texture-channels.png',sampleLabel:'Download the two-pixel texture',
  expected:'The two opaque RGB pixels are (212, 70, 16) and (220, 120, 44). The image stays 2 × 1.',
  interpretation:'The green channel remains in its original position. Use the new file only where the consumer expects this explicit channel order.'
 },
 {
  tool:'png-rgb-channel-remap',slug:'keep-one-sample-channel-and-initialize-two-others',title:'Keep one stored channel and initialize the others',
  input:'Open selected-layer.png. Choose Green for Output red, Black (0) for Output green and White (255) for Output blue. Select Remap RGB.',sampleAsset:'/samples/mask-channels/selected-layer.png',sampleLabel:'Download the four-pixel layer',
  expected:'The 2 × 2 RGBA output has red values 60, 75, 90, 115 in row order; green is 0, blue is 255 and alpha is 255 everywhere.',
  interpretation:'This transfers a single measured channel into red while making the two unused channels explicit. It does not calculate luminance or invent missing texture information.'
 },
 {
  tool:'css-checkerboard-pattern',slug:'lay-out-a-square-checkerboard-for-a-pixel-proof',title:'Lay out uniform squares for a pixel proof background',
  input:'12 12 #f3eefc #9a75df',
  expected:'background-image: conic-gradient(#f3eefc 0turn 0.25turn, #9a75df 0.25turn 0.5turn, #f3eefc 0.5turn 0.75turn, #9a75df 0.75turn 1turn);\nbackground-size: 24px 24px;\nbackground-repeat: repeat;',
  steps:['Set both dimensions to 12 px, enter the two HEX colors, then select Build checkerboard.','Apply the three declarations to a preview element. Each 24 × 24 px repeat contains four 12 × 12 px squares.'],
  interpretation:'The repeated tile has equal colored areas. Use a text label or separate border for selection rather than relying on these background colors.'
 },
 {
  tool:'css-checkerboard-pattern',slug:'build-wide-checkered-cells-for-a-decorative-panel',title:'Build wide checkered cells for a decorative panel',
  input:'20 8 #17324d #deedf5',
  expected:'background-image: conic-gradient(#17324d 0turn 0.25turn, #deedf5 0.25turn 0.5turn, #17324d 0.5turn 0.75turn, #deedf5 0.75turn 1turn);\nbackground-size: 40px 16px;\nbackground-repeat: repeat;',
  steps:['Set 20 px width and 8 px height before entering the two colors. Build the checkerboard and download CSS.','Use the exported 40 × 16 px repeat in a small decorative strip; each individual cell is 20 × 8 px.'],
  interpretation:'This is a two-axis pattern of rectangular cells, not repeating horizontal lines. Keep any body text on a plain foreground surface.'
 }
];
