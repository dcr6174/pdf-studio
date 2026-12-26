import {chromium} from 'playwright-core';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const page=await (await browser.newContext({viewport:{width:1000,height:1400}})).newPage();
await page.setContent(`<body style="margin:0;font:14px/1.6 Georgia,serif;color:#111;padding:56px 48px">
<h2 style="font:700 20px Georgia;margin:0 0 12px">A single column</h2>
<p>ONE begins a normal page of prose that runs the full width, from the left margin to the right margin, line after line, with no gutter anywhere in the middle of the text block.</p>
<p>TWO continues in the same column. A reader that invents a column break here would split these lines in half, so this page is the guard against a false positive.</p>
<p>THREE closes the page in one column.</p></body>`);
const pdf=await page.pdf({format:'A4'});
await writeFile('/tmp/single-column.pdf',pdf);
await browser.close();
console.log('single-column fixture written');
