export const audioTempoGuides=[
 {
  slug:'fit-spoken-audio-to-a-time-slot',title:'Fit a spoken clip to a time slot without making the voice higher',
  intro:'A narration can run a few seconds longer than a video segment or slide. Cutting a sentence can change its meaning, while speeding it up by changing sample rate can make the voice sound unnaturally high. Change Audio Tempo makes a new WAV at the same sample rate by changing the timing of the sound itself. Keep the original separate so you can redo the edit if the recording loses clarity.',
  steps:[
   'Export just the section that must fit as a mono or stereo 16-bit PCM WAV, with a sample rate from 16 to 48 kHz. A 75-second mono export at 44.1 kHz fits the 8 MiB file cap. A stereo version at the same rate may not fit, so trim to a smaller segment or, when stereo detail is unnecessary, export a mono copy.',
   'Open the WAV and calculate the target multiplier as original duration divided by target duration. For 75 seconds that must fit in 60, select 1.25×. The tool shows an approximate output duration before rendering. Create WAV and wait for the result rather than judging the untouched source.',
   'Listen to the first sentence, a fast phrase in the middle, and the final consonant. Shorter spacing can make fast speech hard to follow even when its pitch barely changes. If the faster version sounds rushed, edit pauses in the source or shorten the wording instead of pushing the speed to the highest option.',
   'Download the WAV and put it on the actual timeline. Check where the first word and final word land against the visuals. A preview of the audio alone cannot tell you whether a caption or visual cue has drifted out of sync.',
  ],
  note:'The output is a new PCM16 WAV, without the source tags. Tempo changes can affect timing details inside a sentence and may soften sharp sounds. Review the entire clip if timing matters. If it contains important transcript captions, re-time them against the new output.',
 },
 {
  slug:'slow-a-music-clip-without-changing-key',title:'Slow a music clip for practice without changing its key',
  intro:'A short passage can be easier to learn when the notes are farther apart. Ordinary resampling slows the passage and also lowers its pitches, which makes it hard to play along on a correctly tuned instrument. A pitch-preserving tempo change uses a different approach and keeps the passage near its original note frequencies, though the tone and attack of some instruments may change.',
  steps:[
   'Start with a short section you have permission to use. Export a 16-bit PCM WAV with a little room on either side of the difficult notes. A fifteen-second stereo clip at 48 kHz fits the tool’s size cap and is long enough to keep the pickup notes and the end of the phrase.',
   'Choose 0.75× and create a new WAV. A steady 120 beats per minute becomes about 90, and a fifteen-second passage becomes about twenty. The original sample rate is retained. Set a metronome to the slower beat rather than tuning your instrument to match the slowed tempo.',
   'Check a familiar sustained note against your instrument or a tuner. Then listen to the beginning of each beat; dense drums or cymbals can have softer attacks or a slightly different texture. If you lose the rhythmic cue, try 0.85× or use a less dense source track.',
   'Download the slowed WAV separately and give it a clear practice name. Use the original for assessment or sharing when production fidelity matters. The control changes the timing of the full clip; it does not select a loop point, quantize a drummer, separate instruments or transpose the song.',
  ],
  note:'A live performance can change speed throughout the clip. Multiplying its nominal BPM does not make the beat perfectly regular. Compare with the slowed recording itself rather than relying on the metronome number alone. Try practising the first few bars at normal speed again afterward; the slower copy is a practice aid, not a replacement for the dynamics and phrasing of the original performance.',
 },
] as const;
