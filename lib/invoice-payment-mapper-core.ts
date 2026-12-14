// Private feasibility draft. Arithmetic over user inputs only; no bank/tax operations.
export type InvoiceAmount={customer:string;invoice:string;amount:string};
export type PaymentAmount={customer:string;payment:string;amount:string};
export type InvoiceAllocation={customer:string;payment:string;invoice:string;amount:string};
export type InvoiceMap={currency:string;invoices:readonly InvoiceAmount[];payments:readonly PaymentAmount[];allocations:readonly InvoiceAllocation[]};

export const invoiceCurrencies=['INR','USD','GBP','EUR','AUD','CAD'] as const;
const allowedCurrencies=new Set<string>(invoiceCurrencies);
export const MAX_INVOICE_ROWS=250;
export const MAX_INVOICE_ALLOCATIONS=500;

function id(value:string,description:string){
 if(!value||!value.trim()||value.trim()!==value||Array.from(value).length>48||
    /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}\ufffe\uffff]/u.test(value)){
  throw Error(description+' needs an ID of 1 to 48 visible characters without leading or trailing spaces.');
 }
 return value;
}
function minorUnits(original:string,description:string){
 if(!/^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?$/.test(original)){
  throw Error(description+' must be a positive amount with no currency symbol or thousands separator.');
 }
 const [digits,fraction='']=original.split('.');
 const amount=BigInt(digits)*BigInt(100)+BigInt(fraction.padEnd(2,'0'));
 if(amount===BigInt(0))throw Error(description+' must be greater than zero.');
 return amount;
}
export function amountText(n:bigint){return (n/BigInt(100)).toString()+'.'+(n%BigInt(100)).toString().padStart(2,'0');}
const key=(...parts:string[])=>JSON.stringify(parts);
function addUnique<K,V>(target:Map<K,V>,k:K,v:V,description:string){
 if(target.has(k))throw Error(description+' repeats an ID within the same customer.');
 target.set(k,v);
}

type Entry<Row>={row:Row;amount:bigint;used:bigint};
function indexRows<Row extends InvoiceAmount|PaymentAmount>(rows:readonly Row[],kind:'Invoice'|'Payment'){
 if(rows.length>MAX_INVOICE_ROWS)throw Error('Enter at most 250 '+kind.toLowerCase()+' records.');
 const index=new Map<string,Entry<Row>>();
 let total=BigInt(0);
 rows.forEach((row,i)=>{
  const at=kind+' row '+(i+1);
  const customer=id(row.customer,at+' customer'),reference=id('invoice' in row?row.invoice:row.payment,at);
  const amount=minorUnits(row.amount,at);
  addUnique(index,key(customer,reference),{row,amount,used:BigInt(0)},at);
  total+=amount;
 });
 return {index,total};
}
export const validateInvoiceRows=(rows:readonly InvoiceAmount[])=>{indexRows(rows,'Invoice');};
export const validatePaymentRows=(rows:readonly PaymentAmount[])=>{indexRows(rows,'Payment');};

/** Reject the whole map if an allocation overspends or links across customers. */
export function invoicePaymentReview(source:InvoiceMap){
 if(!allowedCurrencies.has(source.currency))throw Error('Choose one supported two-decimal currency.');
 if(!source.invoices.length||!source.payments.length||source.allocations.length>MAX_INVOICE_ALLOCATIONS){
  throw Error('Enter 1 to 250 invoices, 1 to 250 payments, and up to 500 allocations.');
 }
 const {index:invoices,total:invoiced}=indexRows(source.invoices,'Invoice');
 const {index:payments,total:received}=indexRows(source.payments,'Payment');
 let assigned=BigInt(0);
 const pairs=new Set<string>();
 const allocations=source.allocations.map((row,i)=>{
  const at='Allocation row '+(i+1);
  const customer=id(row.customer,at+' customer'),invoice=id(row.invoice,at+' invoice'),payment=id(row.payment,at+' payment');
  const invoiceRecord=invoices.get(key(customer,invoice)),paymentRecord=payments.get(key(customer,payment));
  if(!invoiceRecord||!paymentRecord)throw Error(at+' must link an invoice and payment belonging to the same specified customer.');
  const pair=key(customer,payment,invoice);
  if(pairs.has(pair))throw Error(at+' repeats a payment and invoice pair. Edit the earlier allocation instead.');
  pairs.add(pair);
  const amount=minorUnits(row.amount,at);
  if(paymentRecord.used+amount>paymentRecord.amount)throw Error(at+' exceeds the payment’s unallocated amount.');
  if(invoiceRecord.used+amount>invoiceRecord.amount)throw Error(at+' exceeds the invoice’s open balance.');
  invoiceRecord.used+=amount;
  paymentRecord.used+=amount;
  assigned+=amount;
  return {customer,invoice,payment,amount:amountText(amount)};
 });
 const inRows=Array.from(invoices.values(),({row,amount,used})=>({
  ...row,amount:amountText(amount),allocated:amountText(used),open:amountText(amount-used),
  status: used===BigInt(0)?'unpaid':used===amount?'paid':'partial',
 }));
 const payRows=Array.from(payments.values(),({row,amount,used})=>({
  ...row,amount:amountText(amount),allocated:amountText(used),remaining:amountText(amount-used),
  status: used===BigInt(0)?'unallocated':used===amount?'fully allocated':'partly allocated',
 }));
 return {currency:source.currency,invoices:inRows,payments:payRows,allocations,
  totals:{invoiced:amountText(invoiced),received:amountText(received),allocated:amountText(assigned),
   open:amountText(invoiced-assigned),unallocated:amountText(received-assigned)}};
}
