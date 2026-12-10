export const rentReceiptTool={slug:'rent-receipt',title:'Rent Receipt Maker',description:'Record rent actually received for a property and rental period. Create a printable PDF on your device.'} as const;
export const rentReceiptGuides=[
 {slug:'document-one-month-of-rent',title:'Record rent received for one month',
 intro:'Make a receipt that identifies a rental unit and the month the payment covers.',
 steps:['Load the sample, which records INR 12,500.00 for Flat 2B. The rental period is May 1 to May 31, and the payment arrived May 3.','Compare the property address, unit number and amount with the payment you actually received. Update the tenant and landlord fields.','Download and reopen the PDF. Sign the acknowledgement line on paper if your process calls for it.'],
 check:'The page should read INR 12,500.00 and should distinguish the payment date from the rental period.'},
 {slug:'record-a-late-partial-rent-payment',title:'Record a partial rent payment received after the rental month',
 intro:'Use the actual dates and amount so the receipt does not imply the entire balance was paid.',
 steps:['For this example, set August 1–31 as the rental period but September 5 as the date payment was received. A later payment date is allowed.','Enter USD 300.00, not the USD 750.00 originally due. If appropriate, add a note that describes the partial payment and the remaining balance; the tool does not calculate that balance.','Review the PDF before giving it to the tenant. Leave the payment method blank if you are unsure.'],
 check:'The result should show USD 300.00 received, not USD 750.00, and should not say paid in full.'},
] as const;
