export const pdfResourceAuditGuides=[
 {
  tool:'pdf-font-resource-inspector',slug:'locate-where-a-shared-font-is-listed',
  title:'Locate a shared font and a form-only font before handing off a PDF',
  sampleAsset:'/samples/pdf-resource-audit/shared-standard-faces.pdf',sampleLabel:'Download the two-page resource example',
  input:'Choose the two-page resource example and run Inspect font resources. Compare the page lists for Helvetica and Courier.',
  expected:'2 unique font resources across 2 pages. Helvetica is listed on pages 1 and 2; Courier is listed on page 2 only. Neither has an embedded stream.',
  interpretation:'Courier is listed inside the nested form resource on page 2. A resource listing is not a glyph-usage check; inspect the rendered PDF at delivery and share only the needed findings.',
 },
 {
  tool:'pdf-font-resource-inspector',slug:'confirm-an-embedded-subset-stream-is-present',
  title:'Confirm an embedded subset stream is present before print review',
  sampleAsset:'/samples/pdf-resource-audit/embedded-fixture-face.pdf',sampleLabel:'Download the embedded-font label PDF',
  input:'Open the one-page label example. Run Inspect font resources. Find the invented Fixture A family; note its status and open the JSON to see its program key.',
  expected:'AAAAAA+FixtureA is a TrueType resource with one embedded FontFile2 stream and a subset-style name. Helvetica also appears in the resources, without an embedded stream.',
  interpretation:'A subset-style prefix is a naming clue, not proof every necessary glyph is present. This verifies the file contains a nonempty font stream, not that a press can render it or that the font licence permits embedding.',
 },
 {
  tool:'pdf-encoded-size-analyzer',slug:'count-one-image-reused-on-two-pages-once',
  title:'Check whether two pages share one image payload',
  sampleAsset:'/samples/pdf-resource-audit/shared-image-payload.pdf',sampleLabel:'Download the shared-image example',
  input:'Open the two-page PDF and choose Analyze encoded bytes. Compare Images with Page content. Download the report for object-level details.',
  expected:'865 total file bytes. Images: 1 stream, 4 bytes. Page content: 1 stream, 32 bytes. Total encoded payload: 36 bytes. The remaining 829 bytes are outside those payloads.',
  interpretation:'Both pages reference the same image object and the same content object, so neither is counted twice. Payload bytes do not include stream dictionaries or predict the size of a future export.',
 },
 {
  tool:'pdf-encoded-size-analyzer',slug:'find-an-attachment-driving-delivery-size',
  title:'Find the embedded attachment driving a delivery PDF’s size',
  sampleAsset:'/samples/pdf-resource-audit/delivery-attachment-payload.pdf',sampleLabel:'Download the attachment-heavy handoff PDF',
  input:'Choose the handoff sample and analyze it. Compare Attachments with Page content and check the largest encoded stream.',
  expected:'The PDF is 1,986 bytes. There is one embedded attachment stream at 1,280 bytes, larger than its 3-byte page-content stream. Filename and attachment content are not shown.',
  interpretation:'The page itself is not the main size contributor. If the attachment is optional, use an attachment-removal tool on a copy and recheck the newly exported file. This read-only report changes nothing.',
 },
] as const;
