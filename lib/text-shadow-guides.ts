export const textShadowGuides=[
 {tool:'css-text-shadow-stack',slug:'keep-white-subtitles-legible-on-a-varying-background',title:'Give white subtitles a sharp edge and a softer shadow',
  input:'0 1 0 #000000\n0 3 6 #00000080',expected:'text-shadow: 0px 1px 0px #000000,\n             0px 3px 6px #00000080;',
  steps:['Paste the two layers in order. Pick the declaration from the result and apply it to a caption class.','Compare the caption on several backgrounds before keeping the treatment.'],
  interpretation:'The first layer is drawn above the second. The 80 alpha suffix is roughly 50% opacity for the soft shadow; a shadow does not guarantee sufficient text contrast.'},
 {tool:'css-text-shadow-stack',slug:'make-an-offset-two-color-letterpress-heading',title:'Build a two-color letterpress offset for a bold headline',
  input:'-2 -1 0 #F6C453\n 2 3 0 #503980',expected:'text-shadow: -2px -1px 0px #f6c453,\n             2px 3px 0px #503980;',
  steps:['Paste both offset layers. Copy the two-color declaration to your headline style.','Preview with a wide, bold typeface. Adjust the signed offsets if the rays overlap small counters.'],
  interpretation:'Negative x/y place the yellow shadows to the left and above. Opposite offsets and zero blur show a graphic edge without adding a box-shadow spread.'},
];
