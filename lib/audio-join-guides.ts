export const audioJoinGuides = [
  {
    slug: 'join-interview-audio-clips',
    title: 'Assemble a two-part interview without re-recording',
    intro: 'Join recordings in the right order and leave a deliberate pause between sections.',
    steps: [
      'Keep copies of your original recordings. Rename them in speaking order if the names on your phone are just dates.',
      'Add both recordings to Join audio clips. Use Up and Down to set the order; the export follows the list from top to bottom.',
      'Choose Add silence and enter 0.5 seconds if the second section should start after a short pause. Choose No gap if the recordings already have room tone at the boundary.',
      'Join audio, then play through the boundary and listen for a clipped word or a pause that sounds longer than you intended. Save the WAV when it sounds right.'
    ],
    note: 'For 30- and 45-second interviews plus a half-second pause, expect about 75.5 seconds. If the voice is much quieter in one clip, adjust its gain first; joining does not normalize loudness.'
  },
  {
    slug: 'crossfade-two-audio-clips',
    title: 'Blend two audio clips with a short crossfade',
    intro: 'Overlap ambience or music cues rather than leaving a hard cut, while checking where speech starts.',
    steps: [
      'Choose two clips and put the outgoing sound first. If a clip starts with an important consonant, keep it out of the overlap or use No gap instead.',
      'Select Crossfade and start with 0.25 seconds. The end of the first clip becomes quieter while the start of the second becomes louder.',
      'Join and listen around the transition using headphones. Lower the duration if two sounds compete; raise it gently for continuous room tone or similar ambience.',
      'Download the stereo WAV and reopen it in the app where you plan to use it. Keep the original clips in case you need to revise the edit.'
    ],
    note: 'Two 10-second clips with a 0.25-second crossfade run for about 19.75 seconds. Short clips use an overlap no longer than half the shorter clip. The tool does not time-align beats or match volume automatically.'
  },
] as const;
