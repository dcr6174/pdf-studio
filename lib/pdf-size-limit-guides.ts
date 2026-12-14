export const pdfSizeLimitGuides=[
 {tool:'split-pdf-by-size-limit',slug:'split-an-application-pdf-under-a-file-size-cap',title:'Split an application PDF under a per-file limit',
  setupTitle:'Use the cap for each PDF, not the ZIP',
  input:'Choose Try split example. The five-page fictional application uses a limit of 8 KB (8,000 bytes) per PDF.',
  expected:'The size review shows three parts: pages 1–2, 3–4 and 5. The three files are 6,884 bytes, 6,889 bytes and 3,696 bytes, each within the 8,000-byte cap.',
  steps:['Choose Check PDF parts. Compare the exact byte count for every part with the 8,000-byte limit.','Download the ZIP and extract it. Open the three PDFs in numbered order. The sample page numbers still run from 1 to 5, including the rotated third page.'],
  interpretation:'The cap applies to the extracted PDFs, not the ZIP or the combined total. Check that the destination accepts multiple PDFs. The tool keeps pages whole rather than reducing picture quality.'},
 {tool:'split-pdf-by-size-limit',slug:'find-a-pdf-page-that-cannot-fit-the-upload-cap',title:'Find a page that cannot fit the upload cap',
  setupTitle:'Catch the problem before downloading unusable parts',
  input:'Choose Try oversized page. This sample has one page and the limit is 4 KB (4,000 bytes).',
  expected:'The error identifies page 1, its measured size of 10,313 bytes, and the 4,000-byte limit. There is no ZIP download.',
  steps:['Choose Check PDF parts. Read the error and note the measured size. A page cannot be sliced in half by this tool.','If your destination allows it, change the limit to 16 KB and check again. The result is one valid PDF in the ZIP. Otherwise make the original page smaller before retrying.'],
  interpretation:'A successful retry at 16 KB is not evidence the file meets the old 4 KB limit. Password-protected PDFs, signed PDFs, interactive pages and tagged documents are outside this tool’s scope.'},
];
