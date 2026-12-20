import {unstable_dev} from 'wrangler';
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {moves} from './migration-audit.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const report=[];
let server,browser;
try{
 server=await unstable_dev('dist/server/index.js',{config:'dist/server/wrangler.json',port:0,local:true,persist:false,logLevel:'error',experimental:{watch:false,forceLocal:true,testMode:true,disableExperimentalWarning:true}});
 const origin='http://'+server.address+':'+server.port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 async function test(name,fn){
  const p=await browser.newPage({permissions:['clipboard-read','clipboard-write'],serviceWorkers:'block',viewport:{width:name.includes('kelvin')?390:1360,height:870}});
  p.setDefaultTimeout(8500);p.setDefaultNavigationTimeout(30000);
  const entry={name,pass:false};
  const go=async path=>{
   const r=await p.goto(origin+path,{waitUntil:'load'});
   assert.equal(r?.status(),200);
   await p.waitForSelector('html[data-ready]',{state:'attached'});
  };
  try{await fn(p,go,entry);entry.pass=true}
  catch(e){entry.error=e.message.slice(0,400);process.exitCode=1}
  finally{entry.path=p.url().slice(origin.length);report.push(entry);console.log(entry);await p.close()}
 }
 const mode=(p,slug)=>p.waitForFunction(s=>document.querySelector('.utility-mode-picker select')?.value===s&&document.querySelector('[data-utility-workspace]')?.dataset.utilityWorkspace===s&&!!document.querySelector('[data-utility-workspace] h1'),slug);
 const old='/utilities/bits-to-kb',url=moves.get(old),key='pdf-studio-favourites';
 for(const slug of ['bits-to-kb','kelvin-to-celsius','moving-average','line-length-report','json-to-go','photos-to-powerpoint','docx-set-paragraph-alignment','xlsx-set-screen-zoom']){
  await test(slug,async(p,go,row)=>{
   const path='/utilities/'+slug,q='?ref=a%20b&x=1&x=2';
   await go(path+'/'+q);
   assert.equal(p.url(),origin+moves.get(path).replace('#',q+'#'));
   await mode(p,slug);
   row.title=await p.locator('[data-utility-workspace] h1').first().innerText();
   if(slug==='bits-to-kb'){
    await p.fill('#unit-source','8000');
    await p.waitForFunction(()=>document.querySelector('#everyday-output')?.value==='1');
   }
   if(slug==='json-to-go'){
    await p.fill('[data-utility-workspace] textarea','{"item": 7}');
    await p.click('.wk-run');
    row.output=await p.innerText('.wk-result');
    assert.match(row.output,/struct/);assert.match(row.output,/Item/i);
   }
  });
 }
 await test('history and reload',async(p,go)=>{
  await go(url);await mode(p,'bits-to-kb');
  await p.selectOption('.utility-mode-picker select','kb-to-mb');await mode(p,'kb-to-mb');
  await p.goBack();await mode(p,'bits-to-kb');await p.goForward();await mode(p,'kb-to-mb');
  await p.reload();await mode(p,'kb-to-mb');
 });
 await test('invalid fragments',async(p,go)=>{
  await go(url);await mode(p,'bits-to-kb');
  for(const h of ['mode-no-such-task','mode-photos-to-powerpoint','mode-%E0%A4%A','example-no-such-guide']){
   await p.evaluate(hash=>new Promise(resolve=>{window.addEventListener('hashchange',()=>resolve(),{once:true});location.hash=hash}),h);
   await mode(p,'mb-to-kb');
  }
 });
 await test('related cards after switching',async(p,go,row)=>{
  await go('/utilities/mb-to-kb');
  const cards=p.locator('.utility-related-panel a.utility-link-card');
  row.before=await cards.count();assert(row.before>0);
  const card=p.locator('.utility-related-panel a[href^="/utilities/mb-to-kb#mode-"]').first();
  const href=await card.getAttribute('href');await card.click();await mode(p,href.split('#mode-')[1]);
  row.after=await cards.count();assert(row.after>0);
 });
 for(const [slug,task] of [['moving-average-three-day-order-count','moving-average'],['measure-caption-lines-before-publishing','line-length-report'],['make-an-ean-13-proof'],['spot-a-page-without-searchable-text-in-a-mixed-pdf'],['locate-a-negative-correlation-window-between-positive-sections']]){
  await test(slug,async(p,go,row)=>{
   const source=[...moves.keys()].find(k=>k.endsWith('/'+slug));
   await go(source);assert.equal(p.url(),origin+moves.get(source));
   for(const stage of ['initial','reload']){
    if(stage==='reload')await p.reload();
    if(task)await mode(p,task);
    const anchor=p.locator('#example-'+slug);
    await anchor.waitFor({state:'attached'});
    await anchor.waitFor({state:'visible',timeout:3000}).catch(()=>{});
    row[stage]=await anchor.evaluate(n=>({open:n.closest('details')?.open,visible:!!n.getClientRects().length,mode:n.dataset.mode}));
   }
   for(const info of [row.initial,row.reload]){assert(info.open&&info.visible);if(task)assert.equal(info.mode,task)}
  });
 }
 await test('star selected mode',async(p,go,row)=>{
  await go(url);await mode(p,'bits-to-kb');await p.click('.workspace-star');
  row.saved=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);assert(row.saved.includes(old));
 });
 await test('selection changes update saved identity',async(p,go)=>{
  await go(url);await mode(p,'bits-to-kb');
  await p.selectOption('.utility-mode-picker select','kb-to-mb');await mode(p,'kb-to-mb');
  await p.click('.workspace-star');
  assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),['/utilities/kb-to-mb']);
  await p.goBack();await mode(p,'bits-to-kb');
  assert.equal(await p.locator('.workspace-star').getAttribute('aria-pressed'),'false');
 });
 await test('copy selected mode',async(p,go,row)=>{
  await go(url.replace('#','?audit=1#'));await mode(p,'bits-to-kb');await p.click('[aria-label="Copy tool link"]');
  row.link=await p.evaluate(()=>navigator.clipboard.readText());assert.equal(row.link,origin+url);
 });
 for(const where of ['current drawer','legacy drawer','sitemap favourites'])await test(where,async(p,go,row)=>{
  await go(url);await mode(p,'bits-to-kb');
  if(where!=='current drawer')await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify([v])),[key,old]);
  if(where==='sitemap favourites'){await go('/sitemap');await p.getByRole('button',{name:'Favourites',exact:true}).click()}
  else await p.click('[aria-label="Open studio navigation"]');
  const selector=where==='sitemap favourites'?'main a':'.drawer-library a';
  await p.waitForSelector(where==='sitemap favourites'?'.explore-filters button[aria-pressed="true"]':'.drawer-library');
  row.links=await p.locator(selector).evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')).filter(h=>h?.includes('mb-to-kb')));
  assert(row.links.includes(url));
 });
 await test('global file mode search',async(p,go)=>{
  await go('/sitemap');await p.click('.map-search');await p.fill('input[aria-label="Search the whole site"]','Photos to PowerPoint');
  await p.locator('.tool-search-row').filter({hasText:'Photos to PowerPoint'}).first().click();await mode(p,'photos-to-powerpoint');
 });
 await test('Hindi Telugu English',async(p,go)=>{
  await go('/hi/tools/merge-pdf');
  for(const lang of ['te','en']){
   await p.click('.lt-locales a[lang="'+lang+'"]');
   await p.waitForURL(origin+(lang==='en'?'':'/'+lang)+'/tools/merge-pdf');
   assert.equal(await p.locator('html').getAttribute('lang'),lang);
  }
 });
 if(process.argv.includes('--sweep')){
  const byPage=Map.groupBy([...moves.values()],href=>href.split('#')[0]);
  const sweep=[];
  for(const [path,urls] of byPage){
   const p=await browser.newPage({serviceWorkers:'block'});
   try{
    await p.goto(origin+path);
    await p.waitForSelector('html[data-ready]',{state:'attached'});
    for(const url of urls){
     const id=url.split('#')[1];
     const item={url,pass:false};
     try{
      const state=await p.evaluate(async id=>{
       const anchor=document.getElementById(id);
       const task=id.startsWith('mode-')?id.slice(5):anchor?.dataset.mode;
       location.hash=id;
       const until=performance.now()+3200;
       let result;
       do{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const workspace=document.querySelector('[data-utility-workspace]');
        const select=document.querySelector('.utility-mode-picker select');
        const visible=id.startsWith('mode-')||!!document.getElementById(id)?.getClientRects().length;
        const loaded=!task||(select?.value===task&&workspace?.dataset.utilityWorkspace===task&&!!workspace.querySelector('h1'));
        result={visible,loaded,task,hash:location.hash==='#'+id};
        if(visible&&loaded&&result.hash)break;
       }while(performance.now()<until);
       return result;
      },id);
      Object.assign(item,state,{pass:state.visible&&state.loaded&&state.hash});
     }catch(e){item.error=e.message.slice(0,120)}
     sweep.push(item);
    }
   }finally{await p.close()}
   await writeFile('sweep.json',JSON.stringify(sweep));
  }
  if(sweep.length!==moves.size||sweep.some(x=>!x.pass))process.exitCode=1;
 }
}finally{
 await writeFile('browser.json',JSON.stringify(report,null,2));
 await browser?.close();await server?.stop();
}
