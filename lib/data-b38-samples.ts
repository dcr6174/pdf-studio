const samples={
 "csv-expand-integer-ranges": [
  [
   "rack-ids.csv",
   "section,start,end\nBlue,3,5\nTeal,9,9\n"
  ]
 ],
 "html-table-grid-to-csv": [
  [
   "class-grid.html",
   "<table><caption>Fictional classes</caption><thead><tr><th colspan=\"2\">Group &amp; room</th><th>Seats</th></tr></thead><tbody><tr><td rowspan=\"2\">Art</td><td>A1</td><td>12</td></tr><tr><td>A2</td><td>15</td></tr></tbody></table>\n"
  ]
 ],
 "json-patch-generator-local": [
  [
   "station-old.json",
   "{\"a/b\":{\"~mode\":\"draft\",\"retired\":true},\"reading\":7}\n"
  ],
  [
   "station-new.json",
   "{\"a/b\":{\"~mode\":\"live\",\"threshold\":9007199254740993},\"reading\":7}\n"
  ]
 ]
} as const;
export const dataB38Sample=(slug:keyof typeof samples)=>samples[slug].map(([name,value])=>new File([value],name,{type:name.endsWith(".json")?"application/json":name.endsWith(".html")?"text/html":"text/csv"}));
