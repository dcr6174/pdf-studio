/** Local binary utilities. File contents never leave the browser. */
export type FileResult={summary:string;download?:Blob;filename?:string};
export type FileUtility={slug:string;title:string;description:string;category:'Files';count:1|2;maxBytes:number;sample:()=>File[];run:(files:File[])=>Promise<FileResult>};
const MiB=1024*1024;
const make=(text:string,name='sample.txt')=>new File([text],name,{type:'text/plain'});
const standard=()=>[make('Hello, PDF Studio! తెలుగు\n')];
const bytes=async(f:File)=>new Uint8Array(await f.arrayBuffer());
const hex=(b:Uint8Array)=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const textDecoder=()=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
function encodeBase64(b:Uint8Array){let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);}
function identify(b:Uint8Array){
 const starts=(...v:number[])=>v.every((n,i)=>b[i]===n);
 const ascii=(at:number,n:number)=>String.fromCharCode(...b.subarray(at,at+n));
 if(starts(0x25,0x50,0x44,0x46,0x2d))return 'PDF';
 if(starts(0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a))return 'PNG';
 if(starts(0xff,0xd8,0xff))return 'JPEG';
 if(ascii(0,6)==='GIF87a'||ascii(0,6)==='GIF89a')return 'GIF';
 if(ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP')return 'WebP';
 if(ascii(0,4)==='RIFF'&&ascii(8,4)==='WAVE')return 'WAV';
 if(starts(0x50,0x4b,0x03,0x04)||starts(0x50,0x4b,0x05,0x06)||starts(0x50,0x4b,0x07,0x08))return 'ZIP container (may contain Office or EPUB data)';
 if(starts(0x1f,0x8b,0x08))return 'GZIP';
 if(starts(0x37,0x7a,0xbc,0xaf,0x27,0x1c))return '7-Zip';
 if(starts(0x52,0x61,0x72,0x21,0x1a,0x07))return 'RAR';
 if(starts(0x42,0x4d))return 'BMP';
 if(ascii(4,4)==='ftyp')return 'ISO base media container (such as MP4, HEIF or AVIF)';
 return 'Unknown signature';
}
const report=(summary:string):FileResult=>({summary});
const out=(summary:string,data:BlobPart,type:string,filename:string):FileResult=>({summary,download:new Blob([data],{type}),filename});
function tool(slug:string,title:string,description:string,run:FileUtility['run'],options:Partial<Pick<FileUtility,'sample'|'count'|'maxBytes'>>={}):FileUtility{return {slug,title,description,category:'Files',count:1,maxBytes:16*MiB,sample:standard,run,...options};}

type SubtitleCue={start:number;end:number;text:string;settings:boolean};
type SubtitleDocument={format:'SRT'|'WebVTT';cues:SubtitleCue[];ignored:number};
const srtSample='1\n00:00:00,500 --> 00:00:02,000\nHello, world!\n\n2\n00:00:02,500 --> 00:00:04,000\nతెలుగు subtitles.\n';
const vttSample='WEBVTT\n\n00:00:00.500 --> 00:00:02.000\nHello, world!\n\n00:00:02.500 --> 00:00:04.000\nతెలుగు subtitles.\n';
function subtitleTime(s:string,vtt:boolean){
 const m=(vtt?/^(?:(\d{2,4}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/:/^(\d{2,4}):([0-5]\d):([0-5]\d),(\d{3})$/).exec(s);
 if(!m)throw Error('Invalid subtitle timestamp: '+s);
 return ((Number(m[1]??0)*60+Number(m[2]))*60+Number(m[3]))*1000+Number(m[4]);
}
function stamp(ms:number,vtt:boolean){
 const pad=(n:number,d=2)=>String(n).padStart(d,'0');
 return pad(Math.floor(ms/3600000))+':'+pad(Math.floor(ms/60000)%60)+':'+pad(Math.floor(ms/1000)%60)+(vtt?'.':',')+pad(ms%1000,3);
}
function parseSubtitle(source:string):SubtitleDocument{
 const clean=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
 const vtt=/^WEBVTT(?:[ \t][^\n]*)?(?:\n|$)/.test(clean);
 const blocks=clean.split(/\n[ \t]*\n(?:[ \t]*\n)*/);
 let ignored=0;
 if(vtt){const header=blocks.shift()??'';if(header.includes('-->'))throw Error('WebVTT needs a blank line after its header.');if(header.includes('\n'))ignored++;}
 const cues:SubtitleCue[]=[];
 for(const block of blocks){
  if(vtt&&/^(?:NOTE(?:[ \t]|\n|$)|STYLE(?:\n|$)|REGION(?:\n|$))/.test(block)){ignored++;continue;}
  const rows=block.split('\n');
  if(!rows[0].includes('-->')){if(!vtt&&!/^\d+$/.test(rows[0].trim()))throw Error('Expected an SRT cue number.');rows.shift();}
  else if(!vtt)throw Error('SRT cues must have numeric cue identifiers.');
  const timing=rows.shift()??'',m=/^(\S+)[ \t]+-->[ \t]+(\S+)(?:[ \t]+(.+))?$/.exec(timing);
  if(!m||(!vtt&&m[3]))throw Error('Invalid cue timing line.');
  const start=subtitleTime(m[1],vtt),end=subtitleTime(m[2],vtt);
  if(end<=start)throw Error('Each cue must end after it starts.');
  if(!rows.length||!rows.join('\n').trim())throw Error('A cue is missing its text.');
  if(cues.length>=10000)throw Error('Use a subtitle file with at most 10,000 cues.');
  cues.push({start,end,text:rows.join('\n'),settings:!!m[3]});
 }
 if(!cues.length)throw Error('No subtitle cues found.');
 return {format:vtt?'WebVTT':'SRT',cues,ignored};
}
async function readSubtitle(file:File){return parseSubtitle(textDecoder().decode(await bytes(file)));}
function plainCue(text:string,format:SubtitleDocument['format']){
 // Keep conversion conservative: unsupported formatting must not disappear silently.
 if(/<[^>\n]*>/.test(text))throw Error('This converter supports plain-text cues only. Remove cue markup before converting.');
 if(format==='SRT')return text;
 const entities:Record<string,string>={amp:'&',lt:'<',gt:'>',nbsp:'\u00a0',lrm:'\u200e',rlm:'\u200f'};
 return text.replace(/&([a-zA-Z]+|#(?:x[0-9a-fA-F]+|\d+));/g,(match,key:string)=>{if(!Object.hasOwn(entities,key))throw Error('Unsupported WebVTT entity: '+match);return entities[key];});
}
function convertSubtitle(doc:SubtitleDocument,vtt:boolean){
 const text=doc.cues.map((cue,i)=>{
  const raw=plainCue(cue.text,doc.format),body=vtt?raw.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'):raw;
  return (vtt?'':String(i+1)+'\n')+stamp(cue.start,vtt)+' --> '+stamp(cue.end,vtt)+'\n'+body;
 }).join('\n\n');
 return (vtt?'WEBVTT\n\n':'')+text+'\n';
}
const subtitleOptions={maxBytes:2*MiB,sample:()=>[make(srtSample,'sample.srt')]};
const webvttOptions={maxBytes:2*MiB,sample:()=>[make(vttSample,'sample.vtt')]};

export const fileTools:readonly FileUtility[]=[
 ...(['SHA-256','SHA-384','SHA-512'] as const).map(algorithm=>tool('file-'+algorithm.toLowerCase(),algorithm+' file checksum','Calculate a '+algorithm+' digest of the exact bytes of any local file.',async([f])=>report(hex(new Uint8Array(await crypto.subtle.digest(algorithm,await f.arrayBuffer())))))),
 tool('file-compare','Compare two files','Check whether two files are byte-for-byte identical, regardless of filenames.',async([a,b])=>{if(a.size!==b.size)return report('Different files: byte counts differ ('+a.size+' vs '+b.size+').');const x=await bytes(a),y=await bytes(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return report('Different files: first unequal byte at offset '+i+' (zero-based).');return report('Identical: all '+x.length+' bytes match.');},{count:2,sample:()=>[make('same content','first.txt'),make('same content','second.txt')]}),
 tool('file-signature','File signature inspector','Inspect common file signatures without trusting the filename or MIME label.',async([f])=>{const b=new Uint8Array(await f.slice(0,64).arrayBuffer());return report(identify(b)+'\nFirst bytes: '+hex(b.subarray(0,16))+'\nHeader match only; this does not validate the whole file or establish safety.');},{sample:()=>[new File(['%PDF-1.7\n'],'header-sample.txt')]}),
 tool('file-hex-preview','Binary hex viewer','Read the first 4,096 bytes as hexadecimal and printable ASCII with offsets.',async([f])=>{const b=new Uint8Array(await f.slice(0,4096).arrayBuffer());const rows=[];for(let i=0;i<b.length;i+=16){const chunk=b.subarray(i,i+16);rows.push(i.toString(16).padStart(8,'0')+'  '+Array.from(chunk,n=>n.toString(16).padStart(2,'0')).join(' ').padEnd(47,' ')+'  '+Array.from(chunk,n=>n>=32&&n<=126?String.fromCharCode(n):'.').join(''));}return report('Showing '+b.length+' of '+f.size+' bytes\n'+rows.join('\n'));}),
 tool('file-to-base64','File to Base64','Encode a binary file as downloadable standard Base64 text.',async([f])=>{const s=encodeBase64(await bytes(f));return out('Encoded '+f.size+' bytes into '+s.length+' Base64 characters.\nPreview: '+s.slice(0,256)+(s.length>256?'…':''),s,'text/plain;charset=utf-8','pdf-studio-base64.txt');},{maxBytes:2*MiB}),
 tool('base64-to-file','Base64 file decoder','Decode a text file containing standard padded Base64 to its original binary bytes.',async([f])=>{const s=textDecoder().decode(await bytes(f)).replace(/[\t\n\r ]/g,'');const unpadded=s.replace(/=+$/,'');if(s.length%4!==0||/[^A-Za-z0-9+/]/.test(unpadded)||s.length-unpadded.length>2)throw Error('Enter a standard Base64 text file with correct padding.');const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(encodeBase64(b)!==s)throw Error('Invalid Base64 padding bits.');return out('Decoded '+b.length+' bytes.\nThe original filename and format are not stored in Base64.',b,'application/octet-stream','pdf-studio-decoded.bin');},{maxBytes:3*MiB,sample:()=>[make('SGVsbG8=','encoded.txt')]}),
 tool('utf8-file-validator','UTF-8 file validator','Check whether an entire file contains valid UTF-8 byte sequences.',async([f])=>{const b=await bytes(f);try{textDecoder().decode(b);return report('Valid UTF-8 byte sequences. This does not guarantee meaningful text.');}catch{return report('Invalid UTF-8 byte sequences. The file may be binary or use another encoding.');}}),
 tool('remove-utf8-bom','Remove UTF-8 BOM','Remove an initial UTF-8 byte order mark while preserving every remaining byte.',async([f])=>{const b=await bytes(f);textDecoder().decode(b);const has=b[0]===0xef&&b[1]===0xbb&&b[2]===0xbf;return out(has?'Removed the three-byte UTF-8 BOM.':'No UTF-8 BOM found; bytes are unchanged.',has?b.subarray(3):b,'text/plain;charset=utf-8','pdf-studio-no-bom.txt');},{sample:()=>[make('\uFEFFHello\n')]}),
 tool('normalize-file-newlines','Normalize text file line endings','Convert CRLF and lone CR line endings to LF in a valid UTF-8 file.',async([f])=>{const s=textDecoder().decode(await bytes(f));const matches=s.match(/\r\n?/g)?.length??0;return out('Normalized '+matches+' CRLF or CR line endings to LF.',s.replace(/\r\n?/g,'\n'),'text/plain;charset=utf-8','pdf-studio-lf.txt');},{sample:()=>[make('one\r\ntwo\rthree\n')]}),
 tool('file-information','File information','Show the selected file name, byte count, size units and browser-reported media type.',async([f])=>report(JSON.stringify({name:f.name,bytes:f.size,KiB:f.size/1024,MiB:f.size/MiB,browserReportedType:f.type||'Unknown',lastModified:new Date(f.lastModified).toISOString()},null,2)))
 ,tool('srt-to-vtt','SRT to WebVTT','Convert numbered plain-text SRT subtitle cues to WebVTT while retaining millisecond timing.',async([f])=>{const doc=await readSubtitle(f);if(doc.format!=='SRT')throw Error('Choose an SRT subtitle file.');return out('Converted '+doc.cues.length+' cues to WebVTT. Timing and plain text retained.',convertSubtitle(doc,true),'text/vtt;charset=utf-8','pdf-studio-subtitles.vtt');},subtitleOptions)
 ,tool('vtt-to-srt','WebVTT to SRT','Convert plain-text WebVTT captions to numbered SRT cues; positioning and non-cue blocks are omitted.',async([f])=>{const doc=await readSubtitle(f);if(doc.format!=='WebVTT')throw Error('Choose a WebVTT subtitle file.');return out('Converted '+doc.cues.length+' cues to SRT. Omitted '+doc.ignored+' non-cue blocks and '+doc.cues.filter(c=>c.settings).length+' cue positioning settings. Cue identifiers are renumbered.',convertSubtitle(doc,false),'text/plain;charset=utf-8','pdf-studio-subtitles.srt');},webvttOptions)
 ,tool('subtitle-transcript','Extract subtitle transcript','Read plain-text SRT or WebVTT cues and download their text in file order, without timestamps.',async([f])=>{const doc=await readSubtitle(f);return out('Extracted text from '+doc.cues.length+' cues. Repeated captions are retained.',doc.cues.map(c=>plainCue(c.text,doc.format)).join('\n\n')+'\n','text/plain;charset=utf-8','pdf-studio-transcript.txt');},subtitleOptions)
 ,tool('subtitle-timing-report','Subtitle timing inspector','Inspect SRT or WebVTT cue count, final end time, overlapping cues and out-of-order start times.',async([f])=>{const doc=await readSubtitle(f);let latest=0,previousStart=-1,outOfOrder=0;for(const c of doc.cues){if(c.start<previousStart)outOfOrder++;previousStart=c.start;latest=Math.max(latest,c.end);}let overlap=0,maxEnd=-1;for(const c of [...doc.cues].sort((a,b)=>a.start-b.start)){if(c.start<maxEnd)overlap++;maxEnd=Math.max(maxEnd,c.end);}return report(JSON.stringify({format:doc.format,cueCount:doc.cues.length,lastEnd:stamp(latest,true),cuesOverlappingEarlierCue:overlap,outOfOrderStarts:outOfOrder,ignoredNonCueBlocks:doc.ignored,cuesWithPositioning:doc.cues.filter(c=>c.settings).length},null,2));},webvttOptions)

];
const index=new Map(fileTools.map(t=>[t.slug,t]));
export function getFileTool(slug:string){return index.get(slug);}
export function searchFileTools(query:string){const terms=query.toLowerCase().replace(/-/g,' ').trim().split(/\s+/).filter(Boolean);return fileTools.filter(t=>terms.every(term=>(t.title+' '+t.slug.replace(/-/g,' ')+' '+t.description+' '+t.category).toLowerCase().replace(/-/g,' ').includes(term)));}
export async function runFileTool(slug:string,files:File[]){const t=getFileTool(slug);if(!t)throw Error('Unknown file utility.');if(files.length!==t.count)throw Error('Choose exactly '+t.count+' file'+(t.count===1?'':'s')+'.');if(files.some(f=>f.size>t.maxBytes))throw Error('Each file must be '+(t.maxBytes/MiB)+' MiB or smaller.');return t.run(files);}
