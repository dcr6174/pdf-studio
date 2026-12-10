export const quietAuditGuides=[
 {
  slug:'locate-an-interior-wav-pause-in-a-narration-take',
  title:'Find a long pause inside a narration take',
  intro:'Find a quiet stretch to audition in the middle of a voice recording without confusing the opening and closing padding for pauses.',
  sample:{label:'Narration pause example',rate:8000,channels:1,thresholdDbfs:-45,minimumMs:500,runs:[[2400,0],[5600,4096],[6400,0],[3200,4096],[2400,0]],expected:[[8000,14400]]},
  steps:[
   'Choose Narration pause example. The tool uses −45 dBFS and a 500 ms minimum. The example has about 0.3 seconds of padding at each end, but those spans touch the edge and are not considered internal.',
   'Find the single report row: from 1.000 s to 1.800 s. The duration is 0.800 s, which clears the 0.500 s minimum. Set the minimum to 900 ms and scan again to leave shorter pauses off your review list.',
   'Open a copy of your own PCM16 take. Download the report before editing and use startFrame ÷ sampleRate to navigate to precise points. Listen around each range before deciding whether a pause belongs in the narration.',
  ],
  note:'This tool looks for consecutive low sample values, not spoken words. A breath or background click can split a range, and a dramatic pause may be intentional. The report does not change the recording or copy its name or samples.',
 },
 {
  slug:'review-stereo-room-tone-without-missing-one-active-channel',
  title:'Find a quiet stereo passage without missing an active channel',
  intro:'Check two channels together before treating a quiet spot as a shared pause. An active right channel breaks the range even if the left is silent.',
  sample:{label:'Stereo room-tone example',rate:8000,channels:2,thresholdDbfs:-40,minimumMs:200,runs:[[1600,3500,3500],[2400,0,4096],[2400,200,-200],[1600,4000,0]],expected:[[4000,6400]]},
  steps:[
   'Choose Stereo room-tone example. The tool uses −40 dBFS and 200 ms. The left channel alone is silent from 0.200 s to 0.500 s, but the right stays above the threshold, so this part does not appear.',
   'Look for the shared quiet range from 0.500 s to 0.800 s. The low room tone on both sides qualifies. Try −50 dBFS and scan again: the quieter threshold rejects even this room tone, leaving no range.',
   'Use the report at a fixed threshold when comparing takes. Review both channels on headphones before making changes; list a range as a candidate rather than deleting it automatically.',
  ],
  note:'The test uses the larger absolute sample at every stereo frame. A lower threshold means quieter samples only. This is not an RMS or loudness meter and cannot tell desirable room tone from unwanted gaps.',
 },
] as const;
