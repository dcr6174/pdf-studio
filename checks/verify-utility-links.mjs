// Fails when a rendered public page links to a utility URL that does not answer 200.
// Every page in the sitemap is rendered to dist/client/_pages by
// scripts/render-public-pages.mjs, so this reads the exact HTML we ship: a card,
// a related-tool list or a worked-example list that points at a retired or pruned
// page shows up here before it reaches a reader.
import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';

const sitemap=await readFile('dist/client/sitemap.xml','utf8');
const live=new Set(Array.from(sitemap.matchAll(/<loc>https:\/\/pdf-studio\.in([^<]*)<\/loc>/g),m=>m[1].replace(/\/+$/,'')));
const root='dist/client/_pages';
const files=[];
async function walk(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const path=join(dir,entry.name);
    if(entry.isDirectory())await walk(path);
    else if(entry.name.endsWith('.html'))files.push(path);
  }
}
await walk(root);
const broken=new Map();
for(const file of files){
  const html=await readFile(file,'utf8');
  for(const match of html.matchAll(/href="(\/utilities\/[^"?]*)/g)){
    // A consolidated page links to a mode anchor: check the path, ignore the fragment.
    const href=match[1].split('#')[0].replace(/\/+$/,'');
    if(live.has(href))continue;
    if(!broken.has(href))broken.set(href,file);
  }
}
if(broken.size){
  console.error(`verify-utility-links: ${broken.size} utility links point at a page that is not in the sitemap`);
  for(const [href,file] of [...broken].slice(0,40))console.error(`  ${href}  (first seen in ${file})`);
  process.exit(1);
}
console.log(`verify-utility-links: ${files.length} rendered pages, every /utilities/ link resolves`);
