export const expenseReportTool={slug:'expense-report',title:'Expense Report Maker',description:'Record expenses by date, category and payment status, then download a searchable PDF report without uploading receipts.'} as const;
export const expenseReportGuides=[
 {slug:'reconcile-a-trip-with-company-paid-costs',title:'Separate personal and company-paid costs after a work trip',
  intro:'Keep a record of the whole trip without confusing company-card spending with costs you paid yourself.',
  steps:['Load the sample. It includes Railway fare (INR 640.75) and Local taxi (INR 159.25), both awaiting reimbursement, plus a company-paid Hotel room (INR 2,400.50).',
   'Review the dates, category labels and status on each line against your records. Leave the hotel as Company paid; it belongs in the report, but not in the awaiting subtotal.',
   'Download the report and open it. Find Hotel room using PDF search and check the totals below the line items.'],
  check:'Awaiting reimbursement: INR 800.00. Company paid: INR 2,400.50. Total recorded: INR 3,200.50. The report is not a reimbursement approval.'},
 {slug:'record-a-reimbursed-and-an-unsettled-workshop-cost',title:'Log a workshop expense that was already reimbursed',
  intro:'Record what was settled and what is still outstanding without submitting anything twice.',
  steps:['Create a new report, set currency to USD and fill in the report reference, prepared-by name and report date.',
   'Add Printing supplies dated May 6, 2026 in Materials for USD 28.30 and set the status to Reimbursed. Add Venue supplies dated May 7, 2026 in Materials for USD 19.70 and leave it Awaiting reimbursement.',
   'Check the two subtotals and download a new report for your records. Keep the original receipts separately; they are not attached to this PDF.'],
  check:'Reimbursed: USD 28.30. Awaiting reimbursement: USD 19.70. Company paid: USD 0.00. Total recorded: USD 48.00.'},
] as const;
