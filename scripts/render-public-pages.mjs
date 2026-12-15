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
// Snapshot only the pages the build already ships as HTML. Everything else is served
// live by the same Worker from the same registry, so the sitemap and the tool count
// can grow without making every deploy prerender the whole catalogue.
let snapshot=paths;
try{
  const manifest=JSON.parse(await readFile('dist/client/prerender-paths.json','utf8'));
  if(!Array.isArray(manifest)||!manifest.length||manifest.some(path=>typeof path!=='string'||!/^([/][a-z0-9-]+)+$/.test(path)))
    throw Error('Invalid prerender manifest');
  const allowed=new Set(manifest),known=new Set(paths);
  const unknown=manifest.filter(path=>!known.has(path));
  if(unknown.length)throw Error('Prerender manifest lists a path outside the sitemap: '+unknown[0]);
  snapshot=paths.filter(path=>allowed.has(path));
}catch(error){
  if(error?.code!=='ENOENT')throw error; // No manifest: snapshot every sitemap page, as before.
}
await rm(destination,{recursive:true,force:true});
await rm(root,{recursive:true,force:true});
const boot=()=>unstable_dev('dist/server/index.js',{
  config:'dist/server/wrangler.json',local:true,persist:false,port:0,logLevel:'error',
  experimental:{disableExperimentalWarning:true,watch:false,testMode:true,forceLocal:true}
});
// Recycle the render worker periodically: its module and response caches grow with
// every page, and a single long-lived worker is what pushes the build out of memory.
const batch=400;
let worker=await boot();
let count=0, bytes=0;
async function render(path){
  // A new, ephemeral Worker with no cookies, credentials or form data.
  // Render in vinext's non-streaming metadata mode. The same stored HTML serves
  // browsers and link crawlers, which may only inspect the initial head.
  const r=await worker.fetch(path,{redirect:'manual',headers:{
    Accept:'text/html','User-Agent':'PDFStudioSnapshot/1.0 (compatible; Twitterbot/1.0)'
  }});
  if(r.status!==200||!r.headers.get('content-type')?.startsWith('text/html')||
    r.headers.has('set-cookie')||/private|no-store/.test(r.headers.get('cache-control')??'')||
    /noindex/.test(r.headers.get('x-robots-tag')??''))throw Error('Unsafe public response '+path+' '+r.status);
  const html=await r.text();
  if(!html.includes('</html>')||!html.includes('href="https://pdf-studio.in'+path+'"')||
    !html.includes('<h1')||html.includes('<!--$!-->')||/https?:\/\/(?:localhost|127\.0\.0\.1):\d+/.test(html))
    throw Error('Incomplete or noncanonical public HTML '+path);
  const head=html.slice(0,html.indexOf('</head>'));
  const card=head.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  if(!card || !head.includes('<meta name="twitter:image" content="'+card+'"') ||
    !head.includes('rel="manifest"') || !head.includes('id="studio-install"'))
    throw Error('Missing share or web install metadata in the head of '+path);
  const file=root+path+'.bin';
  await mkdir(dirname(file),{recursive:true});
  await writeFile(file,html);
  bytes+=Buffer.byteLength(html);
  if(++count%500===0)console.log('Prepared '+count+' pages');
}
try{
  for(let start=0;start<snapshot.length;start+=batch){
    const slice=snapshot.slice(start,start+batch);
    for(let i=0;i<slice.length;i+=8)await Promise.all(slice.slice(i,i+8).map(render));
    if(start+batch<snapshot.length){await worker.stop();worker=await boot();}
  }
  console.log('Prepared '+count+' anonymous pages from '+snapshot.length+' snapshot paths ('+Math.round(bytes/1024/1024)+' MiB); '+paths.length+' sitemap URLs stay live.');
}finally{await worker.stop();}
await rename(root,destination);
