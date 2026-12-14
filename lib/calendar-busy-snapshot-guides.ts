export const calendarBusySnapshotGuides=[
 {tool:'calendar-busy-time-snapshot',slug:'share-workday-busy-times-without-meeting-titles',title:'Share workday busy times without meeting titles',
  setupTitle:'Open the sample workday',
  input:'Under Try a sample, choose Share a workday. The 14 December 2026 calendar has two overlapping morning meetings, a later appointment, a free entry and a cancelled event.',
  expected:'The text has 09:00–10:30 and 15:00–15:30 UTC. It does not include the meeting names, room, email address, alert text or event identifiers.',
  steps:['Choose Share a workday and review the two blocks. The morning meetings are combined, and the entry marked free and the cancelled event don’t block time.','Choose Download text or Copy times. Check the copied or downloaded snapshot before sharing. It lists the selected date range and busy times only.'],
  interpretation:'The export only reflects this calendar file. It does not tell the recipient whether you are available outside those blocks.'},
 {tool:'calendar-busy-time-snapshot',slug:'clip-an-overnight-calendar-booking-to-one-day',title:'Clip an overnight calendar booking to one day',
  setupTitle:'Open the overnight booking sample',
  input:'Choose Clip an overnight booking. The first reservation is from 23:30 UTC on 14 December to 00:30 UTC on 15 December. Another busy event continues straight through to 00:45 UTC.',
  expected:'With both dates set to 15 December, the result shows one block, 00:00–00:45 UTC on the 15th. It reveals neither the previous evening’s time nor the later out-of-range event.',
  steps:['Confirm both dates are 15 December 2026. Select Make busy-time snapshot to recompute, and check that the first instant is midnight UTC.','Change the From date to 14 December and make the snapshot again to see the earlier start. Restore the 15th before downloading if you only want to share that date.'],
  interpretation:'Events are clipped to the UTC date range you choose, and touching blocks merge. This tool does not expand recurring or named-time-zone entries.'},
];
