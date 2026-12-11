export const srtClipCopyGuides=[
 {
  tool:'srt-clip-excerpt',slug:'cut-an-interview-excerpt-with-boundary-captions',
  title:'Keep caption fragments at both ends of a short interview',
  input:'Download the original SRT. Set clip start to 2000 ms and end to 5000 ms, then choose Extract clip.',
  sampleAsset:'/samples/srt-edit/interview-source.srt',sampleLabel:'Download the interview captions',
  expected:'Kept 3 cues. Trimmed 2 at the clip boundaries and omitted 1 outside the clip.\n\n1\n00:00:00,000 --> 00:00:00,700\n<i>Question</i>\n\n2\n00:00:01,000 --> 00:00:02,200\nAnswer\n\n3\n00:00:02,700 --> 00:00:03,000\nNext question',
  interpretation:'The first question was already on screen when the clip began, so it immediately appears at 0.000 seconds. The final cue ends exactly with the 3-second clip, and the opening caption is removed. Load the downloaded SRT on the excerpt, not the full video.'
 },
 {
  tool:'srt-clip-excerpt',slug:'keep-a-quiet-lead-in-for-an-extracted-lesson',
  title:'Keep a quiet lead-in when clipping a tutorial',
  input:'Select the tutorial SRT. Set the original clip range to 10000–14000 ms and run Extract clip.',
  sampleAsset:'/samples/srt-edit/course-source.srt',sampleLabel:'Download the tutorial captions',
  expected:'Kept 2 cues. Trimmed 0 at the clip boundaries and omitted 2 outside the clip.\n\n1\n00:00:00,750 --> 00:00:01,500 X1:20 X2:100 Y1:80 Y2:100\nPut the card here.\n\n2\n00:00:02,000 --> 00:00:02,800\nTurn the page.',
  interpretation:'Cues ending precisely at the clip start or beginning precisely at the clip end do not overlap it. The first included caption keeps the 750 ms quiet lead-in and its position settings, where supported by the player.'
 },
 {
  tool:'srt-replace-cue-text',slug:'correct-reviewer-labels-without-retiming-a-video',
  title:'Apply two reviewed corrections without moving the captions',
  input:'Choose Product SRT as the original and reviewed TXT as the script. The script lists cue 12 before cue 8; leave it in that order and run Replace cue text.',
  sampleAsset:'/samples/srt-edit/product-source.srt',sampleLabel:'Download Product SRT',
  sampleAsset2:'/samples/srt-edit/product-script.txt',sampleLabel2:'Download reviewed TXT',
  expected:'Updated 2 of 2 cues. The original timing, cue order and numbers are unchanged.\n\n8\n00:00:01,200  -->  00:00:02,700 X1:25 X2:100 Y1:60 Y2:80\nOcean tray\n\n12\n00:00:03,000 --> 00:00:04,800\nPress Start.',
  interpretation:'Cue 8 still comes first and still has its on-screen position setting. Use the cue number, not the editor’s sorting order, to pair corrections with existing captions.'
 },
 {
  tool:'srt-replace-cue-text',slug:'fit-an-edited-telugu-script-to-existing-cues',
  title:'Put a two-line Telugu translation into existing caption timings',
  input:'Select Classroom SRT and the Telugu script saved as UTF-8. Keep the blank line between blocks, with both lines of cue 2 inside its block. Run Replace cue text.',
  sampleAsset:'/samples/srt-edit/classroom-source.srt',sampleLabel:'Download Classroom SRT',
  sampleAsset2:'/samples/srt-edit/classroom-script.txt',sampleLabel2:'Download Telugu script',
  expected:'Updated 2 of 2 cues. The original timing, cue order and numbers are unchanged.\n\n1\n00:00:00,250 --> 00:00:02,000\nబోర్డును చూడండి.\n\n2\n00:00:02,200 --> 00:00:04,100\nచదవండి.\nగట్టిగా పలకండి.',
  interpretation:'The Telugu text is preserved, and the second cue keeps two lines. The tool changes words, not reading speed. Preview the clip to check that the new text fits its unchanged display time.'
 }
] as const;
