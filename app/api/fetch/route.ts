import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';

/** A pipe for the "Paste link" import. Some hosts send no CORS headers, so the
 * browser cannot read the file itself; this route fetches it once and streams it
 * back with its own content type. The file is not stored or cached. Rate
 * limiting keeps a request counter and window start keyed by IP address. */
const LIMIT=50*1024*1024;
const TIMEOUT_MS=15000;
const MAX_REDIRECTS=3;
const WINDOW_MS=60_000;
const MAX_PER_WINDOW=30;

const refuse=(message:string,status=400)=>Response.json({error:message},{status,headers:{'Cache-Control':'no-store'}});

function privateHost(hostname:string){
  const host=hostname.toLowerCase().replace(/^\[|\]$/g,'');
  if(/^\d+\.\d+\.\d+\.\d+$/.test(host)){
    const [a,b]=host.split('.').map(Number);
    return a===0||a===10||a===127||a>=224||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===100&&b>=64&&b<=127);
  }
  if(host.includes(':'))return host==='::'||host==='::1'||host.startsWith('::ffff:')||/^f[cd]/.test(host)||/^fe[89ab]/.test(host);
  if(!host.includes('.'))return true;
  return /(?:^|\.)(?:local|internal|localhost|lan|home|arpa|intranet)$/.test(host);
}

function checked(value:string|null):URL|null{
  if(!value)return null;
  let url:URL;
  try{url=new URL(value);}catch{return null;}
  if(url.protocol!=='https:'&&url.protocol!=='http:')return null;
  if(url.username||url.password)return null;
  if(privateHost(url.hostname))return null;
  return url;
}

const seen=new Map<string,{start:number;count:number}>();
let tableReady=false;

async function rateLimited(ip:string){
  const now=Date.now();
  const local=seen.get(ip);
  if(local&&now-local.start<WINDOW_MS&&local.count>=MAX_PER_WINDOW)return true;
  try{
    const db=env.DB;
    if(!db)throw new Error('no database');
    if(!tableReady){
      await db.prepare('CREATE TABLE IF NOT EXISTS link_fetch_rate (ip TEXT PRIMARY KEY, window_start INTEGER NOT NULL, count INTEGER NOT NULL)').run();
      tableReady=true;
    }
    const row=await db.prepare('SELECT window_start,count FROM link_fetch_rate WHERE ip=?').bind(ip).first<{window_start:number;count:number}>();
    if(!row||now-row.window_start>=WINDOW_MS){
      await db.prepare('INSERT INTO link_fetch_rate (ip,window_start,count) VALUES (?,?,1) ON CONFLICT(ip) DO UPDATE SET window_start=excluded.window_start,count=1').bind(ip,now).run();
      seen.set(ip,{start:now,count:1});
      return false;
    }
    if(row.count>=MAX_PER_WINDOW)return true;
    await db.prepare('UPDATE link_fetch_rate SET count=count+1 WHERE ip=?').bind(ip).run();
    seen.set(ip,{start:row.window_start,count:row.count+1});
    return false;
  }catch{
    if(local&&now-local.start<WINDOW_MS){local.count+=1;return local.count>MAX_PER_WINDOW;}
    seen.set(ip,{start:now,count:1});
    return false;
  }
}

export async function GET(request:Request){
  const ip=request.headers.get('cf-connecting-ip')??'unknown';
  if(await rateLimited(ip))return refuse('Too many link imports from this connection. Wait a minute and try again.',429);

  let url=checked(new URL(request.url).searchParams.get('url'));
  if(!url)return refuse('That link cannot be fetched. Use a public http or https address.');

  let response:Response|undefined;
  for(let hop=0;hop<=MAX_REDIRECTS;hop+=1){
    try{
      response=await fetch(url.toString(),{method:'GET',redirect:'manual',signal:AbortSignal.timeout(TIMEOUT_MS),headers:{Accept:'*/*','Accept-Language':'en','User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'}});
    }catch{return refuse('That host did not answer in time. Download the file and open it from your device.',504);}
    if(response.status>=300&&response.status<400){
      const next=checked(response.headers.get('location'));
      if(!next)return refuse('That link redirects somewhere it may not go.');
      url=next;
      continue;
    }
    break;
  }
  if(!response)return refuse('That link did not answer.',502);
  if(response.status<200||response.status>=300)return refuse('That host refused the request ('+response.status+'). Download the file and open it from your device.',502);

  const declared=response.headers.get('content-length');
  const length=declared!==null&&/^\d+$/.test(declared)?Number(declared):null;
  if(length!==null&&length>LIMIT)return refuse('That file is larger than 50 MB.',413);
  if(!response.body)return refuse('That link returned no content.',502);

  let size=0;
  const counter=new TransformStream<Uint8Array,Uint8Array>({
    transform(chunk,controller){
      size+=chunk.byteLength;
      if(size>LIMIT){controller.error(new Error('too large'));return;}
      controller.enqueue(chunk);
    },
  });

  const headers=new Headers({
    'Content-Type':response.headers.get('content-type')??'application/octet-stream',
    'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff',
    'X-Link-Passthrough':'1',
  });
  // Fetch may decode the body while retaining the encoded byte count.
  if(length!==null&&!response.headers.has('content-encoding'))headers.set('Content-Length',String(length));
  return new Response(response.body.pipeThrough(counter),{status:200,headers});
}
