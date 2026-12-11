export const alphaMeasuringGuides=[
 {
  tool:'png-fill-enclosed-transparency',slug:'patch-a-single-enclosed-pinhole-in-a-png-badge',title:'Patch an enclosed pinhole without painting the background',
  input:'Open closed-pinhole.png. Set Fill color to #cc4400 and select Fill enclosed gaps.',sampleAsset:'/samples/alpha-measuring/closed-pinhole.png',sampleLabel:'Download the square pinhole badge',
  expected:'The single center pixel at column 3, row 3 becomes opaque #cc4400. All 16 perimeter pixels stay clear.',
  interpretation:'This repairs an isolated transparent spot, not the exterior. After downloading, place it over a contrasting background and inspect the center and outline separately.'
 },
 {
  tool:'png-fill-enclosed-transparency',slug:'keep-an-open-cutout-while-filling-a-diagonally-isolated-gap',title:'Keep an open cutout while filling a diagonally isolated gap',
  input:'Open diagonal-and-open.png. Use Fill color #005599 and select Fill enclosed gaps.',sampleAsset:'/samples/alpha-measuring/diagonal-and-open.png',sampleLabel:'Download the example with an open cutout',
  expected:'Column 2, row 2 is filled with opaque #005599. The corner at column 1, row 1 and channel along the right edge stay transparent.',
  interpretation:'A corner-only contact does not connect the filled gap to the outside. Use this edge-neighbor rule to predict which channel is left open; partially transparent pixels are not replaced.'
 },
 {
  tool:'png-alpha-histogram',slug:'count-partly-transparent-edge-pixels-in-a-sticker-proof',title:'Count partly transparent pixels in a sticker proof',
  input:'Open edge-alpha.png, select Count alpha values and download the JSON.',sampleAsset:'/samples/alpha-measuring/edge-alpha.png',sampleLabel:'Download the mixed-alpha edge proof',
  expected:'Eight pixels total: three transparent, three partly transparent, two opaque. The count at alpha 64 is one; the count at alpha 128 is two.',
  interpretation:'A later threshold may make the edge rougher if it removes the intermediate levels. This report only gives population counts, not pixel positions or edge quality.'
 },
 {
  tool:'png-alpha-histogram',slug:'verify-a-solid-png-has-no-hidden-transparency',title:'Verify that a supposedly solid PNG has no transparency',
  input:'Open solid-alpha.png and select Count alpha values.',sampleAsset:'/samples/alpha-measuring/solid-alpha.png',sampleLabel:'Download the opaque 2 × 2 tile',
  expected:'Four pixels at alpha 255, zero transparent or partly transparent pixels. The bins array contains only the 255 entry.',
  interpretation:'The export shows a completely opaque tile; it does not say whether the source PNG used an alpha channel or how the colors would print.'
 },
 {
  tool:'css-measuring-grid',slug:'set-up-a-sixteen-by-twelve-pixel-layout-proof-grid',title:'Set up a 16 × 12 pixel layout proof grid',
  input:'16 12 2 #335577',
  expected:'background-image: linear-gradient(to right, #335577 0 2px, transparent 2px), linear-gradient(to bottom, #335577 0 2px, transparent 2px);\nbackground-size: 16px 12px;\nbackground-repeat: repeat;',
  steps:['Enter 16 horizontal, 12 vertical and a 2 px line. Set the color #335577 and choose Build measuring grid.','Put the downloaded CSS on the background of an overlay positioned at the top-left of the proof.'],
  interpretation:'The thin opaque lines make 16 × 12 px cells; each center stays clear so the layout beneath can still be read.'
 },
 {
  tool:'css-measuring-grid',slug:'draw-one-pixel-guides-for-a-six-column-spacing-check',title:'Draw one-pixel guides for a horizontal spacing check',
  input:'24 32 1 #aa4400',
  expected:'background-image: linear-gradient(to right, #aa4400 0 1px, transparent 1px), linear-gradient(to bottom, #aa4400 0 1px, transparent 1px);\nbackground-size: 24px 32px;\nbackground-repeat: repeat;',
  steps:['Set pitch to 24 × 32 and thickness to 1. Use the orange #aa4400 line and export CSS.','Apply the declarations to a 144 px wide proof element with no padding. The vertical lines fall at CSS x positions 0, 24, 48, 72, 96 and 120.'],
  interpretation:'The six starts fit across this specific proof width; the grid repeats instead of stretching when the element changes size. Screen pixels can differ from CSS pixels at zoom.'
 }
];
