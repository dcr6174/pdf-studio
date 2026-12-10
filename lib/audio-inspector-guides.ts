export const audioInspectorGuides=[
  {
    slug:'check-wav-export-settings',title:'Check whether a WAV export matches a delivery brief',
    intro:'A filename that says final or master does not tell you what arrived in the export. Inspect the WAV itself before uploading it to a service or passing it to an editor. A file can play normally and still use the wrong sample rate, bit depth or number of channels for the recipient. Audio Inspector reads standard WAV structure without resampling, re-encoding or listening to the source.',
    steps:[
      'Write down the requirements you received, including the unit for each one. For example, a studio might request stereo linear PCM at 48 kHz and 24 bit. The sample rate is 48,000 Hz; the bit depth is 24 bits per channel sample. They are separate numbers.',
      'Open the finished WAV in Audio Inspector and compare Format, Codec, Sample rate, Channels and Bit depth, not just the duration. For the example above, look for WAV, Linear PCM, 48,000 Hz, two channels, and 24 bit. A 32-bit float file is not the same as a 32-bit integer file.',
      'For a two-second export matching that example, expect 96,000 sample frames and about 2,304 kbps of sample data. A sample frame includes one sample from every channel, so do not multiply the frame count by two just because the file is stereo. Headers and descriptive tags contribute to file size but not the reported sample bitrate.',
      'If a value does not match, return to the original editing project and check the export preset. Rename the new export clearly, inspect it again, and listen to both the beginning and end. Save a JSON report if someone needs evidence of the delivered settings without the actual source recording.',
    ],
    note:'The inspector covers standard RIFF WAV with supported integer PCM and IEEE float encodings, not RF64, WAVE extensible or compressed WAV. It cannot certify loudness, clipping, silent channels, rights, or the quality of the recording. Use listening and dedicated meters for those checks.',
  },
  {
    slug:'check-mp3-tags-and-bitrate',title:'Check MP3 tags and average bitrate before sharing',
    intro:'The title a music app displays may come from embedded tags rather than the filename. A track called clean-export.mp3 can still carry an older project title or an artist label from the template. Audio Inspector reads common text fields and calculates an average from the recognized MPEG Layer III frames, so you can check both the label and the actual encoded audio.',
    steps:[
      'Choose the exported MP3 and compare the reported title, artist and album with the intended release information. If an old title appears, update tags in your tag editor and export or save another copy. This inspector is read-only. Opening the export does not remove or replace any existing metadata.',
      'Use average bitrate as a description of the encoded track, not a rating of how good it sounds. For example, a 128 kbps preset may show close to 128 kbps for a constant-bitrate file. Variable-bitrate files allocate different amounts per frame, so the average can be lower or higher than a preset label.',
      'Check duration if exact timing matters. The inspector counts encoded MP3 frames, which can include a little encoder delay or padding. A player that trims those samples can show a slightly different duration. A warning about unrecognized data means the report covers only the contiguous sequence recognized; do not treat a shortened result as the full runtime.',
      'Before sharing, review the actual output file and the JSON separately. The report contains the filename and readable tags but not the audio itself. A good report should agree with the updated MP3; if the report still shows the old title, check that you opened the latest copy rather than another file in Downloads.',
    ],
    note:'The tool reads selected ID3v2.3, ID3v2.4 and fallback ID3v1 text fields. It does not report artwork, chapter data, lyrics, every tag variation, or exact gapless playback duration. No supported text tags found is not proof the file contains no metadata.',
  },
] as const;
