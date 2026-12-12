const asset=(name:string)=>({sampleAsset:'/samples/png-raster-b21/'+name+'.png',sampleLabel:'Download the synthetic '+name.replaceAll('-',' ')+' PNG'});
export const rasterB21Guides=[
 {
  tool:'png-three-color-palette',slug:'lock-an-emblem-to-three-approved-inks',title:'Lock an emblem to three approved inks',
  ...asset('draft-emblem'),
  input:'Choose the draft emblem and leave the three palette entries red #ff0000, green #00ff00 and blue #0000ff. Select Apply palette.',
  expected:'The first three pixels become pure red, pure green and pure blue. The fourth stays fully clear; the PNG remains 4 × 1.',
  interpretation:'This catches off-palette artwork without touching the shape or opacity. The closest of the three chosen RGB colors wins, rather than replacing only already-exact colors.',
 },
 {
  tool:'png-three-color-palette',slug:'check-midpoint-ties-in-a-three-ink-proof',title:'Check midpoint ties in a three-ink proof',
  ...asset('proof-band'),
  input:'Set the palette, in order, to #000000, #606060 and #ffffff. Open the three-pixel proof band and apply.',
  expected:'The two source gray-48 pixels, including the one at half opacity, go to black with alpha 255 and 128. The gray-211 pixel goes to white.',
  interpretation:'48 is equally distant from 0 and 96 in all three channels, so the earlier black wins. This makes ordered palette choices predictable when designing flat bands.',
 },
 {
  tool:'png-duplicate-scanline-report',slug:'find-double-rows-in-a-striped-export',title:'Find double rows in a striped export',
  ...asset('striped-export'),
  input:'Open the striped export, choose Rows, and select Find repeated scanlines.',
  expected:'The report has two groups: rows 0–1 and rows 3–4 inclusive, in a 2 × 5 image.',
  interpretation:'The different middle row breaks the groups. The tool checks exact adjacent equality with no tolerance and does not establish whether duplication was intentional.',
 },
 {
  tool:'png-duplicate-scanline-report',slug:'check-adjacent-clear-columns-in-a-gutter',title:'Check adjacent clear columns in a gutter',
  ...asset('clear-gutter'),
  input:'Open the gutter image and select Columns instead of Rows before running.',
  expected:'The 5 × 2 image has matching columns 1–2 and 3–4. The first pair is clear; the second contains identical visible pixels.',
  interpretation:'The report does not distinguish clear and opaque matches. RGB for zero-alpha pixels is ignored, so invisible color bytes do not split an otherwise clear gutter.',
 },
 {
  tool:'png-pixel-line-sampler',slug:'read-three-legend-colors-in-order',title:'Read three legend colors in order',
  ...asset('legend-swatch'),
  input:'Select Row 1, first pixel 1 and last pixel 3. Run Sample pixel line on the legend swatch.',
  expected:'The JSON contains x = 1, 2 and 3, all at y = 1, with decoded RGBA red, green and blue respectively, each at alpha 255.',
  interpretation:'The positions let you check a legend against a specification in order. Other pixels are not written to the report.',
 },
 {
  tool:'png-pixel-line-sampler',slug:'measure-an-overlay-edge-vertically',title:'Measure an overlay edge vertically',
  ...asset('overlay-stack'),
  input:'Select Column 1, first pixel 0 and last pixel 2. Open the overlay stack and run.',
  expected:'At x = 1, y = 0 is opaque blue, y = 1 has alpha 0, and y = 2 has black with alpha 128.',
  interpretation:'This reads an opacity transition from top to bottom. The report retains the chosen pixel values rather than flattening the file against a matte.',
 },
];
