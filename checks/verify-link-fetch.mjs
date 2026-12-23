import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

// Run the actual handler with no network or D1. Each test gets fresh rate-limit state.
const source=await readFile(new URL('../app/api/fetch/route.ts',import.meta.url),'utf8');
const script=stripTypeScriptTypes(source)
  .replace(/import\s*\{\s*env\s*\}\s*from\s*['"]cloudflare:workers['"];?/, 'const env={};')
  .replace(/^export /gm,'');
const target='https://files.example/document.pdf';
const limit=50*1024*1024;
function handler(fetch,signals=AbortSignal){
  const get=runInNewContext(script+'\nGET',{fetch,URL,Response,Headers,TransformStream,AbortSignal:signals});
  return (url=target)=>get(new Request('https://studio.example/api/fetch?url='+encodeURIComponent(url),{
    headers:{Cookie:'private',Authorization:'private','CF-Connecting-IP':'192.0.2.1'},
  }));
}

function upstream(chunks,length,headers={}){
  const body=new ReadableStream({
    pull(controller){
      if(chunks.length)controller.enqueue(chunks.shift());
      else controller.close();
    },
  });
  if(length!==undefined)headers['Content-Length']=length;
  return new Response(body,{headers});
}

test('unknown size streams immediately, keeps all bytes and exposes only safe headers',async()=>{
  let stream;
  const body=new ReadableStream({start(controller){stream=controller;}});
  const request=handler(async()=>new Response(body,{headers:{
    'Content-Type':'application/pdf','Cache-Control':'public','Set-Cookie':'secret','X-Private':'secret',
  }}));
  const response=await request();
  assert.equal(response.status,200);
  assert.equal(response.headers.get('content-length'),null);
  assert.deepEqual(Object.fromEntries(response.headers),{
    'cache-control':'no-store','content-type':'application/pdf',
    'x-content-type-options':'nosniff','x-link-passthrough':'1',
  });
  const reader=response.body.getReader();
  stream.enqueue(Uint8Array.of(0,255));
  assert.deepEqual((await reader.read()).value,Uint8Array.of(0,255));
  stream.enqueue(Uint8Array.of(7));
  stream.close();
  assert.deepEqual((await reader.read()).value,Uint8Array.of(7));
  assert.equal((await reader.read()).done,true);
});

test('explicit zero and valid decimals keep their length',async()=>{
  for(const length of ['0','3','003']){
    const bytes=new Uint8Array(Number(length));
    const response=await handler(async()=>upstream([bytes],length))();
    assert.equal(response.headers.get('content-length'),String(bytes.length));
    assert.equal(response.headers.get('content-type'),'application/octet-stream');
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()),bytes);
  }
});

test('Paste link worker falls back after a CORS failure and receives the complete file',async()=>{
  const worker=await readFile(new URL('../public/link-fetch-v2.js',import.meta.url),'utf8');
  const bytes=Buffer.from('%PDF-1.7\nsynthetic\n%%EOF\n');
  const request=handler(async()=>upstream([bytes.subarray(0,5),bytes.subarray(5)]));
  let result;
  const self={postMessage(message){result=message;}};
  const calls=[];
  async function fetch(url,options){
    calls.push({url,options});
    if(url===target)throw new TypeError('synthetic CORS failure');
    return request();
  }
  runInNewContext(worker,{self,fetch,URL,File,Uint8Array});
  await self.onmessage({data:target});
  assert.deepEqual(calls.map(call=>call.url),[target,'/api/fetch?url='+encodeURIComponent(target)]);
  assert.equal(calls[0].options.credentials,'omit');
  assert.equal(calls[0].options.referrerPolicy,'no-referrer');
  assert.equal(calls[1].options.cache,'no-store');
  assert.equal(result.viaWorker,true);
  assert.equal(result.file.type,'application/pdf');
  assert.deepEqual(Buffer.from(await result.file.arrayBuffer()),bytes);
});

test('malformed lengths are never forwarded as a byte count',async()=>{
  for(const length of ['','  ','-1','+3','3.0','3e0','0x3','3, 3','abc']){
    const response=await handler(async()=>upstream([Uint8Array.of(1,2,3)],length))();
    assert.equal(response.headers.get('content-length'),null,JSON.stringify(length));
    assert.equal((await response.arrayBuffer()).byteLength,3);
  }
});

test('an encoded length cannot describe an already decoded body',async()=>{
  const response=await handler(async()=>upstream([Uint8Array.of(1,2,3)],'23',{'Content-Encoding':'gzip'}))();
  assert.equal(response.headers.get('content-length'),null);
  assert.equal((await response.arrayBuffer()).byteLength,3);
});

test('oversized decimal declarations fail before streaming, including numeric overflow',async()=>{
  for(const length of [String(limit+1),'9'.repeat(400)]){
    const response=await handler(async()=>upstream([],length))();
    assert.equal(response.status,413);
    assert.equal(response.headers.get('cache-control'),'no-store');
  }
});

test('the byte counter allows exactly 50 MiB and stops the next byte even with a false length',async()=>{
  const block=new Uint8Array(1024*1024);
  for(const length of [String(limit),undefined,'1','invalid']){
    const chunks=Array(50).fill(block);
    if(length!==String(limit))chunks.push(Uint8Array.of(1));
    const response=await handler(async()=>upstream(chunks,length))();
    assert.equal(response.status,200);
    const reader=response.body.getReader();
    for(let i=0;i<50;i++)assert.equal((await reader.read()).value.byteLength,block.length);
    if(length===String(limit))assert.equal((await reader.read()).done,true);
    else await assert.rejects(reader.read(),/too large/);
  }
});

test('private, credentialed and unsupported URLs and private redirects stay blocked',async()=>{
  const calls=[];
  const timeouts=[];
  const request=handler(async(url,options)=>{
    calls.push({url,options});
    return Response.redirect('https://127.0.0.1/file');
  },{timeout(ms){timeouts.push(ms);return AbortSignal.timeout(ms);}});
  for(const url of ['http://192.168.1.2/file','https://[::1]/','https://user:pass@files.example/','file:///local']){
    assert.equal((await request(url)).status,400);
  }
  assert.equal(calls.length,0);
  assert.equal((await request()).status,400);
  assert.equal(calls.length,1);
  assert.deepEqual(timeouts,[15000]);
  const [{url,options}]=calls;
  assert.equal(url,target);
  assert.equal(options.redirect,'manual');
  assert.ok(options.signal instanceof AbortSignal);
  assert.deepEqual([...new Headers(options.headers).keys()],['accept','accept-language','user-agent']);
});

test('redirect budget, request failures and empty upstream responses',async()=>{
  let count=0;
  const response=await handler(async()=>{count++;return Response.redirect(target);})();
  assert.equal(count,4);
  assert.equal(response.status,502);
  assert.equal((await handler(async()=>{throw new Error('timeout');})()).status,504);
  assert.equal((await handler(async()=>new Response(null,{status:204}))()).status,502);
  assert.equal((await handler(async()=>new Response('refused',{status:403}))()).status,502);
});

test('in-memory rate limit stops request 31 before the upstream fetch',async()=>{
  let calls=0;
  const request=handler(async()=>{calls++;return new Response(null,{status:204});});
  for(let i=0;i<30;i++)assert.equal((await request()).status,502);
  const response=await request();
  assert.equal(response.status,429);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(calls,30);
});
