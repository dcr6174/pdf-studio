import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1360,height:900}});
p.setDefaultTimeout(30000);
try{
await p.goto('http://localhost:5173/tools/edit-pdf-text',{waitUntil:'load'});
await p.waitForTimeout(7000);
const ins=p.locator('input[type=file]');
for(let i=0;i<await ins.count();i++){await ins.nth(i).setInputFiles('/downloads/colour-text.pdf');await p.waitForTimeout(2000);}
for(let i=0;i<20;i++){if(await p.locator('.native-hit').count()>=3)break;await p.waitForTimeout(1000);}
await p.locator('.native-hit').nth(0).click({force:true});
await p.waitForTimeout(2000);
const ta=p.locator('textarea[aria-label="Edit text on PDF"]');
await ta.click(); await ta.fill('Red line changed short'); await ta.press('Enter');
await p.waitForTimeout(5000);
let lines=await p.$$eval('.native-text-list button',bs=>bs.map(b=>b.innerText.trim().slice(0,40)));
console.log('after simple edit:',JSON.stringify(lines.slice(0,4)));
console.log('applied:',lines.some(l=>l.includes('Red line changed short')));
}catch(e){console.log('ERR',e.message.slice(0,140));}
await b.close();
