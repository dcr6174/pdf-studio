export const dataB39Guides=[
  {
    "tool": "csv-flatten-multirow-header",
    "slug": "prepare-a-two-row-meter-export-for-import",
    "title": "Prepare a two-row meter export for import",
    "sampleAsset": "/samples/data-b39/water-meter.csv",
    "sampleLabel": "Download water-meter.csv",
    "input": "Set Heading rows to 2 and Column separator to “ / ” (space, slash, space).",
    "expected": "One header: Station, January / Cold, January / Warm, February / Cold. Two data records remain, including Station 001.",
    "steps": [
      "Import the sample. The repeated January label is qualified by the next heading row, while Station has no subheading.",
      "Choose Flatten headers and download the CSV. Import Station as text if your destination drops leading zeros."
    ],
    "interpretation": "Only the selected first two records make up the header. The meter readings are not recalculated."
  },
  {
    "tool": "csv-flatten-multirow-header",
    "slug": "flatten-three-levels-of-bilingual-exhibit-headings",
    "title": "Flatten three levels of bilingual exhibit headings",
    "sampleAsset": "/samples/data-b39/exhibit-labels.csv",
    "sampleLabel": "Download exhibit-labels.csv",
    "input": "Set Heading rows to 3 and Column separator to “ > ” (space, greater-than, space).",
    "expected": "The first header is Gallery > North > తెలుగు. The single data record keeps నది and prefixes the =CHECK() cell with an apostrophe.",
    "steps": [
      "Import the sample. Choose three levels so Gallery, location and language become parts of the header.",
      "Download the CSV and verify the three distinct labels. Import the data as text in spreadsheets."
    ],
    "interpretation": "This is an explicit heading stack, not a merged-cell parser. Blank heading cells are skipped, not filled from neighbouring columns."
  },
  {
    "tool": "csv-append-composite-key",
    "slug": "separate-supplier-parts-that-collide-with-a-hyphen",
    "title": "Separate supplier parts that collide with a hyphen",
    "sampleAsset": "/samples/data-b39/supplier-parts.csv",
    "sampleLabel": "Download supplier-parts.csv",
    "input": "Set Key columns to vendor,part and New header to composite_key.",
    "expected": "Three rows remain. The new values are [\"A-B\",\"C\"], [\"A\",\"B-C\"], and [\"A-B\",\"C\"]. One repeated key is reported.",
    "steps": [
      "Import the supplier CSV. Use vendor first and part second, matching the order in the receiving system.",
      "Download the CSV. Compare the two hyphen cases, then review the repeated key before enforcing uniqueness."
    ],
    "interpretation": "A plain hyphen join would make the first two keys identical. The JSON array keeps the field boundary; the tool never deletes repeat rows."
  },
  {
    "tool": "csv-append-composite-key",
    "slug": "keep-leading-zeroes-in-a-localized-card-key",
    "title": "Keep leading zeroes in a localized card key",
    "sampleAsset": "/samples/data-b39/translation-cards.csv",
    "sampleLabel": "Download translation-cards.csv",
    "input": "Set Key columns to locale,\"card, ID\" including the quotes, and New header to card_key.",
    "expected": "The new keys are [\"te\",\"007\"], [\"en\",\"\"], and [\"te\",\"7\"]. All three differ. The Telugu values remain in the original value field.",
    "steps": [
      "Import the sample and quote the second key header because it contains a comma.",
      "Download and import as text. Check that the zero-padded code has not been converted into the unpadded code."
    ],
    "interpretation": "The key preserves empty strings and exact code spelling. It is reversible, not anonymized; inspect the output before sharing."
  },
  {
    "tool": "json-index-records-by-id",
    "slug": "look-up-device-records-with-zero-padded-ids",
    "title": "Look up device records with zero-padded IDs",
    "sampleAsset": "/samples/data-b39/device-catalog.json",
    "sampleLabel": "Download device-catalog.json",
    "input": "Set Record ID property to id.",
    "expected": "The top-level keys are 017 and 17. The 017 record still contains the exact numeric token 9007199254740993 and its id string.",
    "steps": [
      "Import the JSON array and select the id property.",
      "Download the object and inspect the text directly. A consumer that parses numbers as binary doubles can still round large integers."
    ],
    "interpretation": "The output preserves each whole record, including the ID field, and changes only the top-level arrangement."
  },
  {
    "tool": "json-index-records-by-id",
    "slug": "index-a-multilingual-glossary-by-its-literal-labels",
    "title": "Index a multilingual glossary by its literal labels",
    "sampleAsset": "/samples/data-b39/translation-lookup.json",
    "sampleLabel": "Download translation-lookup.json",
    "input": "Set Record ID property to label.",
    "expected": "Two root keys: 🌱/తోట and a~b/c. The first has two words and the second has an empty words array.",
    "steps": [
      "Import the glossary. Choose label instead of the default id field.",
      "Download the JSON and confirm that forward slash and tilde are ordinary parts of the keys, not a path to nested data."
    ],
    "interpretation": "This builds a lookup object from exact text IDs, not a flattened pointer index or schema. A repeated label stops the export."
  }
];
