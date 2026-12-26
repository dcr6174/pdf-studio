import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
for (const path of ['/tools/deskew-pdf','/tools/poster-tiler']){
  const p = await (await b.newContext({viewport:{width:1360,height:1000}})).newPage();
  await p.goto('http://localhost:5173'+path, {waitUntil:'domcontentloaded'});
  await p.waitForTimeout(2500);
  const btns = await p.locator('button').allInnerTexts();
  let chooserOk=false;
  try{
    const [c] = await Promise.all([p.waitForEvent('filechooser',{timeout:8000}), p.locator('button').filter({hasText:/Choose/}).first().click()]);
    await c.setFiles('/tmp/a3-poster.pdf');
    chooserOk=true;
  }catch(e){chooserOk='ERR '+e.message.split('\n')[0];}
  await p.waitForTimeout(4000);
  console.log(path,'| chooser:',chooserOk,'| buttons:',JSON.stringify(btns.slice(0,6)));
  console.log('   body has file name?', (await p.content()).includes('a3-poster'));
  await p.close();
}
await b.close();
