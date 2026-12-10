// Two synthetic SRT sources with hand-checked timing and Unicode cluster counts.
export const srtReadingLoadGuides=[
 {
  tool:'srt-reading-load',slug:'spot-fast-srt-cues-after-a-rough-cut',
  title:'Find the caption that became too fast after a rough cut',
  input:'Download the rough-cut SRT, choose it in the tool, and leave the limit at 18 text clusters per second.',
  sampleAsset:'/samples/srt-reading-load/rough-cut.srt',sampleLabel:'Download the rough-cut SRT',
  expected:'1 of 2 cues over 18 text clusters/s. Highest: 20 clusters/s.\nReview cue positions in file order: 1.\nThis is a review aid, not an accessibility pass or a subtitle edit.',
  interpretation:'The first cue has 10 text clusters in 0.5 seconds (20 per second); the second has 5 in 1 second. The report points to the first cue in file order. Find it at 00:00:01,000, review it against the cut, and consider shortening the wording or extending it where the edit permits.',
 },
 {
  tool:'srt-reading-load',slug:'check-styled-srt-and-emoji-without-counting-markup',
  title:'Review styled captions without counting tags as reading text',
  input:'Download the styled-dialogue SRT, select it, and change the review limit to 14 text clusters per second.',
  sampleAsset:'/samples/srt-reading-load/styled-dialogue.srt',sampleLabel:'Download the styled-dialogue SRT',
  expected:'0 of 2 cues over 14 text clusters/s. Highest: 14 clusters/s.\nThis is a review aid, not an accessibility pass or a subtitle edit.',
  interpretation:'Cue number 8 is first in file order. Its wrapped text has 7 clusters, including spaces, in half a second: exactly 14 per second, which is not over the chosen limit. The joined emoji counts once, formatting tags count zero, and the encoded ampersand counts as one. The second cue measures 3 clusters/s. Use the JSON to compare each row, then check how both cues actually render.',
 },
];
