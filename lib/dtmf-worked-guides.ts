export const dtmfWorkedGuides=[
 {tool:'dtmf-tone-generator',slug:'make-a-three-key-telephone-tone-sample',title:'Make a three-key telephone tone sample',
  input:'Load the Three-key sample, or enter 12# with tones of 120 ms and gaps of 70 ms.',
  expected:'The file plays three different tones with two gaps. The mono WAV is 500 ms long at 16 kHz (8,000 samples), with no trailing gap.',
  steps:['Read the timing summary before exporting; 3 × 120 ms + 2 × 70 ms gives 500 ms.','Choose Create WAV, listen at low volume, then download the file and confirm its duration in an audio editor.'],
  interpretation:'Use a fictional sequence for local audio mockups. This creates an audio file; it does not dial or connect to a phone system.'},
 {tool:'dtmf-tone-generator',slug:'make-a-repeated-key-tone-for-an-audio-test',title:'Make a repeated-key tone for an audio test',
  input:'Load the Repeat sample, or enter 55 with tones of 200 ms and a 100 ms gap.',
  expected:'Two 200 ms segments of 770 Hz + 1,336 Hz with exactly 100 ms of silence between them. The whole file is 500 ms.',
  steps:['Choose Create WAV and download it. Open the waveform view and check that the middle segment from 0.20 to 0.30 seconds is flat.','Compare the two tones; they should have the same frequency pair. If you need a longer silence to see both clearly, increase Gap between tones and create a fresh WAV.'],
  interpretation:'This is useful for checking an audio editor or local test fixture. It does not certify what a phone or receiver will decode.'},
];
