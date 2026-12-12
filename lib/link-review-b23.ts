function httpLink(raw:string, clean=false){
 if(!/^https?:\/\//iu.test(raw)||/[\s\\\u0000-\u001f\u007f]/u.test(raw)||raw.length>2500)throw Error('Use absolute HTTP or HTTPS URLs with any spaces encoded.');
 let u:URL;
 try{u=new URL(raw);}catch{throw Error('One URL is invalid.');}
 if(u.username||u.password||(clean&&u.hash))throw Error('Links must not include credentials or, for an audit, a fragment.');
 return u;
}
function rows(input:string, fields:number, max=500){
 const v=input.replace(/\r\n?/gu,'\n').split('\n').filter(line=>line.trim()).map(line=>line.split('\t').map(cell=>cell.trim()));
 if(!v.length||v.length>max||v.some(line=>line.length!==fields||line.some(cell=>!cell)))throw Error('Enter 1–'+max+' nonblank lines with '+fields+' tab-separated fields each.');
 return v;
}
export function shareComposerLinks(input:string){
 const [url,...body]=input.trim().replace(/\r\n?/gu,'\n').split('\n');
 const page=httpLink(url??'');
 const message=body.join('\n').trim();
 if(Array.from(message).length>240||/[\u0000-\u0009\u000b-\u001f\u007f]/u.test(message))throw Error('Use at most 240 caption characters and no control characters.');
 if(Array.from(page.searchParams.keys()).some(k=>/^(?:signature|sig|token|access_token|auth|authorization|key-pair-id|policy|x-amz-.*|x-goog-.*)$/iu.test(k)))throw Error('This URL resembles a private or signed link. Use a public page instead.');
 const x=new URL('https://x.com/intent/tweet');
 if(message)x.searchParams.set('text',message);
 x.searchParams.set('url',page.href);
 const email='mailto:?body='+encodeURIComponent(message?message+'\r\n\r\n'+page.href:page.href);
 return 'X composer\n'+x.href+'\n\nEmail draft\n'+email;
}
export function auditCanonicalMap(input:string){
 const map=new Map<string,{target:string;row:number}>();
 for(const [i,[page,target]] of rows(input,2).entries()){
  const view=httpLink(page,true).href;
  if(map.has(view))throw Error('Source page is repeated at record '+(i+1)+'.');
  map.set(view,{target:httpLink(target,true).href,row:i+1});
 }
 const report=[];
 for(const source of map.keys()){
  const seen=new Set<string>();
  let cursor=source, status='Unlisted target', hops=0;
  while(map.has(cursor)){
   const next=map.get(cursor)!.target;
   if(next===cursor){status=hops===0?'Self-canonical':hops===1?'Direct to self-canonical':'Multiple hops';break;}
   seen.add(cursor);hops++;
   if(seen.has(next)){status='Cycle';break;}
   cursor=next;
  }
  report.push({record:map.get(source)!.row,status,hops});
 }
 return JSON.stringify({records:report},null,2);
}
export function checkLocaleReturns(input:string){
 const file=rows(input,3,1000), catalog=new Map<string,Map<string,string>>();
 const entries=file.map(([page,label,target],i)=>{
  const u=httpLink(page,true).href, v=httpLink(target,true).href;
  const tag=label.toLowerCase();
  if(!/^(?:x-default|[a-z]{2}(?:-[a-z]{4})?(?:-[a-z]{2})?)$/u.test(tag))throw Error('Use a two-letter language, optionally followed by script and/or region, or x-default (record '+(i+1)+').');
  const declarations=catalog.get(u)??new Map<string,string>();
  if(declarations.has(tag))throw Error('Locale label is repeated for one source page (record '+(i+1)+').');
  declarations.set(tag,v);catalog.set(u,declarations);
  return {u,tag,v,record:i+1};
 });
 const report=entries.map(({u,tag,v,record})=>{
  if(u===v)return {record,locale:tag,status:'Self link'};
  const returnSet=catalog.get(v);
  if(!returnSet)return {record,locale:tag,status:'Target not listed'};
  const declaresTargetLocale=returnSet.get(tag)===v;
  const directReturn=Array.from(returnSet.values()).includes(u);
  return {record,locale:tag,status:!directReturn?'Missing return link':!declaresTargetLocale?'Return found; target self-label differs':'Reciprocal'};
 });
 return JSON.stringify({records:report},null,2);
}
