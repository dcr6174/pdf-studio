export const masksAndSnapGuides=[
 {
  tool:'png-alpha-morphology',slug:'expand-a-single-mask-pixel-without-touching-corners',title:'Expand a single mask pixel without touching corners',
  input:'Open isolated-dot.png, choose Expand and select Build opacity mask.',
  sampleAsset:'/samples/masks-and-snap/isolated-dot.png',sampleLabel:'Download the isolated opacity dot',
  expected:'A 3 × 3 black mask with five opaque pixels: the center and its four edge neighbors. The four corners remain transparent.',
  interpretation:'A cross-shaped expansion grows from edges only. Use the mask as an opacity guide in a separate editor; the export does not invent the original image colors for newly covered areas.'
 },
 {
  tool:'png-alpha-morphology',slug:'contract-the-outer-edge-of-a-half-opaque-tile',title:'Contract the outer edge of a half-opaque tile',
  input:'Open solid-tile.png and choose Contract. Build and download the mask.',
  sampleAsset:'/samples/masks-and-snap/solid-tile.png',sampleLabel:'Download the half-opaque tile',
  expected:'Only the center retains alpha 128. The eight border pixels become fully transparent; the 3 × 3 canvas size is unchanged.',
  interpretation:'The transparent area past the canvas erodes the outer edge. Contracting does not round an interior color or resize the layer.'
 },
 {
  tool:'png-luma-to-alpha',slug:'derive-different-opacity-from-three-primary-swatches',title:'Derive different opacity from three primary swatches',
  input:'Open opaque-primary-proof.png and select Convert brightness to opacity.',
  sampleAsset:'/samples/masks-and-snap/opaque-primary-proof.png',sampleLabel:'Download the opaque RGB strip',
  expected:'The red, green and blue positions produce alpha 54, 182 and 18 in an otherwise black 3 × 1 mask.',
  interpretation:'Equal channel values at their maximum do not have equal weighted brightness. The output is useful when making a brightness mask, not for measuring perceived brightness in a calibrated color space.'
 },
 {
  tool:'png-luma-to-alpha',slug:'keep-translucent-white-from-becoming-a-solid-mask',title:'Keep translucent white from becoming a solid mask',
  input:'Open translucent-lightness-ramp.png, convert brightness to opacity, and download the PNG.',
  sampleAsset:'/samples/masks-and-snap/translucent-lightness-ramp.png',sampleLabel:'Download the white, black and clear strip',
  expected:'Half-opaque white yields alpha 128. Opaque black and fully clear white both yield alpha 0.',
  interpretation:'White can carry only the opacity it already had. The two clear output positions are expected for different reasons; the mask does not retain the input colors.'
 },
 {
  tool:'css-scroll-snap-strip',slug:'align-gallery-cards-with-a-sixteen-pixel-inset',title:'Align gallery cards with a sixteen-pixel inset',
  input:'mandatory 12 16',
  expected:'.snap-strip {\n  display: flex;\n  overflow-x: auto;\n  gap: 12px;\n  padding-inline: 16px;\n  scroll-padding-inline: 16px;\n  scroll-snap-type: x mandatory;\n}\n.snap-strip > * {\n  flex: 0 0 min(75%, 16rem);\n  min-width: 0;\n  overflow-wrap: anywhere;\n  scroll-snap-align: start;\n}',
  steps:['Choose mandatory, a 12 px gap and a 16 px side inset. Select Build snap strip.','Give the existing gallery container the snap-strip class. Keep a keyboard-focusable container, visible scrollbars and alternative navigation where appropriate.'],
  interpretation:'Items seek a snap position on the horizontal axis. Scroll padding aligns their leading edges with the 16 px inset; it does not add a new item or change media size.'
 },
 {
  tool:'css-scroll-snap-strip',slug:'use-gentle-snap-stops-for-a-compact-activity-strip',title:'Use gentle snap stops for a compact activity strip',
  input:'proximity 4 0',
  expected:'.snap-strip {\n  display: flex;\n  overflow-x: auto;\n  gap: 4px;\n  padding-inline: 0px;\n  scroll-padding-inline: 0px;\n  scroll-snap-type: x proximity;\n}\n.snap-strip > * {\n  flex: 0 0 min(75%, 16rem);\n  min-width: 0;\n  overflow-wrap: anywhere;\n  scroll-snap-align: start;\n}',
  steps:['Build proximity snapping with 4 px between cards and no inset. Apply the CSS to the activity strip.','Try scrolling past a midpoint and near a card edge. Keep the item size flexible and the contents usable without snapping.'],
  interpretation:'Proximity lets the browser decide when a stop is close enough. It is less strict than mandatory and does not promise the same stopping point in every browser.'
 }
];
