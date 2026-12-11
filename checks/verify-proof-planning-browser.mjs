import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {proofPlanningGuides} from '../lib/proof-planning-guides.ts';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.argv[2];
assert.match(origin||'',/^https?:\/\//);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
const extensions={'recipe-scale-exact':'txt'};
const invalid={
 'adjacent-word-finder':null,
 'whole-unit-allocation':'2\nA | 0\nB | 0',
 'final-grade-target':'67 0 82',
 'recipe-scale-exact':'4 7\n2/0 | cups flour',
 'whole-frame-timecode-span':'30 00:00:01:30 00:00:02:00',
 'decimal-frequency-bins':'0 0 1\n1'
};
try{
 for(const wide of [1366,360]){
  const context=await browser.newContext({viewport:{width:wide,height:840},isMobile:wide===360,hasTouch:wide===360,acceptDownloads:true});
  const page=await context.newPage(),writes=[],remote=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',route=>{
   const r=route.request(),url=r.url();
   if(url.startsWith(origin+'/')){
    if(!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push(r.method()+' '+url);
    if(url.includes('NeverSendThisInputA103'))remote.push(url);
    return route.continue();
   }
   if(url.startsWith('blob:')||url.startsWith('data:'))return route.continue();
   // The existing site-wide ad asset is not a tool request. Block it in tests.
   const endpoint=new URL(url);
   if(r.method()==='GET'&&r.resourceType()==='script'&&endpoint.origin==='https://pagead2.googlesyndication.com'&&endpoint.pathname==='/pagead/js/adsbygoogle.js'&&/^\?client=ca-pub-\d+$/.test(endpoint.search))return route.abort();
   remote.push(url);return route.abort();
  });
  const input=page.locator('#everyday-input'),result=page.locator('#everyday-output');
  const run=page.getByRole('button',{name:'Run tool',exact:true});
  const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
  for(const [tool,one] of new Map(proofPlanningGuides.map(g=>[g.tool,g]))){
   const guides=proofPlanningGuides.filter(g=>g.tool===tool),route='/utilities/'+tool;
   for(const {slug,input:source,expected} of guides){
    assert.equal((await page.goto(origin+'/utilities/guides/'+slug)).status(),200);
    await page.locator('main a[href="'+route+'"]').first().click();
    await page.waitForURL(origin+route);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://pdf-studio.in'+route);
    assert.equal(await fits(),true,tool+' overflow at '+wide);
    if(invalid[tool]){
     await input.fill(invalid[tool]);await run.click();await page.getByRole('alert').waitFor();
     assert.equal(await result.inputValue(),'');
    }
    await input.fill(source);await run.click();
    await page.waitForFunction(text=>document.querySelector('#everyday-output')?.value===text,expected);
    const ext=extensions[tool]||'json';
    const download=page.waitForEvent('download');
    await page.getByRole('button',{name:ext==='txt'?'Download text':'Download '+ext.toUpperCase(),exact:true}).click();
    const file=await download;
    assert.equal(file.suggestedFilename(),'pdf-studio-'+tool+'.'+ext);
    const chunks=[];for await(const chunk of await file.createReadStream())chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString('utf8'),expected);
    for(const neighbor of guides) assert.ok(await page.locator('a[href="/utilities/guides/'+neighbor.slug+'"]').count());
   }
   if(tool==='adjacent-word-finder'){
    await page.locator('input[type=file]').setInputFiles({name:'NeverSendThisInputA103.txt',mimeType:'text/plain',buffer:Buffer.from('proof proof')});
    await run.click();
    await page.waitForFunction(()=>document.querySelector('#everyday-output')?.value.includes('proof'));
   }
   assert.equal(guides.length,2,one.tool);
  }
  assert.deepEqual(writes,[]);assert.deepEqual(remote,[]);assert.deepEqual(errors,[]);
  console.log('PASS: six working tools, twelve guide examples and exact downloads with no upload or overflow at '+wide+'px.');
  await context.close();
 }
}finally{await browser.close();}
