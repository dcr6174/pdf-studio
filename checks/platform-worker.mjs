// Run an isolated browser test suite against the built worker, never production.
import {unstable_dev} from 'wrangler';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {spawn} from 'node:child_process';
const [dir,...cmd]=process.argv.slice(2);
const worker=await unstable_dev('dist/server/index.js',{config:'dist/server/wrangler.json',local:true,persist:false,port:0,logLevel:'error',experimental:{disableExperimentalWarning:true,watch:false,testMode:true,forceLocal:true}});
try{
 const url='http://127.0.0.1:'+worker.port;
 if(cmd[0]==='capture'){
  const rows=JSON.parse(readFileSync(dir+'/routes.json','utf8'));mkdirSync(dir+'/html',{recursive:true});
  for(const [i,r] of rows.entries()){
   const res=await worker.fetch(r.path,{redirect:'manual'});r.http=res.status;
   if(res.status!==200){const location=res.headers.get('location');r.redirect=location?new URL(location,url).pathname:null;continue;}
   const html=await res.text();
   const clean=t=>t.replace(/<[^>]*>/g,'').replaceAll('&amp;','&').trim();
   r.title??=clean(html.match(/<title>(.*?)<\/title>/s)?.[1]??'');
   r.purpose??=html.match(/<meta name="description" content="([^"]*)"/)?.[1];
   const body=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*rel="(?:preload|modulepreload)"[^>]*>/gi,'');
   r.headings=Array.from(body.matchAll(/<h1[^>]*>(.*?)<\/h1>/gs),m=>clean(m[1]));
   r.actions=[...new Set(Array.from(body.matchAll(/<(button|summary|input|select|textarea)\b([^>]*?)(?:>(.*?)<\/\1>|\/>)/gs),m=>m[2].match(/aria-label="([^"]+)"/)?.[1]||clean(m[3]||'').slice(0,80)||m[1]))].slice(0,48);
   r.css=[...new Set(Array.from(body.matchAll(/href="([^"]+\.css)"/g),m=>m[1]))];
   r.links=[...new Set(Array.from(body.matchAll(/<a [^>]*href="(\/[^"]*)"/g),m=>m[1].split(/[?#]/)[0]))];
   writeFileSync(dir+'/html/'+i+'.html',body);
   if(i%300===0)console.log(i);
  }
  writeFileSync(dir+'/rendered.json',JSON.stringify(rows));
 }else{
  console.log('Testing',url);
  const test=spawn(cmd[0],cmd.slice(1),{stdio:'inherit',env:{...process.env,STUDIO_TEST_URL:url,STUDIO_QA:dir}});
  process.exitCode=await new Promise(r=>test.on('exit',code=>r(code??1)));
 }
}finally{await worker.stop();}
