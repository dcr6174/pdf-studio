export const fadeClipGridGuides=[
 {
  tool:'png-alpha-edge-fade',slug:'make-the-left-edge-of-a-banner-disappear',title:'Make the left edge of a banner disappear',
  input:'Open flat-blue-banner.png. Choose Left and enter a fade length of 2 px. Select Fade edge.',
  sampleAsset:'/samples/fade-clip-grid/flat-blue-banner.png',sampleLabel:'Download the opaque blue banner strip',
  expected:'The four opacity levels from left to right are 0, 128, 255 and 255. The exported strip stays 4 × 1 pixels.',
  interpretation:'This makes the left edge disappear against any background. The original opacity returns at the given distance, so the right side needs no cut or resize.'
 },
 {
  tool:'png-alpha-edge-fade',slug:'blend-a-soft-overlay-out-along-its-bottom-edge',title:'Blend a soft overlay out along its bottom edge',
  input:'Open soft-card-overlay.png and choose Bottom with a 2 px fade. Download the resulting PNG.',
  sampleAsset:'/samples/fade-clip-grid/soft-card-overlay.png',sampleLabel:'Download the translucent overlay',
  expected:'The three pixels from top to bottom have opacity 128, 64 and 0. The overlay stays 1 × 3 pixels.',
  interpretation:'The fade multiplies existing opacity instead of replacing it. The top remains translucent. A browser may round decoded color channels on translucent pixels; check the alpha values rather than exact RGB there.'
 },
 {
  tool:'png-channel-clipping-audit',slug:'find-channel-extremes-without-counting-clear-background',title:'Find channel extremes without counting clear background',
  input:'Open highlight-proof.png. Enter a low threshold of 0 and a high threshold of 255. Select Count low and high values.',
  sampleAsset:'/samples/fade-clip-grid/highlight-proof.png',sampleLabel:'Download the extremes proof strip',
  expected:'Two eligible pixels, one clear pixel excluded. Red has zero lows and one high; green has one low and one high; blue has zero lows and one high.',
  interpretation:'Separate channel counts show which components hit the endpoints; they do not prove lost detail or distinguish intentionally solid colors.'
 },
 {
  tool:'png-channel-clipping-audit',slug:'measure-near-endpoint-channel-headroom-in-a-proof',title:'Measure near-endpoint channel headroom in a proof',
  input:'Open channel-headroom.png; set low to 16 and high to 240. Download the JSON thresholds and counts.',
  sampleAsset:'/samples/fade-clip-grid/channel-headroom.png',sampleLabel:'Download the three-color headroom proof',
  expected:'All three pixels qualify. Red has one low and one high, green two lows and no highs, and blue no lows and one high. Values equal to 16 or 240 count.',
  interpretation:'Changing the thresholds checks near-endpoint headroom, not just exact black and white. Compare exports at the same thresholds when judging different revisions.'
 },
 {
  tool:'css-responsive-card-grid',slug:'stretch-two-cards-across-a-wide-panel',title:'Stretch two cards across a wide panel',
  input:'160 12 auto-fit',
  expected:'display: grid;\ngrid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));\ngap: 12px;',
  steps:['Enter minimum 160 px, gap 12 px and mode auto-fit. Select Build card grid.','Apply the resulting declaration to an unpadded 540 px container with two card elements.'],
  interpretation:'Three tracks could fit, but the unoccupied track collapses. The two occupied tracks receive 264 px each, separated by one 12 px gap.'
 },
 {
  tool:'css-responsive-card-grid',slug:'reserve-an-empty-track-for-the-next-catalog-card',title:'Reserve an empty track for the next catalog card',
  input:'160 12 auto-fill',
  expected:'display: grid;\ngrid-template-columns: repeat(auto-fill, minmax(min(100%, 160px), 1fr));\ngap: 12px;',
  steps:['Enter 160 px, 12 px and auto-fill then download the CSS.','Use it on an unpadded 540 px catalog region with two items. Add a third to observe the empty track becoming occupied without changing equal track widths.'],
  interpretation:'The empty third track remains, so all three tracks are 172 px with two 12 px gaps. When the panel is narrower than 160 px, the min() expression allows a single track to fit.'
 }
];
