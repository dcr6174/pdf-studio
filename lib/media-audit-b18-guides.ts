export const mediaAuditB18Guides=[
 {
  "tool": "wav-pcm-value-histogram",
  "slug": "check-pcm-bin-boundaries-in-a-mono-test-pulse",
  "title": "Check PCM bin boundaries in a mono test pulse",
  "input": "Open mono-test-pulse.wav. Choose 16 bins, then Count sample values and download the JSON.",
  "sampleAsset": "/samples/media-audit-b18/mono-test-pulse.wav",
  "expected": "Eight samples span six bins. The −4,096 to −1 bin and the 0 to 4,095 bin have two each. The lowest and highest bins have one each.",
  "interpretation": "The signed zero boundary separates two bins. A rail bin alone does not prove that the signal clipped."
 },
 {
  "tool": "wav-pcm-value-histogram",
  "slug": "compare-amplitude-distributions-across-two-stereo-feeds",
  "title": "Compare amplitude distributions across stereo feeds",
  "input": "Open two-stereo-feeds.wav. Choose 64 bins, then Count sample values. Compare the two channels in the JSON.",
  "sampleAsset": "/samples/media-audit-b18/two-stereo-feeds.wav",
  "expected": "Each channel has four samples. The 0 to 1,023 bin has one sample in channel 1 and two in channel 2. Only channel 1 has a sample in the lowest bin.",
  "interpretation": "Review channels separately. Counts do not reveal where any sample occurred."
 },
 {
  "tool": "srt-duration-audit",
  "slug": "find-too-short-and-too-long-captions-in-a-preview-cut",
  "title": "Find short and long captions in a preview cut",
  "input": "Open quick-video.srt. Set minimum to 500 ms and maximum to 4,000 ms, then choose Check durations.",
  "sampleAsset": "/samples/media-audit-b18/quick-video.srt",
  "expected": "Cue 001 is shorter at 300 ms and cue 3 is longer at 4,201 ms. Cue 2 at exactly 500 ms is not flagged.",
  "interpretation": "Inspect the flagged rows in your editor. The limits are review preferences, not delivery rules."
 },
 {
  "tool": "srt-duration-audit",
  "slug": "locate-the-second-copy-of-a-repeated-caption-number-by-duration",
  "title": "Find the second copy of a caption ID by duration",
  "input": "Open interview-review.srt. Set minimum to 1,000 ms and maximum to 1,200 ms, then choose Check durations.",
  "sampleAsset": "/samples/media-audit-b18/interview-review.srt",
  "expected": "Only row 2 is flagged: cue 015 lasts 1,201 ms. The other 015 and cue 20 land on the accepted limits.",
  "interpretation": "Use both the one-based row and cue ID to locate the right block. The download omits all dialogue."
 },
 {
  "tool": "srt-position-settings-audit",
  "slug": "find-a-stored-lower-third-before-changing-caption-layout",
  "title": "Find a stored lower third before changing layout",
  "input": "Open positioned-lower-third.srt. Choose Check positions and open the downloaded JSON.",
  "sampleAsset": "/samples/media-audit-b18/positioned-lower-third.srt",
  "expected": "Cue 7 declares X coordinates 40 to 600 and Y coordinates 330 to 350. Cue 008 has no setting suffix; it is counted but not listed as a declaration.",
  "interpretation": "Check the clip in your target player separately to see whether it honors the coordinates."
 },
 {
  "tool": "srt-position-settings-audit",
  "slug": "distinguish-an-unusual-coordinate-order-from-broken-legacy-settings",
  "title": "Distinguish unusual coordinate order from unsupported settings",
  "input": "Open legacy-position-variants.srt. Choose Check positions and compare the three rows in the downloaded report.",
  "sampleAsset": "/samples/media-audit-b18/legacy-position-variants.srt",
  "expected": "Row 1 has a recognized rectangle despite its key order. Row 2 has reversed X coordinates and row 3 has an unsupported suffix. Both unrecognized rows have cue ID 12.",
  "interpretation": "Use row numbers to find the original. The report omits unrecognized suffix text and does not edit your captions."
 }
];
