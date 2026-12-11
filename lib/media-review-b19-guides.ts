export const mediaReviewB19Guides=[
 {
  "tool": "wav-sample-jump-audit",
  "slug": "locate-a-sudden-step-in-a-mono-recording",
  "title": "Locate a sudden step in a mono recording",
  "input": "Open mono-edit.wav. Set Minimum difference to 100 PCM units and choose Find sample jumps.",
  "sampleAsset": "/samples/media-review-b19/mono-edit.wav",
  "expected": "Frames 2 and 3 are flagged with differences of 100 and 150. The other adjacent changes are below the threshold.",
  "interpretation": "The reported frame is the second sample of the pair. Listen at these positions before deciding what caused the change."
 },
 {
  "tool": "wav-sample-jump-audit",
  "slug": "check-opposite-signed-rail-transitions-by-channel",
  "title": "Check opposite signed rail transitions by channel",
  "input": "Open stereo-step.wav. Set Minimum difference to 65,535 PCM units and choose Find sample jumps.",
  "sampleAsset": "/samples/media-review-b19/stereo-step.wav",
  "expected": "Frame 1 is flagged on channel 1 only. Frame 2 is flagged on channel 2 only. Both differences are 65,535.",
  "interpretation": "The tool measures PCM sample units, not dB. A jump across the rails is measurable but does not identify an editing or recording fault."
 },
 {
  "tool": "srt-shift-from-cue",
  "slug": "move-caption-rows-after-a-delayed-outro",
  "title": "Move captions after a delayed outro",
  "input": "Open delayed-outro.srt. Set First affected source row to 2 and Signed offset to 500 ms, then choose Shift selected cues.",
  "sampleAsset": "/samples/media-review-b19/delayed-outro.srt",
  "expected": "Cue 4 stays at 1,000–1,500 ms. Cue 9 moves to 2,500–3,500 ms; cue 12 moves to 4,500–5,100 ms.",
  "interpretation": "A row is its block's position in the file, not the numeric cue ID. Review timing after the edit boundary."
 },
 {
  "tool": "srt-shift-from-cue",
  "slug": "pull-a-caption-suffix-earlier-without-moving-the-intro",
  "title": "Pull a caption suffix earlier without moving the intro",
  "input": "Open earlier-insert.srt. Set First affected source row to 2 and Signed offset to −250 ms, then choose Shift selected cues.",
  "sampleAsset": "/samples/media-review-b19/earlier-insert.srt",
  "expected": "The first cue 015 stays at 1,000–1,400 ms. The second 015 moves to 1,950–2,450 ms and keeps its position setting.",
  "interpretation": "Using row order avoids choosing the wrong block when cue IDs repeat. The output normalizes timing spacing and line endings; check the new playback."
 },
 {
  "tool": "srt-inline-style-audit",
  "slug": "find-a-misnested-italic-caption-in-an-interview",
  "title": "Find a misnested italic caption in an interview",
  "input": "Open nested-interview.srt. Choose Check inline styles and download the report.",
  "sampleAsset": "/samples/media-review-b19/nested-interview.srt",
  "expected": "Only row 2 is flagged, with one unexpected closure and one unclosed supported tag. The correctly nested first row is not flagged.",
  "interpretation": "Review the actual closing-tag order in the source. The report does not include the dialogue or automatically fix the tags."
 },
 {
  "tool": "srt-inline-style-audit",
  "slug": "separate-unsupported-legacy-tags-from-balanced-underlines",
  "title": "Separate unsupported tags from balanced underlines",
  "input": "Open legacy-styles.srt. Choose Check inline styles, then compare the flagged rows.",
  "sampleAsset": "/samples/media-review-b19/legacy-styles.srt",
  "expected": "Rows 1 and 3 have unsupported forms; the well-formed underline in row 2 is not flagged. An ordinary less-than sign in row 2 is not a tag.",
  "interpretation": "This checks only simple b, i and u sequences. Unsupported tags may be legitimate for a specific player; preview that player before changing them."
 }
];
