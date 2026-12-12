export const businessDocuments=[
 {slug:'invoice',title:'Invoice generator',heading:'Invoice',description:'Create a PDF invoice with itemized charges and a manual tax rate.'},
 {slug:'receipt',title:'Receipt generator',heading:'Payment receipt',description:'Record a payment and download a simple PDF receipt.'},
 {slug:'quote',title:'Quote generator',heading:'Quote',description:'Prepare a PDF quote with itemized prices and an optional validity date.'},
 {slug:'purchase-order',title:'Purchase Order Maker',heading:'Purchase order',description:'Create a buyer-to-supplier purchase order with delivery details and an itemized PDF.'},
 {slug:'packing-slip',title:'Packing slip generator',heading:'Packing slip',description:'List shipment contents and quantities without showing prices.'},
] as const;
export type BusinessSlug=typeof businessDocuments[number]['slug'];
export const getBusinessDocument=(slug:string)=>businessDocuments.find(t=>t.slug===slug);
export const currencies=['INR','USD','EUR','GBP','CAD','AUD'] as const;
export type BusinessDraft={due?:string;discount?:string;deposit?:string;reference:string;date:string;validUntil:string;sender:string;recipient:string;notes:string;currency:string;tax:string;paid:string;method:string;deliveryBy?:string;shipTo?:string;shipping?:string;lines:{name:string;quantity:string;price:string}[]};
export const blankLine=()=>({name:'',quantity:'1',price:''});
function safeText(value:string,label:string,limit:number,required=true,multiline=false){
 if(typeof value!=='string'||value.length>limit)throw Error(label+' must be at most '+limit+' characters.');
 const text=value.trim().replace(/\r\n?/g,'\n');
 if(required&&!text)throw Error('Enter '+label.toLowerCase()+'.');
 if((multiline?/[^\P{Cc}\n\t]/u:/\p{Cc}/u).test(text)||/[\u202a-\u202e\u2066-\u2069]/u.test(text))throw Error(label+' contains unsupported control characters.');
 return text;
}
function dateValue(value:string,label:string,optional=false){
 if(optional&&!value)return '';
 const date=new Date(value+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(date.valueOf())||date.toISOString().slice(0,10)!==value||value<'1900-01-01'||value>'2200-12-31')throw Error('Enter a valid '+label+' from 1900 to 2200.');
 return value;
}
function minor(value:string,label:string,max:number){
 if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(value))throw Error('Enter '+label+' with up to two decimal places.');
 const [whole,decimal='']=value.split('.'),amount=Number(whole)*100+Number(decimal.padEnd(2,'0'));
 if(amount>max)throw Error('The '+label+' exceeds the supported limit.');
 return amount;
}
export function formatBusinessMoney(minor:number,currency:string){
 return currency+' '+(minor/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
}
// Keep both factors below the safe integer limit even at the largest invoice.
function percentage(amount:number,basisPoints:number){
 return Math.floor(amount/10000)*basisPoints+Math.round((amount%10000)*basisPoints/10000);
}
export function prepareBusinessDocument(slug:BusinessSlug,v:BusinessDraft){
 const type=getBusinessDocument(slug);
 if(!type)throw Error('Unknown document type.');
 const isPurchase=slug==='purchase-order';
 const reference=safeText(v.reference,isPurchase?'PO number':'Reference',50);
 const issued=dateValue(v.date,'issue date');
 const sender=safeText(v.sender,isPurchase?'Buyer name and details':'From name and details',300,true,true);
 const recipient=safeText(v.recipient,isPurchase?'Supplier name and details':'Recipient name and details',300,true,true);
 const notes=safeText(v.notes,'Notes',600,false,true);
 const currency=v.currency;
 if(slug!=='packing-slip'&&!(currencies as readonly string[]).includes(currency))throw Error('Choose a supported currency.');
 const lines=[type.heading.toUpperCase(),(isPurchase?'PO number: ':'Reference: ')+reference,(isPurchase?'Order date: ':'Date: ')+issued];
 let total:number|undefined;
 let invoice:undefined|{subtotal:number;discount:number;tax:number;paid:number;balance:number;amounts:number[]};
 const amounts:number[]=[];
 if(slug==='invoice'&&v.due){
  const due=dateValue(v.due,'due date');
  if(due<issued)throw Error('The due date cannot be before the issue date.');
  lines.push('Due: '+due);
 }
 if(slug==='quote'){
  const validity=dateValue(v.validUntil,'validity date',true);
  if(validity&&validity<issued)throw Error('The validity date cannot be before the issue date.');
  if(validity)lines.push('Valid until: '+validity);
 }
 if(isPurchase){
  const delivery=dateValue(v.deliveryBy??'','requested delivery date',true);
  if(delivery&&delivery<issued)throw Error('The requested delivery date cannot be before the order date.');
  const destination=safeText(v.shipTo??'','delivery destination',300,true,true);
  if(delivery)lines.push('Requested delivery: '+delivery);
  lines.push('','BUYER',sender,'','SUPPLIER',recipient,'','DELIVER TO',destination,'');
 }else lines.push('',slug==='packing-slip'?'SHIP FROM':'FROM',sender,'',slug==='packing-slip'?'SHIP TO':'TO',recipient,'');
 const money=(value:number)=>formatBusinessMoney(value,currency);
 if(slug==='receipt'){
  total=minor(v.paid,'amount received',100000000);
  if(total<=0)throw Error('Enter an amount received greater than zero.');
  const method=safeText(v.method,'Payment method',100,false);
  lines.push('PAYMENT RECEIVED',money(total));
  if(method)lines.push('Method: '+method);
 }else{
  if(!Array.isArray(v.lines)||v.lines.length<1||v.lines.length>20)throw Error('Enter between 1 and 20 line items.');
  let subtotal=0;
  lines.push(slug==='packing-slip'?'CONTENTS':'ITEMS');
  for(const [i,item] of v.lines.entries()){
   const label='Item '+(i+1);
   const name=safeText(item.name,label+' description',140);
   if(!/^\d{1,4}$/.test(item.quantity)||Number(item.quantity)<1)throw Error(label+' quantity must be a whole number from 1 to 9,999.');
   const quantity=Number(item.quantity);
   lines.push((i+1)+'. '+name);
   if(slug==='packing-slip')lines.push('     Quantity: '+quantity);
   else{
    const unit=minor(item.price,label.toLowerCase()+' unit price',100000000);
    const extension=quantity*unit;subtotal+=extension;amounts.push(extension);
    lines.push('     '+quantity+' × '+money(unit)+' = '+money(extension));
   }
  }
  if(slug!=='packing-slip'){
   const basisPoints=minor(v.tax,'tax rate',10000);
   const discount=slug==='invoice'?percentage(subtotal,minor(v.discount||'0','discount',10000)):0;
   const tax=percentage(subtotal-discount,basisPoints);
   const shipping=isPurchase?minor(v.shipping?.trim()||'0','shipping charge',100000000):0;
   total=subtotal-discount+tax+shipping;
   lines.push('','Subtotal: '+money(subtotal));
   if(discount)lines.push('Discount: -'+money(discount));
   lines.push('Tax ('+(basisPoints/100).toFixed(2)+'%): '+money(tax));
   if(slug==='invoice'){
    const paid=minor(v.deposit||'0','amount paid',999999999);
    if(paid>total)throw Error('Amount paid cannot exceed the invoice total.');
    invoice={subtotal,discount,tax,paid,balance:total-paid,amounts};
   }
   if(isPurchase)lines.push('Shipping: '+money(shipping));
   lines.push((isPurchase?'Order total: ':'Total: ')+money(total));
   if(invoice?.paid)lines.push('Paid: '+money(invoice.paid),'Balance due: '+money(invoice.balance));
  }
 }
 if(notes)lines.push('',isPurchase?'DELIVERY INSTRUCTIONS':'NOTES',notes);
 return {invoice,text:lines.join('\n'),total,formattedTotal:total===undefined?null:money(total),filename:'pdf-studio-'+slug+'.pdf'};
}
export function freshBusinessDraft():BusinessDraft{
 return {reference:'',date:'',validUntil:'',sender:'',recipient:'',notes:'',currency:'INR',tax:'0',paid:'',method:'',lines:[blankLine()]};
}
export function sampleBusinessDraft():BusinessDraft{
 return {...freshBusinessDraft(),reference:'DEMO-001',date:'2026-04-15',sender:'North Wind Studio\n12 Market Street',recipient:'Bluebird Workshop\n24 Oak Street',notes:'Thank you for working with us.',validUntil:'2026-05-01',paid:'375.00',method:'Bank transfer',lines:[{name:'Design consultation',quantity:'2',price:'125.00'},{name:'Printed proof',quantity:'1',price:'125.00'}]};
}
