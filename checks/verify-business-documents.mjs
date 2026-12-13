import './verify-expense-report.mjs';
import assert from 'node:assert/strict';
import {businessDocuments,prepareBusinessDocument,sampleBusinessDraft,freshBusinessDraft} from '../lib/business-documents.ts';
import {issuerInitials,amountInWords,docDate,moneyText} from '../lib/business-doc.ts';
const run=(slug,patch={})=>prepareBusinessDocument(slug,{...sampleBusinessDraft(slug),...patch});
const flat=result=>JSON.stringify(result.doc);
assert.equal(new Set(businessDocuments.map(d=>d.slug)).size,5);
// Letterhead initials come only from a real two-word issuer name.
assert.equal(issuerInitials('Lumen & Co. Design Studio'),'LC');
assert.equal(issuerInitials('Brewline'),'');
assert.equal(issuerInitials('  '),'');
assert.equal(issuerInitials('& Co.'),'');
// Shared formatting primitives.
assert.equal(moneyText(10620000,'INR'),'₹1,06,200.00');
assert.equal(amountInWords(2800000,'INR'),'Rupees Twenty-Eight Thousand only');
assert.equal(docDate('2026-12-13'),'13 Dec 2026');
assert.equal(run('invoice',{tax:'18'}).formattedTotal,'₹1,06,200.00');
assert.equal(run('invoice',{tax:'50',taxMode:'single',lines:[{name:'Part',price:'0.01',quantity:'1'}]}).formattedTotal,'₹0.02');
assert.equal(run('invoice',{tax:'99.99',taxMode:'single',lines:Array.from({length:20},()=>({name:'Part',price:'999999.99',quantity:'9999'}))}).total,Number((99999999n*9999n*20n*19999n+5000n)/10000n));
assert.equal(run('receipt',{paid:'0.01',currency:'USD'}).formattedTotal,'USD 0.01');
// The invoice splits GST into CGST and SGST and carries the amount in words.
const invoice=flat(run('invoice'));
assert.match(invoice,/CGST @ 9%/);
assert.match(invoice,/SGST @ 9%/);
assert.match(invoice,/Rupees One Lakh Six Thousand Two Hundred only/);
assert.match(invoice,/"label":"Due","value":"28 Dec 2026"/);
assert.match(invoice,/"label":"SAC"/);
assert.match(invoice,/HDFC Bank · A\/c 502000417783/);
// A receipt can mix GST rates across lines.
const receipt=flat(run('receipt'));
assert.match(receipt,/GST @ 5%/);
assert.match(receipt,/GST @ 18%/);
assert.match(receipt,/Rupees Three Thousand Five Hundred Eighty only/);
assert.match(flat(run('quote')),/"label":"Valid till","value":"9 Jan 2027"/);
assert.match(flat(run('quote')),/Customer acceptance/);
// Packing slips never show money.
const packing=flat(run('packing-slip'));
assert.doesNotMatch(packing,/₹|INR|Tax|Total due/);
assert.match(packing,/Items in this box/);
assert.match(packing,/Back-order/);
assert.match(flat(run('purchase-order')),/"label":"Delivery"/);
assert.throws(()=>prepareBusinessDocument('invoice',freshBusinessDraft()),/reference/);
assert.throws(()=>run('quote',{validUntil:'2026-04-01'}),/before/);
assert.throws(()=>run('quote',{date:'2026-02-29'}),/valid/);
assert.throws(()=>run('receipt',{paid:'0'}),/greater/);
assert.throws(()=>run('invoice',{tax:'101'}),/limit/);
assert.throws(()=>run('invoice',{tax:'5e1'}),/decimal/);
assert.throws(()=>run('invoice',{sender:'One\nBad\u0000'}),/control/);
assert.throws(()=>run('invoice',{currency:'XXX'}),/currency/);
assert.throws(()=>run('invoice',{lines:[{name:'Item',quantity:'0',price:'5'}]}),/1 to 9,999/);
assert.throws(()=>run('invoice',{lines:[{name:'Item',quantity:'1',price:'5.001'}]}),/decimal/);
assert.throws(()=>run('packing-slip',{lines:[{name:'Box',quantity:'1',price:'',sku:'X',shipped:'2'}]}),/shipped quantity/);
console.log('PASS: Business documents: five exports on one template, GST split, amount in words, SAC codes, bank block, price-free packing slips and the shared validation limits.');
