import test from 'node:test';
import assert from 'node:assert/strict';
import {site,audit,checkFragment,extract,inventory,required,moves} from './migration-audit.mjs';
const path='/utilities/mb-to-kb',hash='#mode-bits-to-kb';
const html='<label class="utility-mode-picker"><select><option value="bits-to-kb">Bits</option></select></label><div data-utility-workspace="mb-to-kb"></div><div id="example-bits" data-mode="bits-to-kb"></div>';
const xml=paths=>'<urlset>'+paths.map(p=>'<url><loc>'+site+p+'</loc></url>').join('')+'</urlset>';
test('baseline and additive pages',()=>{assert.equal(moves.size,1484);assert(inventory(xml([...required,'/utilities/extra'])).has(path))});
for(const [name,paths] of [
 ['duplicate',[...required,path]],['retired source',[...required,'/utilities/bits-to-kb']],['missing owner',[...required].filter(p=>p!==path)],['fragment',[...required,path+hash]],['query',[...required,path+'?ref=a']],['empty',[]]
])test(name,()=>assert.throws(()=>inventory(xml(paths))));
test('zero snapshots',()=>assert(audit(required,new Map()).issues.some(i=>i.error==='Empty snapshots')));
test('valid mode and example',()=>{for(const h of [hash,'#example-bits'])checkFragment(extract(html),path,h)});
for(const [name,body,h] of [
 ['missing option',html,'#mode-bad'],['wrong owner',html.replace('mb-to-kb','average'),hash],
 ['unrelated select',html.replace('utility-mode-picker','other'),hash],['encoded',html,'#mode-%62its-to-kb'],
 ['malformed',html,'#mode-%ZZ'],['disabled',html.replace('<option','<option disabled'),hash],
 ['duplicate anchor',html+html,'#example-bits'],['missing anchor',html,'#example-missing'],
 ['wrong data-mode',html.replace('data-mode="bits','data-mode="other'),'#example-bits'],
 ['inert template','<template>'+html+'</template>',hash]
])test(name,()=>assert.throws(()=>checkFragment(extract(body),path,h)));
test('ordinary HTML links and URLs',()=>{
 const d=extract("<script>let x='href=/bad'</script><a href='?ref=a&amp;x=b&#35;mode-bits-to-kb'>Bits</a>");
 assert.deepEqual(d.links,['?ref=a&x=b#mode-bits-to-kb']);
});
test('defects in metadata, localized paths and links are reported together',()=>{
 const d=extract('<h1>x</h1><meta name="robots" content="noindex"><link rel="canonical" href="'+site+path+'"><a href="/te/utilities/unknown"></a><a href="'+site+path+'?x=1#mode-fake"></a>');
 const issues=audit(required,new Map([[path,d]])).issues.filter(x=>x.source===path);
 assert.equal(issues.length,3);
});
