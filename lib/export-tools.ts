export const exportTools = [
  {
    slug: 'batch-shipments',
    title: 'Excel to shipment packs',
    description: 'Turn an Excel or CSV file into commercial invoices and packing lists. Check prices and quantities, then download a ZIP organised by shipment.',
    guide: 'Check and export multiple orders from a spreadsheet',
    steps: [
      'Download the XLSX or CSV template. Replace all sample rows and give each shipment its own invoice reference.',
      'Repeat the buyer and seller details for each product. Use a distinct SKU per row within each shipment. Combine repeated items before import and count each package once.',
      'Use the warehouse count for packedQty and the order price for agreedPrice. For example, if you invoice 120 pieces but the warehouse packed 118, the report flags the two-piece difference. Blank comparison fields remain unchecked.',
      'Correct issues in the source file and import it again. Review both previews for each reference, including product descriptions that could expose a price.',
      'Open the ZIP and compare shipments.csv with your order register. Keep the ZIP private and send each buyer only the files from their folder.',
    ],
  },
  {
    slug: 'shipment-pack',
    title: 'Shipment pack',
    description: 'Enter a shipment once to create a commercial invoice and a matching packing list. Download both PDFs in one ZIP.',
    guide: 'Prepare two PDFs from one shipment',
    steps: [
      'Use the final invoice reference and the quantities you actually shipped. Both documents share the same parties, origin, delivery details and item rows.',
      'Enter the unit price and the total packages and weights for each row. Count every box once. For 50 shirts in two boxes, enter 50 pieces and two packages, then weigh both boxes together.',
      'Switch previews to check the invoice total and the gross weight. Prices and payment terms appear only on the invoice. Avoid putting prices in shared descriptions.',
      'Download the ZIP for your own records. It is unencrypted and contains pricing. If a recipient needs only packing details, select Packing list and download that PDF alone.',
    ],
  },
  {
    slug: 'commercial-invoice',
    title: 'Commercial invoice',
    description: 'Price a shipment in the agreed currency and show the buyer, origin and delivery terms.',
    guide: 'Check a commercial invoice before dispatch',
    steps: [
      'Use the final invoice reference, buyer’s registered address and agreed delivery point. Keep the original purchase order nearby.',
      'Enter each product on a separate line. For 80 pieces at EUR 2.50, check that the goods total is EUR 200.00. The total excludes separate freight, insurance and taxes.',
      'Review product codes and origin with your broker. Check the downloaded PDF against the order and add any required declarations through the appropriate channel.',
    ],
  },
  {
    slug: 'packing-list',
    title: 'Export packing list',
    description: 'List goods by SKU with package counts and net and gross weights, without prices.',
    guide: 'Reconcile cartons with the shipment',
    steps: [
      'Copy the commercial invoice number exactly. Use one row per SKU and allocate each carton only once. For mixed cartons, confirm the allocation with the person packing the goods.',
      'Enter weights for the whole row in kilograms. Ten cartons weighing 5 kg each have a gross weight of 50 kg. Net weight excludes packaging.',
      'Count the cartons again after sealing. Compare quantities per SKU with the invoice and check the final gross weight against the carrier record.',
    ],
  },
  {
    slug: 'proforma-invoice',
    title: 'Proforma invoice',
    description: 'Prepare a preliminary quote with a validity date and agreed payment terms.',
    guide: 'Prepare a quote for buyer approval',
    steps: [
      'Give the quote its own reference and expiry date. Enter the currency and specify a named delivery point so both sides interpret the price consistently.',
      'Set out what the price covers in the terms. Record any additional charges separately before the buyer accepts.',
      'When the order is confirmed, use a fresh commercial invoice number and verify the actual dispatched quantities. Keep the proforma as the original offer.',
    ],
  },
  {
    slug: 'document-checker',
    title: 'Invoice vs packing list checker',
    description: 'Compare shipment references and quantities by SKU in two text PDFs.',
    guide: 'Investigate a shipment discrepancy',
    steps: [
      'Select the final invoice first and the matching packing list second. Use searchable PDFs. For a scan, run OCR and check the text first.',
      'Review the extracted rows. You can replace them with one SKU and whole quantity per line, such as BLUE-S 120. Combine repeated SKUs or let the checker sum them.',
      'A difference of 20 pieces could be a partial shipment or a typing error. Check the physical count before changing either document. Matching quantities do not establish origin, price or customs eligibility.',
    ],
  },
  {
    slug: 'document-bundle',
    title: 'Export document bundle',
    description: 'Arrange original PDFs and download one ZIP with a numbered contents list.',
    guide: 'Build a handover pack for your forwarder',
    steps: [
      'Ask the recipient which records they need. Add the final invoice, packing list and any supporting PDFs separately. Exclude superseded drafts.',
      'Put the invoice first and keep supporting evidence beside the record it explains. Numbered copies retain the original PDF bytes, including any existing signatures.',
      'Open the ZIP and compare its contents list to the request before sharing. The ZIP has no password. Use a secure delivery channel.',
    ],
  },
] as const;
export type ExportSlug = (typeof exportTools)[number]['slug'];
export const exportTool = (slug: string) => exportTools.find((t) => t.slug === slug);
