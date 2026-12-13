import {amountInWords, amountText, docMonth, moneyText, splitIssuer, type BusinessDoc} from './business-doc.ts';

export const payCurrencies=['INR','USD','EUR','GBP','CAD','AUD'] as const;
export type PayDraft={employee:string;employeeId:string;designation:string;department:string;pan:string;bank:string;daysPaid:string;uan:string;employer:string;month:string;currency:string;earnings:string;deductions:string};
export const emptySalarySlip=():PayDraft=>({employee:'',employeeId:'',designation:'',department:'',pan:'',bank:'',daysPaid:'',uan:'',employer:'',month:'',currency:'INR',earnings:'',deductions:''});
export const salarySample:PayDraft={
 employee:'Divya Sharma',employeeId:'ORB-1042',designation:'Sr. Software Engineer',department:'Platform',pan:'ABXPS7731K',bank:'HDFC ··4471',daysPaid:'30 / 30',uan:'1012 3456 7890',
 employer:'Orbitline Software Pvt. Ltd.\nTidel Park, Taramani, Chennai 600113\nCIN U72200TN2018PTC124567',
 month:'2026-11',currency:'INR',
 earnings:'Basic | 60000\nHouse rent allowance | 24000\nSpecial allowance | 21000\nConveyance | 1600',
 deductions:'Provident fund (12%) | 7200\nProfessional tax | 200\nIncome tax (TDS) | 9850',
};
const safe=(value:string,label:string,limit:number,required=true,multiline=false)=>{
 const clean=value.trim();
 if(clean.length>limit)throw Error(label+' is too long.');
 if(required&&!clean)throw Error('Enter '+label.toLowerCase()+'.');
 if((multiline?/[^\P{Cc}\n]/u:/\p{Cc}/u).test(clean)||/[\u202a-\u202e\u2066-\u2069]/u.test(clean))throw Error(label+' contains unsupported control characters.');
 return clean;
};
function lines(source:string,group:string,required:boolean){
 if(source.length>1800)throw Error('Use up to 1,800 characters in '+group+'.');
 const records=source.split(/\r\n|\r|\n/).map(line=>line.trim()).filter(Boolean);
 if(required&&!records.length)throw Error('Enter at least one earnings line.');
 if(records.length>15)throw Error('Use at most 15 '+group+' lines.');
 const labels=new Set<string>();
 return records.map((record,i)=>{
  const cells=record.split('|'),line=group+' line '+(i+1);
  if(cells.length!==2)throw Error('Use “Label | amount” on '+line+'.');
  const label=safe(cells[0],line+' label',80),number=cells[1].trim();
  const key=label.toLowerCase();
  if(labels.has(key))throw Error('Duplicate label on '+line+'. Combine amounts or give them distinct labels.');
  labels.add(key);
  if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(number))throw Error('Enter a positive amount with up to two decimals on '+line+'.');
  const [whole,decimal='']=number.split('.');
  const minor=Number(whole)*100+Number(decimal.padEnd(2,'0'));
  if(minor===0)throw Error('Omit zero amounts from '+group+'.');
  return {label,minor};
 });
}
export function prepareSalarySlip(draft:PayDraft,sample=false){
 const employer=splitIssuer(safe(draft.employer,'Employer name',300,true,true)),employee=safe(draft.employee,'Employee name',100);
 const id=safe(draft.employeeId,'Employee reference',35,false);
 if(!/^(?:19\d\d|20\d\d|21\d\d|2200)-(0[1-9]|1[0-2])$/.test(draft.month))throw Error('Enter a valid pay month in YYYY-MM format (1900 to 2200).');
 if(!(payCurrencies as readonly string[]).includes(draft.currency))throw Error('Choose a supported currency.');
 const earnings=lines(draft.earnings,'earnings',true),deductions=lines(draft.deductions,'deductions',false);
 const gross=earnings.reduce((sum,row)=>sum+row.minor,0),deducted=deductions.reduce((sum,row)=>sum+row.minor,0),net=gross-deducted;
 if(net<0)throw Error('Deductions exceed earnings. Check the amounts before creating a salary slip.');
 const money=(value:number)=>moneyText(value,draft.currency);
 const optional=(value:string,label:string,limit=40)=>safe(value??'',label,limit,false);

 const facts=[['Employee',employee],['Emp ID',id],['Designation',optional(draft.designation,'designation')],['Department',optional(draft.department,'department')],
  ['PAN',optional(draft.pan,'PAN',20).toUpperCase()],['Bank',optional(draft.bank,'bank account')],['Days paid',optional(draft.daysPaid,'days paid',20)],['UAN',optional(draft.uan,'UAN',20)]]
  .filter(([,value])=>value);
 const parties=[];
 for(let i=0;i<facts.length;i+=4)parties.push(facts.slice(i,i+4).map(([label,value])=>({label:label as string,name:value as string,lines:[]})));

 const doc:BusinessDoc={
  title:'PAYSLIP',
  issuer:{name:employer.name,lines:employer.lines},
  meta:[{label:'Month',value:docMonth(draft.month)}],
  blocks:[
   ...parties.map(group=>({type:'parties' as const,parties:group})),
   {type:'split',
    left:{title:'Earnings',rows:earnings.map(row=>({label:row.label,value:amountText(row.minor,draft.currency)})),total:{label:'Gross earnings',value:amountText(gross,draft.currency)}},
    right:{title:'Deductions',rows:deductions.map(row=>({label:row.label,value:amountText(row.minor,draft.currency)})),total:{label:'Total deductions',value:amountText(deducted,draft.currency)}}},
   {type:'hero',amount:money(net),words:amountInWords(net,draft.currency),caption:'Net pay'},
   {type:'note',text:'This is a computer-generated payslip and needs no signature.'},
  ],
  sample,
  filename:'pdf-studio-salary-slip.pdf',
 };
 return {gross,deducted,net,amount:money(net),doc,filename:doc.filename};
}
