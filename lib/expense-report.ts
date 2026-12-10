import {currencies,formatBusinessMoney} from './business-documents.ts';

export {currencies as expenseCurrencies};
export const expenseLimit=20;
export const expenseStatuses=[
 {value:'awaiting',label:'Awaiting reimbursement'},
 {value:'reimbursed',label:'Reimbursed'},
 {value:'company',label:'Company paid'},
] as const;
export type ExpenseStatus=typeof expenseStatuses[number]['value'];
export type ExpenseLine={date:string;description:string;category:string;amount:string;status:ExpenseStatus;id:number};
export type ExpenseDraft={reference:string;preparedBy:string;date:string;currency:string;lines:ExpenseLine[]};

export function blankExpense(id:number):ExpenseLine{
 return {id,date:'',description:'',category:'',amount:'',status:'awaiting'};
}
export function emptyExpenseReport():ExpenseDraft{
 return {reference:'',preparedBy:'',date:'',currency:'INR',lines:[blankExpense(1)]};
}
export function expenseReportSample():ExpenseDraft{
 return {reference:'TRIP-014',preparedBy:'Kiran Rao (sample)',date:'2026-05-06',currency:'INR',lines:[
  {id:1,date:'2026-05-04',description:'Railway fare',category:'Transport',amount:'640.75',status:'awaiting'},
  {id:2,date:'2026-05-04',description:'Hotel room',category:'Lodging',amount:'2400.50',status:'company'},
  {id:3,date:'2026-05-05',description:'Local taxi',category:'Transport',amount:'159.25',status:'awaiting'},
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

export function prepareExpenseReport(draft:ExpenseDraft){
 const reference=field(draft.reference,'a report reference',40);
 const preparedBy=field(draft.preparedBy,'the prepared-by name',90);
 const reportDate=inputDate(draft.date,'report date');
 if(!(currencies as readonly string[]).includes(draft.currency))throw Error('Choose a supported report currency.');
 if(!Array.isArray(draft.lines)||draft.lines.length<1||draft.lines.length>expenseLimit)throw Error('Enter between 1 and '+expenseLimit+' expenses.');
 const totals:Record<ExpenseStatus,number>={awaiting:0,reimbursed:0,company:0};
 const money=(amount:number)=>formatBusinessMoney(amount,draft.currency);
 const lines=['EXPENSE REPORT','Reference: '+reference,'Prepared by: '+preparedBy,'Report date: '+reportDate,'Currency: '+draft.currency,'','RECORDED EXPENSES'];
 for(const [i,row] of draft.lines.entries()){
  const item='expense '+(i+1);
  const date=inputDate(row.date,item+' date');
  const description=field(row.description,item+' description',100);
  const category=field(row.category,item+' category',35);
  const amount=cents(row.amount,item+' amount');
  const status=expenseStatuses.find(option=>option.value===row.status);
  if(!status)throw Error('Choose a payment status for '+item+'.');
  totals[status.value]+=amount;
  lines.push((i+1)+'. '+date+'  |  '+description,category+'  |  '+status.label+'  |  '+money(amount));
 }
 const total=totals.awaiting+totals.reimbursed+totals.company;
 lines.push('','TOTALS',...expenseStatuses.map(status=>status.label+': '+money(totals[status.value])),'Total recorded: '+money(total),'','Entered amounts and statuses only. No approval, verification or payment.');
 return {text:lines.join('\n'),totals,total,formattedTotal:money(total),filename:'pdf-studio-expense-report.pdf'};
}
