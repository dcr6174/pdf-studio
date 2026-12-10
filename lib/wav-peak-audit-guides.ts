export const peakAuditGuides=[
 {
  slug:'locate-overloaded-wav-microphone',sample:{name:'Mono rail example',rate:8000,channels:1,samples:[0,0,32767,32767,0,-32768,0,0],rail:[3],first:[.00025],longest:[2]},title:'Find where an overloaded WAV microphone first hits full scale',
  intro:'A voice recording can sound rough even when the playback volume is low. Lowering playback volume cannot recover a word that was overloaded during recording. The WAV Peak & Clipping Audit checks whether individual samples in the saved recording reach the highest or lowest PCM16 code. Treat those positions as places to listen, rather than a diagnosis based on one number.',
  steps:[
   'On the tool page, choose Mono rail example. The three rail samples form two runs, with a longest run of two samples. The first rail hit is 0.000250 seconds after the file starts.',
   'Export the unprocessed take as a mono 16-bit PCM WAV below 16 MiB and open it in the audit. Keep the untouched recording in a separate file. Exporting an already normalized copy can hide the rail hits you are trying to find.',
   'Check Rail samples, Longest same-rail run and First rail hit together. If your 48 kHz take first hits the rail at 1.250000 seconds and the longest run is 48 samples, that run lasted one millisecond. The longest run need not be at the first reported time.',
   'Open the original in an audio editor and listen a little before and after the first rail hit. Compare with a quieter phrase. One isolated maximum sample can be incidental; a run of several repeated rail samples and a harsh sound are stronger reasons to check the recording chain and consider recording that line again.',
   'If you can repeat the take, reduce the input gain and keep the same microphone distance and delivery. Audit the new file to confirm the rail counts are lower, then compare both versions at similar listening levels before choosing an edit.',
  ],
  note:'No hits are not proof that a recording was never clipped. An analog stage can overload before conversion, and editing or turning down an already clipped file can move every sample away from both digital rails. The audit does not repair samples, measure true peak, or grade recording quality. Save a separate copy of the report with your recording notes so you can revisit the same point later without relying on memory.',
 },
 {
  slug:'compare-left-right-wav-peak-headroom',sample:{name:'Stereo channel example',rate:8000,channels:2,samples:[0,0,32767,-16384,32767,-16384,0,0],rail:[2,0],first:[.000125,null],longest:[2,0]},title:'Compare sample headroom on the left and right of a stereo WAV',
  intro:'Two audio channels can peak at different levels even when each channel sounds clear. A single combined reading can hide a hot microphone on one side and a lower level on the other. The WAV Peak & Clipping Audit reports each channel separately, so you can address the source of the imbalance instead of turning down both channels without checking.',
  steps:[
   'Choose Stereo channel example on the tool page. The left channel has two rail samples in one run, and the right has none. The right channel peaks at about −6.02 dBFS.',
   'Export a two-channel 16-bit PCM WAV with the original channel assignments and no normalization. Choose a representative section under the 16 MiB cap. Confirm that the editor labels its first channel Left and second channel Right before comparing the readings.',
   'Compare the two sample peaks and the two RMS levels. For example, if the left peak is −1 dBFS and the right peak is −6 dBFS, the sample-peak headroom differs by about 5 dB. RMS summarizes level across the whole selected clip, so silence or a quiet lead-in may make it lower without changing the highest peak.',
   'Check each channel’s rail sample and rail run counts. If the left channel hit the rail and the right did not, note the first elapsed time on the left. Audition both channels separately to see whether that time contains a loud breath, a handling noise, or a useful part of the performance.',
   'Save the report before making edits. The JSON contains per-channel measurements and no source filename or audio. Run the same length of material afterward to compare the peak, RMS and rail counts under similar conditions rather than comparing unrelated sections.',
  ],
  note:'A sample peak is based on the stored samples, not the reconstructed waveform between them. RMS here has no perceptual weighting. For a delivery brief that requires true peak or LUFS, use a meter designed to measure those quantities. When comparing two versions, leave a note with the playback level and the parts you listened to, so another person can repeat your review.',
 },
] as const;
