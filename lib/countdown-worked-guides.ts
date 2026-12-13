export const countdownWorkedGuides=[
 {tool:'countdown-timer',slug:'pause-a-short-desk-task-timer',title:'Pause a short desk-task timer without losing time',
  setupTitle:'Set a practice duration',input:'Set Minutes to 0 and Seconds to 10. Leave sound off for this check.',
  expected:'The display starts at 00:10. Pause after roughly three seconds: around 00:07 stays on screen until you resume.',
  steps:['Select Start timer and wait until the display is near 00:07. Select Pause.','Wait a few seconds. The number should not change. Select Resume to finish the remaining time.'],
  interpretation:'This is a relative timer, not a deadline for a particular date. Reset restores the original ten-second duration.'},
 {tool:'countdown-timer',slug:'add-time-to-a-one-off-countdown',title:'Give a one-off countdown thirty more seconds',
  setupTitle:'Set a short countdown',input:'Set Minutes to 0 and Seconds to 3, then start and pause immediately.',
  expected:'If you pause at 00:03, Add 30 seconds changes the display to 00:33 while it stays paused.',
  steps:['With the timer paused, select Add 30 seconds. Check the number and the Paused status before resuming.','Resume and wait for Time is up. Use the sound option before starting if you also want a chime.'],
  interpretation:'Adding time does not restart the countdown. If the tab is backgrounded or the device sleeps, the browser may delay the sound.'},
];
