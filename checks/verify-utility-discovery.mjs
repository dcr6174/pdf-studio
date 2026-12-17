import {build} from 'esbuild';
import {readFile,rm,mkdtemp} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {join,dirname} from 'node:path';
import {moves,site,extract} from './migration-audit.mjs';
import assert from 'node:assert/strict';
const root=process.cwd(),temp=await mkdtemp(join(root,'.discovery-'));
try{
 const outfile=join(temp,'helpers.mjs');
 await build({stdin:{contents:
  "export {findHomeTools,findSavedTool,savedToolKey} from './lib/home-catalog.ts';"+
  "export {search} from './components/tool-search-dialog.tsx';"+
  "export {utilityWorkedGuides} from './lib/utility-worked-guides.ts';"+
  "export * as locales from './lib/merge-guide/routes.ts';",loader:'ts',resolveDir:root},
  outfile,bundle:true,format:'esm',platform:'node',packages:'external',alias:{'@':root},loader:{'.css':'empty'},logLevel:'silent',
  plugins:[{name:'local-search-export',setup(b){
   b.onResolve({filter:/.*/},a=>a.kind==='dynamic-import'?{path:a.path,external:true}:undefined);
   b.onLoad({filter:/tool-search-dialog\.tsx$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {search};',loader:'tsx',resolveDir:dirname(path)}));
  }}]});
 const api=await import(pathToFileURL(outfile));
 const counts={},failures=[];
 function check(test,id,ok){
  counts[test]??={checked:0,pass:0};counts[test].checked++;
  if(ok)counts[test].pass++;else failures.push({test,id});
 }
 const guides=new Map(api.utilityWorkedGuides.map(g=>[g.slug,g.tool]));
 const docs=new Map();
 async function page(path){
  if(!docs.has(path))docs.set(path,extract(await readFile('dist/client/_pages'+path+'.bin','utf8')));
  return docs.get(path);
 }
 for(const [old,href] of moves){
  if(href.includes('#mode-')){
   const saved=api.findSavedTool(old);
   check('saved',old,saved?.href===href&&api.savedToolKey(saved)===old);
   check('home',old,saved&&api.findHomeTools(saved.title).some(t=>t.href===href));
   check('dialog',old,saved&&api.search(saved.title).some(t=>t.href===href&&t.kind==='Tool'));
  }else if(old.startsWith('/utilities/guides/')){
   const [path,id]=href.split('#'),tool=guides.get(id.slice(8)),mapped=moves.get('/utilities/'+tool);
   const expected=mapped?tool:undefined;
   const node=(await page(path)).ids.get(id);
   check('guideTask',old,!!tool&&node?.length===1&&node[0]===expected&&(!mapped||mapped.split('#')[0]===path));
  }
 }
 const l=api.locales;
 for(const [ids,variants] of [[l.guideIds,l.guideVariants],[l.toolKeys,l.toolVariants]]){
  for(const id of ids){
   const expected=variants(id,site);
   for(const [lang,url] of Object.entries(expected)){
    if(lang==='x-default')continue;
    const d=await page(new URL(url).pathname);
    check('alternates',url,d.alternates.length===Object.keys(expected).length&&d.alternates.every(([k,v])=>expected[k]===v));
   }
  }
 }
 assert.equal(counts.saved.checked,840);
 console.log(JSON.stringify({counts,failures},null,2));
 if(failures.length)process.exitCode=1;
}finally{await rm(temp,{recursive:true,force:true})}
