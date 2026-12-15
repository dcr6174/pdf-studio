const json=(value:unknown)=>JSON.stringify(value,null,2);
const inspectorScope='Shows header labels, positions and counts; no data row values are printed. Rule-based audits that need a named column (date order, integer width, sequence gaps, field rules, key conflicts, header contract, range overlap) stay on their own pages.';
const textColumn=(column:number,header:string,{blank=0,text,distinctValues,longestCell}:{blank?:number;text:number;distinctValues:number;longestCell:number})=>({
 column,header,blank,boolean:0,integer:0,decimal:0,text,distinctValues,longestCell,paddedCells:0,formulaLikeCells:0,
});
export const exchangeDataGuides=[
 {tool:'csv-inspector',slug:'locate-short-and-long-records-before-reimporting-an-export',title:'Locate short and long records before reimporting an export',
  input:'asset,status,note\nA,ready,ok\nB,held\nC,ready,ok,extra',
  expected:json({
   structure:{status:'invalid',headerFields:3,dataRecords:3,blankHeaderColumns:[],duplicateHeaderColumns:[],widthMismatches:2,ragged:[{record:3,fields:2},{record:4,fields:4}],omitted:0},
   normalizedHeaderCollisions:[],
   columns:[
    textColumn(1,'asset',{text:3,distinctValues:3,longestCell:1}),
    textColumn(2,'status',{text:3,distinctValues:2,longestCell:5}),
    textColumn(3,'note',{blank:1,text:2,distinctValues:1,longestCell:2}),
   ],formulaReview:{records:4,flagged:0,findings:[],omitted:0},normalizedHeaderReview:{columns:3,blankColumns:[],collisionColumns:[]},paddedCellReview:{rowsScanned:3,totalIssues:0,issues:[],omitted:0},scope:inspectorScope,
  }),
  steps:['Open the raw export in CSV Inspector. In Structure, the header defines a width of three fields.','Inspect records 3 and 4 in the original: one is short and the other has an extra field. Repair a copy and run the audit again before importing.'],
  interpretation:'Record numbers include the header. They are not physical line numbers when a quoted field contains a line break. The report shows header labels but no values from data rows.'},
 {tool:'csv-inspector',slug:'find-repeated-and-blank-headers-in-a-quoted-handover',title:'Find repeated and blank headers in a quoted handover',
  input:'status," ",status\nready,"note,\ncontinued",closed\nheld,"check ""blue"" bin",review',
  expected:json({
   structure:{status:'invalid',headerFields:3,dataRecords:2,blankHeaderColumns:[2],duplicateHeaderColumns:[[1,3]],widthMismatches:0,ragged:[],omitted:0},
   normalizedHeaderCollisions:[{normalized:'status',columns:[1,3]}],
   columns:[
    textColumn(1,'status',{text:2,distinctValues:2,longestCell:5}),
    textColumn(2,' ',{text:2,distinctValues:2,longestCell:16}),
    textColumn(3,'status',{text:2,distinctValues:2,longestCell:6}),
   ],formulaReview:{records:3,flagged:0,findings:[],omitted:0},normalizedHeaderReview:{columns:3,blankColumns:[2],collisionColumns:[[1,3]]},paddedCellReview:{rowsScanned:2,totalIssues:0,issues:[],omitted:0},scope:inspectorScope,
  }),
  steps:['Paste the handover CSV and audit it. Use the 1-based column locations to find the blank heading and the two repeated headings.','Rename those headers at the source and keep the comma and line break in the quoted note. Check the revised CSV again.'],
  interpretation:'The multiline note is one field in one record. The escaping is well-formed, but the header still prevents a reliable named-column import.'},
 {tool:'json-merge-patch',slug:'remove-an-outdated-setting-without-losing-related-options',title:'Remove an outdated setting without losing related options',
  input:'{"target":{"ui":{"theme":"dark","density":"wide"},"enabled":true},"patch":{"ui":{"density":null,"accent":"blue"}}}',
  expected:json({ui:{theme:'dark',accent:'blue'},enabled:true}),
  steps:['Put the existing configuration in target and the proposed change in patch. Preview the merge patch.','Check that density disappears while theme and enabled remain. Download a separate JSON preview; the input file is not modified.'],
  interpretation:'Within a patch object, a null member removes that key. Unmentioned keys are retained. A patch object does not overwrite its sibling settings.'},
 {tool:'json-merge-patch',slug:'replace-a-stale-route-array-and-keep-an-exact-build-id',title:'Replace a stale route array and keep an exact build ID',
  input:'{"target":{"routes":["test","old"],"build":9007199254740993},"patch":{"routes":["preview"]}}',
  expected:'{\n  "routes": [\n    "preview"\n  ],\n  "build": 9007199254740993\n}',
  steps:['Preview the patch to replace routes with a one-item array. Check that test and old are both gone rather than merging items by position.','Verify the last digits of the original build number before downloading. If another program reads the file, check whether that program supports large exact integers.'],
  interpretation:'Arrays are replaced as a unit under RFC 7396. The browser utility preserves the unmodified number token exactly; not every consumer does.'},
 {tool:'sqlite-in-clause-maker',slug:'prepare-a-sqlite-filter-for-stock-codes-with-leading-zeros',title:'Prepare a local SQLite filter for stock codes with leading zeros',
  input:"Text\n0012\nO'Reilly\nblue,large",
  expected:"IN ('0012', 'O''Reilly', 'blue,large')",
  steps:['Choose Text by typing it on the first line, then paste one stock code per line. Make the IN clause.','In a disposable local SQLite copy, put the fragment after your stock-code column. Verify that 0012 is text and the comma inside the third value stays literal. Use bound parameters for app input.'],
  interpretation:'The apostrophe becomes two consecutive apostrophes inside a literal. No connection or query is made by the tool.'},
 {tool:'sqlite-in-clause-maker',slug:'inspect-a-sqlite-64-bit-test-id-filter',title:'Inspect a filter for SQLite 64-bit test IDs',
  input:'Integer\n-9223372036854775808\n9007199254740993\n0',
  expected:'IN (-9223372036854775808, 9007199254740993, 0)',
  steps:['Use Integer mode and paste the three signed identifiers. Generate the filter.','Check the exact digits, including the last 3 in the second ID, before pasting the fragment into a local database diagnostic. Try an out-of-range value to confirm it is refused.'],
  interpretation:'Integer mode preserves signed 64-bit SQLite values without converting through JavaScript floating point. It rejects decimals, leading-zero IDs and values outside the signed range.'},
];
