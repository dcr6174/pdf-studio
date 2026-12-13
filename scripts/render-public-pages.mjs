// Produce anonymous HTML using exactly the Worker + client chunks we ship.
// A fresh asset manifest is published atomically with each Worker release.
// Do not cache RSC responses, route parameters, owner state or form input.
import {mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {unstable_dev} from 'wrangler';

const root='dist/page-staging';
const destination='dist/client/_pages';
const sitemap=await readFile('dist/client/sitemap.xml','utf8');
const paths=Array.from(sitemap.matchAll(/<loc>https:\/\/pdf-studio\.in(\/[^<]*)<\/loc>/g),m=>m[1]).filter(path=>path!=='/');
if(!paths.length||paths.some(path=>!/^([/][a-z0-9-]+)+$/.test(path)))throw Error('Invalid public path inventory');
await rm(destination,{recursive:true,force:true});
await rm(root,{recursive:true,force:true});
const worker=await unstable_dev('dist/server/index.js',{
  config:'dist/server/wrangler.json',local:true,persist:false,port:0,logLevel:'error',
  experimental:{disableExperimentalWarning:true,watch:false,testMode:true,forceLocal:true}
});
let count=0, bytes=0;
async function render(path){
  // A new, ephemeral Worker with no cookies, credentials or form data.
  const r=await worker.fetch(path,{redirect:'manual',headers:{Accept:'text/html'}});
  if(r.status!==200||!r.headers.get('content-type')?.startsWith('text/html')||
    r.headers.has('set-cookie')||/private|no-store/.test(r.headers.get('cache-control')??'')||
    /noindex/.test(r.headers.get('x-robots-tag')??''))throw Error('Unsafe public response '+path+' '+r.status);
  const html=await r.text();
  if(!html.includes('</html>')||!html.includes('href="https://pdf-studio.in'+path+'"')||
    !html.includes('<h1')||html.includes('<!--$!-->')||/https?:\/\/(?:localhost|127\.0\.0\.1):\d+/.test(html))
    throw Error('Incomplete or noncanonical public HTML '+path);
  const file=root+path+'.bin';
  await mkdir(dirname(file),{recursive:true});
  await writeFile(file,html);
  bytes+=Buffer.byteLength(html);
  if(++count%500===0)console.log('Prepared '+count+' pages');
}
try{
  for(let i=0;i<paths.length;i+=8)await Promise.all(paths.slice(i,i+8).map(render));
  console.log('Prepared '+count+' anonymous sitemap pages ('+Math.round(bytes/1024/1024)+' MiB).');
}finally{await worker.stop();}
await rename(root,destination);
