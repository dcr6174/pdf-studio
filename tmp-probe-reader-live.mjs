import {chromium} from 'playwright-core';
const BASE='https://pdf-studio.in';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const context=await browser.newContext({viewport:{width:1232,height:1000}});
const page=await context.newPage();
const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
page.on('dialog',d=>d.accept());
async function openDoc(file){
  await page.locator('input[type=file]').last().setInputFiles(file);
  await page.waitForTimeout(6500);
}
async function ocrPanel(){
  await page.getByRole('button',{name:'More'}).click();
  await page.waitForTimeout(700);
  await page.getByRole('button',{name:/Recognize text/}).click();
  await page.waitForTimeout(1000);
}
await page.goto(BASE+'/read',{waitUntil:'load',timeout:60000});
await page.waitForTimeout(5000);
// 1. Two-column order with Auto.
await openDoc('/tmp/two-column.pdf');
await ocrPanel();
await page.getByRole('button',{name:/Recognize page 1/}).click();
for(let i=0;i<25;i++){await page.waitForTimeout(1200);const b=await page.locator('body').innerText();if(/ALPHA/.test(b)&&/FOXTROT/.test(b))break;}
const body=await page.locator('body').innerText();
const marks=['ALPHA','BRAVO','CHARLIE','DELTA','ECHO','FOXTROT'];
const order=marks.map(m=>[m,body.indexOf(m)]).filter(([,i])=>i>=0).sort((a,b)=>a[1]-b[1]).map(([m])=>m);
console.log('AUTO ORDER',JSON.stringify(order));
// 2. Language sticks?
const select=page.locator('select').filter({hasText:/Telugu/}).first();
await select.selectOption('tel').catch(()=>{});
await page.waitForTimeout(400);
console.log('SET LANG',await select.inputValue().catch(()=>'?'));
await page.getByRole('button',{name:'Close panel'}).click().catch(()=>{});
await page.waitForTimeout(600);
await page.getByRole('button',{name:'More'}).click();
await page.waitForTimeout(600);
await page.getByRole('button',{name:/Open another file/}).click().catch(()=>{});
await page.waitForTimeout(700);
await openDoc('/tmp/rotated-scan.pdf');
await ocrPanel();
console.log('LANG ON NEW DOC',await page.locator('select').filter({hasText:/Telugu/}).first().inputValue().catch(()=>'?'));
await page.getByRole('button',{name:'Close panel'}).click().catch(()=>{});
await page.waitForTimeout(500);
// 3. Leak: seed the three stores, clear the profile, read them back.
await page.evaluate(async ()=>{
  const bytes=new Uint8Array([37,80,68,70,45,77,65,82,75,69,82]);
  await new Promise((res,rej)=>{const r=indexedDB.open('openpdf-draft',1);r.onupgradeneeded=()=>r.result.createObjectStore('draft');r.onsuccess=()=>{const db=r.result;const tx=db.transaction('draft','readwrite');tx.objectStore('draft').put({tool:'read',files:[{id:'m',name:'MARKER.pdf',bytes:Array.from(bytes),size:bytes.length,pages:1}]},'workspace');tx.oncomplete=()=>{db.close();res();};tx.onerror=()=>rej(tx.error);};r.onerror=()=>rej(r.error);});
  await new Promise((res,rej)=>{const r=indexedDB.open('pdf-studio-handoff',2);r.onupgradeneeded=()=>{const s=r.result.createObjectStore('f');s.createIndex('expiresAt','expiresAt');};r.onsuccess=()=>{const db=r.result;const tx=db.transaction('f','readwrite');tx.objectStore('f').put({file:new File([bytes],'MARKER.pdf',{type:'application/pdf'}),expiresAt:Date.now()+60000},'marker');tx.oncomplete=()=>{db.close();res();};tx.onerror=()=>rej(tx.error);};r.onerror=()=>rej(r.error);});
  const cache=await caches.open('psw-3-reader');await cache.put('/MARKER.pdf',new Response(new Blob([bytes])));
});
const before=await page.evaluate(async ()=>({draft:await new Promise((res)=>{const r=indexedDB.open('openpdf-draft',1);r.onsuccess=()=>{const db=r.result;const q=db.transaction('draft').objectStore('draft').get('workspace');q.onsuccess=()=>{db.close();res(Boolean(q.result));};};r.onerror=()=>res('x');}),handoff:await new Promise((res)=>{const r=indexedDB.open('pdf-studio-handoff',2);r.onsuccess=()=>{const db=r.result;const q=db.transaction('f').objectStore('f').count();q.onsuccess=()=>{db.close();res(q.result);};};r.onerror=()=>res('x');}),cache:await caches.has('psw-3-reader').then(async h=>h?(await (await caches.open('psw-3-reader')).keys()).length:0)}));
await page.getByRole('button',{name:'Back to Reader'}).click().catch(()=>{});
await page.waitForTimeout(2500);
await page.getByRole('button',{name:/Privacy & offline/}).first().click().catch(()=>{});
await page.waitForTimeout(1200);
await page.getByRole('button',{name:/Clear this profile/i}).first().click().catch(()=>{});
await page.waitForTimeout(4000);
const after=await page.evaluate(async ()=>({draft:await new Promise((res)=>{const r=indexedDB.open('openpdf-draft',1);r.onsuccess=()=>{const db=r.result;const q=db.transaction('draft').objectStore('draft').get('workspace');q.onsuccess=()=>{db.close();res(Boolean(q.result));};};r.onerror=()=>res('x');}),handoff:await new Promise((res)=>{const r=indexedDB.open('pdf-studio-handoff',2);r.onsuccess=()=>{const db=r.result;const q=db.transaction('f').objectStore('f').count();q.onsuccess=()=>{db.close();res(q.result);};};r.onerror=()=>res('x');}),cache:await caches.has('psw-3-reader').then(async h=>h?(await (await caches.open('psw-3-reader')).keys()).length:0)}));
console.log('LEAK BEFORE',JSON.stringify(before),'AFTER',JSON.stringify(after));
await page.screenshot({path:'/downloads/live-reader-clear-1232.png'});
console.log('ERRORS',errs.join('|')||'none');
await browser.close();
