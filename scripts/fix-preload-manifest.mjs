import {readFileSync,writeFileSync,existsSync} from 'node:fs';
// Rolldown can elide the JS stub of a CSS-only import after the RSC preload
// manifest is collected. Keep its stylesheet, but do not preload a nonexistent JS file.
const prefix='export default ';
const client=JSON.parse(readFileSync('dist/client/.vite/manifest.json','utf8'));
const cssOnly=new Set(Object.values(client).filter(e=>e.file?.endsWith('.css')).map(e=>e.file.split('/').pop().split('.')[0]));
// Some shared stylesheets appear only in their importing chunks' css lists.
const executable=new Set(Object.values(client).map(e=>'/'+e.file));
const linkedCSS=new Set(Object.values(client).flatMap(e=>e.css??[]).map(css=>'/'+css));
let removed=0;
// Both RSC and SSR copies are consumed by the deployed worker.
for(const file of ['dist/server/__vite_rsc_assets_manifest.js','dist/server/ssr/__vite_rsc_assets_manifest.js']){
 const source=readFileSync(file,'utf8');
 const manifest=JSON.parse(source.slice(prefix.length).trim().replace(/;$/,''));
for(const entry of Object.values(manifest.clientReferenceDeps)){
 entry.js=entry.js.filter(path=>{
  if(existsSync('dist/client'+path))return true;
  const stem=/\/([^/]+)-[\w-]{8}\.js$/.exec(path)?.[1];
  const linked=entry.css?.some(css=>linkedCSS.has(css)&&css.split('/').pop().split('.')[0]===stem&&existsSync('dist/client'+css));
  if(!stem||executable.has(path)||(!cssOnly.has(stem)&&!linked))throw new Error('Missing executable preload: '+path);
  removed++;return false;
 });
}
writeFileSync(file,prefix+JSON.stringify(manifest,null,2)+';\n');
}
console.log('Removed '+removed+' elided CSS-only JS preload references; all executable preloads exist.');
