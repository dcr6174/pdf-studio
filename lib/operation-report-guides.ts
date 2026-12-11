const json=(value:unknown)=>JSON.stringify(value,null,2);
function invoice(asOf:string,totals:[number,string][],total:string){
 return json({asOf,total,buckets:['not overdue','1–30 days','31–60 days','61–90 days','91+ days'].map((bucket,i)=>({bucket,invoices:totals[i][0],balance:totals[i][1]}))});
}
export const operationReportGuides=[
 {tool:'supplier-delivery-scorecard',slug:'compare-two-suppliers-after-a-delivery-week',title:'Compare two suppliers after a week of completed deliveries',
  input:'supplier,promised,received\nNorth,2026-06-10,2026-06-09\nNorth,2026-06-11,2026-06-14\nSouth,2026-06-15,2026-06-15',
  expected:json([{supplier:'North',deliveries:2,onTime:1,late:1,totalLateDays:3,longestLateDays:3,onTimePercent:50},{supplier:'South',deliveries:1,onTime:1,late:0,totalLateDays:0,longestLateDays:0,onTimePercent:100}]),
  steps:['For each completed delivery, list the supplier, promised date, and actual received date. Paste the CSV and select Summarize deliveries.','Read both the on-time percentage and delivery count. South has a higher percentage, but the result is based on just one delivery.'],
  interpretation:'Early and same-day deliveries count as on time; only calendar days after the promise count as late. This snapshot does not predict future reliability.'},
 {tool:'supplier-delivery-scorecard',slug:'find-the-biggest-delay-in-a-single-supplier-review',title:'Separate one long supplier delay from shorter misses',
  input:'supplier,promised,received\n"Parts, West",2026-01-10,2026-01-11\n"Parts, West",2026-01-11,2026-01-14\n"Parts, West",2026-01-12,2026-01-19',
  expected:json([{supplier:'Parts, West',deliveries:3,onTime:0,late:3,totalLateDays:11,longestLateDays:7,onTimePercent:0}]),
  steps:['Keep the commas inside the quoted supplier name. Paste the CSV and select Summarize deliveries.','Read longestLateDays separately from totalLateDays. Use the original records, not this summary, to trace the seven-day delivery.'],
  interpretation:'The three delays of 1, 3 and 7 calendar days add to 11. Supplier names are grouped by exact spelling, and incomplete deliveries are outside this report.'},
 {tool:'invoice-aging-snapshot',slug:'check-future-due-and-month-end-invoice-balances',title:'Separate future-due balances from overdue balances at month-end',
  input:'2026-04-01\ndue,balance\n2026-04-07,125.50\n2026-04-01,20\n2026-03-02,74.50',
  expected:invoice('2026-04-01',[[2,'145.50'],[1,'74.50'],[0,'0.00'],[0,'0.00'],[0,'0.00']],'220.00'),
  steps:['Enter 2026-04-01 as the report date. Paste only the lines from due,balance onward into the CSV box. Use outstanding balances, not original amounts.','Select Group balances. Compare the not-overdue and 1–30 days buckets rather than treating all open amounts as late.'],
  interpretation:'Future-due and due-today amounts total 145.50. The item due March 2 is 30 calendar days old and contributes 74.50.'},
 {tool:'invoice-aging-snapshot',slug:'check-borderline-items-in-an-overdue-invoice-review',title:'Check items on opposite sides of an invoice aging boundary',
  input:'2026-04-01\ndue,balance\n2026-01-01,59.95\n2025-12-31,40.05\n2026-03-01,12.10',
  expected:invoice('2026-04-01',[[0,'0.00'],[0,'0.00'],[1,'12.10'],[1,'59.95'],[1,'40.05']],'112.10'),
  steps:['Set the report date to 2026-04-01 and paste the three positive outstanding balances under due,balance.','Select Group balances. Verify that the January 1 and December 31 invoices are in different bands before using the overview for a record review.'],
  interpretation:'January 1 is 90 days old; December 31 is 91 days old. The March 1 item is 31 days old. The tool groups supplied balances only; it is not an accounting or collection service.'},
 {tool:'pack-quantity-optimizer',slug:'mix-pack-sizes-for-a-small-wholesale-order',title:'Cover a wholesale order by mixing two pack sizes',
  input:'13\nunits,cost\n8,11\n5,9',
  expected:json({target:13,aPacks:1,bPacks:1,units:13,surplus:0,total:'20.00'}),
  steps:['Enter 13 as the required quantity. In the CSV box paste units,cost, followed by 8,11 and 5,9 on separate lines.','Select Compare pack combinations. Read aPacks as the first option and bPacks as the second option.'],
  interpretation:'One pack from each row gives exactly 13 units for 20.00; buying two eight-packs would cost 22.00. The calculator assumes unlimited packs at a constant price.'},
 {tool:'pack-quantity-optimizer',slug:'avoid-extra-units-when-pack-combinations-tie',title:'Choose the lower surplus when two purchase totals tie',
  input:'10\nunits,cost\n6,15\n5,15',
  expected:json({target:10,aPacks:0,bPacks:2,units:10,surplus:0,total:'30.00'}),
  steps:['Enter 10 required units and compare a six-pack and five-pack, both priced at 15. Enter the six-pack on the first CSV row.','Select Compare pack combinations. Check both the cost and surplus before using the recommendation.'],
  interpretation:'All qualifying two-pack combinations cost 30.00. Two five-packs leave zero surplus, so they win the tie. Shipping, taxes and discounts are not included.'}
] as const;
