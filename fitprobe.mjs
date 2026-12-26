import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1360,height:900}});
p.setDefaultTimeout(30000);
const ta=()=>p.locator('textarea[aria-label="Edit text on PDF"]');
try{
await p.goto('http://localhost:5173/tools/edit-pdf-text',{waitUntil:'load'});
await p.waitForTimeout(7000);
const ins=p.locator('input[type=file]');
for(let i=0;i<await ins.count();i++){await ins.nth(i).setInputFiles('/downloads/colour-text.pdf');await p.waitForTimeout(2000);}
for(let i=0;i<20;i++){if(await p.locator('.native-hit').count()>=3)break;await p.waitForTimeout(1000);}
await p.locator('.native-hit').nth(2).click({force:true});await p.waitForTimeout(2000);
const sizeBefore=await p.locator('.native-controls input[type=number]').first().inputValue().catch(()=>'?');
const handle=await p.evaluateHandle(()=>{const labels=[...document.querySelectorAll('label')];const l=labels.find(l=>/shrink text/i.test(l.textContent||''));return l?l.querySelector('input[type=checkbox]'):null;});
const el=handle.asElement();
console.log('checkbox found:',!!el);
if(el){await el.evaluate(e=>e.click());await p.waitForTimeout(800);console.log('checked:',await el.evaluate(e=>e.checked));}
await ta().click();
await ta().fill('Black line plus a great many more words that will not fit the original box at all');
await ta().press('Enter');
await p.waitForTimeout(6000);
const body=(await p.locator('body').innerText()).replace(/\s+/g,' ');
console.log('fit-from reported:',/fit from/i.test(body));
const m=body.match(/.{0,60}fit from.{0,30}/i);console.log('fit text:',m?m[0]:'(none)');

await p.locator('.native-hit').nth(2).click({force:true});await p.waitForTimeout(2500);
const sizeAfter=await p.locator('.native-controls input[type=number]').first().inputValue().catch(()=>'?');
console.log('size before/after:',sizeBefore,'/',sizeAfter);
console.log('text now:',(await ta().inputValue().catch(()=>'gone')).slice(0,50));
}catch(e){console.log('ERR',e.message.slice(0,140));}
await b.close();
