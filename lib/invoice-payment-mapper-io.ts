import {parseReconcileCsv} from './csv-key-reconcile.ts';
import {invoicePaymentReview,type InvoiceAmount,type InvoiceMap,type PaymentAmount} from './invoice-payment-mapper-core.ts';

const MAX_CSV_BYTES=192*1024;
const columnName={invoices:'invoice',payments:'payment'} as const;
function importedCells(text:string,kind:keyof typeof columnName){
 if(text.length>MAX_CSV_BYTES||new TextEncoder().encode(text).byteLength>MAX_CSV_BYTES)throw Error('Choose a CSV up to 192 KiB.');
 const {headers,rows}=parseReconcileCsv(text);
 const expected=['customer',columnName[kind],'amount'];
 const indexes=expected.map(name=>headers.indexOf(name));
 if(headers.length!==expected.length||indexes.includes(-1))throw Error('Use exactly these CSV columns: '+expected.join(', ')+'.');
 if(rows.length<1||rows.length>250)throw Error('Use 1 to 250 records per CSV.');
 return rows.map(row=>indexes.map(index=>row[index]) as [string,string,string]);
}
export async function importInvoices(file:File):Promise<InvoiceAmount[]>{
 return importedCells(await decodeCsv(file),'invoices').map(([customer,invoice,amount])=>({customer,invoice,amount}));
}
export async function importPayments(file:File):Promise<PaymentAmount[]>{
 return importedCells(await decodeCsv(file),'payments').map(([customer,payment,amount])=>({customer,payment,amount}));
}
async function decodeCsv(file:File){
 if(file.size>MAX_CSV_BYTES)throw Error('Choose a CSV up to 192 KiB.');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Save your spreadsheet as UTF-8 CSV, then try again.');}
}

export async function exportInvoicePaymentReview(map:InvoiceMap,signal?:AbortSignal){
 signal?.throwIfAborted();
 const result=invoicePaymentReview(map);
 const {utils,write}=await import('xlsx');
 signal?.throwIfAborted();
 const book=utils.book_new();
 const add=(name:string,headers:string[],rows:(string|number)[][],money:number[])=>{
  const sheet=utils.aoa_to_sheet([headers,...rows]);
  // Enforce literal string cells even for IDs beginning with Excel formula characters.
  // Money has already been calculated in exact minor units and is within 15 digits.
  for(let r=0;r<rows.length;r++)for(let c=0;c<headers.length;c++){
   const address=utils.encode_cell({r:r+1,c});
   const v=rows[r][c];
   sheet[address]=typeof v==='string'?{t:'s',v}:{t:'n',v,z:money.includes(c)?'0.00':undefined};
  }
  sheet['!cols']=headers.map(header=>({wch:Math.max(16,header.length+3)}));
  utils.book_append_sheet(book,sheet,name);
 };
 add('Overview',['Review item','Amount','Currency'],[
  ['Invoiced',Number(result.totals.invoiced),result.currency],
  ['Received',Number(result.totals.received),result.currency],
  ['Allocated',Number(result.totals.allocated),result.currency],
  ['Open invoice balance',Number(result.totals.open),result.currency],
  ['Unallocated payments',Number(result.totals.unallocated),result.currency],
 ],[1]);
 add('Invoices',['Customer','Invoice','Amount','Allocated','Open','Status','Currency'],result.invoices.map(r=>[r.customer,r.invoice,Number(r.amount),Number(r.allocated),Number(r.open),r.status,result.currency]),[2,3,4]);
 add('Payments',['Customer','Payment','Amount','Allocated','Remaining','Status','Currency'],result.payments.map(r=>[r.customer,r.payment,Number(r.amount),Number(r.allocated),Number(r.remaining),r.status,result.currency]),[2,3,4]);
 add('Allocations',['Customer','Payment','Invoice','Amount','Currency'],result.allocations.map(r=>[r.customer,r.payment,r.invoice,Number(r.amount),result.currency]),[3]);
 const bytes=new Uint8Array(write(book,{bookType:'xlsx',type:'array',compression:true,bookSST:true}));
 signal?.throwIfAborted();
 return bytes;
}
