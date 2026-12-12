import {parseReconcileCsv} from './csv-key-reconcile.ts';

const MiB=1024*1024, DAY=86400000, ROWS=10000, GPX='http://www.topografix.com/GPX/1/1';
const encoder=new TextEncoder();
export async function readB35File(file:File){
 if(!file.size||file.size>2*MiB)throw Error('Choose a nonempty UTF-8 file up to 2 MiB.');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw Error('Save the file as UTF-8 first.');}
}
function csvLine(row:string[]){
 return row.map(v=>/[,\r\n"]/.test(v)?'"'+v.replaceAll('"','""')+'"':v).join(',')+'\r\n';
}
// Preserve exact cells; the workspace warns users to import CSV values as text.
function csvOutput(headers:string[]){
 const parts=[csvLine(headers)];let bytes=encoder.encode(parts[0]).length;
 return {
  add(row:string[]){
   const line=csvLine(row);
   bytes+=encoder.encode(line).length;
   if(bytes>4*MiB||parts.length>ROWS)throw Error('Use up to 10,000 output records and 4 MiB of output.');
   parts.push(line);
  },
  text(){return parts.join('');},
 };
}
function day(value:string){
 if(!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Use valid calendar dates in YYYY-MM-DD form.');
 const ms=Date.parse(value+'T00:00:00Z');
 if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==value)throw Error('Use valid calendar dates in YYYY-MM-DD form.');
 return ms/DAY;
}
const dayText=(offset:number)=>new Date(offset*DAY).toISOString().slice(0,10);
function header(headers:string[],name:string){
 const i=headers.indexOf(name);
 if(i<0)throw Error('Enter exact column headers, including capitalization and spaces.');
 return i;
}
function key(x:string){
 if(!x.trim()||x.length>256)throw Error('Each group needs a nonblank key of at most 256 characters.');
 return x;
}
function table(text:string){
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text))throw Error('Remove unsupported control characters before exporting CSV.');
 const table=parseReconcileCsv(text);
 if(!table.rows.length)throw Error('Include a header and at least one data record.');
 return table;
}
type CompleteValues={group:string;date:string;start:string;end:string};
export function completeDailyRows(text:string,options:CompleteValues){
 const {headers,rows}=table(text);
 const group=header(headers,options.group), date=header(headers,options.date);
 if(group===date||headers.some(h=>h.trim().toLowerCase()==='row_added'))throw Error('Choose distinct date and group columns. An output column named row_added is reserved.');
 const first=day(options.start), last=day(options.end), span=last-first+1;
 if(span<1||span>366)throw Error('Choose an inclusive range of one to 366 calendar dates.');
 const groups=new Map<string,Map<number,string[]>>();
 for(const row of rows){
  const g=key(row[group]), d=day(row[date]);
  if(d<first||d>last)throw Error('Every observed row must fall inside the supplied range.');
  let entries=groups.get(g);
  if(!entries){entries=new Map();groups.set(g,entries);}
  if(entries.has(d))throw Error('Keep only one observed record per exact group and date.');
  entries.set(d,row);
 }
 if(groups.size*span>ROWS)throw Error('Limit the result to 10,000 output records.');
 const out=csvOutput([...headers,'row_added']);
 let added=0;
 for(const [g,entries] of groups)for(let d=first;d<=last;d++){
  const observed=entries.get(d);
  if(observed){out.add([...observed,'0']);continue;}
  const row=Array<string>(headers.length).fill('');
  row[group]=g;row[date]=dayText(d);out.add([...row,'1']);added++;
 }
 return {csv:out.text(),added,count:groups.size*span};
}
type EffectiveValues={targetGroup:string;targetDate:string;refGroup:string;refDate:string;refValue:string;maxAge:string};
export function effectiveDateLookup(target:string,reference:string,options:EffectiveValues){
 const a=table(target), b=table(reference);
 const ag=header(a.headers,options.targetGroup), ad=header(a.headers,options.targetDate);
 const bg=header(b.headers,options.refGroup), bd=header(b.headers,options.refDate), bv=header(b.headers,options.refValue);
 if(ag===ad||new Set([bg,bd,bv]).size!==3)throw Error('Choose distinct group, date and reference value columns.');
 if(a.headers.some(h=>['matched_date','matched_value'].includes(h.trim().toLowerCase())))throw Error('Rename the existing matched_date or matched_value column before exporting.');
 const maxAge=options.maxAge;
 if(maxAge!==''&&(!/^\d{1,7}$/.test(maxAge)||Number(maxAge)>3652058))throw Error('Enter a whole number of days for maximum age, or leave it blank.');
 type Reference={d:number;date:string;value:string};
 const groups=new Map<string,Reference[]>();
 for(const row of b.rows){
  const g=key(row[bg]), date=row[bd], d=day(date);
  let entries=groups.get(g);
  if(!entries){entries=[];groups.set(g,entries);}
  entries.push({d,date,value:row[bv]});
 }
 for(const entries of groups.values()){
  entries.sort((x,y)=>x.d-y.d);
  if(entries.some((x,i)=>i>0&&x.d===entries[i-1].d))throw Error('Keep only one reference record per exact group and effective date.');
 }
 const out=csvOutput([...a.headers,'matched_date','matched_value']);let matched=0;
 for(const row of a.rows){
  const g=key(row[ag]), d=day(row[ad]), entries=groups.get(g)??[];
  let lo=0, hi=entries.length;
  while(lo<hi){
   const mid=Math.floor((lo+hi)/2);
   if(entries[mid].d<=d)lo=mid+1;else hi=mid;
  }
  const hit=lo>0?entries[lo-1]:undefined;
  const ok=hit&&(maxAge===''||d-hit.d<=Number(maxAge));
  if(ok)matched++;
  out.add([...row,ok?hit.date:'',ok?hit.value:'']);
 }
 return {csv:out.text(),matched,count:a.rows.length};
}

function coordinate(v:string|null,max?:number){
 if(!v||v.length>40||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v))throw Error('Use plain decimal coordinates and elevations, up to 40 characters.');
 if(max!==undefined){
  const [whole,frac='']=v.replace(/^[-+]/,'').split('.');
  const magnitude=BigInt(whole||'0');
  // GPX 1.1 longitude is [-180, 180), while latitudes include both endpoints.
  if(magnitude>BigInt(max)||magnitude===BigInt(max)&&(/[1-9]/.test(frac)||(max===180&&!v.startsWith('-'))))throw Error('A track point coordinate is outside the GPX range.');
 }
 return v;
}
function utc(v:string){
 if(!/^(?!0000)\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?Z$/.test(v))throw Error('Use explicit UTC point times ending in Z.');
 day(v.slice(0,10));
 return v;
}
const children=(e:Element,local:string)=>Array.from(e.children).filter(x=>x.namespaceURI===GPX&&x.localName===local);
function optional(point:Element,name:string,parse:(v:string)=>string){
 const found=children(point,name);
 if(found.length>1||found[0]?.children.length)throw Error('Each point may have one simple elevation and one simple time.');
 return found[0]?parse((found[0].textContent??'').trim()):'';
}
export function gpxTrackPointsCsv(raw:string){
 if(!raw.trim()||raw.length>2*MiB||encoder.encode(raw).length>2*MiB)throw Error('Choose a nonempty GPX file up to 2 MiB.');
 const body=raw.replace(/^<\?xml\s+version=["']1\.0["'](?:\s+encoding=["'][Uu][Tt][Ff]-8["'])?(?:\s+standalone=["'](?:yes|no)["'])?\s*\?>/,'');
 if(/<!\s*(?:DOCTYPE|ENTITY)\b|<\?/i.test(body))throw Error('Use GPX without DTDs, entity declarations or processing instructions.');
 const xml=new DOMParser().parseFromString(raw,'application/xml');
 const root=xml.documentElement;
 if(!root||root.localName!=='gpx'||root.namespaceURI!==GPX||root.getAttribute('version')!=='1.1'||['http://www.mozilla.org/newlayout/xml/parsererror.xml','http://www.w3.org/1999/xhtml'].some(ns=>xml.getElementsByTagNameNS(ns,'parsererror').length))throw Error('Choose well-formed XML in the GPX 1.1 namespace.');
 const out=csvOutput(['track','segment','point','latitude','longitude','elevation_m','time_utc']);let count=0;
 children(root,'trk').forEach((track,t)=>children(track,'trkseg').forEach((segment,s)=>children(segment,'trkpt').forEach((point,p)=>{
  if(++count>ROWS)throw Error('Use up to 10,000 track points.');
  out.add([String(t+1),String(s+1),String(p+1),coordinate(point.getAttribute('lat'),90),coordinate(point.getAttribute('lon'),180),optional(point,'ele',coordinate),optional(point,'time',utc)]);
 })));
 if(!count)throw Error('No GPX 1.1 track points were found. Waypoints and routes are not exported.');
 return {csv:out.text(),count};
}
