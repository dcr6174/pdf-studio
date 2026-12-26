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
await p.locator('.native-hit').nth(2).click({force:true});
await p.waitForTimeout(2000);
console.log('no-pending switch: scope before:',await p.locator('select[aria-label="Text selection"]').inputValue().catch(()=>'gone'));
await p.locator('select[aria-label="Text selection"]').selectOption('paragraph');
await p.waitForTimeout(2500);
console.log('scope after:',await p.locator('select[aria-label="Text selection"]').inputValue().catch(()=>'gone'));
console.log('panel:',(await p.locator('.native-controls').innerText().catch(()=>'')).replace(/\s+/g,' ').slice(0,80));
console.log('textarea:',(await p.locator('textarea[aria-label="Edit text on PDF"]').inputValue().catch(()=>'gone')).slice(0,40));
}catch(e){console.log('ERR',e.message.slice(0,120));}
await b.close();
