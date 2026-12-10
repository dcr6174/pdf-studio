export const pngMetadataGuides=[
 {
  tool:'png-metadata-audit',slug:'check-a-png-for-embedded-text',
  title:'Check a PNG for embedded text before sharing',
  input:'An 8 × 6 PNG containing an ordinary text comment and an international text title.',
  sampleLabel:'Download PNG with two text chunks',sampleAsset:'/samples/png-metadata-note-sample-v1.png',
  expected:'"textChunks": 2',
  interpretation:'The chunk list shows one tEXt and one iTXt chunk. Neither value is copied into your report; the original PNG still contains them. If your editor exports a copy with metadata removed, scan that copy separately. A zero text count does not check the pixels, private chunks, or any notes stored elsewhere.',
 },
 {
  tool:'png-metadata-audit',slug:'check-png-color-tags-after-export',
  title:'Check whether a PNG export kept its color tags',
  input:'An 8 × 6 checkerboard PNG with sRGB and gamma tags but no embedded text.',
  sampleLabel:'Download PNG with color tags',sampleAsset:'/samples/png-profile-sample-v1.png',
  expected:'"colorChunks": 2',
  interpretation:'Find sRGB and gAMA in the chunk list. Inspect the original and an exported copy separately: a missing tag means the exporter no longer declares it in that file. This check does not compare visual color, interpret profiles, or tell you which settings to choose.',
 },
];
