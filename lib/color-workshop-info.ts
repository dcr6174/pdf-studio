export const colorWorkshopTools=[
 {slug:'image-palette',category:'Design',title:'Image Palette Extractor',description:'Find representative colors in a still JPG or PNG and download a CSS palette. The image stays on your device.'},
 {slug:'color-harmony',category:'Design',title:'Color Harmony Builder',description:'Rotate a starting HEX hue into complementary, analogous, triadic, split complementary or tetradic colors and download CSS variables.'},
] as const;
export const colorWorkshopGuides=[
 {tool:'image-palette',slug:'extract-brand-colors-from-a-draft-banner',title:'Extract accent colors from a draft banner',
  input:'A 20 × 10 opaque PNG banner with 150 blue pixels on the left and 50 yellow pixels on the right.',
  sampleAsset:'/samples/image-palette-banner-v1.png',sampleLabel:'Download the two-color banner',expected:'#154f80 — 75%\n#f8c452 — 25%',
  steps:['Open Image Palette Extractor and choose the banner.','Leave Maximum swatches at 5. Fewer results are normal when the artwork contains fewer groups.','Download CSS variables and use the second token as a candidate accent in your mockup.'],
  interpretation:'The blue block is larger, so it comes first. Share describes sampled area, not the best brand color or a passing contrast score. Check text legibility against either token before using it in a button.'},
 {tool:'image-palette',slug:'recover-visible-colors-from-a-transparent-icon',title:'Recover icon colors without sampling the transparent background',
  input:'A 12 × 8 transparent PNG containing eight opaque teal pixels, four opaque coral pixels, and one low-opacity gray pixel.',
  sampleAsset:'/samples/image-palette-icon-v1.png',sampleLabel:'Download the icon test PNG',expected:'#00796b — 66.7%\n#ff7058 — 33.3%',
  steps:['Open the transparent PNG, not a screenshot with its checkerboard baked in.','Choose 3 maximum swatches; opacity below 50% is filtered automatically.','Confirm that neither the transparent canvas nor the faint gray mark contributes a swatch.'],
  interpretation:'The percentages are calculated across twelve kept pixels, not across the icon canvas. Tiny or very faint details can disappear from a photo-size sample, so use the Image Color Picker for a precise location.'},
 {tool:'color-harmony',slug:'build-a-triadic-event-poster-palette',title:'Find two triadic accents for an event poster',
  input:'Base HEX #ff0000; Triadic; hue offsets 0°, +120°, and +240°.',expected:'#ff0000\n#00ff00\n#0000ff',
  steps:['Choose Triadic and enter #ff0000.','Try the base for a small accent and reserve the others for alternate illustrations.','Download the CSS file and preview the three tokens separately before using them together.'],
  interpretation:'The wheel spacing is equal, but perceived brightness is not. These saturated colors can compete at equal sizes. Consider keeping one as the anchor and testing a neutral background.'},
 {tool:'color-harmony',slug:'find-neighbor-colors-for-a-sky-illustration',title:'Build a neighboring-hue palette for a sky illustration',
  input:'Base HEX #336699; Analogous; hue offsets 0°, −30°, and +30°.',expected:'#336699\n#339999\n#333399',
  steps:['Choose Analogous and enter #336699 as the sky base.','Try the teal neighbor for a highlight and the violet-blue neighbor in a separate depth layer.','Use the token order shown in the preview when exchanging the palette with a developer.'],
  interpretation:'This workflow preserves HSL lightness and saturation while rotating hue. It does not make a lighter tint or guarantee visual lightness matches. For a brighter highlight, adjust the resulting color or use the tint palette.'},
];
