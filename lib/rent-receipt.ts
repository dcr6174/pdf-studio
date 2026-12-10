export const rentCurrencies=['INR','USD','EUR','GBP','CAD','AUD'] as const;
export type RentDraft={reference:string;tenant:string;landlord:string;property:string;start:string;end:string;received:string;amount:string;currency:string;method:string;note:string};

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
 return {reference:'',tenant:'',landlord:'',property:'',start:'',end:'',received:'',amount:'',currency:'INR',method:'',note:''};
}
export const rentSample:RentDraft={
 reference:'RENT-DEMO-052',tenant:'Anika Rao',landlord:'Cedar Lane Housing',property:'Flat 2B\n14 Cedar Lane',
 start:'2026-05-01',end:'2026-05-31',received:'2026-05-03',amount:'12500.00',currency:'INR',method:'Bank transfer',
 note:'Monthly rent for May only.',
};
export function prepareRentReceipt(draft:RentDraft){
 const reference=text(draft.reference,'Receipt reference',45,false);
 const tenant=text(draft.tenant,'Tenant name',100), landlord=text(draft.landlord,'Landlord or agent name',100);
 const property=text(draft.property,'Rental address and unit',300,true,true);
 const start=date(draft.start,'rental period start'),end=date(draft.end,'rental period end'),received=date(draft.received,'payment received');
 if(end<start)throw Error('The rental period end cannot be before its start.');
 if(!(rentCurrencies as readonly string[]).includes(draft.currency))throw Error('Choose a supported currency.');
 const number=draft.amount.trim();
 if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(number))throw Error('Enter the amount received, with up to two decimal places.');
 const [whole,fraction='']=number.split('.');
 const minor=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if(minor<=0)throw Error('Enter an amount received greater than zero.');
 const amount=draft.currency+' '+(minor/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const method=text(draft.method,'Payment method',80,false),note=text(draft.note,'Notes',400,false,true);
 const lines=['RENT RECEIPT',...(reference?['Receipt reference: '+reference]:[]),'Payment received: '+received,'Rental period: '+start+' to '+end,'',
  'Received from (tenant): '+tenant,'Received by (landlord or agent): '+landlord,'','RENTAL ADDRESS',property,'',
  'Amount received: '+amount,...(method?['Payment method: '+method]:[]),...(note?['','NOTES',note]:[]),'','Acknowledged by: ______________________________'];
 return {amount,text:lines.join('\n'),filename:'pdf-studio-rent-receipt.pdf'};
}
