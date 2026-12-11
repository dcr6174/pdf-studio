export const csvFieldCompare={
 slug:'csv-field-compare',title:'Compare CSV field changes',
 description:'Match unique IDs across two CSVs and check which fields changed. Reports show record positions, not cell values.',
 category:'Files'
} as const;
export const zipManifestCompare={
 slug:'zip-manifest-compare',title:'Compare ZIP manifests',
 description:'Compare paths, declared sizes and CRC-32 values in two ZIP directories without extracting or opening files.',
 category:'Files'
} as const;
export const csvFieldGuides=[
 {
  slug:'check-prices-after-catalog-refresh',title:'Check price changes after a catalog refresh',
  sample:'Catalog refresh',reference:'sku,price,unit\n001,10.00,ea\n002,12.00,ea\n003,7.00,box\n',
  candidate:'unit,price,item_id\nbox,7.00,003\nea,10.00,001\nea,12.50,002\nea,9.00,004\n',
  keyA:'sku',keyB:'item_id',expected:'1 changed · 2 unchanged · 0 removed · 1 added',
  outcome:'Changed: reference record 2 → candidate record 3, field: price. Added: candidate record 4.',
  note:'Save the snippets as UTF-8 CSV. Select sku on the reference side and item_id on the candidate side. Leave both shared fields checked. File order and column order do not matter. The report omits SKUs and prices; open the original CSV at the listed data record to investigate.'
 },
 {
  slug:'check-translated-labels-without-notes',title:'Review translated labels without comparing editor notes',
  sample:'Translated labels',
  reference:'key,label,notes\nhelp,"సహాయం, ఇప్పుడే",draft\nsettings,సెట్టింగ్‌లు,draft\nlegacy,పాతది,draft\n',
  candidate:'key,label,notes\nsettings,సెట్టింగ్‌లు,approved\nhelp,"సహాయం, ఇక్కడ",reviewed\n',
  keyA:'key',keyB:'key',fields:['label'],expected:'1 changed · 1 unchanged · 1 removed · 0 added',
  outcome:'Changed: reference record 1 → candidate record 2, field: label. Removed: reference record 3.',
  note:'Select key on each side and uncheck notes so editorial status does not affect the comparison. The quoted Telugu comma stays inside the translated label. The second reference record should remain unchanged even though its notes changed.'
 }
] as const;
export const zipManifestGuides=[
 {
  slug:'check-docs-bundle-before-release',title:'Check a documentation bundle before release',
  sample:'Documentation release',
  reference:[['docs/intro.txt','Start'],['docs/legacy.txt','Old'],['docs/api.txt','v1']],
  candidate:[['docs/api.txt','v2'],['docs/intro.txt','Start'],['docs/faq.txt','FAQ']],
  expected:'1 changed · 1 unchanged · 1 removed · 1 added',
  outcome:'docs/api.txt changed CRC-32 even though its declared size stays 2 bytes. docs/legacy.txt is gone and docs/faq.txt is new.',
  note:'Open the tool and load Documentation release, or create two ZIPs using exactly the file paths and UTF-8 contents below, without trailing line breaks. Matching stored and deflated entries is possible because compression and timestamps are ignored. Equal size alone does not prove the same declared CRC.'
 },
 {
  slug:'spot-an-export-folder-rename',title:'Spot a folder rename between two exported archives',
  sample:'Folder rename',
  reference:[['draft/summary.txt','Ready'],['images/caption.txt','Cover']],
  candidate:[['images/caption.txt','Cover'],['review/summary.txt','Ready']],
  expected:'0 changed · 1 unchanged · 1 removed · 1 added',
  outcome:'draft/summary.txt is removed and review/summary.txt is added, despite identical declared size and CRC-32.',
  note:'Load Folder rename, or make the two ZIPs using exactly these relative file paths and UTF-8 contents. A path is the comparison key. The tool will not infer renames; inspect the pairing yourself. Directory record entries are ignored, so archive tools that add explicit folder placeholders do not affect this result.'
 }
] as const;
