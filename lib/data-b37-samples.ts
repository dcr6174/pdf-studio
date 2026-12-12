const samples={
  "browser-bookmarks-to-csv": [
    "reading-export.html",
    "<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<!-- Fictional browser bookmarks -->\n<META HTTP-EQUIV=\"Content-Type\" CONTENT=\"text/html; charset=UTF-8\">\n<TITLE>Bookmarks</TITLE><H1>Bookmarks</H1>\n<DL><p><DT><H3>Archive</H3>\n<DL><p><DT><H3>Reading / 2026</H3><DL><p><DT><A HREF=\"https://fiction.invalid/guide?a=1&amp;b=2\">News &amp; notes</A>\n</DL><p></DL><p></DL><p>\n"
  ],
  "csv-coordinate-points-to-geojson": [
    "markers.csv",
    "longitude,latitude,label,notes\n77.5,17.4,East,privateb37\n-0.125,51.5,West,do not export\n"
  ],
  "xml-record-attributes-to-csv": [
    "shelves.xml",
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<warehouse><item id=\"007\" status=\"ready\" internal=\"privateb37\"/><item id=\"008\"/><nested><item id=\"999\" status=\"ignore\"/></nested></warehouse>\n"
  ]
} as const;
export const dataB37Sample=(slug:keyof typeof samples)=>{const [name,contents]=samples[slug];return [new File([contents],name,{type:name.endsWith(".html")?"text/html":name.endsWith(".xml")?"application/xml":"text/csv"})];};
