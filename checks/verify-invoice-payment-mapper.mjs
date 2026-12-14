import assert from 'node:assert/strict';
import {invoicePaymentReview} from '../lib/invoice-payment-mapper-core.ts';

const customer='C-07';
const inv=(invoice,amount)=>({customer,invoice,amount});
const pay=(payment,amount)=>({customer,payment,amount});
const assign=(payment,invoice,amount)=>({customer,invoice,payment,amount});
const once={currency:'INR',invoices:[inv('007','750'),inv('008','500')],payments:[pay('P01','1200')],allocations:[assign('P01','007','750'),assign('P01','008','450')]};
const first=invoicePaymentReview(once);
assert.deepEqual(first.totals,{invoiced:'1250.00',received:'1200.00',allocated:'1200.00',open:'50.00',unallocated:'0.00'});
assert.deepEqual(first.invoices.map(i=>[i.invoice,i.status,i.open]),[['007','paid','0.00'],['008','partial','50.00']]);
const installments={currency:'GBP',invoices:[inv('007','200')],payments:[1,2,3,4].map(i=>pay('P0'+i,'50')),allocations:[1,2,3,4].map(i=>assign('P0'+i,'007','50'))};
const second=invoicePaymentReview(installments);
assert.equal(second.invoices[0].status,'paid');
assert.equal(second.allocations.length,4);
assert.equal(second.totals.allocated,'200.00');
assert.equal(second.totals.open,'0.00');
assert.equal(invoicePaymentReview({...once,allocations:[]}).totals.unallocated,'1200.00');
const cents={currency:'USD',invoices:[inv('001','0.30')],payments:[pay('01','0.1'),pay('02','0.2')],allocations:[assign('01','001','0.10'),assign('02','001','0.20')]};
assert.equal(invoicePaymentReview(cents).invoices[0].open,'0.00');
for(const [mutation,msg] of [
 [{currency:'JPY'},/currency/],
 [{invoices:[...once.invoices,once.invoices[0]]},/repeats/],
 [{payments:[...once.payments,once.payments[0]]},/repeats/],
 [{allocations:[...once.allocations,once.allocations[0]]},/repeats/],
 [{allocations:[assign('P01','008','500.01')]},/invoice/],
 [{allocations:[assign('P01','007','1200.01')]},/payment/],
 [{allocations:[{...once.allocations[0],customer:'other'}]},/same specified customer/],
 [{payments:[pay('P01','-3')]},/positive/],
 [{payments:[pay('P01','1.001')]},/positive/],
 [{payments:[pay('P01','0')]},/greater/],
 [{invoices:[inv(' 007','1')]},/visible characters/],
 [{invoices:[inv('00\u202e7','1')]},/visible characters/],
])assert.throws(()=>invoicePaymentReview({...once,...mutation}),msg);
const sameInvoiceOther={customer:'C-08',invoice:'007',amount:'91'};
assert.equal(invoicePaymentReview({...once,invoices:[...once.invoices,sameInvoiceOther]}).invoices[2].open,'91.00');
console.log('Invoice payment mapper: both remittance shapes, exact cents, rejection and customer boundaries passed.');
