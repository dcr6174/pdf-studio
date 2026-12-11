export const mediaLocalB20Guides=[
 {
  "tool": "wav-window-polarity-audit",
  "slug": "locate-a-negative-correlation-window-between-positive-sections",
  "title": "Locate a negative-correlation window",
  "input": "Open switching-phase.wav. Set Frames per window to 4 and select Audit stereo windows.",
  "sampleAsset": "/samples/media-local-b20/switching-phase.wav",
  "expected": "The first window has correlation +1 and the second has −1. Their start frames are 0 and 4.",
  "interpretation": "Listen around the window boundary before editing. A file-level average could hide this change."
 },
 {
  "tool": "wav-window-polarity-audit",
  "slug": "distinguish-a-constant-channel-from-opposite-stereo-motion",
  "title": "Distinguish constant audio from opposite stereo motion",
  "input": "Open constant-tail.wav. Set Frames per window to 3 and select Audit stereo windows.",
  "sampleAsset": "/samples/media-local-b20/constant-tail.wav",
  "expected": "Frames 0–3 exclusive have no correlation because the right side is constant. Frames 3–6 exclusive are −1, and the final one-frame window has no correlation.",
  "interpretation": "An undefined result is not the same as zero. It means the centered correlation could not be calculated."
 },
 {
  "tool": "srt-remove-sound-only-cues",
  "slug": "make-a-dialogue-copy-without-damaging-mixed-cues",
  "title": "Make a dialogue copy while retaining mixed cues",
  "input": "Open dialogue-copy.srt. Choose Remove standalone cues and download the new SRT.",
  "sampleAsset": "/samples/media-local-b20/dialogue-copy.srt",
  "expected": "Cue 1 is dropped. Cue 2 keeps its dialogue and inline [knock] note; cue 3 keeps its original timing and ID.",
  "interpretation": "Retain and publish the accessible original where needed; this is a supplementary copy, not a replacement."
 },
 {
  "tool": "srt-remove-sound-only-cues",
  "slug": "preserve-styled-captions-in-a-supplementary-dialogue-copy",
  "title": "Preserve styled and multiline captions",
  "input": "Open styled-record.srt. Choose Remove standalone cues and inspect the retained cues.",
  "sampleAsset": "/samples/media-local-b20/styled-record.srt",
  "expected": "Cue 07, which contains only an unstyled parenthesized note, is removed. Rows 2 and 3 retain styled and multiline notes respectively.",
  "interpretation": "The rule is intentionally narrow. It is not a language detector and can also match a standalone parenthesized aside."
 },
 {
  "tool": "srt-to-lrc",
  "slug": "convert-rehearsal-cues-into-centisecond-lyrics",
  "title": "Convert rehearsal lines to timestamped lyrics",
  "input": "Open rehearsal-lines.srt. Choose Convert to LRC and open the download in a text editor.",
  "sampleAsset": "/samples/media-local-b20/rehearsal-lines.srt",
  "expected": "The starts 1,239 ms and 2,505 ms become [00:01.23] and [00:02.50]. The text is preserved; cue end times are absent.",
  "interpretation": "Standard LRC is start-only. The player chooses when a line disappears or is replaced."
 },
 {
  "tool": "srt-to-lrc",
  "slug": "retain-unicode-and-minute-boundaries-in-an-lrc-export",
  "title": "Retain Unicode across an LRC minute boundary",
  "input": "Open minute-boundary.srt. Choose Convert to LRC and compare the two lyric rows.",
  "sampleAsset": "/samples/media-local-b20/minute-boundary.srt",
  "expected": "The accented first line starts at [00:59.99]; the Telugu second line starts at [01:00.75]. Both are UTF-8.",
  "interpretation": "The boundary is in elapsed clock minutes, not frames. Make sure your player associates the lyric file with the right audio."
 }
];
