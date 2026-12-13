import {amountInWords, amountText, docDate, moneyText, splitIssuer, taxIdValue, type BusinessDoc, type DocBlock, type DocColumn, type DocRow, type DocTone} from './business-doc.ts';

export const businessDocuments=[
 {slug:'invoice',title:'Invoice generator',heading:'Invoice',description:'Create a PDF invoice with itemized charges, GST and payment details.'},
 {slug:'receipt',title:'Receipt generator',heading:'Payment receipt',description:'Record a payment and download a PDF receipt with an itemized breakdown.'},
 {slug:'quote',title:'Quote generator',heading:'Quotation',description:'Prepare a PDF quote with itemized prices, GST and an optional validity date.'},
 {slug:'purchase-order',title:'Purchase Order Maker',heading:'Purchase order',description:'Create a buyer-to-supplier purchase order with delivery details and an itemized PDF.'},
 {slug:'packing-slip',title:'Packing slip generator',heading:'Packing slip',description:'List shipment contents, SKUs and shipped quantities without showing prices.'},
] as const;
export type BusinessSlug=typeof businessDocuments[number]['slug'];
export const getBusinessDocument=(slug:string)=>businessDocuments.find(t=>t.slug===slug);
export const currencies=['INR','USD','EUR','GBP','CAD','AUD'] as const;
export const taxModes=[
 {value:'split',label:'CGST + SGST (within one state)'},
 {value:'igst',label:'IGST (across states)'},
 {value:'single',label:'One tax line'},
] as const;
export type TaxMode=typeof taxModes[number]['value'];
export type BusinessLine={name:string;quantity:string;price:string;code?:string;sku?:string;shipped?:string;tax?:string};
export type BusinessDraft={
 due?:string;discount?:string;deposit?:string;reference:string;date:string;validUntil:string;sender:string;recipient:string;notes:string;
 currency:string;tax:string;taxMode:TaxMode;paid:string;method:string;deliveryBy?:string;shipTo?:string;shipping?:string;
 bankName:string;bankAccount:string;bankIfsc:string;bankUpi:string;terms:string;project:string;
 lines:BusinessLine[];
};
export const blankLine=():BusinessLine=>({name:'',quantity:'1',price:''});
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
export function formatBusinessMoney(minorValue:number,currency:string){
 return moneyText(minorValue,currency);
}
// Keep both factors below the safe integer limit even at the largest invoice.
function percentage(amount:number,basisPoints:number){
 return Math.floor(amount/10000)*basisPoints+Math.round((amount%10000)*basisPoints/10000);
}

type Totals={subtotal:number;discount:number;tax:number;paid:number;balance:number;amounts:number[];shipping:number;rows:{label:string;value:string}[]};

function taxRows(mode:TaxMode,basisPoints:number,base:number,currency:string){
 const rate=(basisPoints/100).toFixed(basisPoints%100===0?0:2)+'%';
 if(mode==='split'&&currency==='INR'){
  const half=Math.floor(basisPoints/2);
  const cgst=percentage(base,half);
  return [{label:'CGST @ '+(half/100).toFixed(half%100===0?0:2)+'%',value:cgst},{label:'SGST @ '+(half/100).toFixed(half%100===0?0:2)+'%',value:cgst}];
 }
 return [{label:(mode==='igst'?'IGST @ ':'GST @ ')+rate,value:percentage(base,basisPoints)}];
}

const badge=(row:DocRow,tag:string,tone:DocTone):DocRow=>({...row,tag,tagTone:tone});

export function prepareBusinessDocument(slug:BusinessSlug,v:BusinessDraft,sample=false){
 const type=getBusinessDocument(slug);
 if(!type)throw Error('Unknown document type.');
 const isPurchase=slug==='purchase-order';
 const isPacking=slug==='packing-slip';
 const reference=safeText(v.reference,isPurchase?'PO number':'Reference',50);
 const issued=dateValue(v.date,'issue date');
 const sender=safeText(v.sender,isPurchase?'Buyer name and details':'From name and details',300,true,true);
 const recipient=safeText(v.recipient,isPurchase?'Supplier name and details':'Recipient name and details',300,true,true);
 const notes=safeText(v.notes,'Notes',600,false,true);
 const terms=safeText(v.terms??'','Payment terms',300,false,true);
 const project=safeText(v.project??'','Project or order name',80,false);
 const currency=v.currency;
 if(!isPacking&&!(currencies as readonly string[]).includes(currency))throw Error('Choose a supported currency.');
 const taxMode:TaxMode=(taxModes.some(mode=>mode.value===v.taxMode)?v.taxMode:'split') as TaxMode;
 const money=(value:number)=>moneyText(value,currency);

 const issuer=splitIssuer(sender);
 const meta:{label:string;value:string}[]=[
  {label:isPacking?'Order':'No.',value:reference},
  {label:isPacking?'Shipped':'Date',value:docDate(issued)},
 ];
 let due='';
 if(slug==='invoice'&&v.due){
  due=dateValue(v.due,'due date');
  if(due<issued)throw Error('The due date cannot be before the issue date.');
  meta.push({label:'Due',value:docDate(due)});
 }
 if(slug==='quote'){
  const validity=dateValue(v.validUntil,'validity date',true);
  if(validity&&validity<issued)throw Error('The validity date cannot be before the issue date.');
  if(validity)meta.push({label:'Valid till',value:docDate(validity)});
 }
 if(isPurchase){
  const delivery=dateValue(v.deliveryBy??'','requested delivery date',true);
  if(delivery&&delivery<issued)throw Error('The requested delivery date cannot be before the order date.');
  if(delivery)meta.push({label:'Delivery',value:docDate(delivery)});
 }

 const blocks:DocBlock[]=[];
 let totals:Totals|undefined;
 let total:number|undefined;

 const bank=[v.bankName?.trim(),v.bankAccount?.trim()].filter(Boolean);
 const bankParty={label:'Pay to',name:bank.length?bank[0]+(bank[1]?' · A/c '+bank[1]:''):'',lines:[
  ...(v.bankIfsc?.trim()?['IFSC '+v.bankIfsc.trim()]:[]),
  ...(v.bankUpi?.trim()?['UPI '+v.bankUpi.trim()]:[]),
 ]};
 const hasBank=bank.length>0||bankParty.lines.length>0;

 const parties:DocBlock[]=[];
 if(isPurchase){
  const delivery=dateValue(v.deliveryBy??'','requested delivery date',true);
  const destination=safeText(v.shipTo??'','delivery destination',300,true,true);
  const deliver=splitIssuer(destination);
  parties.push({type:'parties',parties:[
   {label:'Supplier',name:splitIssuer(recipient).name,lines:splitIssuer(recipient).lines},
   {label:'Ship to',name:deliver.name,lines:deliver.lines},
   {label:'Delivery',name:delivery?docDate(delivery):'As agreed',lines:[v.terms?.trim()?'Terms: '+v.terms.trim():'']},
  ]});
 }else if(isPacking){
  const from=splitIssuer(sender),to=splitIssuer(recipient);
  parties.push({type:'parties',parties:[{label:'Ship from',name:from.name,lines:from.lines},{label:'Ship to',name:to.name,lines:to.lines}]});
 }else if(slug==='receipt'){
  const from=splitIssuer(recipient);
  const method=safeText(v.method,'Payment method',100,false);
  parties.push({type:'parties',parties:[
   {label:'Received from',name:from.name,lines:from.lines},
   {label:'Payment',name:method||'Payment received',lines:[docDate(issued)]},
  ]});
 }else if(slug==='invoice'&&hasBank){
  const to=splitIssuer(recipient);
  parties.push({type:'parties',parties:[{label:'Bill to',name:to.name,lines:to.lines},bankParty]});
 }else{
  const to=splitIssuer(recipient);
  parties.push({type:'parties',parties:[{label:slug==='quote'?'Prepared for':'Bill to',name:to.name,lines:to.lines}]});
 }

 const lines=v.lines.filter(item=>item.name.trim()||item.price.trim()||item.code?.trim()||item.sku?.trim());
 const amounts:number[]=[];
 let subtotal=0;

 if(slug==='receipt'&&!lines.length){
  const paid=minor(v.paid,'amount received',100000000);
  if(paid<=0)throw Error('Enter an amount received greater than zero.');
  total=paid;
  blocks.push({type:'hero',amount:money(paid),words:amountInWords(paid,currency),caption:docDate(issued)});
 }else{
  if(!Array.isArray(v.lines)||lines.length<1||lines.length>20)throw Error('Enter between 1 and 20 line items.');
  if(isPacking){
   const rows:DocRow[]=lines.map((item,index)=>{
    const label='Item '+(index+1);
    const name=safeText(item.name,label+' description',140);
    if(!/^\d{1,4}$/.test(item.quantity)||Number(item.quantity)<1)throw Error(label+' quantity must be a whole number from 1 to 9,999.');
    const shipped=item.shipped?.trim()?item.shipped.trim():item.quantity;
    if(!/^\d{1,4}$/.test(shipped)||Number(shipped)>Number(item.quantity))throw Error(label+' shipped quantity must be a whole number from 0 to the ordered quantity.');
    return badge({cells:[String(index+1),name,item.sku?.trim()||'—',String(Number(item.quantity)),String(Number(shipped))]},Number(shipped)<Number(item.quantity)?'Back-order':'',Number(shipped)<Number(item.quantity)?'amber':'slate');
   });
   const ordered=lines.reduce((sum,item)=>sum+Number(item.quantity),0),shipped=lines.reduce((sum,item)=>sum+Number(item.shipped?.trim()||item.quantity),0);
   blocks.push({type:'table',columns:[{label:'#',width:5},{label:'Item',width:55},{label:'SKU',width:20},{label:'Ordered',width:12,align:'right'},{label:'Shipped',width:12,align:'right'}],rows});
   blocks.push({type:'stats',items:[{label:'Items ordered',value:String(ordered),tone:'slate'},{label:'Items in this box',value:shipped+' of '+ordered,tone:'accent'}]});
  }else{
   const columns:DocColumn[]=slug==='invoice'
    ?[{label:'#',width:5},{label:'Description',width:49},...(lines.some(item=>item.code?.trim())?[{label:'SAC',width:13,align:'right' as const}]:[]),{label:'Qty',width:8,align:'right'},{label:'Rate',width:16,align:'right'},{label:'Amount',width:18,align:'right'}]
    :[{label:'#',width:5},{label:'Description',width:59},{label:'Qty',width:9,align:'right'},{label:'Unit price',width:17,align:'right'},{label:'Amount',width:19,align:'right'}];
   const rows:DocRow[]=lines.map((item,index)=>{
    const label='Item '+(index+1);
    const name=safeText(item.name,label+' description',140);
    if(!/^\d{1,4}$/.test(item.quantity)||Number(item.quantity)<1)throw Error(label+' quantity must be a whole number from 1 to 9,999.');
    const quantity=Number(item.quantity);
    const unit=minor(item.price,label.toLowerCase()+' unit price',100000000);
    const extension=quantity*unit;
    subtotal+=extension;
    amounts.push(extension);
    if(slug==='invoice'){
     const code=item.code?.trim()||'—';
     return {cells:[String(index+1),name,code,String(quantity),amountText(unit,currency),amountText(extension,currency)]};
    }
    return {cells:[String(index+1),name,String(quantity),amountText(unit,currency),amountText(extension,currency)]};
   });
   blocks.push({type:'table',columns,rows});
  }

  if(!isPacking){
   const basisPoints=minor(v.tax,'tax rate',10000);
   const discount=slug==='invoice'?percentage(subtotal,minor(v.discount||'0','discount',10000)):0;
   const base=subtotal-discount;
   let taxRowsOut:{label:string;value:number}[];
   if(slug==='receipt'&&lines.some(item=>item.tax?.trim())){
    // A receipt can mix rates (goods and services); group the line amounts by rate.
    const groups=new Map<number,number>();
    lines.forEach((item,index)=>{
     const rate=item.tax?.trim()?minor(item.tax,`item ${index+1} GST rate`,10000):0;
     groups.set(rate,(groups.get(rate)??0)+amounts[index]);
    });
    taxRowsOut=[...groups.entries()].filter(([rate])=>rate>0).sort((a,b)=>a[0]-b[0]).map(([rate,amount])=>({label:'GST @ '+(rate/100).toFixed(rate%100===0?0:2)+'%',value:percentage(amount,rate)}));
   }else{
    taxRowsOut=taxRows(taxMode,basisPoints,base,currency);
   }
   const tax=taxRowsOut.reduce((sum,row)=>sum+row.value,0);
   const shipping=isPurchase?minor(v.shipping?.trim()||'0','shipping charge',100000000):0;
   const computed=base+tax+shipping;
   total=slug==='receipt'?minor(v.paid,'amount received',100000000):computed;
   const rows=taxRowsOut.map(row=>({label:row.label,value:money(row.value)}));
   if(discount)rows.unshift({label:'Discount ('+v.discount+'%)',value:'−'+money(discount)});
   rows.unshift({label:'Subtotal',value:money(subtotal)});
   if(shipping)rows.push({label:'Shipping',value:money(shipping)});
   let paid=0,balance=computed;
   if(slug==='receipt'){
    paid=total;
    if(paid<=0)throw Error('Enter an amount received greater than zero.');
    balance=paid-computed;
   }
   if(slug==='invoice'){
    paid=minor(v.deposit||'0','amount paid',999999999);
    if(paid>computed)throw Error('Amount paid cannot exceed the invoice total.');
    balance=computed-paid;
    if(paid)rows.push({label:'Total',value:money(computed)},{label:'Paid',value:money(paid)});
   }
   if(slug==='receipt')rows.push({label:'Amount paid',value:money(paid)},{label:'Balance due',value:money(Math.max(balance,0))});
   const grandLabel=slug==='invoice'?(paid?'Balance due':'Total due'):slug==='quote'?'Quoted total':slug==='receipt'?(balance>0?'Balance due':'Amount paid'):'PO total';
   const grandValue=slug==='receipt'?(balance>0?balance:paid):slug==='invoice'?balance:computed;
   blocks.push({type:'totals',rows,grand:{label:grandLabel,value:money(grandValue)},words:amountInWords(slug==='receipt'?paid:grandValue,currency)});
   totals={subtotal,discount,tax,paid,balance,amounts,shipping,rows:rows.map(row=>({label:row.label,value:row.value}))};
  }
 }

 const docBlocks:DocBlock[]=[...parties,...blocks];
 const noteText=[terms,notes].filter(Boolean).join('\n');
 if(noteText)docBlocks.push({type:'note',text:noteText});
 if(slug==='invoice'||slug==='quote')docBlocks.push({type:'signatures',items:slug==='quote'?[{title:'Customer acceptance',sub:'Sign & date'},{title:'For '+issuer.name,sub:'Authorised signatory'}]:[{title:'For '+issuer.name,sub:'Authorised signatory'}]});
 if(isPurchase)docBlocks.push({type:'signatures',items:[{title:'Approved by',sub:'Purchase manager'}]});
 if(isPacking)docBlocks.push({type:'signatures',items:[{title:'Packed by'},{title:'Checked by'}]});
 if(slug==='receipt')docBlocks.push({type:'signatures',items:[{title:'Received by',sub:'Signature'}]});

 const doc:BusinessDoc={
  title:isPurchase?'PURCHASE ORDER':slug==='quote'?'QUOTATION':slug==='packing-slip'?'PACKING SLIP':slug==='receipt'?'RECEIPT':'INVOICE',
  issuer:{name:issuer.name,lines:issuer.lines},
  meta,
  blocks:docBlocks,
  sample,
  filename:'pdf-studio-'+slug+'.pdf',
 };

 const summary=total===undefined?null:money(total);
 return {doc,totals,total,formattedTotal:summary,issuer,taxId:taxIdValue(issuer.lines.find(line=>/^gstin/i.test(line))),project,filename:doc.filename};
}
export function freshBusinessDraft():BusinessDraft{
 return {reference:'',date:'',validUntil:'',sender:'',recipient:'',notes:'',currency:'INR',tax:'0',taxMode:'split',paid:'',method:'',bankName:'',bankAccount:'',bankIfsc:'',bankUpi:'',terms:'',project:'',lines:[blankLine()]};
}
export function sampleBusinessDraft(slug:BusinessSlug='invoice'):BusinessDraft{
 const base=freshBusinessDraft();
 if(slug==='receipt')return {...base,reference:'RCPT-00893',date:'2026-12-12',currency:'INR',paid:'3580.00',method:'UPI · Google Pay',tax:'0',
  sender:'Brewline Coffee Roasters\nLane 7, Koregaon Park, Pune 411001\nGSTIN 27AAKFB3390Q1Z2',
  recipient:'Ananya Iyer\nananya.iyer@example.com\nCustomer since 2024',
  notes:'Thanks for brewing with us! Keep this receipt for returns within 7 days on unopened items.',
  lines:[{name:'Chikmagalur Estate, medium roast 250 g',quantity:'2',price:'650.00',tax:'5'},{name:'Cold brew concentrate, 1 L',quantity:'1',price:'480.00',tax:'5'},{name:'Glass French press, 600 ml',quantity:'1',price:'1450.00',tax:'18'}]};
 if(slug==='quote')return {...base,reference:'QT-2026-311',date:'2026-12-10',validUntil:'2027-01-09',currency:'INR',tax:'18',taxMode:'single',project:'Kitchen + wardrobe fit-out',
  sender:'Northpeak Interiors\nUnit 4, Baner Road, Pune 411045\nGSTIN 27AAQFN5521H1Z9',
  recipient:'Rohan & Meera Kapoor\nFlat 1204, Skyline Towers\nWakad, Pune 411057',
  terms:'50% advance to start · 40% on delivery · 10% after handover. 5-year warranty on hardware. Prices hold till 9 Jan 2027.',
  lines:[{name:'Modular L-shaped kitchen, 10 ft, BWP ply, soft-close',quantity:'1',price:'185000.00',code:'995411'},{name:'Sliding wardrobe, 7 ft, laminate + mirror',quantity:'2',price:'68000.00',code:'995411'},{name:'Installation, site work & debris removal',quantity:'1',price:'15000.00',code:'995411'}]};
 if(slug==='purchase-order')return {...base,reference:'PO-ST-0458',date:'2026-12-11',deliveryBy:'2026-12-18',currency:'INR',tax:'18',taxMode:'igst',terms:'Net 30',
  sender:'Saffron Table Restaurants\nPlot 21, Sector 29, Gurugram 122001\nGSTIN 06AAICS8810L1Z4',
  recipient:'Steelcraft Kitchen Equipment\nB-14, Okhla Phase II\nNew Delhi 110020',
  shipTo:'Saffron Table, Sector 29\nPlot 21, Gurugram 122001\nKitchen service gate',
  notes:'Quote PO-ST-0458 on your invoice and delivery challan. Installation and a staff demo are included in the price.',
  lines:[{name:'Commercial 4-burner range, stainless steel',quantity:'1',price:'42000.00',code:'732111'},{name:'Tandoor, stainless steel, medium',quantity:'1',price:'38500.00',code:'732111'},{name:'Under-counter chiller, 2-door',quantity:'2',price:'31000.00',code:'841810'}]};
 if(slug==='packing-slip')return {...base,reference:'IL-20871',date:'2026-12-12',currency:'INR',
  sender:'Indigo Loom Handcrafts\n22, Johari Bazaar, Jaipur 302003\nhello@indigoloom.example',
  recipient:'Priya Menon\n41/2101, Panampilly Nagar\nKochi, Kerala 682036',
  notes:'The dhurrie is on back-order and ships separately by 22 Dec at no extra cost. Please check contents against this slip on arrival.',
  lines:[{name:'Block-print cotton bedsheet, double',quantity:'2',price:'',sku:'IL-BS-204',shipped:'2'},{name:'Indigo cushion covers, set of 5',quantity:'1',price:'',sku:'IL-CC-511',shipped:'1'},{name:'Blue pottery mug, 350 ml',quantity:'4',price:'',sku:'IL-MG-032',shipped:'4'},{name:'Hand-woven dhurrie, 4 × 6 ft',quantity:'1',price:'',sku:'IL-DH-118',shipped:'0'}]};
 return {...base,reference:'INV-2026-0147',date:'2026-12-13',due:'2026-12-28',
  sender:'Lumen & Co. Design Studio\n12, 4th Cross, Indiranagar, Bengaluru 560038\nGSTIN 29AALFL4821K1Z3',
  recipient:'Kesar Foods Pvt. Ltd.\n88 Residency Road, Bengaluru 560025\nGSTIN 29AACCK7712M1Z8',
  notes:'Thank you for the work!',terms:'Payment due within 15 days. Late payments attract 1.5% interest a month.',
  bankName:'HDFC Bank',bankAccount:'502000417783',bankIfsc:'HDFC0001234',bankUpi:'lumenco@hdfcbank',
  tax:'18',taxMode:'split',project:'Brand and packaging design',
  lines:[{name:'Brand identity design',quantity:'1',price:'45000.00',code:'998391'},{name:'Packaging design (3 SKUs)',quantity:'3',price:'12000.00',code:'998391'},{name:'Social media launch kit',quantity:'1',price:'9000.00',code:'998391'}]};
}
