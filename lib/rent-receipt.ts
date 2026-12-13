import {amountInWords, amountText, docDate, moneyText, splitIssuer, type BusinessDoc} from './business-doc.ts';

export const rentCurrencies=['INR','USD','EUR','GBP','CAD','AUD'] as const;
export type RentDraft={reference:string;tenant:string;landlord:string;property:string;tenantAddress:string;start:string;end:string;received:string;amount:string;currency:string;method:string;pan:string;note:string};

function text(value:string,label:string,max:number,required=true,multiline=false){
 const clean=value.trim().replace(/\r\n?/g,'\n');
 if(clean.length>max)throw Error(label+' must be '+max+' characters or fewer.');
 if(required&&!clean)throw Error('Enter '+label.toLowerCase()+'.');
 if((multiline?/[^\P{Cc}\n\t]/u:/\p{Cc}/u).test(clean)||/[\u202a-\u202e\u2066-\u2069]/u.test(clean))throw Error(label+' contains unsupported control characters.');
 return clean;
}
function date(value:string,label:string){
 const parsed=new Date(value+'T00:00:00Z');
 if(!/^\d{4}-\d\d-\d\d$/.test(value)||!Number.isFinite(parsed.valueOf())||parsed.toISOString().slice(0,10)!==value||value<'1900-01-01'||value>'2200-12-31')throw Error('Enter a real date for '+label+'.');
 return value;
}
export function blankRentReceipt():RentDraft{
 return {reference:'',tenant:'',landlord:'',property:'',tenantAddress:'',start:'',end:'',received:'',amount:'',currency:'INR',method:'',pan:'',note:''};
}
export const rentSample:RentDraft={
 reference:'RR-2026-12',tenant:'Karthik Rao',landlord:'Suresh Nair',property:'Flat 302, Palm Grove Apartments, 14th Main, HSR Layout Sector 2, Bengaluru 560102',
 tenantAddress:'Flat 302, Palm Grove Apts',start:'2026-12-01',end:'2026-12-31',received:'2026-12-03',amount:'28000.00',currency:'INR',
 method:'NEFT · 3 Dec 2026',pan:'ABKPN4821Q',note:'Valid for HRA claim. Landlord PAN is shown since yearly rent is over ₹1,00,000.',
};

export function prepareRentReceipt(draft:RentDraft,sample=false){
 const reference=text(draft.reference,'Receipt reference',45,false);
 const tenant=text(draft.tenant,'Tenant name',100), landlord=text(draft.landlord,'Landlord or agent name',100);
 const property=text(draft.property,'Rental address and unit',300,true,true);
 const tenantAddress=text(draft.tenantAddress??'','Tenant address',200,false,true);
 const start=date(draft.start,'rental period start'),end=date(draft.end,'rental period end'),received=date(draft.received,'payment received');
 if(end<start)throw Error('The rental period end cannot be before its start.');
 if(!(rentCurrencies as readonly string[]).includes(draft.currency))throw Error('Choose a supported currency.');
 const number=draft.amount.trim();
 if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(number))throw Error('Enter the amount received, with up to two decimal places.');
 const [whole,fraction='']=number.split('.');
 const minor=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if(minor<=0)throw Error('Enter an amount received greater than zero.');
 const amount=moneyText(minor,draft.currency);
 const method=text(draft.method,'Payment method',80,false),note=text(draft.note,'Notes',400,false,true),pan=text(draft.pan??'','Landlord PAN',20,false).toUpperCase();

 const doc:BusinessDoc={
  title:'RENT RECEIPT',
  issuer:{name:landlord,lines:property.split('\n').map(line=>line.trim()).filter(Boolean).slice(0,3)},
  meta:[{label:'No.',value:reference||'—'},{label:'Date',value:docDate(received)}],
  blocks:[
   {type:'hero',amount,words:amountInWords(minor,draft.currency),caption:'Rent for '+docDate(start)+' to '+docDate(end)},
   {type:'statement',text:'Received with thanks from '+tenant+' the sum of '+amount+' towards rent for '+property.replace(/\n/g,' ')+' for the period '+docDate(start)+' to '+docDate(end)+'.'},
   {type:'parties',parties:[
    {label:'Tenant',name:tenant,lines:tenantAddress.split('\n').filter(Boolean)},
    {label:'Landlord',name:landlord,lines:[...(pan?['PAN '+pan]:[])]},
    {label:'Paid by',name:method||'Rent payment',lines:[docDate(received)]},
   ]},
   ...(note?[{type:'note' as const,text:note}]:[]),
   {type:'signatures',items:[{title:landlord,sub:'Landlord signature',stamp:true}]},
  ],
  sample,
  filename:'pdf-studio-rent-receipt.pdf',
 };
 return {amount,doc,minor,filename:doc.filename};
}
