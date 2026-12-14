export const recordingNotebookGuides=[
 {tool:'recording-timestamp-notebook',slug:'bookmark-two-moments-in-a-local-lecture-video',title:'Bookmark two moments in a local lecture video',
  setupTitle:'Open a short video you can play locally',
  input:'Use a video at least nine seconds long. For practice, make a short clip of a chart and then a worked example. Use 0:02 and 0:07.125 as the two sample times.',
  expected:'Two notes appear in time order even if you enter the later one first. Selecting 0:02.000 jumps the player to two seconds.',
  steps:['Choose a recording. Play until you find a point to revisit and pause. Use current playback time to fill the time field, or type 0:07.125. Write “Review the worked example” and save.','Add “Check the scale on the chart” at 0:02. Select that timestamp to revisit it. Search for chart to narrow the notebook, then clear search to see both notes.'],
  interpretation:'A note is a bookmark for the open file. The original video is not edited, moved or included in the notebook.'},
 {tool:'recording-timestamp-notebook',slug:'turn-a-local-audio-review-into-action-notes',title:'Turn a local audio review into action notes',
  setupTitle:'Try with the nine-second practice audio',
  input:'Select Try a sample. The audio changes tone near 0:03 and 0:06. Use those two points as stand-ins for an interview question and a follow-up.',
  expected:'The text file lists 0:03.000 Recheck the question, then 0:06.000 Draft the follow-up, followed by any second line you added to that note.',
  steps:['Add “Recheck the question” at 0:03 and “Draft the follow-up” at 0:06. Click Edit on the second note if you want to add an action on a new line.','Choose Download notes. Open the text file and check the timestamps and wording before clearing the recording. No audio is included.'],
  interpretation:'The text file captures your notes, not a transcript. Keep it with the original audio if you want to revisit the same moments later.'},
];
