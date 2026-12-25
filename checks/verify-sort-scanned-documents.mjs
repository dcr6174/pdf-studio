import assert from 'node:assert/strict';
import {
  classifyPage, documentFilename, groupPages, movePage, unresolvedPages, findDate, findKey
} from '../lib/sort-scanned-documents.ts';

const page = (text, index) => ({index, ...classifyPage(text)});

const invoiceOne = `ACME TRADERS PVT LTD
Tax Invoice
Invoice No: INV-1042
Invoice Date: 03/11/2026
Bill To: Ravi Kumar, 12 Nehru Road
GSTIN: 29ABCDE1234F1Z5
Subtotal 4,500.00
Amount Due 5,310.00`;

const invoiceTwo = `ACME TRADERS PVT LTD
Invoice No: INV-1042 (continued)
Item Description Qty Amount
Widget A 2 1,200.00
Subtotal 4,500.00
Amount Due 5,310.00
Payment terms: 15 days`;

const receipt = `CORNER STORE
Receipt
Order # 88231
Cash tendered 500.00
Change due 65.50
Thank you for your purchase`;

const statementOne = `HDFC BANK
Account Statement
Statement Period: 01/10/2026 - 31/10/2026
Opening Balance 52,000.00
Closing Balance 61,240.00
Withdrawals 12,000.00
Deposits 21,240.00
IFSC HDFC0000123`;

const statementTwo = `HDFC BANK
Account Statement
Statement Period: 01/10/2026 - 31/10/2026
Transaction date 12/10/2026 Withdrawal 4,000.00 Balance 48,000.00
Transaction date 18/10/2026 Deposit 9,240.00 Balance 57,240.00`;

const statementOther = `HDFC BANK
Account Statement
Statement Period: 01/11/2026 - 30/11/2026
Opening Balance 61,240.00
Closing Balance 58,000.00
Withdrawals 3,240.00`;

const idPage = `REPUBLIC OF INDIA
Passport
Surname: REDDY
Given Names: CHANDRA
Date of Birth: 12/05/1995
Nationality: INDIAN
Date of Expiry: 11/05/2030`;

const letter = `Dear Mr Rao,
Thank you for your letter of 2 November about the survey of the east boundary wall.
Yours sincerely,
A Sharma`;

// One page is typed from its own words, and says how sure it is.
assert.equal(classifyPage(invoiceOne).kind, 'invoice', 'an invoice is typed from its own header');
assert.equal(classifyPage(invoiceOne).uncertain, false, 'a clear invoice is not flagged');
assert.equal(classifyPage(receipt).kind, 'receipt');
assert.equal(classifyPage(statementOne).kind, 'statement');
assert.equal(classifyPage(idPage).kind, 'id');
assert.equal(classifyPage(letter).kind, 'letter');
assert.equal(classifyPage('').kind, 'blank', 'an empty page is a blank page, not a guess');
assert.equal(classifyPage('').uncertain, false, 'a blank page is a fact, not a doubt');

// A page the reading cannot settle is marked, never quietly typed.
const both = `INVOICE
Receipt
Amount Due 100.00
Change due 5.00
Subtotal 95.00
Cash tendered 100.00`;
const doubtful = classifyPage(both);
assert.equal(doubtful.uncertain, true, 'a page that fits two types is flagged');
assert.ok(doubtful.note.length > 10, 'a flagged page says why');
assert.equal(classifyPage('Total 12.00').uncertain, true, 'a page with one weak sign is flagged');
assert.equal(classifyPage('Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do').kind, 'other');
assert.equal(classifyPage('Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do').uncertain, true);

// The facts used for the file name come off the page.
assert.equal(findDate(invoiceOne), '2026-11-03');
assert.equal(findDate('Issued 9 Jan 2026'), '2026-01-09');
assert.equal(findDate('12 May 2026'), '2026-05-12');
assert.equal(findDate('no date here'), '');
assert.equal(findKey(invoiceOne, 'invoice'), 'INV-1042');
assert.equal(findKey('Invoice Date: 03/11/2026', 'invoice'), '', 'a date is not a document number');

// Pages of one document stay together; a new document starts a new one.
const pages = [
  page(invoiceOne, 0), page(invoiceTwo, 1), page(receipt, 2),
  page(statementOne, 3), page(statementTwo, 4), page(statementOther, 5)
];
const documents = groupPages(pages);
assert.deepEqual(documents.map(document => document.pages), [[0, 1], [2], [3, 4], [5]],
  'consecutive pages of one document group, and a new statement number starts a new document');
assert.deepEqual(unresolvedPages(pages), [], 'this pile has nothing left to decide');

// A page that moves takes its place with it, and an emptied document goes.
const moved = movePage(documents, 2, 'previous');
assert.deepEqual(moved.map(document => document.pages), [[0, 1, 2], [3, 4], [5]], 'a page moves into the document above');
assert.equal(moved[0].kind, 'invoice', 'the receiving document keeps its own type');
const own = movePage(documents, 1, 'own');
assert.deepEqual(own.map(document => document.pages), [[0], [1], [2], [3, 4], [5]], 'a page can be given its own document');
assert.deepEqual(movePage(documents, 0, 'previous'), documents, 'nothing moves past the first document');

// Names say what is inside and keep the site's branding, and never collide.
const taken = new Set();
const firstName = documentFilename('invoice', 'ACME TRADERS', '2026-11-03', 'INV-1042', taken);
const secondName = documentFilename('invoice', 'ACME TRADERS', '2026-11-03', 'INV-1042', taken);
assert.equal(firstName, 'Invoice - ACME TRADERS - 2026-11-03 - pdf-studio.in.pdf');
assert.equal(secondName, 'Invoice - ACME TRADERS - 2026-11-03 (2) - pdf-studio.in.pdf');
assert.match(documentFilename('other', '', '', '', taken), /^Unrecognised - pdf-studio\.in\.pdf$/);
assert.ok(!/["<>|?*]/.test(documentFilename('letter', 'A/B: "C"', '2026-01-02', '', taken)), 'a file name cannot carry path characters');

console.log('PASS: page typing, honest doubt, grouping by document, page moves and branded file names.');
