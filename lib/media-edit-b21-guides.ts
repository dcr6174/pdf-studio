export const mediaEditB21Guides=[
 {
  "tool": "wav-swap-stereo-channels",
  "slug": "move-a-miswired-dialogue-mic-to-the-right-channel",
  "title": "Move a miswired dialogue mic to the right side",
  "input": "Open miswired-dialogue.wav. Select Swap stereo channels and download the result.",
  "sampleAsset": "/samples/media-edit-b21/miswired-dialogue.wav",
  "expected": "At 8 kHz the three output frame pairs are (0,100), (−10,200), and (−20,300).",
  "interpretation": "This corrects routing without shifting the dialogue relative to the other channel. Listen back before sharing."
 },
 {
  "tool": "wav-swap-stereo-channels",
  "slug": "restore-a-stereo-ambience-pair-without-clipping",
  "title": "Restore a stereo ambience pair without clipping",
  "input": "Open swapped-ambience.wav. Select Swap stereo channels and download the result.",
  "sampleAsset": "/samples/media-edit-b21/swapped-ambience.wav",
  "expected": "At 16 kHz both extreme PCM values remain exact in the first frame, now (32,767, −32,768). The final pair remains (0,0).",
  "interpretation": "The tool does not mix or amplify. The new WAV does not retain optional source metadata chunks."
 },
 {
  "tool": "wav-invert-polarity",
  "slug": "flip-a-mono-reference-and-check-the-signed-limit",
  "title": "Flip a mono reference and check the signed limit",
  "input": "Open mono-reference.wav. Set Channel to invert to All channels. Select Invert polarity and download the result.",
  "sampleAsset": "/samples/media-edit-b21/mono-reference.wav",
  "expected": "At 8 kHz the output samples are 32,767, 100, 0, and −32,767. The report counts one sample mapped to the PCM16 positive limit.",
  "interpretation": "The exact positive counterpart of −32,768 cannot be stored in 16-bit PCM. This operation does not reverse the track."
 },
 {
  "tool": "wav-invert-polarity",
  "slug": "invert-one-stereo-side-and-preserve-the-other",
  "title": "Invert one stereo side and preserve the other",
  "input": "Open stereo-right.wav. Set Channel to invert to Right only. Select Invert polarity and download the result.",
  "sampleAsset": "/samples/media-edit-b21/stereo-right.wav",
  "expected": "At 16 kHz the three frame pairs are (12,12), (32,767,32,767), and (−5,−8). The left channel stays unchanged.",
  "interpretation": "Use a polarity correction when one source has reversed wiring. A timing delay between sources needs a separate adjustment."
 },
 {
  "tool": "srt-strip-emphasis",
  "slug": "share-an-unstyled-caption-preview-with-original-timing",
  "title": "Share an unstyled caption preview with original timing",
  "input": "Open preview-copy.srt. Select Strip emphasis tags and download the result.",
  "sampleAsset": "/samples/media-edit-b21/preview-copy.srt",
  "expected": "Cue 07 loses two italic tags but keeps its ID, timing, position fields and literal &amp; spelling. The comparison symbol in cue 8 is unchanged.",
  "interpretation": "This tool removes only exact simple emphasis tags. It does not decode entities or sanitize caption text."
 },
 {
  "tool": "srt-strip-emphasis",
  "slug": "remove-nested-emphasis-from-a-multilingual-caption-copy",
  "title": "Remove nested emphasis in a multilingual caption copy",
  "input": "Open handoff-copy.srt. Select Strip emphasis tags and download the result.",
  "sampleAsset": "/samples/media-edit-b21/handoff-copy.srt",
  "expected": "Uppercase bold and nested bold/italic tags disappear. Both accented French and Telugu text survive, and the unrelated font tag remains.",
  "interpretation": "Keep the styled original for release. This normalized copy is useful to review spoken text without emphasis markers."
 }
];
