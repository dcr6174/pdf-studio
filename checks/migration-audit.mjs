import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parse} from 'parse5';
import assert from 'node:assert/strict';
const load=name=>JSON.parse(readFileSync(new URL('./'+name+'-511.json',import.meta.url)));
export const site='https://pdf-studio.in', owners=[], moves=new Map();
for(const [key,slugs] of Object.entries(load('groups'))){
 const page='/utilities/'+key;
 owners.push(page);
 for(const slug of slugs)moves.set('/utilities/'+slug,page+'#mode-'+slug);
}
for(const [page,paths] of Object.entries(load('examples')))
 for(const path of paths)moves.set('/utilities/'+path,page+'#example-'+path.split('/').pop());
const names=[...owners,...moves.keys()].map(p=>p.slice(11)).sort();
assert.equal(createHash('sha256').update(names.join('\n')+'\n').digest('hex'),'f11caac09ccdf0ef70ca7cf49391f53f78ab2943a779c853bb50e26bd93fd828');
export const required=new Set([...owners,...Array.from(moves.values(),s=>s.split('#')[0])]);
export function inventory(xml){
 const locs=Array.from(xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g),m=>m[1]);
 assert(locs.length && locs.every(s=>s===site+'/'||/^https:\/\/pdf-studio\.in(\/[a-z0-9-]+)+$/.test(s)),'Invalid or empty sitemap');
 const paths=new Set(locs.map(s=>new URL(s).pathname));
 assert.equal(paths.size,locs.length,'Duplicate loc');
 for(const path of required)assert(paths.has(path),'Missing '+path);
 for(const path of moves.keys())assert(!paths.has(path),'Legacy loc '+path);
 return paths;
}
export function extract(html){
 const d={links:[],canon:[],alternates:[],robots:[],ids:new Map(),options:[],ws:[],headings:0};
 function visit(n,picker=false,select=false,head=false){
  const a=Object.fromEntries((n.attrs||[]).map(x=>[x.name,x.value]));
  const tag=n.tagName;
  head ||= tag==='head';
  picker ||= (a.class||'').split(/\s+/).includes('utility-mode-picker');
  if(tag==='select')select=picker;
  if(select&&tag==='option'&&!('disabled' in a))d.options.push(a.value);
  if(tag==='h1')d.headings++;
  if(tag==='a'&&a.href)d.links.push(a.href);
  if(tag==='link'&&a.rel==='canonical')d.canon.push(head?a.href:null);
  if(head&&tag==='link'&&a.rel==='alternate'&&a.hreflang)d.alternates.push([a.hreflang,a.href]);
  if(tag==='meta'&&/^(robots|googlebot)$/i.test(a.name))d.robots.push(a.content);
  if(a.id)d.ids.set(a.id,[...(d.ids.get(a.id)||[]),a['data-mode']]);
  if('data-utility-workspace' in a)d.ws.push(a['data-utility-workspace']);
  for(const child of n.childNodes||[])visit(child,picker,select,head);
 }
 visit(parse(html));return d;
}
export function checkFragment(d,path,hash){
 const id=decodeURIComponent(hash.slice(1));
 function mode(slug){
  assert(slug&&d.options.filter(v=>v===slug).length===1,'Missing or duplicate task '+slug);
  assert.deepEqual(d.ws,[path.split('/').pop()],'Wrong default workspace');
 }
 if(/^(mode|example)-/.test(id))assert.equal(hash,'#'+id,'Client matches raw hash');
 if(id.startsWith('mode-'))return mode(id.slice(5));
 const hits=d.ids.get(id)||[];
 assert.equal(hits.length,1,'Missing or duplicate ID '+id);
 if(id.startsWith('example-')&&hits[0])mode(hits[0]);
}
export function audit(paths,docs,full=true,records=moves,expected=required){
 const issues=[],stats={sitemap:paths.size,snapshots:docs.size,links:0,checked:0,modeLinks:0,examples:0,modes:0,localizedPages:0};
 function run(source,href,fn){try{fn()}catch(e){issues.push({source,href,error:e.message})}}
 if(!docs.size)issues.push({error:'Empty snapshots'});
 for(const path of full?paths:expected)if(path!=='/'&&!docs.has(path))issues.push({source:path,error:'Missing snapshot'});
 for(const [path,d] of docs){
  run(path,'metadata',()=>{
   assert(paths.has(path),'Unexpected snapshot');
   assert.deepEqual(d.canon,[site+path]);
   assert.equal(d.headings,1,'Expected one h1');
   assert(!/\b(noindex|none)\b/i.test(d.robots.join(' ')),'Robots excluded');
  });
  if(d.alternates.length){
   stats.localizedPages++;
   run(path,'hreflang',()=>{
    const group=new Map(d.alternates);
    assert.equal(group.size,d.alternates.length);
    assert(group.has('en')&&group.get('x-default')===group.get('en'),'Missing English fallback');
    assert(d.alternates.some(([k,v])=>k!=='x-default'&&v===site+path),'Missing self');
    for(const [,href] of group){
     assert(href.startsWith(site+'/')&&paths.has(href.slice(site.length)),'Alternate absent '+href);
     if(full||docs.has(href.slice(site.length)))assert.deepEqual(new Map(docs.get(href.slice(site.length)).alternates),group,'Nonreciprocal '+href);
    }
   });
  }
  for(const href of d.links){
   stats.links++;
   run(path,href,()=>{
    const u=new URL(href,site+path);
    if(u.origin!==site||(!/^\/(?:[a-z]{2}(?:-[a-z]+)?\/)?utilities(?:\/|$)/i.test(u.pathname)&&!/^#(example|mode)-/.test(u.hash)))return;
    stats.checked++;
    assert(paths.has(u.pathname),'Internal target outside sitemap');
    if(u.hash){
     if(u.hash.startsWith('#mode-'))stats.modeLinks++;
     if(full||docs.has(u.pathname))checkFragment(docs.get(u.pathname),u.pathname,u.hash);
    }
   });
  }
 }
 for(const [source,href] of records)run(source,href,()=>{
  const u=new URL(href,site);
  checkFragment(docs.get(u.pathname),u.pathname,u.hash);
  stats[u.hash.startsWith('#mode-')?'modes':'examples']++;
 });
 return {stats,issues};
}
