export const dataB37Guides=[
  {
    "tool": "browser-bookmarks-to-csv",
    "slug": "catalog-a-nested-reading-bookmark-folder",
    "title": "Catalog a nested reading bookmark folder",
    "sampleAsset": "/samples/data-b37/reading-export.html",
    "sampleLabel": "Download reading-export.html",
    "input": "List a nested exported bookmark without opening the saved site.",
    "expected": "One row: Archive/Reading \\/ 2026; News & notes; https://fiction.invalid/guide?a=1&b=2. The backslash keeps the folder’s own slash distinct from a path separator.",
    "steps": [
      "Download the sample from this guide, open the linked tool and select the downloaded file.",
      "Run the tool and download the result. Compare the rows or Point features with the expected result."
    ],
    "interpretation": "Organize an existing backup; the resulting CSV still contains actual saved URLs and titles."
  },
  {
    "tool": "browser-bookmarks-to-csv",
    "slug": "inspect-bookmarks-without-running-a-bookmarklet",
    "title": "Inspect a bookmark backup without running bookmarklets",
    "sampleAsset": "/samples/data-b37/mixed-links.html",
    "sampleLabel": "Download mixed-links.html",
    "input": "Inspect a mixed browser export containing executable and local links.",
    "expected": "One root-level row and two skipped links. The title receives a leading apostrophe because its first character is =.",
    "steps": [
      "Download the sample from this guide, open the linked tool and select the downloaded file.",
      "Run the tool and download the result. Compare the rows or Point features with the expected result."
    ],
    "interpretation": "Non-HTTP links and web URLs carrying embedded login credentials are omitted. The tool doesn’t visit any URL."
  },
  {
    "tool": "csv-coordinate-points-to-geojson",
    "slug": "share-the-names-of-two-sample-markers",
    "title": "Share two site markers without unrelated notes",
    "sampleAsset": "/samples/data-b37/markers.csv",
    "sampleLabel": "Download markers.csv",
    "input": "Keep longitude and latitude; select only label in Property columns.",
    "expected": "Two Point features in the order [77.5,17.4] and [-0.125,51.5], with labels East and West. Notes are absent.",
    "steps": [
      "Download the sample from this guide, open the linked tool and select the downloaded file.",
      "Use the selections described above. Run the tool and download the result. Compare the rows or Point features with the expected result."
    ],
    "interpretation": "The saved file contains exact selected coordinates and properties. Check privacy before distributing it."
  },
  {
    "tool": "csv-coordinate-points-to-geojson",
    "slug": "make-a-coordinate-only-antimeridian-fixture",
    "title": "Make a coordinate-only antimeridian fixture",
    "sampleAsset": "/samples/data-b37/meridian.csv",
    "sampleLabel": "Download meridian.csv",
    "input": "Leave Property columns empty for a coordinate-only fixture.",
    "expected": "Two Point features: [179.999,0] and [-180,-12.25]. Both properties objects are empty.",
    "steps": [
      "Download the sample from this guide, open the linked tool and select the downloaded file.",
      "Use the selections described above. Run the tool and download the result. Compare the rows or Point features with the expected result."
    ],
    "interpretation": "Points are not joined into routes. Nothing contacts a map service or estimates a location."
  },
  {
    "tool": "xml-record-attributes-to-csv",
    "slug": "extract-shelf-attributes-from-an-inventory-export",
    "title": "Extract shelf attributes from an inventory export",
    "sampleAsset": "/samples/data-b37/shelves.xml",
    "sampleLabel": "Download shelves.xml",
    "input": "Choose item, leave Namespace URI empty and list id,status.",
    "expected": "Two data rows (007, ready and 008 with a blank status). The nested item and internal attribute are omitted.",
    "steps": [
      "Download the sample from this guide, open the linked tool and select the downloaded file.",
      "Use the selections described above. Run the tool and download the result. Compare the rows or Point features with the expected result."
    ],
    "interpretation": "Import the id column as text in spreadsheets to preserve its leading zeros. Missing attributes are exported as blanks."
  },
  {
    "tool": "xml-record-attributes-to-csv",
    "slug": "choose-records-from-one-xml-namespace",
    "title": "Choose records from one namespace in a mixed XML file",
    "sampleAsset": "/samples/data-b37/catalog.xml",
    "sampleLabel": "Download catalog.xml",
    "input": "Choose item, Namespace URI urn:example:stock and attributes id,status.",
    "expected": "Rows A and B only; A’s formula-like status is apostrophe-prefixed and B retains తెలుగు.",
    "steps": [
      "Download the sample from this guide, open the linked tool and select the downloaded file.",
      "Use the selections described above. Run the tool and download the result. Compare the rows or Point features with the expected result."
    ],
    "interpretation": "Selection uses the exact namespace URI, not the spelling of the prefix. Unprefixed attributes are selected; prefixed attributes are not copied."
  }
];
