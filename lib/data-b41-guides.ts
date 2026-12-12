export const dataB41Guides=[
  {
    "tool": "csv-peak-concurrent-demand",
    "slug": "find-the-busiest-minute-across-two-rooms",
    "title": "Find the busiest minute across two rooms",
    "input": "Resource column: room. Start column: start. End column: end.",
    "expected": "East peaks at 3 from 18 to 19. West peaks at 1 continuously from 5 to 17, even though one booking ends when another starts.",
    "steps": [
      "Use the room column to keep East and West separate. Enter start and end as the time headers.",
      "Download the JSON and read East’s peak before comparing West’s continuous coverage. Do not add individual room peak counts to infer a building-wide peak."
    ],
    "interpretation": "Use the larger value to size shared room coverage. A touching end is not simultaneous with a start.",
    "sampleAsset": "/samples/data-b41/rooms.csv"
  },
  {
    "tool": "csv-peak-concurrent-demand",
    "slug": "find-two-separated-peaks-in-station-demand",
    "title": "Find two separated peaks in station demand",
    "input": "Resource column: station. Start column: from. End column: to.",
    "expected": "Station A peaks at 2 in two separate spans, 2–3 and 4–6. తెలుగు peaks at 2 during 7–8.",
    "steps": [
      "Choose the from and to columns. Keep the station field as the resource, including its Telugu label.",
      "In station A, check that neither the interval between its two peaks nor its final isolated booking appears in the peak spans."
    ],
    "interpretation": "The tool reports all peak spans for each station, not the full active count or a list of paired conflicts.",
    "sampleAsset": "/samples/data-b41/stations.csv"
  },
  {
    "tool": "csv-status-transition-matrix",
    "slug": "compare-state-changes-with-interleaved-orders",
    "title": "Compare state changes with interleaved orders",
    "input": "State column: state. Stream column: id.",
    "expected": "6 records in 2 streams yield 4 steps and 3 changes: Queued→Queued, Queued→Packed, Ready→Sent, Packed→Sent, each once.",
    "steps": [
      "Select state and set id as the stream column. Do not sort by state or group the file by customer first.",
      "Check that B’s Ready→Sent step is counted once even though A occurs in between, and that A’s repeated Queued still appears."
    ],
    "interpretation": "Interleaving A and B does not produce cross-order transitions. Each stream follows its original row order.",
    "sampleAsset": "/samples/data-b41/orders.csv"
  },
  {
    "tool": "csv-status-transition-matrix",
    "slug": "count-repeat-starts-in-one-press-log",
    "title": "Count repeat starts in one press log",
    "input": "State column: state. Leave Stream column blank.",
    "expected": "5 records yield 4 steps and 3 changes: Idle→Running twice, Running→Idle once, and Running→Running once.",
    "steps": [
      "Clear the Stream column so the records form one ordered log. Use state as the inspected column.",
      "Read Idle→Running as the two restart events. Check that Running→Running is counted separately rather than interpreted as another restart."
    ],
    "interpretation": "The report counts observed next states; it does not infer duration, sort timestamps, or calculate a probability forecast.",
    "sampleAsset": "/samples/data-b41/press.csv"
  },
  {
    "tool": "json-expand-nested-arrays",
    "slug": "make-inventory-parts-addressable-by-parent",
    "title": "Make inventory parts addressable by parent",
    "input": "Parent ID field: id. Child array field: parts.",
    "expected": "3 parents yield 3 child records. A01 indices 1 and 2 retain numeric tokens 9007199254740993 and 1.20. A02 emits none; A03 index 1 contains null.",
    "steps": [
      "Select id and parts as the exact field names. Choose the JSON sample and expand the child records.",
      "Open the download in a text editor. Confirm both large-number and decimal tokens as written, and verify that the unrelated parent field does not appear."
    ],
    "interpretation": "Other parent fields are excluded. A parser which changes large numbers may still round these digits after import.",
    "sampleAsset": "/samples/data-b41/inventory.json"
  },
  {
    "tool": "json-expand-nested-arrays",
    "slug": "turn-bilingual-lesson-terms-into-positioned-records",
    "title": "Turn bilingual lesson terms into positioned records",
    "input": "Parent ID field: lesson. Child array field: terms.",
    "expected": "4 records across 2 parents. Telugu records 1 and 2 retain their string and nested example object. French records 1 and 2 retain mot and false.",
    "steps": [
      "Choose lesson as the identifier and terms as the child array. Expand and download the JSON.",
      "Check the Telugu example inside its nested item and the French false as a boolean, not the text \"false\"."
    ],
    "interpretation": "Children keep their original types, order, and one-based positions. Only the selected parent label is copied.",
    "sampleAsset": "/samples/data-b41/glossary.json"
  }
];
