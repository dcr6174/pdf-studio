export const purchaseOrderGuides=[
  {slug:'order-office-supplies',title:'Make a purchase order for office supplies',
   intro:'Create a buyer-side order for supplies, with shipping and tax shown separately.',
   steps:[
    'Load the sample. The two notebook packs are INR 100 each and the pencil box is INR 50. The subtotal is INR 250.',
    'Use a manual 10% tax rate for this example, producing INR 25 on the items. Add INR 50 shipping. The order total is INR 325.',
    'Check that the buyer, supplier and receiving address are in separate blocks. Review your actual rates and shipping agreement before downloading.',
   ],check:'The preview and PDF should both say PO-DEMO-024 and INR 325.00. Nothing is sent to the supplier by this tool.'},
  {slug:'route-supplier-order-to-a-receiving-desk',title:'Direct a supplier order to a different delivery address',
   intro:'Keep the purchasing office and the actual delivery location separate on the order.',
   steps:[
    'Enter your buyer office and supplier details; put the warehouse address only under Delivery destination.',
    'Set a requested delivery date on or after the order date. Add a dock, gate or receiving-hours note under Delivery instructions.',
    'Try a single line of 3 cartons at USD 12.50 with no tax or shipping for this example. The PDF should show USD 37.50.',
   ],check:'Reopen the PDF and check BUYER, SUPPLIER and DELIVER TO. The requested date is not a confirmed delivery promise.'},
] as const;
