export const mediaB33Guides=[
  {
    "tool": "aiff-to-wav-pcm16",
    "slug": "move-mono-voice-fixture-from-aiff-to-wav",
    "title": "Move a mono AIFF voice fixture to a WAV-only editor",
    "input": "Choose the five-frame mono fixture.",
    "expected": "The result is 8 kHz mono PCM16 with five samples. First and last stay −32,768 and 32,767.",
    "interpretation": "The sample values remain unchanged; AIFF metadata is not copied.",
    "steps": [
      "Download the original worked fixture from this guide and open it in the converter.",
      "Run the tool, download the result and check the stated details in an appropriate local viewer."
    ],
    "sampleAsset": "/samples/media-b33/mono-edit.aiff",
    "sampleLabel": "Download mono-edit.aiff"
  },
  {
    "tool": "aiff-to-wav-pcm16",
    "slug": "preserve-stereo-order-from-offset-aiff",
    "title": "Preserve channel order in a stereo WAV handoff",
    "input": "Choose the 22,050 Hz source with a two-byte sound-data offset.",
    "expected": "The WAV holds three stereo frames. Its first left/right pair is 1 and −3.",
    "interpretation": "Sound-data offset bytes are skipped; no resampling or normalization occurs.",
    "steps": [
      "Download the original worked fixture from this guide and open it in the converter.",
      "Run the tool, download the result and check the stated details in an appropriate local viewer."
    ],
    "sampleAsset": "/samples/media-b33/stereo-offset.aiff",
    "sampleLabel": "Download stereo-offset.aiff"
  },
  {
    "tool": "sbv-to-srt",
    "slug": "move-two-line-lesson-captions-from-sbv",
    "title": "Move a two-line lesson caption to an SRT editor",
    "input": "Choose the two-cue lesson fixture.",
    "expected": "Cue 1 stays two lines at 00:00:00,100 to 00:00:01,500; cue 2 starts at 00:00:02,000.",
    "interpretation": "SBV has no cue numbers. The export adds them without moving either cue.",
    "steps": [
      "Download the original worked fixture from this guide and open it in the converter.",
      "Run the tool, download the result and check the stated details in an appropriate local viewer."
    ],
    "sampleAsset": "/samples/media-b33/lesson.sbv",
    "sampleLabel": "Download lesson.sbv"
  },
  {
    "tool": "sbv-to-srt",
    "slug": "retain-telugu-and-overlap-in-hour-long-sbv",
    "title": "Keep Telugu text and intentional overlap on an hour-long timeline",
    "input": "Choose the Telugu fixture with Windows line endings and an hour-long timeline.",
    "expected": "The first cue starts at 01:02:03,004 and ends at 01:02:05,006. The second begins at 01:02:04,500.",
    "interpretation": "The tool keeps overlaps. Players may render overlaps differently.",
    "steps": [
      "Download the original worked fixture from this guide and open it in the converter.",
      "Run the tool, download the result and check the stated details in an appropriate local viewer."
    ],
    "sampleAsset": "/samples/media-b33/field-notes.sbv",
    "sampleLabel": "Download field-notes.sbv"
  },
  {
    "tool": "flac-text-tags-to-json",
    "slug": "check-flac-title-and-artist-unicode",
    "title": "Check a multilingual FLAC title after handoff",
    "input": "Choose the file tagged with a Telugu title.",
    "expected": "JSON includes TITLE తెలుగు and ARTIST Morning Demo as two ordered entries.",
    "interpretation": "The report does not modify or validate the audio.",
    "steps": [
      "Download the original worked fixture from this guide and open it in the converter.",
      "Run the tool, download the result and check the stated details in an appropriate local viewer."
    ],
    "sampleAsset": "/samples/media-b33/unicode-title.flac",
    "sampleLabel": "Download unicode-title.flac"
  },
  {
    "tool": "flac-text-tags-to-json",
    "slug": "preserve-two-flac-credits-with-the-same-tag",
    "title": "Keep both artist credits instead of collapsing repeated names",
    "input": "Choose the file with two ARTIST values and a COMMENT containing an equals sign.",
    "expected": "The ordered tags include First, Second, and Mix=rev2.",
    "interpretation": "Repeated names are not overwritten. Review private tag values before sharing reports.",
    "steps": [
      "Download the original worked fixture from this guide and open it in the converter.",
      "Run the tool, download the result and check the stated details in an appropriate local viewer."
    ],
    "sampleAsset": "/samples/media-b33/credits.flac",
    "sampleLabel": "Download credits.flac"
  }
];
