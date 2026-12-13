export const timedCaptionGuides=[
 {
  tool:'timed-caption-editor',slug:'revise-an-imported-bilingual-srt-without-video',
  title:'Revise an imported bilingual SRT without video',setupTitle:'Try a bilingual SRT',
  input:'Load the bilingual sample. The first caption has a Telugu line and its English translation. The second reads “Please read the ground floor sign.” from 00:00:02,000 to 00:00:03,800.',
  expected:'The first cue retains both lines and its original timing. The revised second cue reads “Please check the sign downstairs.” and ends at 00:00:03,200.',
  steps:['Change the second caption’s end to 00:00:03,200 and replace its text. Save the cue.','Try removing the first cue, then Undo. The two-line caption should be restored without changing the revised cue.','Download the SRT and re-import it to check both lines and the new end time.'],
  interpretation:'The original file is untouched. SRT export orders and numbers captions by time but does not translate or transcribe them.',
 },
 {
  tool:'timed-caption-editor',slug:'add-a-caption-using-a-local-video-playhead',
  title:'Add a caption using a local video playhead',setupTitle:'Try adding a cue to a video',
  input:'Load the three-second color motion video. Its first caption ends at 00:00:01,100. The second is missing.',
  expected:'The added caption starts at 00:00:01,400, ends at 00:00:02,600 and appears when the preview position is 00:00:02,000. The file has two chronological captions.',
  steps:['Set the preview position to 00:00:01,400. Start a new cue and use the displayed playhead as the start.','Enter an end of 00:00:02,600 and the text “Colors move across the screen.” Save the cue.','Seek to 00:00:02,000 to check the text, then download the SRT. The video is not changed.'],
  interpretation:'Preview uses your browser’s supported codecs. The output is a separate SRT track, not a new or re-encoded video.',
 },
];
