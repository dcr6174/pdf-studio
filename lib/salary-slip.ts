export const payCurrencies=['INR','USD','EUR','GBP','CAD','AUD'] as const;
export type PayDraft={employee:string;employeeId:string;employer:string;month:string;currency:string;earnings:string;deductions:string};
export const emptySalarySlip=():PayDraft=>({employee:'',employeeId:'',employer:'',month:'',currency:'INR',earnings:'',deductions:''});
export const salarySample:PayDraft={
 employee:'Nila Rao',employeeId:'TEAM-018',employer:'Cedar Workshop',month:'2026-05',currency:'INR',
 earnings:'Base pay | 35500.50\nShift allowance | 2249.75',deductions:'Employee contribution | 1500.25\nBenefits | 249.50',
};
const safe=(value:string,label:string,limit:number,required=true)=>{
 const clean=value.trim();
 if(clean.length>limit)throw Error(label+' is too long.');
 if(required&&!clean)throw Error('Enter '+label.toLowerCase()+'.');
 if(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(clean))throw Error(label+' contains unsupported control characters.');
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
export function prepareSalarySlip(draft:PayDraft){
 const employer=safe(draft.employer,'Employer name',100),employee=safe(draft.employee,'Employee name',100);
 const id=safe(draft.employeeId,'Employee reference',35,false);
 if(!/^(?:19\d\d|20\d\d|21\d\d|2200)-(0[1-9]|1[0-2])$/.test(draft.month))throw Error('Enter a valid pay month in YYYY-MM format (1900 to 2200).');
 if(!(payCurrencies as readonly string[]).includes(draft.currency))throw Error('Choose a supported currency.');
 const earnings=lines(draft.earnings,'earnings',true),deductions=lines(draft.deductions,'deductions',false);
 const gross=earnings.reduce((sum,row)=>sum+row.minor,0),deducted=deductions.reduce((sum,row)=>sum+row.minor,0),net=gross-deducted;
 if(net<0)throw Error('Deductions exceed earnings. Check the amounts before creating a salary slip.');
 const money=(value:number)=>draft.currency+' '+(value/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const row=(item:{label:string;minor:number})=>item.label+': '+money(item.minor);
 const text=['SALARY SLIP','Pay month: '+draft.month,'Employer: '+employer,'Employee: '+employee,...(id?['Employee reference: '+id]:[]),'','EARNINGS',...earnings.map(row),
  'Gross earnings: '+money(gross),'','DEDUCTIONS',...deductions.map(row),'Total deductions: '+money(deducted),'','Net pay: '+money(net)].join('\n');
 return {gross,deducted,net,amount:money(net),text,filename:'pdf-studio-salary-slip.pdf'};
}
