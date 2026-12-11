export const polygonClipGuides=[
 {tool:'css-polygon-clip-builder',slug:'make-a-chamfered-corner-for-a-product-image',title:'Trim a product image with one percentage-based chamfer',
  input:'0 0\n85 0\n100 15\n100 100\n0 100',expected:'clip-path: polygon(0% 0%, 85% 0%, 100% 15%, 100% 100%, 0% 100%);',
  steps:['Enter the five perimeter points in order; keep the origin at the element’s top left.','Copy the CSS declaration to your product image class and test at both narrow and wide widths.'],
  interpretation:'The final edge is added automatically. The cut takes 15% of each axis, so it is not necessarily a 45-degree line on a nonsquare image.'},
 {tool:'css-polygon-clip-builder',slug:'create-an-inward-chevron-notch-with-local-css',title:'Make an inward notch on a section label',
  input:'0 0\n100 0\n65 50\n100 100\n0 100',expected:'clip-path: polygon(0% 0%, 100% 0%, 65% 50%, 100% 100%, 0% 100%);',
  steps:['Build the declaration from the five points. The middle point pulls the right edge inward.','Apply it to a decorative wrapper and check that the notch does not cover important text.'],
  interpretation:'The notch is concave but does not cross another edge. CSS clips visual rendering; it does not change the element’s layout dimensions.'},
];
