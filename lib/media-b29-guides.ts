export const mediaB29Guides=[
  {
    "tool": "wav-cue-markers-to-clips",
    "slug": "cut-a-voice-recording-into-marked-chapters",
    "title": "Cut a voice recording into marked chapters",
    "input": "Choose the voice WAV, with Opening at frame 0 and Answer at frame 320.",
    "expected": "The ZIP contains 001-opening.wav (320 frames) and 002-answer.wav (480 frames), both mono at 8 kHz.",
    "steps": [
      "Split at cue markers and download the ZIP.",
      "Unzip the files and compare the 0.040 s opening and 0.060 s answer in an audio editor."
    ],
    "interpretation": "Original audio samples stay intact. Each clip starts at zero with a fresh header, without optional source metadata.",
    "sampleAsset": "/samples/media-b29/voice-chapters.wav",
    "sampleLabel": "Download voice-chapters.wav"
  },
  {
    "tool": "wav-cue-markers-to-clips",
    "slug": "save-the-lead-in-of-a-stereo-session",
    "title": "Save the lead-in of a stereo session",
    "input": "Choose the stereo rehearsal. The cue table lists Bridge (frame 1,000) before Verse (frame 600).",
    "expected": "The ZIP includes 001-lead-in.wav (600 frames), 002-verse.wav (400), and 003-bridge.wav (600), in timeline order.",
    "steps": [
      "Split at cue markers and download the ZIP.",
      "Listen to the lead-in, then confirm the Verse and Bridge each start at their expected landmarks."
    ],
    "interpretation": "Physical table order is not timeline order. A frame contains one sample from each channel; both channels are retained.",
    "sampleAsset": "/samples/media-b29/stereo-sections.wav",
    "sampleLabel": "Download stereo-sections.wav"
  },
  {
    "tool": "mp3-remove-cover-art",
    "slug": "share-a-rough-audio-cut-without-the-cover",
    "title": "Share a rough audio cut without the cover",
    "input": "Choose the short synthetic cut. Its ID3v2.3 tag has one picture and the title Rough Cut.",
    "expected": "No APIC frame remains in the leading tag. The title frame and every audio byte after the tag are unchanged.",
    "steps": [
      "Remove cover art and download the MP3.",
      "Open the result in a local tag viewer and confirm the title is still Rough Cut."
    ],
    "interpretation": "This is not a full metadata scrub. Other fields and audio may still contain identifying information.",
    "sampleAsset": "/samples/media-b29/audio-review.mp3",
    "sampleLabel": "Download audio-review.mp3"
  },
  {
    "tool": "mp3-remove-cover-art",
    "slug": "detach-both-pictures-from-a-reading-recording",
    "title": "Detach both pictures from a reading recording",
    "input": "Choose the read-along MP3 with two ID3v2.4 pictures, a title and an artist.",
    "expected": "Two picture frames are removed; the title and artist frames remain bit-for-bit. The compressed audio is unchanged.",
    "steps": [
      "Remove the art, then save the MP3.",
      "Check locally that both picture frames are gone while Reading Club and PDF Studio Demo remain."
    ],
    "interpretation": "Picture type does not affect removal. A player may cache old art, so confirm the actual tag rather than relying on its gallery.",
    "sampleAsset": "/samples/media-b29/read-along.mp3",
    "sampleLabel": "Download read-along.mp3"
  },
  {
    "tool": "srt-merge-complementary-tracks",
    "slug": "put-a-missing-caption-back-into-a-lecture",
    "title": "Put a missing caption back into a lecture",
    "input": "Load the lecture track as A and the independently timed missing line as B.",
    "expected": "Welcome runs 0.200–0.700 s, Look here 0.700–1.900 s and Continue 2.000–2.900 s. One boundary touches.",
    "steps": [
      "Merge the tracks and download the SRT.",
      "Preview from 0.700 s and check the italic inserted line appears without shifting either original cue."
    ],
    "interpretation": "An end and a start at the same millisecond are allowed. Captions that should play simultaneously need a different workflow.",
    "sampleAsset": "/samples/media-b29/lecture-start.srt",
    "sampleLabel": "Download lecture-start.srt",
    "sampleAsset2": "/samples/media-b29/lecture-bridge.srt",
    "sampleLabel2": "Download lecture-bridge.srt"
  },
  {
    "tool": "srt-merge-complementary-tracks",
    "slug": "interleave-tour-dialogue-and-separate-sound-cues",
    "title": "Interleave tour dialogue and separate sound cues",
    "input": "Choose Telugu dialogue as track A and the separate sound descriptions as B. Both share the same video timeline.",
    "expected": "The door appears at 1:59.100, the Telugu line at 2:01.800 and footsteps at 2:03.100. The first cue retains its position settings.",
    "steps": [
      "Merge and import the downloaded SRT.",
      "Check that the sound description appears first and the Telugu line is unchanged. If two cue spans clash, fix the timing in a source before merging."
    ],
    "interpretation": "Track priority does not override timeline order. Cue numbers are new; timings, text and position settings remain.",
    "sampleAsset": "/samples/media-b29/tour-spoken.srt",
    "sampleLabel": "Download tour-spoken.srt",
    "sampleAsset2": "/samples/media-b29/tour-noises.srt",
    "sampleLabel2": "Download tour-noises.srt"
  }
];
