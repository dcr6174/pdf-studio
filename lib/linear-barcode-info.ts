export const linearBarcodeTool={slug:'barcode-generator',title:'EAN-13 and UPC-A Barcode Generator',description:'Create a linear EAN-13 or UPC-A barcode, calculate or verify its check digit, then download a private SVG or PNG.',category:'Files'} as const;
export const barcodeGuides=[
 {slug:'make-an-ean-13-proof',title:'Make an EAN-13 proof from 12 digits',
 intro:'Create a vector proof and check the resulting 13 digits before sending artwork to print.',
 steps:['Choose EAN-13 and enter the practice value 400638133393. The calculated final digit is 1.','Download the SVG for artwork and keep the white margins on both sides. Do not stretch the barcode or remove its clear space.','Print on the intended stock at the intended size and test the proof in your scanning setup. For retail use, work with your trading partner or a verifier on the finished artwork.'],
 check:'The proof should read 4006381333931. This example demonstrates the encoding only; a valid check digit does not assign a product number.'},
 {slug:'verify-a-upc-a-check-digit',title:'Verify a UPC-A number before designing a label',
 intro:'Check an already supplied 12-digit UPC-A before fitting it to existing packaging.',
 steps:['Choose UPC-A and enter 036000291453. The tool should flag 2 as the expected check digit.','Compare the full number with the source record rather than silently correcting a suspected transcription error. For this exercise use 036000291452. Keep the leading zero.','Download PNG for a preview or SVG for a layout. Preserve the aspect ratio and white margins, then scan an actual proof.'],
 check:'The complete example is 036000291452. A scanner may report 0036000291452 as an EAN representation; check scanner configuration and the intended number before approving a proof.'},
] as const;
