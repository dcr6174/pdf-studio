export type Utility = {slug:string;title:string;category:string;description:string;sample:string;label:string;run:(input:string)=>string|Promise<string>};
const list:Utility[]=[];
function add(slug:string,title:string,category:string,description:string,sample:string,run:Utility['run'],label='Input'){list.push({slug,title,category,description,sample,label,run});}
const lines=(s:string)=>s.replace(/\r\n?/g,'\n').split('\n');
const words=(s:string)=>s.match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu)??[];
const chars=(s:string)=>Array.from(s);
const json=(s:string):unknown=>JSON.parse(s);
const pretty=(x:unknown)=>JSON.stringify(x,null,2);
const enc=new TextEncoder();
const fmt=(n:number)=>{if(!Number.isFinite(n))throw Error('Result is outside the supported numeric range.');return Number(n.toPrecision(12)).toString();};
const textSample='Hello world!\nPDF Studio is free.\nHello world!';
const text=(slug:string,title:string,desc:string,run:Utility['run'],sample=textSample)=>add(slug,title,'Text',desc,sample,run);
text('word-counter','Word counter','Count Unicode words.',s=>String(words(s).length));
text('character-counter','Character counter','Count Unicode code points and UTF-8 bytes.',s=>pretty({characters:chars(s).length,withoutWhitespace:chars(s.replace(/\s/gu,'')).length,bytes:enc.encode(s).length}));
text('line-counter','Line counter','Count total and non-empty lines.',s=>pretty({lines:s?lines(s).length:0,nonEmpty:lines(s).filter(x=>x.trim()).length}));
text('reading-time','Reading time','Estimate reading and speaking time at 200 and 130 words/minute.',s=>pretty({words:words(s).length,readingMinutes:Math.ceil(words(s).length/200),speakingMinutes:Math.ceil(words(s).length/130)}));
text('uppercase','Uppercase','Convert text to upper case.',s=>s.toUpperCase());
text('lowercase','Lowercase','Convert text to lower case.',s=>s.toLowerCase());
text('title-case','Title case','Capitalize the first letter of each word.',s=>s.toLowerCase().replace(/(^|[^\p{L}\p{M}\p{N}])(\p{L})/gu,(_,p:string,c:string)=>p+c.toUpperCase()));
text('sentence-case','Sentence case','Capitalize text after sentence punctuation.',s=>s.toLowerCase().replace(/(^|[.!?]\s+)(\p{L})/gu,(_,p:string,c:string)=>p+c.toUpperCase()));
text('remove-duplicate-lines','Remove duplicate lines','Keep the first exact occurrence of each line.',s=>[...new Set(lines(s))].join('\n'));
text('remove-empty-lines','Remove empty lines','Remove blank and whitespace-only lines.',s=>lines(s).filter(l=>l.trim()).join('\n'));
text('sort-lines','Sort lines','Sort lines alphabetically.',s=>lines(s).sort((a,b)=>a.localeCompare(b)).join('\n'));
text('reverse-lines','Reverse lines','Reverse the line order.',s=>lines(s).reverse().join('\n'));
text('reverse-text','Reverse text','Reverse grapheme clusters without splitting emoji.',s=>Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s),x=>x.segment).reverse().join(''));
text('trim-lines','Trim lines','Remove leading and trailing whitespace from each line.',s=>lines(s).map(l=>l.trim()).join('\n'));
text('normalize-spaces','Normalize spaces','Collapse spaces and tabs within each line.',s=>lines(s).map(l=>l.replace(/[ \t]+/g,' ').trim()).join('\n'));
text('number-lines','Number lines','Prefix each line with its line number.',s=>lines(s).map((l,i)=>(i+1)+'. '+l).join('\n'));
text('join-lines','Join lines','Join nonempty lines with spaces.',s=>lines(s).map(l=>l.trim()).filter(Boolean).join(' '));
text('remove-punctuation','Remove punctuation','Remove Unicode punctuation characters.',s=>s.replace(/\p{P}/gu,''));
text('extract-emails','Extract emails','List distinct email addresses found in text.',s=>[...new Set(s.match(/[\w.!#$%&'*+/=?^_{}|~-]+@[\w.-]+\.[A-Za-z]{2,}/g)??[])].join('\n'),'Contact hello@example.com or help@example.org');
text('extract-urls','Extract URLs','List HTTP and HTTPS URLs in text.',s=>[...new Set((s.match(/https?:\/\/[^\s<>"']+/gi)??[]).map(x=>x.replace(/[.,;!?]+$/,'')))].join('\n'),'Visit https://example.com and https://pdf-studio.in/');
text('extract-hashtags','Extract hashtags','Find unique Unicode hashtags.',s=>[...new Set(s.match(/#[\p{L}\p{M}\p{N}_]+/gu)??[])].join('\n'),'#PDF #tools #తెలుగు');
text('word-frequency','Word frequency','Count words, most frequent first.',s=>{const counts=new Map<string,number>();for(const w of words(s.toLowerCase()))counts.set(w,(counts.get(w)??0)+1);return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([w,n])=>w+'\t'+n).join('\n');});
text('slug-generator','URL slug generator','Create a lowercase, hyphen-separated Unicode slug.',s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^-+|-+$/g,''),'My New Project!');
text('unicode-normalizer','Unicode normalizer','Normalize Unicode text to NFC.',s=>s.normalize('NFC'),'Cafe\u0301');
text('snake-case','Snake case','Convert words to snake_case.',s=>words(s.replace(/(\p{Ll})(\p{Lu})/gu,'$1 $2')).map(w=>w.toLowerCase()).join('_'),'myNew Project');
text('camel-case','Camel case','Convert words to lower camelCase.',s=>words(s.replace(/(\p{Ll})(\p{Lu})/gu,'$1 $2')).map((w,i)=>i?w[0].toUpperCase()+w.slice(1).toLowerCase():w.toLowerCase()).join(''),'my new project');

const dev=(slug:string,title:string,desc:string,sample:string,run:Utility['run'])=>add(slug,title,'Developer',desc,sample,run);
dev('json-formatter','JSON formatter','Parse and pretty-print JSON.','{"name":"Studio","count":3}',s=>pretty(json(s)));
dev('json-minifier','JSON minifier','Parse JSON and remove insignificant whitespace.','{ "name": "Studio" }',s=>JSON.stringify(json(s)));
dev('json-validator','JSON validator','Check JSON syntax.','{"ok":true}',s=>{json(s);return 'Valid JSON';});
function sortKeys(x:unknown):unknown{if(Array.isArray(x))return x.map(sortKeys);if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,sortKeys(v)]));return x;}
dev('json-sort-keys','JSON key sorter','Sort object keys recursively.','{"z":1,"a":{"z":2,"a":1}}',s=>pretty(sortKeys(json(s))));
dev('base64-encode','Base64 encoder','Encode UTF-8 text as Base64.','Hello 🌍',s=>btoa(Array.from(enc.encode(s),b=>String.fromCharCode(b)).join('')));
dev('base64-decode','Base64 decoder','Decode Base64 into UTF-8 text.','SGVsbG8=',s=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(s.trim()),c=>c.charCodeAt(0))));
dev('url-encode','URL encoder','Percent-encode a URL component.','hello world & more',encodeURIComponent);
dev('url-decode','URL decoder','Decode a percent-encoded URL component.','hello%20world%20%26%20more',decodeURIComponent);
dev('url-parser','URL parser','Inspect an absolute HTTP or HTTPS URL.','https://example.com/path?q=hello#top',s=>{const u=new URL(s.trim());if(!['http:','https:'].includes(u.protocol))throw Error('Enter an HTTP or HTTPS URL.');return pretty({origin:u.origin,hostname:u.hostname,port:u.port,pathname:u.pathname,query:[...u.searchParams.entries()],fragment:u.hash});});
dev('html-escape','HTML encoder','Escape five HTML-sensitive characters.','<p>Hello & goodbye</p>',s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!)));
dev('html-unescape','HTML decoder','Decode common named and numeric HTML entities without executing markup.','&lt;p&gt;Hello &amp; goodbye&lt;/p&gt;',s=>s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(m,k:string)=>{if(k[0]==='#'){const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):m;}return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"} as Record<string,string>)[k.toLowerCase()]??m;}));
dev('text-to-hex','Text to hex','Convert UTF-8 bytes into hexadecimal.','Hello',s=>Array.from(enc.encode(s),b=>b.toString(16).padStart(2,'0')).join(' '));
dev('hex-to-text','Hex to text','Decode hexadecimal UTF-8 bytes.','48 65 6c 6c 6f',s=>{const h=s.replace(/\s/g,'');if(!/^(?:[0-9a-f]{2})+$/i.test(h))throw Error('Enter complete hexadecimal byte pairs.');return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(h.match(/../g)!,x=>parseInt(x,16)));});
dev('unicode-code-points','Unicode code points','List each character and its Unicode code point.','PDF తెలుగు 🌍',s=>chars(s).map(c=>'U+'+c.codePointAt(0)!.toString(16).toUpperCase().padStart(4,'0')+'\t'+JSON.stringify(c)).join('\n'));
dev('uuid-generator','UUID generator','Generate 1–100 cryptographically random UUID v4 values.','5',s=>{const n=Number(s);if(!Number.isInteger(n)||n<1||n>100)throw Error('Enter a whole number from 1 to 100.');return Array.from({length:n},()=>crypto.randomUUID()).join('\n');});
for(const algorithm of ['SHA-256','SHA-384','SHA-512'] as const)dev(algorithm.toLowerCase(),algorithm+' hash','Calculate a hexadecimal '+algorithm+' digest.','hello',async s=>Array.from(new Uint8Array(await crypto.subtle.digest(algorithm,enc.encode(s))),x=>x.toString(16).padStart(2,'0')).join(''));
dev('unix-to-iso','Unix timestamp to ISO','Convert Unix seconds to UTC ISO 8601.','1700000000',s=>{if(!s.trim())throw Error('Enter seconds.');return new Date(Number(s)*1000).toISOString();});
dev('iso-to-unix','ISO to Unix timestamp','Convert an ISO date-time with explicit timezone to Unix seconds.','2026-01-01T00:00:00Z',s=>{if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(s.trim()))throw Error('Include a date, time and timezone.');return fmt(Date.parse(s.trim())/1000);});
dev('jwt-decoder','JWT decoder','Decode JWT header and payload without verifying its signature.','eyJhbGciOiJub25lIn0.eyJzdWIiOiJzYW1wbGUifQ.',s=>{const p=s.trim().split('.');if(p.length!==3)throw Error('Enter a three-part JWT.');const d=(x:string)=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(x.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));return pretty({verified:false,header:d(p[0]),payload:d(p[1])});});

function nums(s:string,count:number){const p=s.trim().split(/[\s,]+/).map(Number);if(!s.trim()||p.length!==count||!p.every(Number.isFinite))throw Error('Enter '+count+' numbers separated by spaces.');return p;}
function calc(slug:string,title:string,desc:string,sample:string,count:number,fn:(n:number[])=>number){add(slug,title,'Calculators',desc,sample,s=>fmt(fn(nums(s,count))),'Numbers in the order described');}
function positive(n:number){if(n<=0)throw Error('Use a positive value.');return n;}
function nonnegative(n:number){if(n<0)throw Error('Use a nonnegative value.');return n;}
calc('percentage-calculator','Percentage calculator','Enter percentage and base amount.','15 200',2,([p,x])=>p*x/100);
calc('percentage-change','Percentage change','Enter original and new amount.','100 125',2,([a,b])=>(b-a)/positive(a)*100);
calc('discount-calculator','Discount calculator','Enter price and discount percentage (0–100).','999 20',2,([p,d])=>{if(d<0||d>100)throw Error('Discount must be 0–100.');return nonnegative(p)*(1-d/100);});
calc('gst-inclusive','Add GST','Enter pre-tax price and GST percent.','1000 18',2,([p,r])=>nonnegative(p)*(1+nonnegative(r)/100));
calc('gst-exclusive','Remove GST','Enter tax-inclusive price and GST percent.','1180 18',2,([p,r])=>nonnegative(p)/(1+nonnegative(r)/100));
calc('profit-margin','Profit margin','Enter selling price and cost. Returns percent.','150 100',2,([s,c])=>(positive(s)-nonnegative(c))/s*100);
calc('markup-calculator','Markup calculator','Enter cost and markup percentage. Returns selling price.','100 25',2,([c,m])=>nonnegative(c)*(1+nonnegative(m)/100));
calc('simple-interest','Simple interest','Enter principal, annual percent and years. Returns interest only.','10000 7 2',3,([p,r,y])=>nonnegative(p)*nonnegative(r)*nonnegative(y)/100);
calc('compound-interest','Compound growth','Enter principal, annual percent and years; annual compounding. Returns final amount.','10000 7 5',3,([p,r,y])=>nonnegative(p)*Math.pow(1+nonnegative(r)/100,nonnegative(y)));
calc('emi-calculator','Loan EMI','Enter loan amount, annual percent and whole number of months. Excludes fees.','100000 10 12',3,([p,r,m])=>{if(!Number.isInteger(m)||m<1)throw Error('Enter a positive whole month count.');const i=nonnegative(r)/1200;return i===0?nonnegative(p)/m:nonnegative(p)*i/(-Math.expm1(-m*Math.log1p(i)));});
calc('tip-calculator','Tip calculator','Enter bill and tip percentage. Returns tip amount.','850 10',2,([p,r])=>nonnegative(p)*nonnegative(r)/100);
calc('fuel-cost','Fuel cost calculator','Enter distance in km, mileage in km/L and price per litre.','250 18 105',3,([d,m,p])=>nonnegative(d)/positive(m)*nonnegative(p));
calc('rectangle-area','Rectangle area','Enter length and width in the same unit.','12 5',2,([a,b])=>nonnegative(a)*nonnegative(b));
calc('circle-area','Circle area','Enter radius. Returns square units.','5',1,([r])=>Math.PI*nonnegative(r)**2);
calc('triangle-area','Triangle area','Enter base and perpendicular height.','8 5',2,([b,h])=>nonnegative(b)*nonnegative(h)/2);
calc('cylinder-volume','Cylinder volume','Enter radius and height.','3 10',2,([r,h])=>Math.PI*nonnegative(r)**2*nonnegative(h));
calc('aspect-ratio','Aspect ratio calculator','Enter width, height and target width. Returns target height.','1920 1080 1280',3,([w,h,t])=>positive(h)/positive(w)*positive(t));

const conversions:[string,string,string,number][]=[
 ['km-to-miles','Kilometres','miles',1/1.609344],['miles-to-km','Miles','kilometres',1.609344],
 ['cm-to-inches','Centimetres','inches',1/2.54],['inches-to-cm','Inches','centimetres',2.54],
 ['meters-to-feet','Metres','feet',1/0.3048],['feet-to-meters','Feet','metres',0.3048],
 ['kg-to-lbs','Kilograms','pounds',1/0.45359237],['lbs-to-kg','Pounds','kilograms',0.45359237],
 ['litres-to-us-gallons','Litres','US gallons',1/3.785411784],['us-gallons-to-litres','US gallons','litres',3.785411784],
 ['sqft-to-sqm','Square feet','square metres',0.09290304],['sqm-to-sqft','Square metres','square feet',1/0.09290304],
 ['acres-to-hectares','Acres','hectares',0.40468564224],['hectares-to-acres','Hectares','acres',1/0.40468564224],
 ['kph-to-mph','Kilometres/hour','miles/hour',1/1.609344],['mph-to-kph','Miles/hour','kilometres/hour',1.609344],
 ['hours-to-seconds','Hours','seconds',3600],['seconds-to-hours','Seconds','hours',1/3600],
 ['bytes-to-mib','Bytes','MiB',1/1048576],['mib-to-bytes','MiB','bytes',1048576],
 ['kwh-to-joules','kWh','joules',3600000],['joules-to-kwh','Joules','kWh',1/3600000],
 ['bar-to-psi','Bar','psi',100000/6894.757293168],['psi-to-bar','PSI','bar',6894.757293168/100000]
];
for(const [slug,from,to,factor] of conversions)add(slug,from+' to '+to,'Converters','Convert '+from.toLowerCase()+' to '+to+'.','10',s=>fmt(nums(s,1)[0]*factor),from);
add('celsius-to-fahrenheit','Celsius to Fahrenheit','Converters','Convert °C to °F.','25',s=>fmt(nums(s,1)[0]*9/5+32),'Celsius');
add('fahrenheit-to-celsius','Fahrenheit to Celsius','Converters','Convert °F to °C.','77',s=>fmt((nums(s,1)[0]-32)*5/9),'Fahrenheit');
add('celsius-to-kelvin','Celsius to kelvin','Converters','Convert °C to K.','25',s=>fmt(nonnegative(nums(s,1)[0]+273.15)),'Celsius');
add('kelvin-to-celsius','Kelvin to Celsius','Converters','Convert K to °C.','298.15',s=>fmt(nonnegative(nums(s,1)[0])-273.15),'Kelvin');

export const everydayTools:readonly Utility[]=list;
export const everydayCategories=[...new Set(list.map(t=>t.category))];
export function getEverydayTool(slug:string){return everydayTools.find(t=>t.slug===slug);}
export async function runEverydayTool(slug:string,input:string){const tool=getEverydayTool(slug);if(!tool)throw Error('Unknown utility.');if(input.length>200000)throw Error('Use up to 200,000 input characters.');return await tool.run(input);}
