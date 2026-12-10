export const stereoAuditGuides=[
 {
  slug:'find-inverted-stereo-microphone-in-mono',title:'Check whether two microphones cancel in mono',
  sample:{label:'Opposite polarity example',samples:[8192,-8192,-8192,8192,8192,-8192,-8192,8192],correlation:-1,monoChangeDb:null,foldState:'complete-cancellation'},
  intro:'A stereo recording can sound wide in headphones and then almost disappear on a speaker that combines both sides. This happens when one microphone records a signal that is opposite to the other, so averaging the two removes much of the sound. The checker measures that average directly and reports whether the left and right waves move together after their means are removed.',
  steps:[
   'On the tool, choose Opposite polarity example. Both channels have the same level, but their waveforms are exact inverses. The expected correlation is −1 and the fold-down is silent. That combination makes sense because each sample on the left cancels the matching sample on the right.',
   'Export a stereo PCM16 WAV of a short representative passage from your own project. Keep its original channel relationship; do not normalize the channels separately first. In the result, compare the left and right RMS levels, correlation and averaged mono RMS. Negative correlation alone need not imply silence; different levels can leave an audible remainder.',
   'Listen in mono around the affected voice or instrument in your editor. Compare a quieter and a louder section. If a suspected microphone inversion attenuates both sections, check the recording chain or make a reversible polarity test on just that channel. Save a separate copy before testing changes so the source stays untouched.',
   'Audit the adjusted copy and listen again at a comparable output level. The goal is that the actual voice or instrument remains useful in mono, not that the correlation figure becomes as close to +1 as possible.',
  ],
  note:'A whole-clip report can hide short faults, frequency-specific cancellations, or timing differences between microphones. Repeat on smaller sections when you hear a problem. This tool does not diagnose wiring, estimate delay, alter polarity, or repair the audio. A mix with independent musical parts can also have low correlation without a technical problem. Use the mono listening comparison to decide whether anything you want to keep was lost.',
 },
 {
  slug:'compare-one-sided-wav-level-in-mono',title:'Check an off-center recording before delivering a mono version',
  sample:{label:'One active channel example',samples:[8192,0,-8192,0,8192,0,-8192,0],correlation:null,monoChangeDb:-3.010299956639812,foldState:'measured'},
  intro:'A two-channel file can have a strong signal on the left and nothing on the right. Averaging both sides still produces intelligible audio, but it reduces the level. That drop is not destructive interference. Compare the individual RMS readings with the reported fold-down so you can choose whether to average both channels or use the one containing the recording.',
  steps:[
   'On the tool, choose One active channel example. The left is −12.04 dBFS RMS and the right is silent. Averaging the two gives −18.06 dBFS RMS, roughly 6 dB below the active channel and 3.01 dB below the combined-channel RMS reference. The report shows no correlation value because the silent channel has no variation.',
   'Upload a stereo recording with the same suspected issue and inspect both sides. One side can also contain room noise rather than exact silence, so a tiny right-hand reading is not automatically evidence of a bad input. Compare the left and right against the content you expected each microphone to carry.',
   'If the right side contributes only silence, consider extracting the active channel rather than averaging both. If the other side carries useful ambience or narration, retain it or remix the two in an editor instead of applying the example blindly. Compare versions with speech, not only a test tone or a slate at the start.',
   'Download the JSON when you need to show your teammate which channel differs. It contains measurements, not the file, name or source samples. Their listening test should use the same piece of audio and the same playback arrangement.',
  ],
  note:'This report uses the arithmetic mean of left and right, not a guaranteed broadcast or application downmix law. Values in dBFS are digital RMS, not perceptual loudness or true peak. Check the destination’s own monitoring or delivery requirements separately. If you publish several episodes or clips, keep the same comparison method across them so changes in your setup do not get mistaken for changes in the material.',
 },
] as const;
