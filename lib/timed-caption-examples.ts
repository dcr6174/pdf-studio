export const timedCaptionSampleVideo='/samples/pdf-studio-trim-demo-v1.webm';
export const timedCaptionExamples={
  'subtitle-proof': {
    label:'Try a bilingual SRT',
    source:'1\r\n00:00:00,300 --> 00:00:01,400\r\nస్వాగతం\r\nWelcome\r\n\r\n2\r\n00:00:02,000 --> 00:00:03,800\r\nPlease read the ground floor sign.\r\n',
  },
  'video-cue': {
    label:'Try adding a cue to a video',
    source:'1\r\n00:00:00,300 --> 00:00:01,100\r\nColor motion begins.\r\n',
    video:timedCaptionSampleVideo,
  },
} as const;
