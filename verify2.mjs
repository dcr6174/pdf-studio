import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1360,height:900}});
p.setDefaultTimeout(30000);
const ta=()=>p.locator('textarea[aria-label="Edit text on PDF"]');
async function reselect(n){
  await p.locator('.native-hit').nth(n).click({force:true});
  await p.waitForTimeout(2000);
  return (await ta().inputValue().catch(()=>'gone')).slice(0,60);
}
try{
await p.goto('http://localhost:5173/tools/edit-pdf-text',{waitUntil:'load'});
await p.waitForTimeout(7000);
const ins=p.locator('input[type=file]');
for(let i=0;i<await ins.count();i++){await ins.nth(i).setInputFiles('/downloads/colour-text.pdf');await p.waitForTimeout(2000);}
for(let i=0;i<20;i++){if(await p.locator('.native-hit').count()>=3)break;await p.waitForTimeout(1000);}
// 1. simple edit
await p.locator('.native-hit').nth(0).click({force:true});await p.waitForTimeout(2000);
await ta().click(); await ta().fill('Red line changed short'); await ta().press('Enter');
await p.waitForTimeout(5000);
console.log('simple edit applied:',(await reselect(0)).includes('Red line changed short'));
// 2. failure then paragraph
await p.locator('.native-hit').nth(2).click({force:true});await p.waitForTimeout(2000);
await ta().click(); await ta().fill('Black line plus a great many more words that will not fit the original box at all');
await ta().press('Enter'); await p.waitForTimeout(3000);
console.log('dropdown disabled after fail:',await p.locator('select[aria-label="Text selection"]').isDisabled());
await p.locator('select[aria-label="Text selection"]').selectOption('paragraph');
await p.waitForTimeout(2000);
console.log('draft kept:',(await ta().inputValue().catch(()=>'')).includes('great many'));
await ta().click(); await p.waitForTimeout(400); await ta().press('Enter');
await p.waitForTimeout(6000);
console.log('after paragraph apply, reselect:',(await reselect(2)).slice(0,50));
}catch(e){console.log('ERR',e.message.slice(0,140));}
await b.close();
