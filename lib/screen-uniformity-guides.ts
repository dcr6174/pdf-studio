export const screenUniformityGuides=[
 {tool:'screen-uniformity-check',slug:'compare-a-fixed-screen-spot-on-red-green-and-blue',title:'Compare a fixed screen spot on red, green and blue',
  setupTitle:'Keep the screen and browser on the same display',
  input:'You notice a bright point near the upper-left corner during video playback. Start a color check at your usual brightness.',
  expected:'The test begins on red. Green and Blue change the same surface without moving it. A manual note might read “upper-left point visible on red and green, hard to see on blue.”',
  steps:['Choose Start color check. If your browser allows it, choose Use fullscreen. Hide controls to look at red, then show controls to switch to Green and Blue one at a time.','Look at the same physical spot on all three colors. Select Done, and write which backgrounds made it easier to see. Download notes only if you want a record.'],
  interpretation:'Record what you see. This cannot tell whether a spot is on the surface, in the panel, or caused by another part of the setup. A screen capture does not record a physical spot on the display.'},
 {tool:'screen-uniformity-check',slug:'compare-screen-corners-and-center-on-two-grays',title:'Compare screen corners and center on two grays',
  setupTitle:'Use a viewing distance and angle you can keep steady',
  input:'A corner appears darker than the center when reading. Keep brightness and lighting unchanged and start a gray check.',
  expected:'Mid gray (#808080) and Dark gray (#202020) each cover the same area. The downloadable sample notes indicate a darker left corner on mid gray, less visible on dark gray.',
  steps:['Choose Start gray check and compare corner to center without changing the viewing angle. Choose Dark gray and repeat. The same control also works without fullscreen.','Choose Done. To try the notes export before writing your own, select Load example and Download notes. Clear the sample, then enter your observations.'],
  interpretation:'The difference you see may depend on the setting, viewing angle or room lighting. The tool shows static digital colors; it does not measure screen brightness or decide whether a panel passes inspection.'},
];
