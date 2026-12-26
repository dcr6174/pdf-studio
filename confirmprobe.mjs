import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1360,height:900}});
p.setDefaultTimeout(30000);
const phrase='great many more words';
try{
await p.goto('http://localhost:5173/tools/edit-pdf-text',{waitUntil:'load'});
await p.waitForTimeout(7000);
const ins=p.locator('input[type=file]');
for(let i=0;i<await ins.count();i++){await ins.nth(i).setInputFiles('/downloads/colour-text.pdf');await p.waitForTimeout(2000);}
for(let i=0;i<20;i++){if(await p.locator('.native-hit').count()>=3)break;await p.waitForTimeout(1000);}
await p.locator('.native-hit').nth(2).click({force:true});
await p.waitForTimeout(2000);
await p.locator('textarea[aria-label="Edit text on PDF"]').fill('Black line plus a great many more words that will not fit the original box at all');
await p.locator('textarea[aria-label="Edit text on PDF"]').press('Enter');
await p.waitForTimeout(3000);
await p.locator('select[aria-label="Text selection"]').selectOption('paragraph');
await p.waitForTimeout(2500);
const ta2=p.locator('textarea[aria-label="Edit text on PDF"]');await ta2.click();await p.waitForTimeout(500);await ta2.press('Enter');await p.waitForTimeout(6000);
const lines=await p.$$eval('.native-text-list button',bs=>bs.map(b=>b.innerText.trim().slice(0,50)));
console.log('text lines:',JSON.stringify(lines));
console.log('phrase present:',lines.some(l=>l.includes(phrase)));
const dl=p.locator('button:has-text("Download PDF")').first();
console.log('download enabled:',await dl.isEnabled().catch(()=>'n/a'));
}catch(e){console.log('ERR',e.message.slice(0,140));}
await b.close();
