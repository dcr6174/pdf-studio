// Independent fixtures with exact, deliberately hand-written expected results.
const json=(value:unknown)=>JSON.stringify(value,null,2);
export const localDataGuides=[
 {
  tool:'json-file-check',slug:'find-a-setting-overridden-in-json',
  title:'Find the setting overridden in a hand-edited JSON config',
  input:'{\n  "mode": "draft",\n  "mode": "final"\n}',
  expected:json({duplicateOccurrences:1,findings:[{objectPath:'',key:'mode',line:3,column:3}],omittedFindings:0}),
  steps:['Save the whole config, including braces, as a JSON file. Open it in JSON file check and read Repeated keys inside an object.','Go to line 3, column 3 in the original. The empty object path means the repeated “mode” key is in the top-level object.'],
  interpretation:'Check which mode the config is meant to use, then remove the other entry in the original. A syntax check alone would not flag this repetition; some importers keep only the last value.'
 },
 {
  tool:'json-file-check',slug:'check-escaped-keys-in-json-array',
  title:'Locate a repeated escaped key inside a JSON export array',
  input:'{"items":[{"id":1},{"id":2,"\\u0069d":3}],"id":4}',
  expected:json({duplicateOccurrences:1,findings:[{objectPath:'/items/1',key:'id',line:1,column:28}],omittedFindings:0}),
  steps:['Save the example as JSON without replacing its backslash sequences. Open it and read Repeated keys inside an object.','Open the second item in the items array (indexes start at zero) and compare its two id fields. Do not delete the separate top-level id.'],
  interpretation:'The escaped spelling decodes to the same key as id. Keys with the same name in separate objects are not repeats. The report shows key names and locations, not their values.'
 },
 {
  tool:'json-file-check',slug:'find-a-broken-line-in-an-event-export',
  title:'Find the bad row in a local JSON Lines event export',
  input:'{"event":"open"}\n{"event":}\n{"event":"close"}\n',
  expected:json({physicalLines:3,validRecords:2,invalidLines:1,types:{object:2,array:0,string:0,number:0,boolean:0,null:0},problems:[{line:2,issue:'Not a complete JSON value'}],omittedProblems:0}),
  steps:['Open the UTF-8 JSON Lines file in JSON file check and read One JSON record per line. Do not wrap the lines in an array.','Run the validator and return to physical line 2 in the source. Restore the missing value or remove the incomplete record if it is not needed.'],
  interpretation:'Both intact rows are counted as JSON objects. The report locates the bad row without repeating private event data. It does not tell you whether the events are semantically correct.'
 },
 {
  tool:'json-file-check',slug:'check-types-and-empty-rows-in-a-jsonl-feed',
  title:'Check whether a JSONL feed contains scalars and blank rows',
  input:'[1,2]\n\n"ready"\nnull\n',
  expected:json({physicalLines:4,validRecords:3,invalidLines:1,types:{object:0,array:1,string:1,number:0,boolean:0,null:1},problems:[{line:2,issue:'Blank line'}],omittedProblems:0}),
  steps:['Keep the empty second line and the final newline when saving the fixture. Open the file and read One JSON record per line.','If your importer expects only objects, resolve the unexpected array, string and null separately; those values are not JSON Lines syntax errors.'],
  interpretation:'The blank physical line is invalid, but the final line terminator does not create another row. A syntactically valid record can still fail the requirements of a particular importer.'
 },
 {
  tool:'webvtt-chapter-maker',slug:'make-seekable-chapters-for-a-practice-video',
  title:'Build a two-chapter track for a local training video',
  input:'00:03:00\n00:00:00 | Intro\n00:01:12 | Practice',
  expected:'WEBVTT\n\n00:00:00.000 --> 00:01:12.000\nIntro\n\n00:01:12.000 --> 00:03:00.000\nPractice\n',
  steps:['Use the full running time as the first line. On each remaining line type the chapter start, a pipe, then a short title.','Download the VTT and attach it as a chapter track in a player that supports chapters. Seek to Practice and confirm it begins at 1:12.'],
  interpretation:'Each chapter ends at the next start so the ranges do not overlap. This creates a file for navigation, not dialogue captions or a modified video.'
 },
 {
  tool:'webvtt-chapter-maker',slug:'keep-fractional-chapter-points-and-literal-title-text',
  title:'Keep a frame-timed cut and literal punctuation in a chapter track',
  input:'00:00:12.500\n00:00:00 | Setup & tools\n00:00:07.625 | Result <draft>',
  expected:'WEBVTT\n\n00:00:00.000 --> 00:00:07.625\nSetup &amp; tools\n\n00:00:07.625 --> 00:00:12.500\nResult &lt;draft&gt;\n',
  steps:['Enter the exact millisecond cut from the edit timeline. Keep the ampersand and angle brackets as ordinary title text.','Download the track and inspect both boundary times. In a chapter-aware player, verify that the characters display as text and do not create markup.'],
  interpretation:'The 7.625-second cut is retained to the millisecond. Escaped punctuation is normal in the file; a WebVTT-aware player decodes it for display.'
 },
 {
  tool:'json-structural-diff',slug:'find-one-config-change-with-reordered-json-keys',
  title:'Find a config change even when the JSON keys were reordered',
  input:'{"id":1,"mode":"draft"}\n---\n{"mode":"final","id":1}',
  expected:json({changes:1,details:[{path:'/mode',kind:'value changed',from:'string',to:'string'}],omittedChanges:0}),
  steps:['Place the approved config above the divider and the new config below it. Put --- on a line by itself.','Run the comparison and open /mode in both copies. Do not treat the position of id as a change.'],
  interpretation:'The report identifies the changed path and type without including either string. Check the private originals to determine whether the new value is intended.'
 },
 {
  tool:'json-structural-diff',slug:'spot-a-large-id-spelling-and-schema-change',
  title:'Catch a large ID change and a replaced nested object',
  input:'{"id":9007199254740992,"details":{"size":"S"}}\n---\n{"id":9007199254740993,"details":[]}',
  expected:json({changes:2,details:[{path:'/details',kind:'type changed',from:'object',to:'array'},{path:'/id',kind:'number spelling changed',from:'number',to:'number'}],omittedChanges:0}),
  steps:['Compare the original export text, not a JSON copy that another app already parsed.','Look at /details first because the importer may expect an object. Check the original digits at /id separately.'],
  interpretation:'The two ID spellings are compared without JavaScript number rounding. A change such as 1 to 1.0 is also reported; array positions are compared in order.'
 },
 {
  tool:'json-to-typescript',slug:'infer-a-small-json-response-type',
  title:'Create a TypeScript type for a small API response',
  input:'{"name":"Asha","tags":["design"],"manager":null}',
  expected:'export type Sample = {\n  "manager": null;\n  "name": string;\n  "tags": Array<string>;\n};\n',
  steps:['Paste one response that represents what your UI receives. Choose Run tool and download the TS file.','Compare it with the API documentation before using it. If manager may also be a record, widen that field using its documented shape.'],
  interpretation:'Values such as Asha and design become string rather than appearing in the type. The generated type reflects this observed sample, not every possible response.'
 },
 {
  tool:'json-to-typescript',slug:'describe-two-observed-shapes-in-one-array',
  title:'Generate a type for a feed with two observed item shapes',
  input:'[{"label":"queued","retry-count":0},{"label":"sent","sent":true}]',
  expected:'export type Sample = Array<{\n  "label": string;\n  "retry-count": number;\n} | {\n  "label": string;\n  "sent": boolean;\n}>;\n',
  steps:['Paste both example items inside one array. Run the tool and keep the quoted retry-count name as generated.','Check that both shapes appear, then adjust the generated alias to match any documented values or additional cases.'],
  interpretation:'One item records a retry count and the other records a sent flag. The output keeps these two observations as a union, not as one object that requires both keys.'
 },
 {
  tool:'billable-session-summary',slug:'reconcile-two-projects-before-billing',
  title:'Turn a one-day session log into two project totals',
  input:'2026-12-10 | 09:00 | 09:30 | Design | 1200\n2026-12-10 | 10:15 | 11:00 | Support | 600',
  expected:json({sessions:2,totalMinutes:75,amount:'1050.00',projects:[{project:'Design',minutes:30,amount:'600.00'},{project:'Support',minutes:45,amount:'450.00'}]}),
  steps:['Copy the clock-in and clock-out times from your log. Use the same currency for every hourly rate.','Check the 45 minutes of Support at 600 per hour separately. Use the reviewed amounts as supporting notes for your invoice, not as the invoice itself.'],
  interpretation:'The 45-minute gap between sessions is not billable. There are 75 billed minutes and a total of 1,050.00 in the entered currency, before any separate taxes.'
 },
 {
  tool:'billable-session-summary',slug:'combine-a-midnight-session-without-rounding-each-row',
  title:'Split a midnight session without rounding each minute separately',
  input:'2026-12-10 | 23:59 | 24:00 | Monitor | 10.00\n2026-12-11 | 00:00 | 00:01 | Monitor | 10.00',
  expected:json({sessions:2,totalMinutes:2,amount:'0.33',projects:[{project:'Monitor',minutes:2,amount:'0.33'}]}),
  steps:['Enter the last minute of the first day ending at 24:00, then start the next row at 00:00 on the following date. Use the same project name.','Check the two-minute total. The result is 0.33, not 0.34; each project is rounded to two decimals after combining its sessions.'],
  interpretation:'The tool does not apply time zones, daylight-saving rules, statutory pay rules, taxes or currency conversion. Confirm that your records use consistent local times.'
 },
 {
  tool:'link-tracking-cleaner',slug:'share-an-event-link-without-newsletter-tracking',
  title:'Keep an event link’s search and section but remove newsletter tracking',
  input:'https://example.com/events?city=a%20b&utm_source=newsletter#schedule',
  expected:'https://example.com/events?city=a%20b#schedule',
  steps:['Paste the copied link without opening it. Run the cleaner and check that only utm_source disappeared.','On a real public site, compare the cleaned URL with the original before sharing. Keep the city search and the schedule anchor.'],
  interpretation:'The tool does not open the link and does not change the city encoding. Keeping a fragment is deliberate; it could still include data you may not want to share.'
 },
 {
  tool:'link-tracking-cleaner',slug:'clean-a-click-tag-without-rewriting-search-encoding',
  title:'Remove click tags without merging repeated search parameters',
  input:'https://example.com/catalog?q=a+b&fbclid=demo&q=a%20b&MSCLKID=demo#details',
  expected:'https://example.com/catalog?q=a+b&q=a%20b#details',
  steps:['Paste the link and compare the query text before copying the result. Both q entries must stay in their original order, with + and percent-encoded spaces unchanged.','Do not clean private share, payment or login links. If you see a signing warning, keep the original and check what sharing the link grants.'],
  interpretation:'The two known click tags are removed without decoding and re-encoding the other entries. Unknown trackers, other identifiers and potentially sensitive fragments are not removed.'
 },
];
