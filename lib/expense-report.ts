import {amountText, docDate, splitIssuer, type BusinessDoc, type DocRow, type DocTone} from './business-doc.ts';
import {currencies, formatBusinessMoney} from './business-documents.ts';

export {currencies as expenseCurrencies};
export const expenseLimit=20;
export const expenseStatuses=[
 {value:'awaiting',label:'Pending'},
 {value:'approved',label:'Approved'},
 {value:'reimbursed',label:'Reimbursed'},
 {value:'company',label:'Company paid'},
] as const;
export type ExpenseStatus=typeof expenseStatuses[number]['value'];
export type ExpenseLine={date:string;description:string;category:string;amount:string;status:ExpenseStatus;id:number};
export type ExpenseDraft={reference:string;preparedBy:string;date:string;currency:string;approver:string;approverRole:string;reviewed:string;lines:ExpenseLine[]};

export function blankExpense(id:number):ExpenseLine{
 return {id,date:'',description:'',category:'',amount:'',status:'awaiting'};
}
export function emptyExpenseReport():ExpenseDraft{
 return {reference:'',preparedBy:'',date:'',currency:'INR',approver:'',approverRole:'',reviewed:'',lines:[blankExpense(1)]};
}
export function expenseReportSample():ExpenseDraft{
 return {reference:'EXP-2026-088',preparedBy:'Arjun Mehta',date:'2026-12-04',currency:'INR',approver:'Neha Kulkarni',approverRole:'Regional manager',reviewed:'2026-12-07',lines:[
  {id:1,date:'2026-12-02',description:'Flight BLR to BOM',category:'Travel',amount:'6450',status:'reimbursed'},
  {id:2,date:'2026-12-02',description:'Airport to hotel',category:'Local cab',amount:'820',status:'reimbursed'},
  {id:3,date:'2026-12-02',description:'Hotel, 2 nights',category:'Lodging',amount:'11800',status:'approved'},
  {id:4,date:'2026-12-03',description:'Client lunch, 4 people',category:'Meals',amount:'3240',status:'approved'},
  {id:5,date:'2026-12-03',description:'Hotel to client office',category:'Local cab',amount:'640',status:'awaiting'},
  {id:6,date:'2026-12-04',description:'Flight BOM to BLR',category:'Travel',amount:'5980',status:'awaiting'},
 ]};
}
function field(value:string,label:string,max:number){
 const text=value.trim();
 if(!text||text.length>max||/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(value))throw Error('Enter '+label+' in up to '+max+' characters, without line breaks or control characters.');
 return text;
}
function inputDate(value:string,label:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||value>'2200-12-31')throw Error('Choose a valid '+label+' between 1900 and 2200.');
 const d=new Date(value+'T00:00:00Z');
 if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value)throw Error('Choose a valid '+label+'.');
 return value;
}
function cents(value:string,label:string){
 if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(value.trim()))throw Error('Enter a positive '+label+' with up to two decimal places, without commas.');
 const [whole,fraction='']=value.trim().split('.');
 const amount=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if(amount<1||amount>100000000)throw Error('The '+label+' must be between 0.01 and 1,000,000.00.');
 return amount;
}

export function prepareExpenseReport(draft:ExpenseDraft,sample=false){
 const reference=field(draft.reference,'a report reference',40);
 const preparedBy=field(draft.preparedBy,'the prepared-by name',90);
 const reportDate=inputDate(draft.date,'report date');
 if(!(currencies as readonly string[]).includes(draft.currency))throw Error('Choose a supported report currency.');
 if(!Array.isArray(draft.lines)||draft.lines.length<1||draft.lines.length>expenseLimit)throw Error('Enter between 1 and '+expenseLimit+' expenses.');
 const totals:Record<ExpenseStatus,number>={awaiting:0,approved:0,reimbursed:0,company:0};
 const money=(amount:number)=>formatBusinessMoney(amount,draft.currency);
 const rows:DocRow[]=[];
 let first='',last='';
 for(const [i,row] of draft.lines.entries()){
  const item='expense '+(i+1);
  const date=inputDate(row.date,item+' date');
  const description=field(row.description,item+' description',100);
  const category=field(row.category,item+' category',35);
  const amount=cents(row.amount,item+' amount');
  const status=expenseStatuses.find(option=>option.value===row.status);
  if(!status)throw Error('Choose a payment status for '+item+'.');
  totals[status.value]+=amount;
  if(!first)first=date;
  last=date;
  const tone:DocTone=status.value==='reimbursed'?'green':status.value==='approved'?'blue':status.value==='company'?'slate':'amber';
  rows.push({cells:[docDate(date),category,description,amountText(amount,draft.currency)],tag:status.label,tagTone:tone});
 }
 const total=totals.awaiting+totals.approved+totals.reimbursed+totals.company;
 const approver=draft.approver?.trim()?field(draft.approver,'the approver name',90):'';
 const approverRole=draft.approverRole?.trim()?field(draft.approverRole,'the approver role',60):'';
 const reviewed=draft.reviewed?.trim()?inputDate(draft.reviewed,'review date'):'';
 const prepared=splitIssuer(preparedBy);
 const stats:{label:string;value:string;tone:DocTone}[]=[{label:'Total',value:money(total),tone:'accent' as const},{label:'Reimbursed',value:money(totals.reimbursed),tone:'green' as const},{label:'Approved',value:money(totals.approved),tone:'blue' as const},{label:'Pending',value:money(totals.awaiting),tone:'amber' as const}];
 if(totals.company)stats.splice(1,0,{label:'Company paid',value:money(totals.company),tone:'slate' as const});

 const doc:BusinessDoc={
  title:'EXPENSE REPORT',
  issuer:{name:prepared.name,lines:[...prepared.lines]},
  meta:[{label:'Employee',value:preparedBy},{label:'Period',value:docDate(first)+' to '+docDate(last)},{label:'Report',value:reference}],
  blocks:[
   {type:'parties',parties:[
    {label:'Submitted by',name:preparedBy,lines:['Report '+reference,'Prepared '+docDate(reportDate)]},
    {label:'Approver',name:approver||'Not set',lines:[...(approverRole?[approverRole]:[]),...(reviewed?['Reviewed '+docDate(reviewed)]:[])]},
   ]},
   {type:'table',columns:[{label:'Date',width:15},{label:'Category',width:15},{label:'Description',width:39},{label:'Amount',width:14,align:'right'},{label:'Status',width:17,align:'right'}],rows},
   {type:'stats',items:stats},
   {type:'note',text:'Entered amounts and statuses only. No approval, verification or payment.'},
  ],
  sample,
  filename:'pdf-studio-expense-report.pdf',
 };
 return {totals,total,formattedTotal:money(total),doc,filename:doc.filename};
}
