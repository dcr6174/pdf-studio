export const mediaB28Guides=[
  {
    "tool": "wav-embed-cue-markers",
    "slug": "carry-pickup-locations-inside-a-voice-wav",
    "title": "Carry pickup locations inside a voice WAV",
    "input": "Choose the WAV and marker list in their separate controls. Frame 0 is Start and frame 2,400 is Pickup.",
    "expected": "Pickup lands at 0.300 s at 8,000 frames per second. All 3,200 mono audio frames remain unchanged.",
    "steps": [
      "Embed the markers and download the WAV.",
      "Open the copy in an editor that imports RIFF cue labels. Check for Start at zero and Pickup at 0.300 s."
    ],
    "interpretation": "The cue list travels with the recording but does not replace a detailed edit log. Keep the unmarked source.",
    "sampleAsset": "/samples/media-b28/voice-take.wav",
    "sampleLabel": "Download voice-take.wav",
    "sampleAsset2": "/samples/media-b28/voice-take.txt",
    "sampleLabel2": "Download marker list"
  },
  {
    "tool": "wav-embed-cue-markers",
    "slug": "mark-the-last-frame-of-a-stereo-rehearsal",
    "title": "Mark the last frame of a stereo rehearsal",
    "input": "Choose the rehearsal WAV and its marker list. Count in is frame 799 and Last beat is frame 3,199.",
    "expected": "The marked copy remains 8 kHz, stereo and 3,200 frames long. Last beat is on frame 3,199, not one frame past the end.",
    "steps": [
      "Embed the two markers and download the WAV.",
      "Check that both labels and both unchanged channels appear in your editor."
    ],
    "interpretation": "A stereo frame contains one sample per channel. Count time positions in frames, not individual samples.",
    "sampleAsset": "/samples/media-b28/stereo-rehearsal.wav",
    "sampleLabel": "Download stereo-rehearsal.wav",
    "sampleAsset2": "/samples/media-b28/stereo-rehearsal.txt",
    "sampleLabel2": "Download marker list"
  },
  {
    "tool": "mp3-extract-cover-art",
    "slug": "recover-a-podcast-thumbnail-from-the-mp3",
    "title": "Recover a podcast thumbnail from the MP3",
    "input": "Choose the short synthetic podcast clip. It has one PNG picture in an ID3v2.3 front-cover tag.",
    "expected": "One supported picture is reported. The exact 8 × 6 PNG opens after download.",
    "steps": [
      "Extract the cover and inspect the preview.",
      "Download the PNG and compare its dimensions in a local viewer before deciding if it suits your reuse."
    ],
    "interpretation": "This retrieves the stored artwork at its original resolution. It does not upscale, strip metadata or recover missing art.",
    "sampleAsset": "/samples/media-b28/episode-art.mp3",
    "sampleLabel": "Download episode-art.mp3"
  },
  {
    "tool": "mp3-extract-cover-art",
    "slug": "recover-the-front-cover-instead-of-back-art",
    "title": "Recover the front cover instead of back art",
    "input": "Choose the synthetic two-picture MP3. The ID3v2.4 tag stores a purple back-cover PNG first and a yellow front-cover JPEG second.",
    "expected": "Two pictures are counted. It exports the yellow 12 × 9 JPEG instead of the purple PNG.",
    "steps": [
      "Extract the cover and verify that the report says Front cover.",
      "Download the JPEG, then compare the color and dimensions to the preview."
    ],
    "interpretation": "The picture type comes from the tag. If a producer labeled the art incorrectly, the selected image can differ from what you expect.",
    "sampleAsset": "/samples/media-b28/two-album-pictures.mp3",
    "sampleLabel": "Download two-album-pictures.mp3"
  },
  {
    "tool": "srt-split-long-cues",
    "slug": "split-a-museum-caption-at-its-sentence-break",
    "title": "Split a museum caption at its sentence break",
    "input": "Open the museum SRT. Set Characters per cue to 19 and Minimum new cue length to 500 ms.",
    "expected": "“Look left.” runs from 1.000 to 2.190 s; “Find the blue door.” follows through 4.001 s. “Welcome.” keeps its 5.000–6.000 s span.",
    "steps": [
      "Split long cues and download the three-cue SRT.",
      "Watch the museum video with the new track. Compare the estimated cut with the spoken pause."
    ],
    "interpretation": "The tool prefers punctuation but does not listen to the source. The original opening and closing times remain the same.",
    "sampleAsset": "/samples/media-b28/museum-intro.srt",
    "sampleLabel": "Download museum-intro.srt"
  },
  {
    "tool": "srt-split-long-cues",
    "slug": "keep-a-short-classroom-cue-whole-when-splitting",
    "title": "Keep a short classroom cue whole when splitting",
    "input": "Open the classroom SRT. Set Characters per cue to 17 and Minimum new cue length to 600 ms.",
    "expected": "The four-second instruction becomes two touching cues at 3.912 s. The 500 ms closing instruction remains whole and counts as one long cue left intact.",
    "steps": [
      "Split long cues and confirm one split and one long cue kept.",
      "Open the downloaded SRT and check that the 7.000–7.500 s cue was not squeezed into unreadable pieces. Edit it deliberately if necessary."
    ],
    "interpretation": "The floor applies only to new segments. It does not stretch the original cue or the underlying video.",
    "sampleAsset": "/samples/media-b28/classroom-sequence.srt",
    "sampleLabel": "Download classroom-sequence.srt"
  }
];
