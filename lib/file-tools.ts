/** Local binary utilities. File contents never leave the browser. */
export type FileResult={summary:string;download?:Blob;filename?:string};
export type FileField={id:string;label:string;initial:string;min?:number;max?:number;choices?:string[]};
export type FileUtility={slug:string;title:string;description:string;category:'Files';count:1|2;maxCount?:number;maxBytes:number;maxBatchBytes?:number;browserOnly?:boolean;fields?:FileField[];sample:()=>File[];run:(files:File[],values:Record<string,string>)=>Promise<FileResult>};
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
function tool(slug:string,title:string,description:string,run:FileUtility['run'],options:Partial<Pick<FileUtility,'sample'|'count'|'maxCount'|'maxBytes'|'maxBatchBytes'|'browserOnly'|'fields'>>={}):FileUtility{return {slug,title,description,category:'Files',count:1,maxBytes:16*MiB,sample:standard,run,...options};}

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

const wholeField=(id:string,label:string,initial:number,min:number,max:number):FileField=>({id,label,initial:String(initial),min,max});
function setting(values:Record<string,string>,id:string){return Number(values[id]);}
function imageHeader(b:Uint8Array,fileSize:number):{format:'PNG'|'JPEG';width:number;height:number}{
 const header=identify(b),view=new DataView(b.buffer,b.byteOffset,b.length);
 let width=0,height=0;
 if(header==='PNG'&&b.length>=33&&view.getUint32(8)===13&&String.fromCharCode(...b.subarray(12,16))==='IHDR'){
  width=view.getUint32(16);height=view.getUint32(20);
 }else if(header==='JPEG'){
  const sof=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  let i=2;
  while(i+3<b.length&&b[i]===0xff){
   while(b[i]===0xff)i++;
   const marker=b[i++];
   if(marker===0xd9||marker===0xda||i+2>b.length)break;
   const length=view.getUint16(i);
   if(length<2||i+length>fileSize||i+length>b.length)break;
   if(sof.has(marker)&&length>=11&&length===8+3*b[i+7]){
    height=view.getUint16(i+3);width=view.getUint16(i+5);break;
   }
   i+=length;
  }
 }
 if(!width||!height||width>0x7fffffff||height>0x7fffffff)throw Error('Could not read PNG or JPEG dimensions within the first 256 KiB.');
 return {format:header as 'PNG'|'JPEG',width,height};
}
const pngSample=()=>new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aDCcAAAAASUVORK5CYII='),c=>c.charCodeAt(0))],'sample-photo.png',{type:'image/png'});
const safeFileLabel=(f:File)=>JSON.stringify(f.name);
const batchLimits={maxCount:20,maxBatchBytes:64*MiB};
async function equalFiles(a:File,b:File){
 if(a.size!==b.size)return false;
 for(let offset=0;offset<a.size;offset+=MiB){
  const [x,y]=await Promise.all([a.slice(offset,offset+MiB).arrayBuffer(),b.slice(offset,offset+MiB).arrayBuffer()]);
  const xx=new Uint8Array(x),yy=new Uint8Array(y);
  if(xx.some((v,i)=>v!==yy[i]))return false;
 }
 return true;
}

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
 ,tool('image-requirements-audit','Photo requirements checker','Compare stored PNG or JPEG dimensions, format and file size against limits you enter. Does not certify portal acceptance.',async([f],v)=>{
  const image=imageHeader(new Uint8Array(await f.slice(0,256*1024).arrayBuffer()),f.size);
  const width=setting(v,'width'),height=setting(v,'height'),limit=setting(v,'limit')*1024,format=v.format;
  const mismatches:string[]=[];
  if(width&&width!==image.width)mismatches.push('Stored width does not match '+width+' px.');
  if(height&&height!==image.height)mismatches.push('Stored height does not match '+height+' px.');
  if(limit&&f.size>limit)mismatches.push('File exceeds '+limit+' bytes.');
  if(format!=='Either'&&format!==image.format)mismatches.push('Expected '+format+', found '+image.format+'.');
  return report([mismatches.length?'Does not match the entered limits':width||height||limit||format!=='Either'?'Matches the entered limits':'No limits entered; showing file measurements',image.format+' · '+image.width+' × '+image.height+' px · '+f.size+' bytes',...mismatches,'Header check only. Stored dimensions ignore EXIF rotation; this does not validate image pixels or portal acceptance.'].join('\n'));
 },{sample:()=>[pngSample()],fields:[
  {id:'format',label:'Required file format',initial:'Either',choices:['Either','PNG','JPEG']},
  wholeField('width','Required width (px; 0 to skip)',0,0,100000),wholeField('height','Required height (px; 0 to skip)',0,0,100000),
  wholeField('limit','Max file size (KiB; 0 to skip)',0,0,16384)
 ]})
 ,tool('attachment-size-budget','Attachment size budget','Check a batch against both total and per-file attachment size limits before sending it.',async(files,v)=>{
  const each=setting(v,'each')*1024,totalLimit=setting(v,'total')*1024;
  const total=files.reduce((sum,f)=>sum+f.size,0),tooLarge=files.filter(f=>f.size>each);
  const totalLine=total>totalLimit?'Over the total limit by '+(total-totalLimit)+' bytes.':'Total space remaining: '+(totalLimit-total)+' bytes.';
  return report([!tooLarge.length&&total<=totalLimit?'Within both limits':'Over one or more entered limits','Files: '+files.length+' · Total: '+total+' bytes',totalLine,'Files over their individual limit: '+tooLarge.length,...files.map(f=>safeFileLabel(f)+' · '+f.size+' bytes'+(f.size>each?' · Over limit':'')),'Uses binary KiB (1,024 bytes). Some email providers count encoded message size; that overhead is not included.'].join('\n'));
 },{...batchLimits,sample:()=>[make('x'.repeat(1200),'one.txt'),make('y'.repeat(400),'two.txt')],fields:[wholeField('total','Total limit (KiB)',2,1,1048576),wholeField('each','Each file limit (KiB)',1,1,1048576)]})
 ,tool('find-duplicate-files','Find exact duplicate files','Group 2–20 files with identical bytes, even when their names differ. Nothing is deleted.',async(files)=>{
  const buckets=new Map<string,File[][]>();
  for(const f of files){
   const digest=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())));
   const key=f.size+':'+digest,existing=buckets.get(key)??[];
   let matched=false;
   for(const group of existing)if(await equalFiles(group[0],f)){group.push(f);matched=true;break;}
   if(!matched)existing.push([f]);
   buckets.set(key,existing);
  }
  const dups=[...buckets.values()].flat().filter(group=>group.length>1);
  const count=dups.reduce((sum,g)=>sum+g.length-1,0);
  return report([dups.length+' duplicate group'+(dups.length===1?'':'s')+' · '+count+' additional '+(count===1?'copy':'copies'),
   ...dups.map((g,i)=>'Group '+(i+1)+' ('+g[0].size+' bytes): '+g.map(safeFileLabel).join(', ')),
   'Groups use exact bytes, not visual similarity. No files are modified or deleted.'].join('\n'));
 },{...batchLimits,count:2,sample:()=>[make('same','first.txt'),make('same','renamed.txt'),make('different','third.txt')]})
 ,tool('utf16-to-utf8-file','Convert UTF-16 file to UTF-8','Convert UTF-16 LE or BE text with a byte-order mark to UTF-8 without changing line endings.',async([f])=>{
  const b=await bytes(f),le=b[0]===0xff&&b[1]===0xfe,be=b[0]===0xfe&&b[1]===0xff;
  if(!le&&!be||le&&b[2]===0&&b[3]===0)throw Error('Choose a UTF-16 text file with a UTF-16 byte-order mark, not UTF-32.');
  let text:string;
  try{text=new TextDecoder(le?'utf-16le':'utf-16be',{fatal:true,ignoreBOM:true}).decode(b.subarray(2));}
  catch{throw Error('Invalid UTF-16 text after the byte-order mark.');}
  const converted=new TextEncoder().encode(text);
  return out('Converted UTF-16 '+(le?'LE':'BE')+' to '+converted.length+' UTF-8 bytes. Line endings retained.',converted,'text/plain;charset=utf-8','pdf-studio-utf8.txt');
 },{maxBytes:4*MiB,sample:()=>[new File([Uint8Array.of(255,254,72,0,105,0,13,0,10,0)],'utf16-sample.txt')]})
 ,tool('text-file-line-length-audit','Text file line length audit','Find which lines in a UTF-8 file exceed your character limit without printing the text itself.',async([f],v)=>{
  const source=textDecoder().decode(await bytes(f)).replace(/^\uFEFF/,'');
  const limit=setting(v,'limit'),first:number[]=[];
  let count=0,lines=0,longest=0,length=0,ended=false;
  function finish(){lines++;longest=Math.max(longest,length);if(length>limit){count++;if(first.length<40)first.push(lines);}length=0;}
  for(let i=0;i<source.length;i++){
   const cp=source.codePointAt(i)!;
   if(cp===13||cp===10){finish();ended=true;if(cp===13&&source[i+1]==='\n')i++;}
   else{length++;ended=false;if(cp>0xffff)i++;}
  }
  if(source.length&&!ended)finish();
  return report(['Lines over '+limit+' characters: '+count+' of '+lines,'Longest line: '+longest+' characters',
   ...(first.length?['First '+first.length+' over-limit line numbers: '+first.join(', ')]:[]),
   'Counts Unicode code points, not visual columns. CRLF counts as one line break; a trailing newline does not add an empty line.'].join('\n'));
 },{maxBytes:4*MiB,sample:()=>[make('short\r\nthis line is longer\nతెలుగు 🌍\r')],fields:[wholeField('limit','Maximum characters per line',10,1,1000000)]})

 ,tool('pptx-text-to-pdf','PowerPoint text to PDF','Turn readable text in PPTX slides into a searchable PDF in presentation order. Slide design and images are not preserved.',async([file])=>{
  const {readPowerPointText}=await import('./powerpoint-text');
  const slides=await readPowerPointText(await bytes(file));
  const font=await fetch('/fonts/NotoSans-Regular.ttf');
  if(!font.ok)throw Error('The PDF font could not load. Try again when online.');
  const {textToPDF}=await import('./text-document');
  const text=slides.map((slide,i)=>'Slide '+(i+1)+'\n'+(slide||'[No readable text on this slide]')).join('\n\n');
  const pdf=await textToPDF(text,new Uint8Array(await font.arrayBuffer()));
  return out('Converted text from '+slides.length+' slides in presentation order. Images, charts, animations, speaker notes and original layout are not preserved.',new Uint8Array(pdf),'application/pdf','pdf-studio-slides-text.pdf');
 },{browserOnly:true,maxBytes:8*MiB,sample:()=>[new File([Uint8Array.from(atob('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'),c=>c.charCodeAt(0))],'sample-slides.pptx')]})

];
const index=new Map(fileTools.map(t=>[t.slug,t]));
export function getFileTool(slug:string){return index.get(slug);}
export function searchFileTools(query:string){const terms=query.toLowerCase().replace(/-/g,' ').trim().split(/\s+/).filter(Boolean);return fileTools.filter(t=>terms.every(term=>(t.title+' '+t.slug.replace(/-/g,' ')+' '+t.description+' '+t.category).toLowerCase().replace(/-/g,' ').includes(term)));}
export function defaultFileValues(t:FileUtility){return Object.fromEntries((t.fields??[]).map(f=>[f.id,f.initial]));}
export function validFileCount(t:FileUtility,count:number){return count>=t.count&&count<=(t.maxCount??t.count);}
export function fileCountLabel(t:FileUtility){return t.maxCount?t.count+'–'+t.maxCount+' files':t.count===1?'a file':'two files';}
export async function runFileTool(slug:string,files:File[],patch:Record<string,string>={}){
 const t=getFileTool(slug);if(!t)throw Error('Unknown file utility.');
 if(!validFileCount(t,files.length))throw Error('Choose '+(t.maxCount?fileCountLabel(t):'exactly '+t.count+' file'+(t.count===1?'':'s'))+'.');
 if(files.some(f=>f.size>t.maxBytes))throw Error('Each file must be '+(t.maxBytes/MiB)+' MiB or smaller.');
 if(t.maxBatchBytes&&files.reduce((sum,f)=>sum+f.size,0)>t.maxBatchBytes)throw Error('Selected files must total '+(t.maxBatchBytes/MiB)+' MiB or less.');
 const values={...defaultFileValues(t),...patch};
 for(const field of t.fields??[]){
  const value=values[field.id];
  if(field.choices){if(!field.choices.includes(value))throw Error('Choose a valid '+field.label.toLowerCase()+'.');}
  else if(!/^\d+$/.test(value)||Number(value)<field.min!||Number(value)>field.max!)throw Error(field.label+' must be a whole number from '+field.min+' to '+field.max+'.');
 }
 return t.run(files,values);
}
