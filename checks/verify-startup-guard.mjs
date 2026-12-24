import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
const src=await readFile('lib/startup-guard.ts','utf8');
const {startupGuardScript,STARTUP_GUARD_MS}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64'));
assert.ok(STARTUP_GUARD_MS>=15000&&STARTUP_GUARD_MS<=25000,'waits out a slow first load (15-20s) without waiting forever');
function run(ready,readyState='complete'){
 const added=[],timers=[];let domReady=null;
 const doc={readyState,documentElement:{dataset:ready?{ready:'1'}:{}},body:{appendChild:n=>added.push(n)},getElementById:()=>null,
  addEventListener:(event,fn)=>{if(event==='DOMContentLoaded')domReady=fn},
  createElement:()=>({style:{},setAttribute(){},querySelector:()=>({}),set innerHTML(v){this.html=v}})};
 vm.runInNewContext(startupGuardScript,{document:doc,window:{addEventListener(){}},setTimeout:(fn,ms)=>{timers.push({fn,ms});},location:{reload(){}}});
 return {added,timers,doc,fire(){timers[timers.length-1].fn()},start(){if(domReady)domReady()}};
}
const started=run(true);started.fire();assert.equal(started.added.length,0,'no message when the app started');
const late=run(false);late.fire();
assert.equal(late.added.length,1,'message appears when the app never started');
assert.ok(/Refresh/.test(late.added[0].html)&&/did not finish loading/.test(late.added[0].html));
assert.ok(!/connection/i.test(late.added[0].html),'a slow phone is not told to check a connection that is working');
/* A document still fetching its own resources is slow, not broken: the guard waits again, and only speaks
   once the document has finished loading and the app behind it still has not started. */
const loading=run(false,'loading');loading.start();
assert.equal(loading.timers.length,1,'the clock starts when the DOM is parsed');
loading.fire();
assert.equal(loading.added.length,0,'a document still loading its own resources is not called a failure');
assert.equal(loading.timers.length,2,'the guard waits again rather than blaming the connection');
assert.equal(loading.timers[1].ms,STARTUP_GUARD_MS);
loading.doc.readyState='complete';loading.fire();
assert.equal(loading.added.length,1,'once the document has finished loading and nothing started, it speaks');
const layout=await readFile('app/layout.tsx','utf8'),ready=await readFile('components/startup-ready.tsx','utf8');
assert.ok(layout.includes('startupGuardScript')&&layout.includes('<StartupReady/>')&&layout.includes('<noscript>'));
assert.ok(ready.includes("dataset.ready='1'"));
assert.ok(ready.includes("removeItem('ps-chunk-reload')"),'a tab that started again may recover once more after the next deploy');
console.log('PASS: startup guard shows a Refresh message only when the app never marks itself ready; layout wires the guard, the ready marker and a no-JavaScript notice.');

/* A chunk error on a page that DID start must not reload on its own: the open files live in memory.
   It offers a Refresh instead, names what is open, and leaves the reload to the person. */
function chunk(ready,record){
 const added=[],listeners={};let reloads=0;const store=new Map();
 if(record)store.set('pdf-studio-open-files',JSON.stringify(record));
 const doc={readyState:'complete',documentElement:{dataset:ready?{ready:'1'}:{}},body:{appendChild:el=>added.push(el)},getElementById:id=>added.find(el=>el.id===id)||null,
  createElement:()=>{const el={id:'',style:{},textContent:'',html:'',open:{textContent:''},button:{onclick:null},setAttribute(){},set innerHTML(v){this.html=v},querySelector(sel){return sel==='button'?this.button:this.open}};return el}};
 const sessionStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 vm.runInNewContext(startupGuardScript,{document:doc,window:{addEventListener:(event,fn)=>{listeners[event]=fn}},sessionStorage,setTimeout(){},location:{reload(){reloads++}}});
 listeners.unhandledrejection({reason:new Error('Failed to fetch dynamically imported module: /_next/static/chunks/old-name.js')});
 return {added,reloads,store};
}
const stale=chunk(true,{tool:'merge',names:['add-blank-pages.pdf'],pages:6});
assert.equal(stale.reloads,0,'a page that started is never reloaded by the guard');
assert.equal(stale.added.length,1,'a chunk error on a started page is reported');
assert.equal(stale.added[0].id,'startup-stale');
assert.ok(/out of date/.test(stale.added[0].html)&&/Refresh/.test(stale.added[0].html));
assert.ok(/add-blank-pages\.pdf/.test(stale.added[0].open.textContent),'the offer to refresh says which file the refresh closes');
assert.equal(stale.store.get('ps-chunk-reload'),undefined,'an offered refresh is not counted as the automatic recovery');
assert.equal(typeof stale.added[0].button.onclick,'function','the refresh is the person\u2019s click');

const empty=chunk(true,null);
assert.equal(empty.added.length,1);
assert.ok(/Refresh to load the new version/.test(empty.added[0].open.textContent),'with nothing open it just offers the refresh');

const cold=chunk(false,{tool:'merge',names:['add-blank-pages.pdf'],pages:6});
assert.equal(cold.reloads,1,'a page whose JavaScript never started still recovers by itself');
assert.equal(cold.added.length,0);
assert.equal(cold.store.get('ps-chunk-reload'),'1','the automatic recovery stays spent if the reload does not help');
console.log('PASS: a chunk error reloads a page that never started, and only offers a refresh on a page that did, naming the open file.');
