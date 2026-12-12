const asset=(name:string)=>({sampleAsset:'/samples/png-raster-b22/'+name+'.png',sampleLabel:'Download the synthetic '+name.replaceAll('-',' ')+' PNG'});
export const rasterB22Guides=[
 {
  tool:'png-emboss',slug:'raise-a-flat-icon-wall-with-left-lit-relief',title:'Raise a flat icon wall with left-lit relief',
  ...asset('icon-wall'),
  input:'Open the icon wall, set Light direction to Light from left and Relief strength to 100%. Select Emboss image and download the PNG.',
  expected:'In the top row, the two end pixels are gray 128; the two pixels at the step are gray 192. The second row has a softer step at gray 160. The PNG is still 4 × 2.',
  interpretation:'The relief responds to the neighboring tones, not to the original color of the icon. Flat areas become neutral gray in the output.',
 },
 {
  tool:'png-emboss',slug:'reverse-the-light-on-a-transparent-stamp',title:'Reverse the light on a transparent stamp',
  ...asset('stamp-strip'),
  input:'Open the stamp strip. Run Light from top at 100%, then switch to Light from bottom and run again.',
  expected:'The second pixel in the second row goes from gray 188 to gray 68. The first column remains fully transparent and the partly clear pixel in row 2, column 3 keeps alpha 128 in both runs.',
  interpretation:'Reversing the light changes which gradients look raised. A fully transparent neighbor does not cast a dark line into the stamp.',
 },
 {
  tool:'png-solarize',slug:'invert-poster-highlights-without-changing-shadows',title:'Invert poster highlights without changing shadows',
  ...asset('poster-highlights'),
  input:'Open the poster highlights sample. Set Brightness threshold to 192, then select Solarize image and download the PNG.',
  expected:'From left to right the four visible gray pixels are 64, 191, 63 and 31. The fifth pixel remains clear. Gray 192 is included in the inversion.',
  interpretation:'The cutoff protects darker tones rather than turning the entire poster into a negative.',
 },
 {
  tool:'png-solarize',slug:'cross-process-a-painted-swatch-strip',title:'Cross-process a painted swatch strip',
  ...asset('paint-swatch'),
  input:'Open the paint swatch. Set Brightness threshold to 128 and select Solarize image.',
  expected:'The yellow first pixel becomes blue; the dark blue second pixel stays blue and the red fourth pixel stays red. The third pixel becomes black and retains alpha 128.',
  interpretation:'Brightness is weighted across all three channels. A vivid red or blue can remain unchanged even with one channel at full strength.',
 },
 {
  tool:'png-chroma-key',slug:'key-out-green-through-a-product-porthole',title:'Key out green through a product porthole',
  ...asset('product-porthole'),
  input:'Open the product porthole. Select Green screen, set Key tolerance to 32 and Edge feather and Spill reduction to 0. Select Remove screen color.',
  expected:'The green border and the disconnected green porthole both become fully transparent (10 cleared pixels). Five red pixels stay opaque.',
  interpretation:'The key is global, unlike a connected corner flood fill. It is useful for openings in an object but can also remove screen-color parts you wanted to keep.',
 },
 {
  tool:'png-chroma-key',slug:'soften-a-blue-stage-edge-with-less-spill',title:'Soften a blue stage edge with less spill',
  ...asset('blue-stage-edge'),
  input:'Open the stage edge. Select Blue screen. Set Key tolerance to 45, Edge feather to 100 and Spill reduction to 100%. Select Remove screen color.',
  expected:'The strongest blue clears. The next pixel becomes roughly blue 80 at alpha 128, with no change to the faint blue further right. The partly transparent red stays at alpha 128 and the last pixel stays clear.',
  interpretation:'Feathering softens near-key colors instead of cutting all blue pixels to zero. Spill reduction also lowers excess blue on the softened edge; the source alpha is never increased.',
 },
];
