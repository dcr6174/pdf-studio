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
const ta=p.locator('textarea[aria-label="Edit text on PDF"]');
await ta.fill('Black line plus a great many more words that will not fit the original box at all');
await ta.press('Enter');
await p.waitForTimeout(3000);
console.log('A disabled after fail:',await p.locator('select[aria-label="Text selection"]').isDisabled());
await p.locator('select[aria-label="Text selection"]').selectOption('paragraph');
await p.waitForTimeout(2500);
console.log('B scope:',await p.locator('select[aria-label="Text selection"]').inputValue().catch(()=>'gone'));
console.log('B panel:',(await p.locator('.native-controls').innerText().catch(()=>'')).replace(/\s+/g,' ').slice(0,60));
const v=await p.locator('textarea[aria-label="Edit text on PDF"]').inputValue().catch(()=>'');
console.log('B text kept:',v.includes(phrase),'len',v.length);
await p.locator('textarea[aria-label="Edit text on PDF"]').press('Enter');
await p.waitForTimeout(4000);
const body=(await p.locator('body').innerText()).replace(/\s+/g,' ');
console.log('C error shown:',/exceed|too small|overlap/i.test(body));
console.log('C panel:',(await p.locator('.native-controls').innerText().catch(()=>'')).replace(/\s+/g,' ').slice(0,70));
}catch(e){console.log('ERR',e.message.slice(0,140));}
await b.close();
