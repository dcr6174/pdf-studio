export const webcamWorkedGuides=[
 {tool:'webcam-test',slug:'verify-a-webcam-picture-before-a-call',title:'Verify a webcam picture before a call',
  setupTitle:'Set up the browser',input:'Open the test with no other camera app running. Leave the options on their defaults and use Start camera.',
  expected:'On a browser test camera the preview starts at 640 × 480 px, the feed reads 4:3 and 0.31 MP, and Stop camera returns it to Camera is off. Your real camera can report other numbers.',
  steps:['Allow camera access in the browser, then look for a moving picture rather than just a camera icon. Check lighting and what is visible behind you.','Read Camera feed and compare its resolution with what the video-call app expects. Stop the camera before opening the call app so it can use the device.'],
  interpretation:'This checks the local video feed, not your internet connection or what another app will send. No microphone access is requested.'},
 {tool:'webcam-test',slug:'recover-from-a-blocked-camera-preview',title:'Recover from a blocked camera preview',
  setupTitle:'Check camera permissions',input:'Open the test in a browser where the site’s camera access is blocked, then choose Start camera.',
  expected:'The page explains that access was blocked. No video appears and no resolution is shown. Once access is allowed and you start again, a working camera can show a picture.',
  steps:['If the error appears, find Camera in the browser’s site permissions. Allow access only if you want to try the live preview.','Return to the test and choose Start camera again. Once it is working, switch to another tab or leave the page; the preview stops rather than resuming by itself.'],
  interpretation:'A permission error does not mean the camera is broken. A disconnected or busy camera can produce a different message.'},
];
