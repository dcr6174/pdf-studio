export const browserSupportReportGuides=[
 {tool:'browser-support-report',slug:'share-the-browser-viewport-for-a-layout-bug',title:'Share the browser viewport for a layout bug',
  setupTitle:'Check the same window size where the layout broke',
  input:'Open the tool in the same browser window size. Choose Run browser check. For example, a test phone viewport reported 320 × 900 CSS px with a device pixel ratio of 2.',
  expected:'After unchecking Graphics and Local processing, the text includes only Display and input: page viewport, browser-reported screen, pixel ratio and whether touch input is reported.',
  steps:['Read Page viewport, not Browser-reported screen, if a button is being cut off by the layout. Leave the window at the problem size or use Run again after resizing.','Uncheck Graphics and Local processing. Use Preview text to check what will be shared, then Copy report or Download text.'],
  interpretation:'CSS pixels describe the browser layout. Do not multiply by the pixel ratio and call that the page width. Use your own result, not the test phone’s numbers.'},
 {tool:'browser-support-report',slug:'check-if-a-webgl-context-opens-in-this-tab',title:'Check if a WebGL context opens in this tab',
  setupTitle:'Use the browser that cannot open the graphics tool',
  input:'Choose Run browser check. In a controlled test with WebGL unavailable, Canvas 2D still worked and the WebGL context did not open.',
  expected:'A Graphics-only report distinguishes Canvas 2D from WebGL. The controlled example reads “Worked in this tab” for Canvas 2D and “Unavailable or blocked in this tab” for WebGL.',
  steps:['Review both rows in Graphics. Do not infer that one proves the other works. Leave Graphics checked and uncheck Display and input and Local processing.','Download the text. Share it with the person diagnosing the issue only if you choose. Try Run again in the comparison browser if needed.'],
  interpretation:'The check says whether a tiny context worked in that tab. It does not identify the GPU, determine why the context failed, or guarantee that a large file will render.'},
];
