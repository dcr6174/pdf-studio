export const salarySlipTool={slug:'salary-slip',title:'Salary Slip Maker',description:'Enter recorded earnings and deductions, check net pay and download a payslip PDF on your device.'} as const;
export const salarySlipGuides=[
 {slug:'prepare-a-monthly-salary-slip',title:'Prepare a monthly slip from recorded payroll',
 intro:'Turn the amounts you already have into a monthly slip, without calculating payroll rules.',
 steps:['Load the sample. Base pay of INR 35,500.50 and shift allowance of INR 2,249.75 produce gross earnings of INR 37,750.25.','Enter recorded deductions as positive amounts. INR 1,500.25 and INR 249.50 add up to INR 1,749.75.','Review the employer, employee, month and net pay. Download and reopen the PDF.'],
 check:'Net pay should read INR 36,000.50. The tool does not determine what should be deducted.'},
 {slug:'record-pay-with-no-deductions',title:'Make a slip for pay with no recorded deductions',
 intro:'Leave the deductions field empty when the records show there were none.',
 steps:['Enter two earnings lines: “Hourly pay | 240.10” and “Extra shift | 59.90”. Choose USD.','Keep deductions empty rather than adding a placeholder or a zero row.','Inspect gross pay and net pay before downloading. Share the resulting personal document only with the intended recipient.'],
 check:'Gross pay and net pay should both be USD 300.00; total deductions should be USD 0.00.'},
] as const;
