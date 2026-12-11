/** Local binary utilities. File contents never leave the browser. */
// Synthetic 32 × 24 JPEG with fictional example tags, also available in the guide.
const jpegExifSample = '/9j/4AAQSkZJRgABAQAAAQABAAD/4QD4RXhpZgAATU0AKgAAAAgABQEPAAIAAAAMAAAASgEQAAIAAAAOAAAAVgESAAMAAAABAAYAAIdpAAQAAAABAAAAZIglAAQAAAABAAAAigAAAABTdHVkaW8gRGVtbwBQb2NrZXQgQ2FtZXJhAAABkAMAAgAAABQAAAB2AAAAADIwMjQ6MDY6MTUgMDk6MzA6MDAAAAQAAQACAAAAAk4AAAAAAgAFAAAAAwAAAMAAAwACAAAAAkUAAAAABAAFAAAAAwAAANgAAAAAAAAADAAAAAEAAAAiAAAAAQAAAAAAAAABAAAAOAAAAAEAAAAHAAAAAQAAAAAAAAAB/9sAQwAIBgYHBgUIBwcHCQkICgwUDQwLCwwZEhMPFB0aHx4dGhwcICQuJyAiLCMcHCg3KSwwMTQ0NB8nOT04MjwuMzQy/9sAQwEJCQkMCwwYDQ0YMiEcITIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIy/8AAEQgAGAAgAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/aAAwDAQACEQMRAD8Alooor6Y6wooooAKKKKACiiigD//Z';
// Small synthetic inspection fixtures; the worked guides link complete Office files.
const officeLayoutAuditSamples={"pptx":["synthetic-pptx-audit.pptx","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"],"xlsx":["synthetic-xlsx-audit.xlsx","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"],"docx":["synthetic-docx-audit.docx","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"]} as const;
const auditSample=(ext:keyof typeof officeLayoutAuditSamples)=>{
 const [name,bytes]=officeLayoutAuditSamples[ext];
 return [new File([Uint8Array.from(atob(bytes),char=>char.charCodeAt(0))],name)];
};
export type FileResult={summary:string;download?:Blob;filename?:string};
export type FileField={id:string;label:string;initial:string;min?:number;max?:number;color?:boolean;choices?:string[]};
export type FileUtility={slug:string;title:string;description:string;category:'Files';count:1|2;maxCount?:number;maxBytes:number;maxBatchBytes?:number;browserOnly?:boolean;fields?:FileField[];sample:()=>File[];run:(files:File[],values:Record<string,string>)=>Promise<FileResult>};
const MiB=1024*1024;
const make=(text:string,name='sample.txt')=>new File([text],name,{type:'text/plain'});
const standard=()=>[make('Hello, PDF Studio! తెలుగు\n')];
const interoperabilityExample=(kind:'pptx'|'xlsx'|'docx')=>{
 const [name,encoded]={"pptx":["office-presenter-cues-v1.pptx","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"],"docx":["office-redirect-review-v1.docx","UEsDBBQAAAAIAAAAIQB7DHvowwAAAHYBAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbH2QuQ7CQAxEfyXaFhEjCgqU0AAtUPAD1sZJVuyltbn+nk04CoQo7fGbGbk63iNxcXPWc616kbgEYN2TQy5DJJ+VNiSHksfUQUR9wo5gPpstQAcv5GUqg4daVRtq8Wyl2N7ymk3wtcq4KtbPuyGqVhijNRolyzCo8JNLZPkPePHNV7vpq1mZyfGGexN58krYXygl01BxwCQ7dNkOriE10AR9djmi/F/0R15oW6Ppww9uMQVNzMZ3zpYfxaHx7x4wvnv1AFBLAwQUAAAACAAAACEASx6+94cAAADwAAAACwAAAF9yZWxzLy5yZWxzjc87DgIhEAbgqxAOsLNaWBigsrE1ewECwyMujwwY9fZSWKzGwnLmn3x/Rlxw1T2W3EKsjT3Smpvkofd6BGgmYNJtKhXzSFyhpPsYyUPV5qo9wn6eD0BbgyuxNdnZSk47zpZnxX/k4lw0eCrmljD3HwVfF0PW5LFLfi9kwb7X02A5KAEfD6oXUEsDBBQAAAAIAAAAIQCitqtxrAAAAGkBAAARAAAAd29yZC9kb2N1bWVudC54bWylkE0OwiAQha/ScACpXbggbVfewBMg0JYIzGSgwd7eUquuTEzcvMmbny8v02ahQc3ehFTdvQtR5I5NKaHgPKrJeBkPgCasswHIy7RaGnkG0kigTIw2jN7xpq5P3Esb2I6hXzAwDFaZ8x7gCSHjZLIQ4mQxsr7N4gp6KRWLTAsacjbcKhJWd2w+bjtUJPWXGdFZQxUCJelaXppFadP38ebwO7T5B8pfkfnnuf0DUEsDBBQAAAAIAAAAIQCVGwgVqQAAALQBAAAcAAAAd29yZC9fcmVscy9kb2N1bWVudC54bWwucmVsc8XRvQrCMBDA8VcpeYBedXCQtpMODi7iCxzptQnNx5GkWN/eiAgVKrg5hjt+94fUFzKYtHdRaY7FbI2LjVAp8R4gSkUWY+mZXJ70PlhM+RkGYJQjDgTbqtpBWBqirZdmceoaMW1Ecb0z/SL7vteSDl5OllxaOQAqS8FoN2YUw0DpxcanOzEbTaGkGS0bAm+699bZdzngOCcKDo2Atc7tvzod3b53wscntQ9QSwECFAMUAAAACAAAACEAewx76MMAAAB2AQAAEwAAAAAAAAAAAAAAgAEAAAAAW0NvbnRlbnRfVHlwZXNdLnhtbFBLAQIUAxQAAAAIAAAAIQBLHr73hwAAAPAAAAALAAAAAAAAAAAAAACAAfQAAABfcmVscy8ucmVsc1BLAQIUAxQAAAAIAAAAIQCitqtxrAAAAGkBAAARAAAAAAAAAAAAAACAAaQBAAB3b3JkL2RvY3VtZW50LnhtbFBLAQIUAxQAAAAIAAAAIQCVGwgVqQAAALQBAAAcAAAAAAAAAAAAAACAAX8CAAB3b3JkL19yZWxzL2RvY3VtZW50LnhtbC5yZWxzUEsFBgAAAAAEAAQAAwEAAGIDAAAAAA=="],"xlsx":["office-contact-export-v1.xlsx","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"]}[kind];
 return [new File([Uint8Array.from(atob(encoded),v=>v.charCodeAt(0))],name)];
};
const officeExample=(kind:'pptx'|'xlsx'|'docx')=>{
 const examples={
  pptx:['office-workshop-outline-v1.pptx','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'],
  xlsx:['office-budget-formulas-v1.xlsx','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'],
  docx:['office-shipment-revisions-v1.docx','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'],
 };const [name,encoded]=examples[kind];return [new File([Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))],name)];
};

const rasterSamples={
 'colored-badge':'iVBORw0KGgoAAAANSUhEUgAAAAMAAAABCAYAAAAb4BS0AAAAFUlEQVR4nGP4z8Dwn+E/w38Ghv//ASPpBfu0IUeGAAAAAElFTkSuQmCC',
 'badge-mask':'iVBORw0KGgoAAAANSUhEUgAAAAMAAAABCAYAAAAb4BS0AAAAFUlEQVR4nGP4////fwYGhv8NDQ3/ATRdB3sdhdBPAAAAAElFTkSuQmCC',
 'stripe':'iVBORw0KGgoAAAANSUhEUgAAAAMAAAABCAYAAAAb4BS0AAAAFUlEQVR4nGMQERH5HxAQ8P/EiRP/AR8qBoLOc6T5AAAAAElFTkSuQmCC',
 'tone-strip':'iVBORw0KGgoAAAANSUhEUgAAAAQAAAABCAYAAAD5PA/NAAAAGklEQVR4nGNgYGD4Lykp+f/OnTv//////x8AOjEJ2Vfr+y0AAAAASUVORK5CYII=',
} as const;
const rasterEffectSamples={
 'paper-tone-strip':'iVBORw0KGgoAAAANSUhEUgAAAAMAAAABCAYAAAAb4BS0AAAAFUlEQVR4nGNgYGD439DQ8P//////ASJ1B3sZ9YAtAAAAAElFTkSuQmCC',
 'solid-badge':'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAYAAAD+Bd/7AAAAFklEQVR4nGN87RTwnwEPYMInOVgUAADrBgKIuLf8ZwAAAABJRU5ErkJggg==',
 'two-panel-test':'iVBORw0KGgoAAAANSUhEUgAAAAUAAAAFCAYAAACNbyblAAAAHElEQVR4nGNkYGD4z8DAwBAQEMAAA0wMWACFggDAIQH5b5GdtQAAAABJRU5ErkJggg==',
};
const rasterEffectSample=(kind:keyof typeof rasterEffectSamples)=>new File([Uint8Array.from(atob(rasterEffectSamples[kind]),c=>c.charCodeAt(0))],kind+'.png',{type:'image/png'});
const rasterSample=(kind: keyof typeof rasterSamples)=>new File([Uint8Array.from(atob(rasterSamples[kind]),c=>c.charCodeAt(0))],kind+'.png',{type:'image/png'});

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

type SubtitleCue={start:number;end:number;text:string;settings:boolean;id?:string};
type SubtitleDocument={format:'SRT'|'WebVTT';cues:SubtitleCue[];ignored:number};
const mp4TrackSample='AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAOybW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAA+gAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAt10cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAA+gAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAKAAAABaAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAPoAAAIAAABAAAAAAJVbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAoAAAAKABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAACAG1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAcBzdGJsAAAAwHN0c2QAAAAAAAAAAQAAALBhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAKAAWgBIAAAASAAAAAAAAAABFUxhdmM2MS4xOS4xMDEgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAANmF2Y0MBZAAK/+EAGWdkAAqs2UKN+TARAAADAAEAAAMAFA8SJZYBAAZo6+PLIsD9+PgAAAAAEHBhc3AAAAABAAAAAQAAABRidHJ0AAAAAAAAG7AAAAAAAAAAGHN0dHMAAAAAAAAAAQAAAAoAAAQAAAAAFHN0c3MAAAAAAAAAAQAAAAEAAABgY3R0cwAAAAAAAAAKAAAAAQAACAAAAAABAAAUAAAAAAEAAAgAAAAAAQAAAAAAAAABAAAEAAAAAAEAABQAAAAAAQAACAAAAAABAAAAAAAAAAEAAAQAAAAAAQAACAAAAAAcc3RzYwAAAAAAAAABAAAAAQAAAAoAAAABAAAAPHN0c3oAAAAAAAAAAAAAAAoAAALrAAAAEAAAAA0AAAANAAAADQAAABYAAAAPAAAADQAAAA0AAAAVAAAAFHN0Y28AAAAAAAAAAQAAA+IAAABhdWR0YQAAAFltZXRhAAAAAAAAACFoZGxyAAAAAAAAAABtZGlyYXBwbAAAAAAAAAAAAAAAACxpbHN0AAAAJKl0b28AAAAcZGF0YQAAAAEAAAAATGF2ZjYxLjcuMTAzAAAACGZyZWUAAAN+bWRhdAAAAq4GBf//qtxF6b3m2Ui3lizYINkj7u94MjY0IC0gY29yZSAxNjQgcjMxMDggMzFlMTlmOSAtIEguMjY0L01QRUctNCBBVkMgY29kZWMgLSBDb3B5bGVmdCAyMDAzLTIwMjMgLSBodHRwOi8vd3d3LnZpZGVvbGFuLm9yZy94MjY0Lmh0bWwgLSBvcHRpb25zOiBjYWJhYz0xIHJlZj0zIGRlYmxvY2s9MTowOjAgYW5hbHlzZT0weDM6MHgxMTMgbWU9aGV4IHN1Ym1lPTcgcHN5PTEgcHN5X3JkPTEuMDA6MC4wMCBtaXhlZF9yZWY9MSBtZV9yYW5nZT0xNiBjaHJvbWFfbWU9MSB0cmVsbGlzPTEgOHg4ZGN0PTEgY3FtPTAgZGVhZHpvbmU9MjEsMTEgZmFzdF9wc2tpcD0xIGNocm9tYV9xcF9vZmZzZXQ9LTIgdGhyZWFkcz0zIGxvb2thaGVhZF90aHJlYWRzPTEgc2xpY2VkX3RocmVhZHM9MCBucj0wIGRlY2ltYXRlPTEgaW50ZXJsYWNlZD0wIGJsdXJheV9jb21wYXQ9MCBjb25zdHJhaW5lZF9pbnRyYT0wIGJmcmFtZXM9MyBiX3B5cmFtaWQ9MiBiX2FkYXB0PTEgYl9iaWFzPTAgZGlyZWN0PTEgd2VpZ2h0Yj0xIG9wZW5fZ29wPTAgd2VpZ2h0cD0yIGtleWludD0yNTAga2V5aW50X21pbj0xMCBzY2VuZWN1dD00MCBpbnRyYV9yZWZyZXNoPTAgcmNfbG9va2FoZWFkPTQwIHJjPWNyZiBtYnRyZWU9MSBjcmY9MjMuMCBxY29tcD0wLjYwIHFwbWluPTAgcXBtYXg9NjkgcXBzdGVwPTQgaXBfcmF0aW89MS40MCBhcT0xOjEuMDAAgAAAADVliIQAEf/+5+P8Cm18xHE6dhj699bXcqLo14dXGIU8gurtjqjfh3cMtTgUH12BEgAF7Br68QAAAAxBmiRsQQ/+qlUAPGAAAAAJQZ5CeId/AGhBAAAACQGeYXRDfwCUgAAAAAkBnmNqQ38AlIEAAAASQZpoSahBaJlMCHf//qmWAOaBAAAAC0GehkURLDv/AGhBAAAACQGepXRDfwCUgQAAAAkBnqdqQ38AlIAAAAARQZqpSahBbJlMCG///qeEAcc=';
const driftSrtSample="1\n00:00:01,000 --> 00:00:02,000\nIntro\n\n2\n00:00:05,000 --> 00:00:06,500\nA quick demonstration.\n\n3\n00:00:09,000 --> 00:00:10,500\nEnd card.\n";
const gapSrtSample="1\n00:00:03,000 --> 00:00:04,500\nIntroduction\n\n2\n00:00:04,000 --> 00:00:06,000\nDemonstration\n\n3\n00:00:08,000 --> 00:00:09,000\nCredits\n";
const srtSample='1\n00:00:00,500 --> 00:00:02,000\nHello, world!\n\n2\n00:00:02,500 --> 00:00:04,000\nతెలుగు subtitles.\n';
const clipExcerptSample='1\n00:00:00,100 --> 00:00:01,000\nOpening\n\n2\n00:00:01,500 --> 00:00:02,700\n<i>Question</i>\n\n3\n00:00:03,000 --> 00:00:04,200\nAnswer\n\n4\n00:00:04,700 --> 00:00:05,600\nNext question\n';
async function decodeEditInput(file:File,label:string){
 try{return textDecoder().decode(await bytes(file));}
 catch{throw Error(label+' must be saved as UTF-8.');}
}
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
function parseSubtitle(source:string,preserveText=false):SubtitleDocument{
 const normalized=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 let clean=normalized;
 if(preserveText){
  const rows=normalized.split('\n');
  let first=0,last=rows.length;
  while(first<last&&!rows[first].trim())first++;
  while(last>first&&!rows[last-1].trim())last--;
  clean=rows.slice(first,last).join('\n');
 }else clean=normalized.trim();
 const vtt=/^WEBVTT(?:[ \t][^\n]*)?(?:\n|$)/.test(clean);
 const blocks=clean.split(/\n[ \t]*\n(?:[ \t]*\n)*/);
 let ignored=0;
 if(vtt){const header=blocks.shift()??'';if(header.includes('-->'))throw Error('WebVTT needs a blank line after its header.');if(header.includes('\n'))ignored++;}
 const cues:SubtitleCue[]=[];
 for(const block of blocks){
  if(vtt&&/^(?:NOTE(?:[ \t]|\n|$)|STYLE(?:\n|$)|REGION(?:\n|$))/.test(block)){ignored++;continue;}
  const rows=block.split('\n');
  let id:string|undefined;
  if(!rows[0].includes('-->')){if(!vtt&&!/^\d+$/.test(rows[0].trim()))throw Error('Expected an SRT cue number.');id=rows.shift()?.trim();}
  else if(!vtt)throw Error('SRT cues must have numeric cue identifiers.');
  const timing=rows.shift()??'',m=/^(\S+)[ \t]+-->[ \t]+(\S+)(?:[ \t]+(.+))?$/.exec(timing);
  if(!m||(!vtt&&m[3]))throw Error('Invalid cue timing line.');
  const start=subtitleTime(m[1],vtt),end=subtitleTime(m[2],vtt);
  if(end<=start)throw Error('Each cue must end after it starts.');
  if(!rows.length||!rows.join('\n').trim())throw Error('A cue is missing its text.');
  if(cues.length>=10000)throw Error('Use a subtitle file with at most 10,000 cues.');
  cues.push({start,end,text:rows.join('\n'),settings:!!m[3],id});
 }
 if(!cues.length)throw Error('No subtitle cues found.');
 return {format:vtt?'WebVTT':'SRT',cues,ignored};
}
async function readSubtitle(file:File,preserveText=false){return parseSubtitle(textDecoder().decode(await bytes(file)),preserveText);}
async function readComparisonSrt(file:File,label:string){
 try{
  const source=textDecoder().decode(await bytes(file));
  if(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(source)){
   const doc=parseSubtitle(source,true);
   if(doc.format==='SRT')return doc.cues;
  }
 }catch{/* Do not reveal rejected file contents in the error. */}
 throw Error(label+' must be a valid numbered UTF-8 SRT file with up to 10,000 nonempty cues.');
}
function plainCue(text:string,format:SubtitleDocument['format']){
 // Keep conversion conservative: unsupported formatting must not disappear silently.
 if(/<[^>\n]*>/.test(text))throw Error('This converter supports plain-text cues only. Remove cue markup before converting.');
 if(format==='SRT')return text;
 const entities:Record<string,string>={amp:'&',lt:'<',gt:'>',nbsp:'\u00a0',lrm:'\u200e',rlm:'\u200f'};
 return text.replace(/&([a-zA-Z]+|#(?:x[0-9a-fA-F]+|\d+));/g,(match,key:string)=>{if(!Object.hasOwn(entities,key))throw Error('Unsupported WebVTT entity: '+match);return entities[key];});
}
function captionReadingText(source:string,cue:number){
 // SRT renderers do not all agree on style extensions. Count a documented subset.
 const style:string[]=[];
 const plain=source.replace(/<[^<>\n]*>/g,tag=>{
  const match=/^<(\/?)([bius])>$/i.exec(tag);
  if(!match)throw Error('Cue '+cue+': use plain text or balanced b, i, u or s styling only.');
  const kind=match[2].toLowerCase();
  if(match[1]){
   if(style.pop()!==kind)throw Error('Cue '+cue+': close style tags in order.');
  }else style.push(kind);
  return '';
 });
 if(style.length)throw Error('Cue '+cue+': close each style tag.');
 if(plain.includes('<'))throw Error('Cue '+cue+': encode a literal opening angle bracket as &lt;.');
 const entities:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
 return plain.replace(/&([a-zA-Z][a-zA-Z0-9]*|#[a-zA-Z0-9]+);/g,(_match,key:string)=>{
  if(!Object.hasOwn(entities,key))throw Error('Cue '+cue+': replace unsupported entities with UTF-8 text.');
  return entities[key];
 }).replace(/\s+/gu,' ').trim();
}
function shiftSrt(source:string,offset:number){
 // Split around line endings so that every non-timestamp byte stays unchanged.
 const lines=source.split(/(\r\n|\n|\r)/);
 const timing=/^([ \t]*)(\d{2,4}:[0-5]\d:[0-5]\d,\d{3})([ \t]+-->[ \t]+)(\d{2,4}:[0-5]\d:[0-5]\d,\d{3})([ \t].*)?$/;
 const limit=36_000_000_000;
 const format=(ms:number,original:string)=>stamp(ms,false).padStart(original.length,'0');
 let state:'id'|'timing'|'text'='id', body=false, count=0, earliest=limit;
 for(let i=0;i<lines.length;i+=2){
  const line=lines[i], check=i===0?line.replace(/^\uFEFF/,''):line;
  if(state==='text'){
   if(check.trim()){body=true;continue;}
   if(!body)throw Error('Cue '+count+' is missing its caption text.');
   state='id';
  }
  if(state==='id'){
   if(!check.trim())continue;
   if(!/^\d+$/.test(check.trim()))throw Error('Expected a numbered SRT cue. Choose a UTF-8 .srt file, not WebVTT.');
   state='timing';continue;
  }
  const m=timing.exec(line);
  if(!m)throw Error('Cue '+(count+1)+' has an invalid SRT timing line.');
  const start=subtitleTime(m[2],false),end=subtitleTime(m[4],false);
  if(end<=start)throw Error('Cue '+(count+1)+' must end after it starts.');
  earliest=Math.min(earliest,start);
  if(start+offset<0)throw Error('The shift moves cue '+(count+1)+' before 00:00:00,000. Use a smaller advance. Nothing was changed.');
  if(end+offset>=limit)throw Error('The shift moves cue '+(count+1)+' beyond the supported 9,999-hour range.');
  if(++count>10_000)throw Error('Use an SRT file with at most 10,000 cues.');
  lines[i]=m[1]+format(start+offset,m[2])+m[3]+format(end+offset,m[4])+(m[5]??'');
  state='text';body=false;
 }
 if(state==='timing'||(state==='text'&&!body))throw Error('The last cue is missing its timing or caption text.');
 if(!count)throw Error('No SRT subtitle cues found.');
 return {text:lines.join(''),count,earliest};
}
function convertSubtitle(doc:SubtitleDocument,vtt:boolean){
 const text=doc.cues.map((cue,i)=>{
  const raw=plainCue(cue.text,doc.format),body=vtt?raw.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'):raw;
  return (vtt?'':String(i+1)+'\n')+stamp(cue.start,vtt)+' --> '+stamp(cue.end,vtt)+'\n'+body;
 }).join('\n\n');
 return (vtt?'WEBVTT\n\n':'')+text+'\n';
}
const captionsA='1\n00:00:01,000 --> 00:00:03,000\nAn original line.\n\n2\n00:00:04,000 --> 00:00:06,000\nA second original line.\n';
const captionsB='1\n00:00:01,000 --> 00:00:03,000\nమొదటి పంక్తి.\n\n2\n00:00:05,000 --> 00:00:07,000\nరెండవ పంక్తి.\n';
const repeatSample='1\n00:00:01,000 --> 00:00:02,000\n<i>Hold this shot.</i>\n\n2\n00:00:02,000 --> 00:00:03,000\n<i>Hold this shot.</i>\n\n3\n00:00:03,000 --> 00:00:04,000\nNext shot.\n';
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

// Observe only the first logical CSV record, including quoted multiline names.
async function firstCsvHeader(file:File){
 const limit=64*1024;
 const slice=new Uint8Array(await file.slice(0,limit).arrayBuffer());
 let boundary=slice.length,quoted=false,hasTerminator=false;
 for(let i=0;i<slice.length;i++){
  if(slice[i]===34){if(quoted&&slice[i+1]===34)i++;else quoted=!quoted;}
  else if(!quoted&&(slice[i]===10||slice[i]===13)){boundary=i+1;hasTerminator=true;break;}
 }
 if(!hasTerminator&&file.size>limit)throw Error('The complete header must fit within the first 64 KiB.');
 const source=textDecoder().decode(slice.subarray(0,boundary)).replace(/^\uFEFF/,'');
 const cells:string[]=[];
 let cell='',state:'start'|'plain'|'quote'|'closed'='start';
 const push=()=>{if(!cell.trim()||/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(cell)||cell.length>256)throw Error('Use nonblank header names of at most 256 characters without control codes.');if(cells.length===500)throw Error('Use up to 500 header columns.');cells.push(cell);cell='';state='start';};
 let finished=false;
 for(let i=0;i<source.length;i++){
  const ch=source[i];
  if(state==='quote'){
   if(ch==='"'){if(source[i+1]==='"'){cell+='"';i++;}else state='closed';}else cell+=ch;
  }else if(ch===','){push();}
  else if(ch==='\n'||ch==='\r'){push();finished=true;break;}
  else if(state==='closed')throw Error('A quoted header must end at a comma or line break.');
  else if(ch==='"'){if(state!=='start')throw Error('A quoted header must start with a quotation mark.');state='quote';}
  else{cell+=ch;state='plain';}
  if(cell.length>256)throw Error('Use header names of at most 256 characters.');
 }
 if(!finished){
  if(state==='quote')throw Error('Close the quoted header name.');
  push();
 }
 if(new Set(cells).size!==cells.length)throw Error('Use unique column names in each file.');
 return cells;
}
const printArtSample=()=>new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAABAAAAAMCAYAAABr5z2BAAAAI0lEQVR4nGNgGPKAEcb4z8Dwn0gNjMh8JkpdMGoAFQwYeAAAkwMCDjEhkN0AAAAASUVORK5CYII='),c=>c.charCodeAt(0))],'print-margin-art.png',{type:'image/png'});
function wavSessionSample(kind:'base'|'overlay'){
 const frames=kind==='base'?2400:800, freq=kind==='base'?250:500;
 const buf=new ArrayBuffer(44+frames*2),view=new DataView(buf);
 for(const [at,text] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']] as const) for(let i=0;i<text.length;i++)view.setUint8(at+i,text.charCodeAt(i));
 view.setUint32(4,buf.byteLength-8,true);view.setUint32(16,16,true);
 view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,8000,true);view.setUint32(28,16000,true);view.setUint16(32,2,true);view.setUint16(34,16,true);view.setUint32(40,frames*2,true);
 for(let i=0;i<frames;i++)view.setInt16(44+i*2,Math.round(10000*Math.sin(i*2*Math.PI*freq/8000)),true);
 return new File([buf],kind+'-sample.wav',{type:'audio/wav'});
}
const runWavSession=(job:'overlay'|'split'|'mute'):FileUtility['run']=>async(f,v)=>(await import('./wav-session-edits.ts')).editWavSession(job,f,v);
const pdfDeclarationEditSample=()=>[new File([Uint8Array.from(atob('JVBERi0xLjcKJYGBgYEKCjEgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFsgNSAwIFIgNyAwIFIgOSAwIFIgMTEgMCBSIF0KL0NvdW50IDQKPj4KZW5kb2JqCgoyIDAgb2JqCjw8Ci9UeXBlIC9DYXRhbG9nCi9QYWdlcyAxIDAgUgo+PgplbmRvYmoKCjMgMCBvYmoKPDwKL1Byb2R1Y2VyIDxGRUZGMDA3MDAwNjQwMDY2MDAyRDAwNkMwMDY5MDA2MjAwMjAwMDI4MDA2ODAwNzQwMDc0MDA3MDAwNzMwMDNBMDAyRjAwMkYwMDY3MDA2OTAwNzQwMDY4MDA3NTAwNjIwMDJFMDA2MzAwNkYwMDZEMDAyRjAwNDgwMDZGMDA3MDAwNjQwMDY5MDA2RTAwNjcwMDJGMDA3MDAwNjQwMDY2MDAyRDAwNkMwMDY5MDA2MjAwMjk+Ci9Nb2REYXRlIChEOjIwMjYxMjA5MDAwMDAwWikKL0NyZWF0b3IgPEZFRkYwMDcwMDA2NDAwNjYwMDJEMDA2QzAwNjkwMDYyMDAyMDAwMjgwMDY4MDA3NDAwNzQwMDcwMDA3MzAwM0EwMDJGMDAyRjAwNjcwMDY5MDA3NDAwNjgwMDc1MDA2MjAwMkUwMDYzMDA2RjAwNkQwMDJGMDA0ODAwNkYwMDcwMDA2NDAwNjkwMDZFMDA2NzAwMkYwMDcwMDA2NDAwNjYwMDJEMDA2QzAwNjkwMDYyMDAyOT4KL0NyZWF0aW9uRGF0ZSAoRDoyMDI2MTIwOTAwMDAwMFopCj4+CmVuZG9iagoKNCAwIG9iago8PAovVHlwZSAvRm9udAovU3VidHlwZSAvVHlwZTEKL0Jhc2VGb250IC9IZWx2ZXRpY2EKL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcKPj4KZW5kb2JqCgo1IDAgb2JqCjw8Ci9UeXBlIC9QYWdlCi9QYXJlbnQgMSAwIFIKL1Jlc291cmNlcyA8PAovRm9udCA8PAovSGVsdmV0aWNhLTcwOTg0ODA3ODkgNCAwIFIKPj4KL1hPYmplY3QgPDwKPj4KL0V4dEdTdGF0ZSA8PAo+Pgo+PgovTWVkaWFCb3ggWyAwIDAgMzYwIDI0MCBdCi9Bbm5vdHMgWyBdCi9Db250ZW50cyBbIDYgMCBSIF0KPj4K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'),x=>x.charCodeAt(0))],'four-page-booklet.pdf',{type:'application/pdf'})];
const pdfDeclarationEdit=(kind:'labels'|'scaling'|'trim')=>async([file]:File[],v:Record<string,string>)=>{
 const output=await (await import('./pdf-declaration-edits.ts')).editPdfDeclaration(kind,await bytes(file),v);
 return out(output.summary,new Uint8Array(output.bytes),'application/pdf','pdf-studio-pdf-'+kind+'.pdf');
};
const pdfDeclarationEditStyle=['Decimal','Lowercase Roman','Uppercase Roman','Lowercase letters','Uppercase letters'];
const pdfDeclarationEditOptions={maxBytes:8*MiB,sample:pdfDeclarationEditSample};
const runWavChannels=(kind:import('./wav-channel-workflows.ts').ChannelJob):FileUtility['run']=>async(f,v)=>(await import('./wav-channel-workflows.ts')).editWavChannels(kind,f,v);
const wavQuietBlockSample=()=>{
 const buf=new ArrayBuffer(44+320*2),view=new DataView(buf);
 for(const [at,text] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']] as const) for(let i=0;i<text.length;i++)view.setUint8(at+i,text.charCodeAt(i));
 view.setUint32(4,buf.byteLength-8,true);view.setUint32(16,16,true);
 view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,8000,true);view.setUint32(28,16000,true);view.setUint16(32,2,true);view.setUint16(34,16,true);view.setUint32(40,640,true);
 for(let i=0;i<320;i++)view.setInt16(44+i*2,(i%2?1:-1)*(i<160?300:12000),true);
 return new File([buf],'quiet-then-loud.wav',{type:'audio/wav'});
};
const wavChannelDelaySample=()=>{
 const frames=80,buf=new ArrayBuffer(44+frames*4),view=new DataView(buf);
 for(const [at,text] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']] as const) for(let i=0;i<text.length;i++)view.setUint8(at+i,text.charCodeAt(i));
 view.setUint32(4,buf.byteLength-8,true);view.setUint32(16,16,true);
 view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,8000,true);view.setUint32(28,32000,true);view.setUint16(32,4,true);view.setUint16(34,16,true);view.setUint32(40,frames*4,true);
 view.setInt16(44+6*4,20000,true);view.setInt16(44+9*4+2,20000,true);
 return new File([buf],'stereo-offset.wav',{type:'audio/wav'});
};
export const fileTools:readonly FileUtility[]=[
 tool('wav-stereo-pair-builder','Stereo WAV from Two Mono Tracks','Place two mono PCM16 WAVs into dedicated left and right channels. Pads the shorter track with silence without mixing or resampling.',runWavChannels('pair'),{count:2,maxBytes:4*MiB,sample:()=>[wavSessionSample('base'),wavSessionSample('overlay')]}),
 tool('wav-channel-delay','WAV Channel Delay','Delay one side of a stereo PCM16 WAV by a known number of audio frames. Keep the other side and the original duration.',runWavChannels('delay'),{maxBytes:4*MiB,sample:()=>[wavChannelDelaySample()],fields:[{id:'channel',label:'Channel to delay',initial:'Left',choices:['Left','Right']},wholeField('frames','Delay (audio frames)',3,1,100000)]}),
 tool('wav-quiet-block-attenuator','WAV Quiet Block Attenuator','Lower quiet blocks identified by RMS in a PCM16 WAV without removing time. Keeps blocks intact if either channel reaches the threshold.',runWavChannels('quiet'),{maxBytes:4*MiB,sample:()=>[wavQuietBlockSample()],fields:[wholeField('threshold','Quiet threshold (dBFS RMS)',-30,-70,-6),wholeField('window','Block duration (ms)',20,10,200),wholeField('reduction','Reduction (dB)',12,1,30)]}),
 tool('wav-overlay-mixer','WAV Overlay Mixer','Mix a second PCM16 WAV over a base recording at an adjustable time and level. Retains the longer ending.',runWavSession('overlay'),{count:2,maxBytes:4*MiB,sample:()=>[wavSessionSample('base'),wavSessionSample('overlay')],fields:[wholeField('offset','Overlay offset (ms)',100,0,900000),wholeField('volume','Overlay level (%)',50,1,100)]}),
 tool('wav-split-at-time','Split WAV at a Time','Split one PCM16 WAV at a selected moment. Download both pieces without resampling in one ZIP.',runWavSession('split'),{maxBytes:4*MiB,sample:()=>[wavSessionSample('base')],fields:[wholeField('cut','Split time (ms)',100,1,900000)]}),
 tool('wav-mute-interval','Mute a WAV Interval','Silence both channels over a selected PCM16 WAV interval without shortening the recording.',runWavSession('mute'),{maxBytes:4*MiB,sample:()=>[wavSessionSample('base')],fields:[wholeField('start','Mute from (ms)',100,0,900000),wholeField('end','Mute until (ms)',200,1,900000)]}),
 tool('jpeg-encoding-inspector','JPEG Encoding Inspector','Check JPEG scan mode and component sampling factors without decoding pixels.',async([f])=>{
  const {jpegEncoding}=await import('./image-declarations.ts');
  const output=await jpegEncoding(f);
  const summary=((v)=>{return v.mode+" · "+v.width+" × "+v.height+" pixels · "+v.scans+(v.scans===1?" scan":" scans");})(output);
  const json=JSON.stringify(output,null,2)+'\n';
  return out(summary+'\n\n'+json,json,'application/json','pdf-studio-jpeg-encoding.json');
 },{sample:()=>[new File([Uint8Array.from(atob('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBUODAsLDBkSEw8VHhsgHx4bHR0hJTApISMtJB0dKjkqLTEzNjY2ICg7Pzo0PjA1NjP/2wBDAQkJCQwLDBgODhgzIh0iMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzMzP/wAARCAAQABgDASIAAhEBAxEB/8QAFwAAAwEAAAAAAAAAAAAAAAAAAAUGB//EABgQAAIDAAAAAAAAAAAAAAAAAAAEBSIx/8QAFQEBAQAAAAAAAAAAAAAAAAAABAb/xAAbEQABBAMAAAAAAAAAAAAAAAAAAgQFIQEiMf/aAAwDAQACEQMRAD8AyxSDyg9Ug8oVykHlB6pB5QIh0BjJvlkgpB5QDS1IPKAKS6ouG83piz//2Q=='),c=>c.charCodeAt(0))],'baseline-photo.jpg')]}),
 tool('webp-animation-timeline','Animated WebP Timeline','Inspect frame rectangles, stored delays and loop count without playing or decoding the animation.',async([f])=>{
  const {webpTimeline}=await import('./image-declarations.ts');
  const output=await webpTimeline(f);
  const summary=((v)=>{return v.frames.length+" frames · "+v.onePassMs+" ms per pass · "+(v.loopCount===0?"infinite (0)":v.loopCount+" declared loop"+(v.loopCount===1?"":"s"));})(output);
  const json=JSON.stringify(output,null,2)+'\n';
  return out(summary+'\n\n'+json,json,'application/json','pdf-studio-webp-timeline.json');
 },{sample:()=>[new File([Uint8Array.from(atob('UklGRoQAAABXRUJQVlA4WAoAAAACAAAACwAABwAAQU5JTQYAAAAAAAAAAQBBTk1GKAAAAAAAAAAAAAsAAAcAAFoAAAJWUDhMDwAAAC8LwAEABxD9j/4HIqL/AQBBTk1GKAAAAAAAAAAAAAsAAAcAANIAAABWUDhMDwAAAC8LwAEABxDR//4HIqL/AQA='),c=>c.charCodeAt(0))],'demo-once.webp')]}),
 tool('png-tile-seam-audit','PNG Tile Seam Audit','Compare opposite PNG edges on a white or black background to spot harsh steps where the image repeats.',async([f],v)=>{
  const {pngTileSeam}=await import('./image-declarations.ts');
  const output=await pngTileSeam(f,v.matte==="Black"?0:255,Number(v.threshold));
  const summary=((v)=>{return "Left/right: "+v.leftRight.aboveThreshold+" of "+v.leftRight.pairs+" pairs over threshold · largest step "+v.leftRight.maximumRgbStep+"\nTop/bottom: "+v.topBottom.aboveThreshold+" of "+v.topBottom.pairs+" pairs over threshold · largest step "+v.topBottom.maximumRgbStep;})(output);
  const json=JSON.stringify(output,null,2)+'\n';
  return out(summary+'\n\n'+json,json,'application/json','pdf-studio-png-tile-seam.json');
 },{browserOnly:true,fields:[{id:"matte",label:"Matte",initial:"White",choices:["White","Black"]},{id:"threshold",label:"RGB threshold (0–255)",initial:"25",min:0,max:255}],sample:()=>[new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAUAAAAECAYAAABGM/VAAAAAHElEQVR4nGM0MjL6z4AGmNAFTmATxKrSgoGBAQCmMAKd0nNgWQAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0))],'partially-mismatched-tile.png')]}),
 tool('apply-png-opacity-mask','Apply PNG Opacity Mask','Multiply a PNG’s existing opacity by a separate, same-size grayscale mask. Export a new transparent PNG.',async([f,mask])=>(await import('./raster-workflows.ts')).applyRasterMask(f,mask),{count:2,browserOnly:true,maxBytes:8*MiB,sample:()=>[rasterSample('colored-badge'),rasterSample('badge-mask')]}),
 tool('mirror-repeat-png','Mirror Repeat PNG','Build a 2 × 2 reflected tile with matching opposite edge pixels, without scaling the source pixels.',async([f])=>(await import('./raster-workflows.ts')).makeMirrorTile(f),{browserOnly:true,maxBytes:8*MiB,sample:()=>[rasterSample('stripe')]}),
 tool('png-duotone','PNG Duotone','Map shadows and highlights to two editable colors, with blended intermediate tones and the original opacity. Download a recolored still PNG.',async([f],v)=>(await import('./raster-workflows.ts')).pngDuotone(f,v.shadow,v.highlight),{browserOnly:true,maxBytes:8*MiB,sample:()=>[rasterEffectSample('paper-tone-strip')],fields:[{id:'shadow',label:'Shadow color',initial:'#000080',color:true},{id:'highlight',label:'Highlight color',initial:'#ffff00',color:true}]}),
 tool('png-rounded-corners','PNG Rounded Corners','Cut four smooth, translucent rounded corners into a still PNG without resizing the original canvas.',async([f],v)=>(await import('./raster-workflows.ts')).pngRoundedCorners(f,v.radius),{browserOnly:true,maxBytes:8*MiB,sample:()=>[rasterEffectSample('solid-badge')],fields:[{id:'radius',label:'Radius (px)',initial:'3',min:0,max:512}]}),
 tool('png-edge-map','PNG Edge Map','Map local changes in brightness to an opaque grayscale image. Set the background and make weak edges brighter when needed.',async([f],v)=>(await import('./raster-workflows.ts')).pngEdgeMap(f,v.matte,v.strength),{browserOnly:true,maxBytes:8*MiB,sample:()=>[rasterEffectSample('two-panel-test')],fields:[{id:'matte',label:'Matte',initial:'Black',choices:['Black','White']},{id:'strength',label:'Strength',initial:'1×',choices:['1×','2×','4×']}]}),
 tool('png-brightness-histogram','PNG Brightness Histogram','Measure 256 brightness bins and black and white counts after compositing a still PNG on a white or black matte.',async([f],v)=>(await import('./raster-workflows.ts')).auditRasterBrightness(f,v.matte==='Black'?0:255),{browserOnly:true,maxBytes:8*MiB,sample:()=>[rasterSample('tone-strip')],fields:[{id:'matte',label:'Matte',initial:'White',choices:['White','Black']}]}),
 tool('png-print-resolution','PNG Print Resolution Editor','Set a still PNG’s nominal print resolution without resizing its pixels. Other metadata is retained.',async([f],v)=>{
   const {setPngResolution}=await import('./png-production-tools.ts');
   return setPngResolution(f,Number(v.ppi));
 },{sample:()=>[printArtSample()],fields:[{id:'ppi',label:'Print resolution (PPI)',initial:'300',min:1,max:2400}]}),
 tool('png-transparent-margin-audit','PNG Transparent Margin Audit','Measure transparent space on each edge of a still PNG and check whether it meets your requested pixel clearance.',async([f],v)=>{
   const {auditTransparentMargin}=await import('./png-production-tools.ts');
   return auditTransparentMargin(f,Number(v.margin),Number(v.alpha));
 },{sample:()=>[printArtSample()],browserOnly:true,fields:[{id:'margin',label:'Minimum margin (pixels)',initial:'3',min:0,max:2048},{id:'alpha',label:'Minimum alpha counted as content (1–255)',initial:'1',min:1,max:255}]}),
 tool('sprite-atlas-frame-extractor','Sprite Atlas Frame Extractor','Choose a still PNG and matching JSON together. Export each rectangular, unrotated, untrimmed frame to its own PNG in a ZIP.',async(files)=>{
   const {extractAtlas}=await import('./png-production-tools.ts');
   return extractAtlas(files);
 },{count:2,browserOnly:true,sample:()=>[printArtSample(),make(JSON.stringify({"image": "sprite-sheet.png", "width": 16, "height": 12, "frames": [{"key": "badge", "x": 2, "y": 3, "width": 10, "height": 7}, {"key": "gutter", "x": 0, "y": 0, "width": 2, "height": 3}]}),'atlas-frames.json')]}),

 tool('docx-page-setup-audit','Word page setup audit','Check the paper size, orientation, margins, columns and explicit break markers stored in a DOCX. Does not reflow or render the document.',async([file])=>{
  const {auditDocxPageSetup,summarizeDocxPageSetup}=await import('./docx-page-setup');
  const audit=await auditDocxPageSetup(await bytes(file));
  return out(summarizeDocxPageSetup(audit),JSON.stringify(audit,null,2)+'\n','application/json','pdf-studio-word-page-setup.json');
 },{browserOnly:true,maxBytes:16*MiB,sample:()=>[new File([Uint8Array.from(atob('UEsDBBQAAAAIAAAAIQDNTRryzgAAAMUBAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbK2Ru27CQBBFe77C2hbhsVKkQJgG0iYp8gOj9dhesS/tDI/8PWMSXNBEkSh37+NcaTZf35m4ugQfuTWjSF4DsB0pINcpU1SlTyWg6LMMkNEecCB4aZpXsCkKRVnJ1GG2i82eejx6qd4u+s8uxdYU8myq3Y9zgrUGc/bOoqgOp9g9YFa/iFqTNw+PLvNSDQYU8XGiUlxH1ScWecegfXBOpYMu2WNQRj05/wVMfe8szfmpLZdkidnFIfh6VgK6+PcQJhEN8vOH3JvnDXC73vYKUEsDBBQAAAAIAAAAIQBhey9DiQAAAPIAAAALAAAAX3JlbHMvLnJlbHONzzsOAiEQBuCrEA6ws1pYGKCy2dZ4AQLDIy6PDBj19lJYrMbCcuaffH9GnHHVPZbcQqyNPdKam+Sh93oEaCZg0m0qFfNIXKGk+xjJQ9Xmqj3Cfp4PQFuDK7E12WIlp8XuOLs8K/5jF+eiwVMxt4S5/6j4uhiyJo9d8nshC/a9ngbLQQn4eFG9AFBLAwQUAAAACAAAACEACslnx0sBAAAqAwAAEQAAAHdvcmQvZG9jdW1lbnQueG1svVPLcoMwDPwVhg+oCU3TlAm5tbfOZKZfYIx5zIDlkZWS9Osrm1cOyaGXXoSWlWTvCg5DVoI699pQdOk747IhjxsimwnhVKN76Z7AasNcBdhLYoi1GABLi6C0c62p+06kSbITvWxNfDwMWQHl1T+tD+gDHT9aRS0Y2UVgCpBYcmNkgLQ7CM/7iCHapdWeQrPTisaMrlZHQ/Ytuzw2+kInWetYhNL664cZvv1m85bsYs4bznf7573PAVuWmMcWkFC2NDd9SmSWwHLtdpv4UmzrhlZYABH0K+50dcM2WpYa8/g1DbACFrTC+kwBJuNxCjrHb83Zj/O8s1LpsVoE6bNSsWif3Hs3ZTTfPaoQeF28DB7+2LzQWQR57BpLX7y6XUYnTemUZFsRSN6d9kf7X/aTNZyn6ZjP9i+n3fF/8uyB/RP7X+6PX7BY/47jL1BLAwQUAAAACAAAACEAxC5agYcAAADnAAAAHAAAAHdvcmQvX3JlbHMvZG9jdW1lbnQueG1sLnJlbHONzz0KAjEQBeCrhBxgZ7WwkCSVzbbiBUJ28oObHzIj6O1NI6xgYTnvwfcYdcXNcqqFYmoknnkrpGVkbmcAchGzpak2LKPxtWfL4+wBmnV3GxCO83yCvjekUXtTLKuWfVkPUtxeDf+xq/fJ4aW6R8bCPyaAkDmVQMO0PSBr+UmmYUkwCr7+Mm9QSwMEFAAAAAgAAAAhAM0JtrZTAAAAYAAAABEAAAB3b3JkL3NldHRpbmdzLnhtbEWMQQqAIBAAvxI+oJUOHcT8i5ip4KrsLtjz89ZxGGbsNBxFSku8vVgbm3mpLDIMAIcc0fPeR2zLPZ3Qy0JKMDvdg3qIzCvFCofWJ6AvTTkL/9N9UEsBAhQDFAAAAAgAAAAhAM1NGvLOAAAAxQEAABMAAAAAAAAAAAAAAIABAAAAAFtDb250ZW50X1R5cGVzXS54bWxQSwECFAMUAAAACAAAACEAYXsvQ4kAAADyAAAACwAAAAAAAAAAAAAAgAH/AAAAX3JlbHMvLnJlbHNQSwECFAMUAAAACAAAACEACslnx0sBAAAqAwAAEQAAAAAAAAAAAAAAgAGxAQAAd29yZC9kb2N1bWVudC54bWxQSwECFAMUAAAACAAAACEAxC5agYcAAADnAAAAHAAAAAAAAAAAAAAAgAErAwAAd29yZC9fcmVscy9kb2N1bWVudC54bWwucmVsc1BLAQIUAxQAAAAIAAAAIQDNCba2UwAAAGAAAAARAAAAAAAAAAAAAACAAewDAAB3b3JkL3NldHRpbmdzLnhtbFBLBQYAAAAABQAFAEIBAABuBAAAAAA='),c=>c.charCodeAt(0))],'word-mixed-page-shapes-v1.docx')]}),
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
 ,tool('srt-track-coverage','Compare SRT track coverage','Find moments covered by only one of two SRT subtitle tracks. Compare cue times, not words or translation quality.',async([a,b])=>{
  const {compareSrtCoverage}=await import('./srt-track-comparison.ts');
  const result=compareSrtCoverage(await readComparisonSrt(a,'First track'),await readComparisonSrt(b,'Second track'));
  const summary='First track only: '+result.firstOnlyMs+' ms in '+result.firstOnly.length+' span(s).\nSecond track only: '+result.secondOnlyMs+' ms in '+result.secondOnly.length+' span(s).\nBoth tracks: '+result.bothMs+' ms.\n'+
   [...result.firstOnly.slice(0,4).map(r=>['First only',r] as const),...result.secondOnly.slice(0,4).map(r=>['Second only',r] as const)].map(([name,r])=>name+': '+stamp(r.start,false)+' to '+stamp(r.end,false)+'\n').join('')+
   'Cue times only. Download JSON for all exact ranges; check the video before treating a difference as missing text.';
  return out(summary,JSON.stringify(result,null,2)+'\n','application/json','pdf-studio-srt-track-coverage.json');
 },{maxBytes:2*MiB,maxBatchBytes:4*MiB,count:2,sample:()=>[make(captionsA,'reference.srt'),make(captionsB,'candidate.srt')]})
 ,tool('srt-merge-repeated','Merge repeated SRT captions','Combine adjacent cues with exactly the same text when they touch or are separated by a short gap you allow. Download a new SRT.',async([file],values)=>{
  const {mergeRepeatedSrt}=await import('./srt-track-comparison.ts');
  const gap=Number(values.gap);
  const cues=await readComparisonSrt(file,'The input');
  const {merged,filledGapMs}=mergeRepeatedSrt(cues,gap);
  const output=merged.map((cue,i)=>(i+1)+'\n'+stamp(cue.start,false)+' --> '+stamp(cue.end,false)+'\n'+cue.text).join('\n\n')+'\n';
  return out('Kept '+merged.length+' of '+cues.length+' cues. Combined '+(cues.length-merged.length)+' repeated cue(s) and filled '+filledGapMs+' ms of allowed gaps.\nNumbering and line endings are standardized. Exact cue text and inline styling are retained. Check the result before replacing your original.',output,'application/x-subrip;charset=utf-8','pdf-studio-merged-captions.srt');
 },{...subtitleOptions,sample:()=>[make(repeatSample,'repeats.srt')],fields:[wholeField('gap','Maximum gap to fill between repeats (ms)',0,0,1000)]})

 ,tool('srt-clip-excerpt','Extract an SRT clip','Make an SRT for part of a video. Keep captions inside the chosen time range, trim cues at the edges and restart the clock at zero.',async([file],values)=>{
  const {clipSrt}=await import('./srt-clip-and-copy.ts');
  const result=clipSrt(await decodeEditInput(file,'Original subtitles'),Number(values.start),Number(values.end));
  return out('Kept '+result.kept+' cues. Trimmed '+result.trimmed+' at the clip boundaries and omitted '+result.skipped+' outside the clip.\nTimes are relative to the clip, not the full video. Review before publishing.',result.text,'application/x-subrip;charset=utf-8','pdf-studio-caption-excerpt.srt');
 },{...subtitleOptions,sample:()=>[make(clipExcerptSample,'interview.srt')],fields:[wholeField('start','Clip start, from the original video (ms)',2000,0,35999999999),wholeField('end','Clip end, from the original video (ms)',5000,1,35999999999)]})
 ,tool('mp4-track-inspector','Inspect MP4 video tracks','Read MP4 movie duration, video size and audio track declarations without playing the video or reading its media payloads.',async([file])=>{
  const {inspectMp4Tracks}=await import('./mp4-track-inspector.ts');
  const data=await inspectMp4Tracks(file);
  const video=data.tracks.find(track=>'width' in track);
  if(!video)throw Error('No video dimensions were declared.');
  const audio=data.tracks.filter(track=>track.type==='audio').length;
  const json=JSON.stringify(data,null,2);
  return out(data.movieSeconds+' s movie · '+video.width+' × '+video.height+' encoded first video track · '+audio+' audio track(s).\n'+json,json+'\n','application/json;charset=utf-8','pdf-studio-mp4-track-report.json');
 },{maxBytes:2048*MiB,sample:()=>[new File([Uint8Array.from(atob(mp4TrackSample),c=>c.charCodeAt(0))],'landscape.mp4',{type:'video/mp4'})]})
 ,tool('srt-drift-correction','Correct SRT subtitle drift','Align two known moments to correct captions gradually drifting ahead or behind. Download a new SRT.',async([file],v)=>{
  const {adjustSrtDrift}=await import('./srt-clip-and-copy.ts');
  const data=adjustSrtDrift(await decodeEditInput(file,'Original subtitles'),...(['oldFirst','oldLast','newFirst','newLast'].map(key=>v[key]===''?NaN:Number(v[key])) as [number,number,number,number]));
  return out('Retimed '+data.adjusted+' of '+data.count+' cues. Cue numbers, text and position codes are unchanged.\nBoth anchors set the offset and rate. Preview the output at the start, middle and end.',data.text,'application/x-subrip;charset=utf-8','pdf-studio-retimed-captions.srt');
 },{...subtitleOptions,sample:()=>[make(driftSrtSample,'speed-up.srt')],fields:[wholeField('oldFirst','Earlier original time (ms)',1000,0,35999999999),wholeField('oldLast','Later original time (ms)',9000,0,35999999999),wholeField('newFirst','Earlier corrected time (ms)',1000,0,35999999999),wholeField('newLast','Later corrected time (ms)',8000,0,35999999999)]})
 ,tool('srt-caption-free-intervals','Find caption-free intervals','Find uncaptioned time in one SRT track, including gaps before its first cue and after its last cue.',async([file],v)=>{
  const {srtCaptionFreeIntervals}=await import('./srt-clip-and-copy.ts');
  const data=srtCaptionFreeIntervals(await decodeEditInput(file,'Original subtitles'),v.end===''?NaN:Number(v.end),v.minimum===''?NaN:Number(v.minimum));
  const json=JSON.stringify(data,null,2);
  return out(data.gaps.length+' gap(s) at least '+data.minimumMs+' ms. '+data.captionFreeMs+' ms without cues across the full video, including shorter gaps.\n'+(data.gaps.length?data.gaps.slice(0,8).map(g=>g.startMs+'–'+g.endMs+' ms ('+g.durationMs+' ms)').join('\n')+'\n':'')+'This measures caption coverage, not audio or missing dialogue.',json+'\n','application/json;charset=utf-8','pdf-studio-caption-free-intervals.json');
 },{...subtitleOptions,sample:()=>[make(gapSrtSample,'title-card.srt')],fields:[wholeField('end','Video end (ms)',12000,1,35999999999),wholeField('minimum','Minimum gap to show (ms)',2000,1,35999999999)]})
 ,tool('srt-replace-cue-text','Replace SRT cue text','Update captions from a numbered plain-text script. Match explicit cue numbers and preserve the SRT timing, cue order and numeric identifiers.',async([file,edits])=>{
  const {replaceSrtText}=await import('./srt-clip-and-copy.ts');
  const result=replaceSrtText(await decodeEditInput(file,'Original subtitles'),await decodeEditInput(edits,'Edited script'));
  return out('Updated '+result.changed+' of '+result.cues+' cues. The original timing, cue order and numbers are unchanged.\nLF line endings. Check the new caption text against the video before publishing.',result.text,'application/x-subrip;charset=utf-8','pdf-studio-updated-captions.srt');
 },{maxBytes:2*MiB,maxBatchBytes:4*MiB,count:2,sample:()=>[make(srtSample,'timed.srt'),make('Cue 2\nతెలుగు శీర్షికలు.\n\nCue 1\nWelcome, everyone!\n','edits.txt')]})
 ,tool('srt-reading-load','SRT caption reading-load checker','Find fast SRT cues. Count text clusters per second against your own limit, then download JSON without caption text.',async([file],values)=>{
  const threshold=Number(values.threshold);
  let source:string;
  try{source=textDecoder().decode(await bytes(file));}catch{throw Error('Save the SRT as UTF-8 before checking it.');}
  if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(source))throw Error('Remove unsupported control characters from the SRT.');
  const document=parseSubtitle(source);
  if(document.format!=='SRT')throw Error('Choose a numbered SRT file, not WebVTT.');
  if(typeof Intl.Segmenter!=='function')throw Error('This browser cannot count grapheme clusters. Try a current browser.');
  const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
  let total=0,count=0,maxRate=0;
  const flagged:number[]=[];
  const cues=document.cues.map((cue,i)=>{
   const position=i+1;
   const text=captionReadingText(cue.text,position);
   if(text.length>8192)throw Error('Cue '+position+' exceeds 8,192 plain-text code units.');
   let graphemes=0;
   for(const _ of segmenter.segment(text)){void _;graphemes++;}
   if(!graphemes)throw Error('Cue '+position+' has no text to measure.');
   total+=graphemes;
   if(total>200000)throw Error('Use at most 200,000 text clusters per report.');
   const durationMs=cue.end-cue.start,rate=graphemes*1000/durationMs,aboveLimit=graphemes*1000>threshold*durationMs;
   maxRate=Math.max(maxRate,rate);
   if(aboveLimit){count++;if(flagged.length<12)flagged.push(position);}
   return {cue:position,start:stamp(cue.start,false),end:stamp(cue.end,false),durationMs,graphemes,clustersPerSecond:Number(rate.toFixed(3)),aboveLimit};
  });
  const highest=Number(maxRate.toFixed(3));
  const output={thresholdClustersPerSecond:threshold,cueCount:cues.length,cuesAboveLimit:count,highestClustersPerSecond:highest,cues};
  const summary=count+' of '+cues.length+' cues over '+threshold+' text clusters/s. Highest: '+highest+' clusters/s.'+(flagged.length?'\nReview cue positions in file order: '+flagged.join(', ')+(count>flagged.length?' (see report for all).':'.'):'')+'\nThis is a review aid, not an accessibility pass or a subtitle edit.';
  return out(summary,JSON.stringify(output,null,2)+'\n','application/json','pdf-studio-srt-reading-load.json');
 },{...subtitleOptions,sample:()=>[make('1\n00:00:01,000 --> 00:00:01,500\nLook left.\n\n2\n00:00:02,000 --> 00:00:03,000\nReady\n','reading-load.srt')],fields:[wholeField('threshold','Review limit (text clusters per second)',18,1,100)]})
 ,tool('subtitle-offset','Shift SRT subtitle timing','Move every caption earlier or later by the same number of milliseconds. Keep durations, text and SRT position settings. Use a negative number for earlier or positive for later.',async([f],v)=>{
  const value=v.offset??'',offset=Number(value);
  if(!/^[+-]?\d+$/.test(value)||!Number.isInteger(offset)||Math.abs(offset)>86_400_000)throw Error('Enter a whole number from −86400000 to 86400000 ms.');
  if(f.size>subtitleOptions.maxBytes)throw Error('Choose an SRT file up to 2 MiB.');
  let source:string;
  try{source=textDecoder().decode(await bytes(f));}catch{throw Error('The file is not valid UTF-8. Save it as UTF-8 SRT and try again.');}
  const result=shiftSrt(source,offset);
  const movement=offset===0?'kept at the same time':String(Math.abs(offset))+' ms '+(offset<0?'earlier':'later');
  return out(result.count+' cue'+(result.count===1?'':'s')+' '+movement+'. Earliest start: '+stamp(result.earliest+offset,false)+'. Durations and captions kept.',result.text,'application/x-subrip;charset=utf-8','pdf-studio-shifted-subtitles.srt');
 },{...subtitleOptions,fields:[wholeField('offset','Offset in milliseconds (negative = earlier, positive = later)',750,-86_400_000,86_400_000)]})
 ,tool('subtitle-trim-overlaps','Trim overlapping SRT captions','Shorten earlier caption ends without moving any start times. Keep overlaps that cannot be fixed without making a caption too short.',async([f],v)=>{
  const doc=await readSubtitle(f,true);
  if(doc.format!=='SRT')throw Error('Choose a UTF-8 SRT file. WebVTT is not supported by this tool.');
  const minimum=Number(v.minimum);
  if(!/^\d+$/.test(v.minimum??'')||!Number.isInteger(minimum)||minimum<100||minimum>5000)throw Error('Set a minimum caption duration from 100 to 5,000 ms.');
  const cues=doc.cues;
  if(cues.some((cue,i)=>i>0&&cue.start<cues[i-1].start))throw Error('Cue start times must be in chronological order. Sort them in your caption editor first.');
  let shortened=0,remaining=0,latest=-1;
  const output=cues.map((cue,i)=>{
   const next=cues[i+1]?.start;
   const change=next!==undefined&&next<cue.end&&next-cue.start>=minimum;
   const end=change?next:cue.end;
   if(change)shortened++;
   if(cue.start<latest)remaining++;
   latest=Math.max(latest,end);
   return cue.id+'\n'+stamp(cue.start,false)+' --> '+stamp(end,false)+'\n'+cue.text;
  }).join('\n\n')+'\n';
  const overlapNote=remaining===1?'1 cue still overlaps an earlier cue.':remaining+' cues still overlap an earlier cue.';
  return out('Shortened '+shortened+' of '+cues.length+' cues. '+overlapNote+' Start times, captions and cue numbers were kept. Line endings were standardized. Review the result with your video.',output,'application/x-subrip;charset=utf-8','pdf-studio-trimmed-subtitles.srt');
 },{...subtitleOptions,sample:()=>[make('1\n00:00:00,500 --> 00:00:02,200\nFirst line\n\n2\n00:00:01,800 --> 00:00:03,000\nతెలుగు captions\n','overlap.srt')],fields:[wholeField('minimum','Minimum duration after trimming (ms)',500,100,5000)]})
 ,tool('csv-header-compare','Compare CSV headers','Compare two CSV header rows to find added, removed and reordered columns. Set the reference and candidate, then compare.',async([first,second])=>{
  let reference:string[],candidate:string[];
  try{reference=await firstCsvHeader(first);}catch(e){throw Error('Reference file: '+(e instanceof TypeError?'Use UTF-8 CSV.':e instanceof Error?e.message:'Could not read the header.'));}
  try{candidate=await firstCsvHeader(second);}catch(e){throw Error('Candidate file: '+(e instanceof TypeError?'Use UTF-8 CSV.':e instanceof Error?e.message:'Could not read the header.'));}
  const original=new Set(reference),current=new Set(candidate);
  const added=candidate.filter(x=>!original.has(x)),removed=reference.filter(x=>!current.has(x));
  const oldShared=reference.filter(x=>current.has(x)),newShared=candidate.filter(x=>original.has(x));
  const sharedOrderChanged=oldShared.some((x,i)=>x!==newShared[i]);
  const data={match:!added.length&&!removed.length&&!sharedOrderChanged,referenceColumns:reference.length,candidateColumns:candidate.length,added,removed,sharedOrderChanged};
  const json=JSON.stringify(data,null,2);
  return out((data.match?'Headers match exactly.':'Headers differ.')+' Names are case- and space-sensitive. Data rows were not compared.\n'+json,json+'\n','application/json;charset=utf-8','pdf-studio-csv-header-comparison.json');
 },{count:2,maxBytes:32*MiB,sample:()=>[make('id,name,notes\n1,Sample,Example\n','reference.csv'),make('name,id,team\nSample,1,A\n','candidate.csv')]})
 ,tool('png-metadata-audit','Inspect PNG metadata','Find text, EXIF, color and animation chunks in a PNG without opening their contents.',async([f])=>{
  const {auditPngMetadata}=await import('./png-metadata-audit.ts');
  const audit=await auditPngMetadata(f);
  const json=JSON.stringify(audit,null,2);
  return out(json,json+'\n','application/json;charset=utf-8','pdf-studio-png-metadata-report.json');
 },{sample:()=>[new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAInRFWHRDb21tZW50AEZpY3Rpb25hbCBzYW1wbGUgbm90ZSBvbmx5is5JswAAABlJREFUeJxj+FArGVAriUkyYBUFkgx00AEAIkU6IX5BbsQAAAAWaVRYdFRpdGxlAAAAAABEcmFmdCBjb2xvcnM8BSB7AAAAAElFTkSuQmCC'),c=>c.charCodeAt(0))],'png-metadata-note-sample-v1.png',{type:'image/png'})]})
 ,tool('jpeg-exif-audit','Inspect JPEG EXIF','Check a JPEG for an EXIF GPS directory, camera tags and orientation. Coordinates are not exported.',async([f])=>{
  const {auditJpegExif}=await import('./jpeg-exif-audit.ts');
  const audit=await auditJpegExif(f);
  const data={...audit,scope:'First JPEG header only. GPS directory presence does not verify coordinates. XMP contents, maker notes, thumbnails and image pixels were not checked.'};
  const json=JSON.stringify(data,null,2);
  return out(json,json+'\n','application/json;charset=utf-8','pdf-studio-jpeg-exif-report.json');
 },{maxBytes:32*MiB,sample:()=>[new File([Uint8Array.from(atob(jpegExifSample),c=>c.charCodeAt(0))],'exif-camera-sample-v1.jpg',{type:'image/jpeg'})]})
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

 ,tool('pptx-visual-to-pdf','Simple PowerPoint slides to PDF','Export basic blank-layout PPTX slides with plain shapes, pictures and text. Rejects unsupported deck features.',async([file])=>{
  const {renderVisualPptx}=await import('./powerpoint-visual');
  const pdf=await renderVisualPptx(await bytes(file));
  return out('Created a PDF with one page for each slide. Review the PDF before sharing; Helvetica replaces source fonts.',new Uint8Array(pdf),'application/pdf','pdf-studio-visual-slides.pdf');
 },{browserOnly:true,maxBytes:8*MiB,sample:()=>[new File([Uint8Array.from(atob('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'),c=>c.charCodeAt(0))],'field-notes.pptx')]})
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

 ,tool('docx-structured-to-pdf','Structured Word to PDF','Print simple DOCX headings, paragraphs and tables as searchable PDF. Reflows layout; Western European text only.',async([file],values)=>{
  const {renderStructuredDocx}=await import('./docx-structured-pdf');
  const {pdf,pages,tables}=await renderStructuredDocx(await bytes(file),values.paper??'Follow document');
  return out('Created '+pages+' '+(pages===1?'page':'pages')+' with '+tables+' '+(tables===1?'table':'tables')+'. Review the reflowed PDF before sharing.',new Uint8Array(pdf),'application/pdf','pdf-studio-structured-word.pdf');
 },{browserOnly:true,maxBytes:16*MiB,fields:[{id:'paper',label:'PDF paper size',initial:'Follow document',choices:['Follow document','A4','US Letter']}],sample:()=>[new File([Uint8Array.from(atob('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'),c=>c.charCodeAt(0))],'sample-shift-handover.docx')]})

 ,tool('docx-to-markdown','Word to Markdown','Convert simple DOCX headings, paragraphs and header tables to editable Markdown. No images, original layout or inline formatting.',async([file])=>{
  const {convertDocxToMarkdown}=await import('./docx-markdown');
  const {markdown}=await convertDocxToMarkdown(await bytes(file));
  return out(markdown,markdown,'text/markdown;charset=utf-8','pdf-studio-word.md');
 },{browserOnly:true,maxBytes:16*MiB,sample:()=>[new File([Uint8Array.from(atob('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'),c=>c.charCodeAt(0))],'sample-shift-handover.docx')]})

 ,tool('pptx-slide-outline','PowerPoint slide outline','Export editable, slide-numbered text from PPTX shapes, in presentation order. Notes, tables, layout and charts are not exported.',async([file])=>{
  const {powerpointOutline}=await import('./office-local-inspections');
  const result=await powerpointOutline(await bytes(file));
  return out(result,result,'text/plain;charset=utf-8','pdf-studio-slide-outline.txt');
 },{browserOnly:true,maxBytes:8*MiB,sample:()=>officeExample('pptx')})

 ,tool('xlsx-formula-inventory','Excel formula inventory','Find where a workbook stores formula records, including hidden worksheets. Does not reveal cell values, formula text or results.',async([file])=>{
  const {spreadsheetFormulaInventory}=await import('./office-local-inspections');
  const result=await spreadsheetFormulaInventory(await bytes(file));
  return out(result,result,'application/json','pdf-studio-formula-inventory.json');
 },{browserOnly:true,maxBytes:8*MiB,sample:()=>officeExample('xlsx')})

 ,tool('docx-revision-audit','Word tracked revision audit','Count stored tracked-change markers in the main DOCX body, without showing edited text or names. Does not check headers, footnotes or text boxes.',async([file])=>{
  const {wordRevisionAudit}=await import('./office-local-inspections');
  const result=await wordRevisionAudit(await bytes(file));
  return out(result,result,'application/json','pdf-studio-word-revisions.json');
 },{browserOnly:true,maxBytes:16*MiB,sample:()=>officeExample('docx')})

 ,tool('pptx-speaker-notes-export','PowerPoint speaker notes export','Export stored speaker-note paragraphs as editable text in slide order. Hidden slides are marked; slide content and design are not exported.',async([file])=>{
  const {powerpointSpeakerNotes}=await import('./office-local-inspections');
  const result=await powerpointSpeakerNotes(await bytes(file));
  return out(result,result,'text/plain;charset=utf-8','pdf-studio-speaker-notes.txt');
 },{browserOnly:true,maxBytes:8*MiB,sample:()=>interoperabilityExample('pptx')})
 ,tool('xlsx-stored-values-to-csv','Excel stored values to CSV','Export one visible XLSX worksheet to editable CSV using stored values, including cached results when present. Does not recalculate or apply formatting.',async([file],values)=>{
  const {spreadsheetStoredValues}=await import('./office-local-inspections');
  const result=await spreadsheetStoredValues(await bytes(file),Number(values.sheet));
  return out(result,result,'text/csv;charset=utf-8','pdf-studio-xlsx-values.csv');
 },{browserOnly:true,maxBytes:8*MiB,fields:[{id:'sheet',label:'Worksheet number (in workbook order)',initial:'1',min:1,max:80}],sample:()=>interoperabilityExample('xlsx')})
 ,tool('docx-hyperlink-inventory','Word hyperlink destination inventory','List stored destinations and bookmark names from explicit links in the main Word body. Never opens or verifies any destination.',async([file])=>{
  const {wordHyperlinkInventory}=await import('./office-local-inspections');
  const result=await wordHyperlinkInventory(await bytes(file));
  return out(result,result,'application/json','pdf-studio-word-hyperlinks.json');
 },{browserOnly:true,maxBytes:8*MiB,sample:()=>interoperabilityExample('docx')})

 ,tool('pptx-canvas-inspector','PowerPoint Slide Canvas Inspector','Check the declared dimensions, orientation and exact aspect ratio of a PPTX slide canvas. Does not inspect artwork or render slides.',async([file])=>{
  const result=await (await import('./office-local-inspections')).deckCanvasInspector(await bytes(file));
  return out(result,result,'application/json','pdf-studio-slide-canvas.json');
 },{browserOnly:true,maxBytes:8*MiB,sample:()=>auditSample('pptx')})
 ,tool('xlsx-merged-range-map','Excel Merged Range Map','Find declared merged ranges on visible and hidden XLSX worksheets. The report contains sheet names and grid addresses, not cell contents.',async([file])=>{
  const result=await (await import('./office-local-inspections')).spreadsheetMergedRanges(await bytes(file));
  return out(result,result,'application/json','pdf-studio-merged-ranges.json');
 },{browserOnly:true,maxBytes:8*MiB,sample:()=>auditSample('xlsx')})
 ,tool('docx-bookmark-map','Word Bookmark Map','Map named bookmark starts and ends to main-body blocks in DOCX. Reports names and marker positions, but no selected text or page numbers.',async([file])=>{
  const result=await (await import('./office-local-inspections')).documentBookmarkMap(await bytes(file));
  return out(result,result,'application/json','pdf-studio-word-bookmark-map.json');
 },{browserOnly:true,maxBytes:8*MiB,sample:()=>auditSample('docx')})

 ,tool('pdf-print-bleed-audit','PDF Print Bleed Audit','Measure the bleed declared around the trim edge of each PDF page. Compare all four sides to your target in millimetres.',async([file],values)=>{
  const minimum=Number(values.bleed);
  const result=typeof window==='undefined'
   ?await (await import('./pdf-print-bleed-audit.ts')).auditPdfPrintBleed(file,minimum)
   :await (await import('./pdf-print-bleed-client')).readPdfBleedInWorker(file,minimum);
  const numberFormat=new Intl.NumberFormat('en',{maximumFractionDigits:3});
  const lines=result.pages.slice(0,25).map(page=>{
   const row=page.bleedMm?'L '+numberFormat.format(page.bleedMm.left)+' · B '+numberFormat.format(page.bleedMm.bottom)+' · R '+numberFormat.format(page.bleedMm.right)+' · T '+numberFormat.format(page.bleedMm.top)+' mm':'Bleed cannot be measured';
   return 'Page '+page.page+': '+row+'\n'+[...page.findings,...page.notes].join('; ');
  });
  const summary=result.needsReview+' of '+result.pageCount+' pages need review for a '+minimum+' mm minimum. Printed artwork was not checked.\n\n'+lines.join('\n\n')+(result.pageCount>25?'\n\nDownload the JSON report for the remaining pages.':'');
  return out(summary,JSON.stringify(result,null,2)+'\n','application/json','pdf-studio-print-bleed-audit.json');
 },{maxBytes:8*MiB,sample:()=>[new File([Uint8Array.from(atob('JVBERi0xLjcKJeLjz9MKMSAwIG9iago8PAovUHJvZHVjZXIgKHB5cGRmKQo+PgplbmRvYmoKMiAwIG9iago8PAovVHlwZSAvUGFnZXMKL0NvdW50IDIKL0tpZHMgWyA0IDAgUiA1IDAgUiBdCj4+CmVuZG9iagozIDAgb2JqCjw8Ci9UeXBlIC9DYXRhbG9nCi9QYWdlcyAyIDAgUgo+PgplbmRvYmoKNCAwIG9iago8PAovVHlwZSAvUGFnZQovUmVzb3VyY2VzIDw8Cj4+Ci9NZWRpYUJveCBbIDAuMCAwLjAgMzYwIDUwNCBdCi9QYXJlbnQgMiAwIFIKL0Nyb3BCb3ggWyAyMCAyMCAzNDAgNDg0IF0KL1RyaW1Cb3ggWyAyNCAyNCAzMzYgNDgwIF0KL0JsZWVkQm94IFsgMTIgMTIgMzQ4IDQ5MiBdCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9UeXBlIC9QYWdlCi9SZXNvdXJjZXMgPDwKPj4KL01lZGlhQm94IFsgMC4wIDAuMCAzNjAgNTA0IF0KL1BhcmVudCAyIDAgUgovVHJpbUJveCBbIDI0IDI0IDMzNiA0ODAgXQovQmxlZWRCb3ggWyAxOSAxMiAzNDggNDkyIF0KPj4KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAxNSAwMDAwMCBuIAowMDAwMDAwMDU0IDAwMDAwIG4gCjAwMDAwMDAxMTkgMDAwMDAgbiAKMDAwMDAwMDE2OCAwMDAwMCBuIAowMDAwMDAwMzQ0IDAwMDAwIG4gCnRyYWlsZXIKPDwKL1NpemUgNgovUm9vdCAzIDAgUgovSW5mbyAxIDAgUgo+PgpzdGFydHhyZWYKNDkzCiUlRU9GCg=='),c=>c.charCodeAt(0))],'sample-print-bleed.pdf',{type:'application/pdf'})],fields:[wholeField('bleed','Minimum bleed on each edge (mm)',3,0,50)]})

 ,tool('pdf-annotation-inventory','PDF Annotation Inventory','Find annotations by page, subtype and print or screen flags. The report does not show note text, destinations or attachments.',async([file])=>{
  const result=typeof window==='undefined'
   ?await (await import('./pdf-structure-reviews.ts')).inspectPdfAnnotations(file)
   :await (await import('./pdf-structure-client')).readPdfStructure({kind:'annotations',file});
  const lines=result.pages.slice(0,20).flatMap(({page,annotations,types})=>['Page '+page+': '+annotations+' annotation '+(annotations===1?'entry':'entries'),...types.map(row=>row.type+': '+row.count+' · Print flag '+row.printFlag+' · NoView '+row.noViewFlag+' · Hidden '+row.hiddenFlag)]);
  const summary=result.total+' annotation '+(result.total===1?'entry':'entries')+' on '+result.annotatedPages+' of '+result.pageCount+' pages.\n\n'+lines.join('\n')+(result.pages.length>20?'\n\nDownload the JSON report for the remaining pages.':'')+'\n\nCounts are PDF declarations, not a visual or print preview.';
  return out(summary,JSON.stringify(result,null,2)+'\n','application/json','pdf-studio-annotation-inventory.json');
 },{maxBytes:8*MiB,sample:()=>[new File([Uint8Array.from(atob('JVBERi0xLjcKJeLjz9MKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9Db3VudCAyIC9LaWRzIFszIDAgUiA0IDAgUl0gPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA2MTIgNzkyXSAvUmVzb3VyY2VzIDw8ID4+IC9Bbm5vdHMgWzUgMCBSIDYgMCBSXSA+PgplbmRvYmoKNCAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDYxMiA3OTJdIC9SZXNvdXJjZXMgPDwgPj4gL0Fubm90cyBbNyAwIFJdID4+CmVuZG9iago1IDAgb2JqCjw8IC9UeXBlIC9Bbm5vdCAvU3VidHlwZSAvVGV4dCAvUmVjdCBbMTAgMTAgMzUgMzVdIC9GIDQgL0NvbnRlbnRzIChQUklWQVRFIGZha2UgZWRpdG9yaWFsIG5vdGUpID4+CmVuZG9iago2IDAgb2JqCjw8IC9UeXBlIC9Bbm5vdCAvU3VidHlwZSAvSGlnaGxpZ2h0IC9SZWN0IFsxMCAxMCAzNSAzNV0gL0YgNCAvUXVhZFBvaW50cyBbMTAgMzUgMzUgMzUgMTAgMTAgMzUgMTBdIC9Db250ZW50cyAoUFJJVkFURSBmYWtlIGhpZ2hsaWdodCkgPj4KZW5kb2JqCjcgMCBvYmoKPDwgL1R5cGUgL0Fubm90IC9TdWJ0eXBlIC9SZWRhY3QgL1JlY3QgWzEwIDEwIDM1IDM1XSAvRiAwIC9Db250ZW50cyAoUFJJVkFURSBleGFtcGxlLCBub3QgcmVkYWN0ZWQpID4+CmVuZG9iagp4cmVmCjAgOAowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMTUgMDAwMDAgbiAKMDAwMDAwMDA2NCAwMDAwMCBuIAowMDAwMDAwMTI3IDAwMDAwIG4gCjAwMDAwMDAyMzcgMDAwMDAgbiAKMDAwMDAwMDM0MSAwMDAwMCBuIAowMDAwMDAwNDU1IDAwMDAwIG4gCjAwMDAwMDA2MDcgMDAwMDAgbiAKdHJhaWxlcgo8PCAvU2l6ZSA4IC9Sb290IDEgMCBSID4+CnN0YXJ0eHJlZgo3MjUKJSVFT0YK'),c=>c.charCodeAt(0))],'annotation-review-notes.pdf',{type:'application/pdf'})]})
 ,tool('pdf-form-structure-compare','PDF Form Structure Compare','Compare AcroForm fields, types and flags between two PDF templates without showing answers. XFA forms are not supported.',async([file,candidate])=>{
  const result=typeof window==='undefined'
   ?await (await import('./pdf-structure-reviews.ts')).comparePdfFormStructure(file,candidate)
   :await (await import('./pdf-structure-client')).readPdfStructure({kind:'forms',file,candidate});
  const showName=(path:string[])=>path.map(part=>JSON.stringify(part)).join(' → ');
  const lines=[...result.added.slice(0,20).map(row=>'Added: '+showName(row.name)+' ('+row.type+')'),...result.removed.slice(0,20).map(row=>'Removed: '+showName(row.name)+' ('+row.type+')'),...result.changed.slice(0,20).map(row=>'Changed: '+showName(row.name)+' · '+row.changes.map(({property,reference,candidate})=>property+' '+reference+' → '+candidate).join('; '))];
  const count=result.referenceFields+' reference '+(result.referenceFields===1?'field':'fields')+' · '+result.candidateFields+' candidate '+(result.candidateFields===1?'field':'fields');
  const headline=result.added.length+' added · '+result.removed.length+' removed · '+result.changed.length+' changed';
  const none=result.referenceFields||result.candidateFields?'No differences in checked properties.':'No supported AcroForm fields in either file.';
  const summary=[count,headline,lines.length?lines.join('\n'):none,Math.max(result.added.length,result.removed.length,result.changed.length)>20?'Download the JSON report for all changes.':'','Field names are included; answers, actions and choices are not compared.'].filter(Boolean).join('\n\n');
  return out(summary,JSON.stringify(result,null,2)+'\n','application/json','pdf-studio-form-structure-diff.json');
 },{count:2,maxBytes:8*MiB,maxBatchBytes:16*MiB,sample:()=>[new File([Uint8Array.from(atob('JVBERi0xLjcKJeLjz9MKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgL0Fjcm9Gb3JtIDw8IC9EQSAoL0hlbHYgMTAgVGYgMCBnKSAvRFIgPDwgL0ZvbnQgPDwgL0hlbHYgPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhID4+ID4+ID4+IC9GaWVsZHMgWzQgMCBSIDUgMCBSXSA+PiA+PgplbmRvYmoKMiAwIG9iago8PCAvVHlwZSAvUGFnZXMgL0NvdW50IDEgL0tpZHMgWzMgMCBSXSA+PgplbmRvYmoKMyAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDYxMiA3OTJdIC9SZXNvdXJjZXMgPDwgPj4gL0Fubm90cyBbNCAwIFIgNSAwIFJdID4+CmVuZG9iago0IDAgb2JqCjw8IC9UeXBlIC9Bbm5vdCAvU3VidHlwZSAvV2lkZ2V0IC9QIDMgMCBSIC9SZWN0IFs0MCA2MDAgMjMwIDYyMF0gL0YgNCAvVCAoZW1haWwpIC9GVCAvVHggL0ZmIDAgL1YgKFBSSVZBVEUgZXhhbXBsZSByZXNwb25zZSkgPj4KZW5kb2JqCjUgMCBvYmoKPDwgL1R5cGUgL0Fubm90IC9TdWJ0eXBlIC9XaWRnZXQgL1AgMyAwIFIgL1JlY3QgWzQwIDU3MCAyMzAgNTkwXSAvRiA0IC9UIChsZWdhY3lDb2RlKSAvRlQgL1R4IC9GZiAwICA+PgplbmRvYmoKeHJlZgowIDYKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDE1IDAwMDAwIG4gCjAwMDAwMDAyMDcgMDAwMDAgbiAKMDAwMDAwMDI2NCAwMDAwMCBuIAowMDAwMDAwMzc0IDAwMDAwIG4gCjAwMDAwMDA1MTcgMDAwMDAgbiAKdHJhaWxlcgo8PCAvU2l6ZSA2IC9Sb290IDEgMCBSID4+CnN0YXJ0eHJlZgo2MzYKJSVFT0YK'),c=>c.charCodeAt(0))],'form-intake-reference.pdf',{type:'application/pdf'}),new File([Uint8Array.from(atob('JVBERi0xLjcKJeLjz9MKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgL0Fjcm9Gb3JtIDw8IC9EQSAoL0hlbHYgMTAgVGYgMCBnKSAvRFIgPDwgL0ZvbnQgPDwgL0hlbHYgPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhID4+ID4+ID4+IC9GaWVsZHMgWzQgMCBSIDUgMCBSXSA+PiA+PgplbmRvYmoKMiAwIG9iago8PCAvVHlwZSAvUGFnZXMgL0NvdW50IDEgL0tpZHMgWzMgMCBSXSA+PgplbmRvYmoKMyAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDYxMiA3OTJdIC9SZXNvdXJjZXMgPDwgPj4gL0Fubm90cyBbNCAwIFIgNSAwIFJdID4+CmVuZG9iago0IDAgb2JqCjw8IC9UeXBlIC9Bbm5vdCAvU3VidHlwZSAvV2lkZ2V0IC9QIDMgMCBSIC9SZWN0IFs0MCA2MDAgMjMwIDYyMF0gL0YgNCAvVCAoZW1haWwpIC9GVCAvVHggL0ZmIDIgL1YgKFBSSVZBVEUgY2hhbmdlZCBhbnN3ZXIpID4+CmVuZG9iago1IDAgb2JqCjw8IC9UeXBlIC9Bbm5vdCAvU3VidHlwZSAvV2lkZ2V0IC9QIDMgMCBSIC9SZWN0IFs0MCA1NzAgMjMwIDU5MF0gL0YgNCAvVCAobG9jYXRpb24pIC9GVCAvVHggL0ZmIDAgID4+CmVuZG9iagp4cmVmCjAgNgowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMTUgMDAwMDAgbiAKMDAwMDAwMDIwNyAwMDAwMCBuIAowMDAwMDAwMjY0IDAwMDAwIG4gCjAwMDAwMDAzNzQgMDAwMDAgbiAKMDAwMDAwMDUxNSAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDYgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjYzMgolJUVPRgo='),c=>c.charCodeAt(0))],'form-intake-candidate.pdf',{type:'application/pdf'})]})

 ,tool('pdf-font-resource-inspector','PDF Font Resource Inspector','List page and form font resources and embedded-stream status in classic PDFs. Text is not extracted.',async([file])=>{
  const result=typeof window==='undefined'
   ?(await import('./pdf-resource-audits.ts')).inspectPdfFontResources(await bytes(file))
   :await (await import('./pdf-resource-audit-client')).readPdfResourceAudit({kind:'fonts',file});
  const summary=result.uniqueFontResources+' unique font '+(result.uniqueFontResources===1?'resource':'resources')+' across '+result.pageCount+' '+(result.pageCount===1?'page':'pages')+'.';
  const rows=result.fonts.slice(0,25).map(({name,subtype,embedding,pages,subsetName})=>name+' · '+subtype+' · '+embedding+(subsetName?' · subset-style name':'')+' · '+(pages.length===1?'page ':'pages ')+pages.slice(0,25).join(', ')+(pages.length>25?' …':''));
  return out([summary,rows.join('\n'),result.fonts.length>25||result.fonts.some(f=>f.pages.length>25)?'Download JSON for all entries and page locations.':'','Resource listings do not establish glyph usage, renderability or print compliance.'].filter(Boolean).join('\n\n'),JSON.stringify(result,null,2)+'\n','application/json','pdf-studio-font-resources.json');
 },{maxBytes:8*MiB,sample:()=>[new File([Uint8Array.from(atob('JVBERi0xLjcKJeLjz9MKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9Db3VudCAyIC9LaWRzIFszIDAgUiA0IDAgUl0gL1Jlc291cmNlcyA8PCAvRm9udCA8PCAvVGV4dCA1IDAgUiA+PiA+PiA+PgplbmRvYmoKMyAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDM2MCAyNDBdIC9Db250ZW50cyA4IDAgUiA+PgplbmRvYmoKNCAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDM2MCAyNDBdIC9SZXNvdXJjZXMgPDwgL0ZvbnQgPDwgL1RleHQgNSAwIFIgPj4gL1hPYmplY3QgPDwgL1BhbmVsIDYgMCBSID4+ID4+IC9Db250ZW50cyA5IDAgUiA+PgplbmRvYmoKNSAwIG9iago8PCAvVHlwZSAvRm9udCAvU3VidHlwZSAvVHlwZTEgL0Jhc2VGb250IC9IZWx2ZXRpY2EgPj4KZW5kb2JqCjYgMCBvYmoKPDwgL0xlbmd0aCA0NSAvVHlwZSAvWE9iamVjdCAvU3VidHlwZSAvRm9ybSAvQkJveCBbMCAtMiAxMTAgMjBdIC9SZXNvdXJjZXMgPDwgL0ZvbnQgPDwgL1BhbmVsRm9udCA3IDAgUiA+PiA+PiA+PgpzdHJlYW0KQlQgL1BhbmVsRm9udCA5IFRmIDAgMCBUZCAoTmVzdGVkIGZvcm0pIFRqIEVUCmVuZHN0cmVhbQplbmRvYmoKNyAwIG9iago8PCAvVHlwZSAvRm9udCAvU3VidHlwZSAvVHlwZTEgL0Jhc2VGb250IC9Db3VyaWVyID4+CmVuZG9iago4IDAgb2JqCjw8IC9MZW5ndGggNDEgID4+CnN0cmVhbQpCVCAvVGV4dCAxMiBUZiA0MCAxMjAgVGQgKFBhZ2Ugb25lKSBUaiBFVAplbmRzdHJlYW0KZW5kb2JqCjkgMCBvYmoKPDwgL0xlbmd0aCA3MyAgPj4Kc3RyZWFtCkJUIC9UZXh0IDEyIFRmIDQwIDEyMCBUZCAoUGFnZSB0d28pIFRqIEVUIHEgMSAwIDAgMSA0MCAxMDAgY20gL1BhbmVsIERvIFEKZW5kc3RyZWFtCmVuZG9iagp4cmVmCjAgMTAKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDE1IDAwMDAwIG4gCjAwMDAwMDAwNjQgMDAwMDAgbiAKMDAwMDAwMDE2OCAwMDAwMCBuIAowMDAwMDAwMjU1IDAwMDAwIG4gCjAwMDAwMDA0MTEgMDAwMDAgbiAKMDAwMDAwMDQ4MSAwMDAwMCBuIAowMDAwMDAwNjcyIDAwMDAwIG4gCjAwMDAwMDA3NDAgMDAwMDAgbiAKMDAwMDAwMDgzMiAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDEwIC9Sb290IDEgMCBSID4+CnN0YXJ0eHJlZgo5NTYKJSVFT0YK'),x=>x.charCodeAt(0))],'shared-standard-faces.pdf',{type:'application/pdf'})]})
 ,tool('pdf-encoded-size-analyzer','PDF Encoded Stream Size Analyzer','Break down uniquely indexed encoded payload bytes by resource type in a classic single-table PDF. No streams are decoded.',async([file])=>{
  const result=typeof window==='undefined'
   ?(await import('./pdf-resource-audits.ts')).inspectPdfEncodedSizes(await bytes(file))
   :await (await import('./pdf-resource-audit-client')).readPdfResourceAudit({kind:'sizes',file});
  const names={images:'Images',fontPrograms:'Font programs',attachments:'Attachments',pageContents:'Page content',formResources:'Form resources',other:'Other streams'};
  const rows=Object.entries(result.categories).map(([k,{streams,bytes}])=>names[k as keyof typeof names]+': '+bytes.toLocaleString('en-US')+' bytes in '+streams+' '+(streams===1?'stream':'streams')+'.');
  const head=result.fileBytes.toLocaleString('en-US')+' total file bytes · '+result.encodedStreamBytes.toLocaleString('en-US')+' encoded payload bytes · '+result.otherFileBytes.toLocaleString('en-US')+' other file bytes';
  return out([head,rows.join('\n'),'Top indexed streams (encoded bytes):\n'+(result.largest.map(item=>'Object '+item.object+' '+item.generation+' · '+names[item.group]+' · '+item.bytes.toLocaleString('en-US')).join('\n')||'None.'),'Shared streams are counted once. These are not decoded sizes or compression savings.'].join('\n\n'),JSON.stringify(result,null,2)+'\n','application/json','pdf-studio-encoded-pdf-sizes.json');
 },{maxBytes:8*MiB,sample:()=>[new File([Uint8Array.from(atob('JVBERi0xLjcKJeLjz9MKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9Db3VudCAyIC9LaWRzIFszIDAgUiA0IDAgUl0gPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCAzNjAgMjQwXSAvUmVzb3VyY2VzIDw8IC9YT2JqZWN0IDw8IC9UaHVtYiA1IDAgUiA+PiA+PiAvQ29udGVudHMgNiAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCAzNjAgMjQwXSAvUmVzb3VyY2VzIDw8IC9YT2JqZWN0IDw8IC9UaHVtYiA1IDAgUiA+PiA+PiAvQ29udGVudHMgNiAwIFIgPj4KZW5kb2JqCjUgMCBvYmoKPDwgL0xlbmd0aCA0IC9UeXBlIC9YT2JqZWN0IC9TdWJ0eXBlIC9JbWFnZSAvV2lkdGggMiAvSGVpZ2h0IDIgL0NvbG9yU3BhY2UgL0RldmljZUdyYXkgL0JpdHNQZXJDb21wb25lbnQgOCA+PgpzdHJlYW0KAIDA/wplbmRzdHJlYW0KZW5kb2JqCjYgMCBvYmoKPDwgL0xlbmd0aCA3IDAgUiAgPj4Kc3RyZWFtCnEgMTggMCAwIDE4IDMwIDMwIGNtIC9UaHVtYiBEbyBRCmVuZHN0cmVhbQplbmRvYmoKNyAwIG9iagozMgplbmRvYmoKeHJlZgowIDgKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDE1IDAwMDAwIG4gCjAwMDAwMDAwNjQgMDAwMDAgbiAKMDAwMDAwMDEyNyAwMDAwMCBuIAowMDAwMDAwMjU5IDAwMDAwIG4gCjAwMDAwMDAzOTEgMDAwMDAgbiAKMDAwMDAwMDUzOCAwMDAwMCBuIAowMDAwMDAwNjI0IDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgOCAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNjQyCiUlRU9GCg=='),x=>x.charCodeAt(0))],'shared-image-payload.pdf',{type:'application/pdf'})]})

 ,tool('pdf-viewer-page-label-map','PDF Viewer Page Label Map','List PDF viewer labels next to file positions and identify duplicate labels. Reads catalog declarations, not printed page text. Use an unlocked classic PDF up to 8 MiB (no xref streams or incremental updates).',async([file])=>{
  const result=typeof window==='undefined'
   ?(await import('./pdf-resource-audits.ts')).inspectPdfViewerLabels(await bytes(file))
   :await (await import('./pdf-resource-audit-client')).readPdfResourceAudit({kind:'labels',file});
  const rows=result.pages.slice(0,30).map(({position,label})=>'Position '+position+' → '+JSON.stringify(label));
  const duplicates=result.duplicateLabels.slice(0,20).map(({label,positions})=>JSON.stringify(label)+' at positions '+positions.slice(0,16).join(', ')+(positions.length>16?' …':''));
  const summary=[result.pageCount+' file pages · '+(result.usesViewerLabels?'custom viewer labels':'default position labels'),rows.join('\n'),result.duplicateLabels.length+' duplicated labels'+(duplicates.length?':\n'+duplicates.join('\n'):'.'),'Download JSON for the full map. Printed numbers are not read.'].join('\n\n');
  return out(summary,JSON.stringify(result,null,2)+'\n','application/json','pdf-studio-viewer-page-labels.json');
 },{maxBytes:8*MiB,sample:()=>[new File([Uint8Array.from(atob('JVBERi0xLjcKJeLjz9MKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgL1BhZ2VMYWJlbHMgPDwgL0tpZHMgWzggMCBSIDkgMCBSXSA+PiA+PgplbmRvYmoKMiAwIG9iago8PCAvVHlwZSAvUGFnZXMgL0NvdW50IDUgL0tpZHMgWzMgMCBSIDQgMCBSIDUgMCBSIDYgMCBSIDcgMCBSXSA+PgplbmRvYmoKMyAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDM2MCAyNDBdID4+CmVuZG9iago0IDAgb2JqCjw8IC9UeXBlIC9QYWdlIC9QYXJlbnQgMiAwIFIgL01lZGlhQm94IFswIDAgMzYwIDI0MF0gPj4KZW5kb2JqCjUgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCAzNjAgMjQwXSA+PgplbmRvYmoKNiAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDM2MCAyNDBdID4+CmVuZG9iago3IDAgb2JqCjw8IC9UeXBlIC9QYWdlIC9QYXJlbnQgMiAwIFIgL01lZGlhQm94IFswIDAgMzYwIDI0MF0gPj4KZW5kb2JqCjggMCBvYmoKPDwgL0xpbWl0cyBbMCAwXSAvTnVtcyBbMCA8PCAvUyAvciA+Pl0gPj4KZW5kb2JqCjkgMCBvYmoKPDwgL0xpbWl0cyBbMiAyXSAvTnVtcyBbMiA8PCAvUyAvRCAvUCAoTWFpbi0pIC9TdCAxID4+XSA+PgplbmRvYmoKeHJlZgowIDEwCjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAxNSAwMDAwMCBuIAowMDAwMDAwMTAyIDAwMDAwIG4gCjAwMDAwMDAxODMgMDAwMDAgbiAKMDAwMDAwMDI1NCAwMDAwMCBuIAowMDAwMDAwMzI1IDAwMDAwIG4gCjAwMDAwMDAzOTYgMDAwMDAgbiAKMDAwMDAwMDQ2NyAwMDAwMCBuIAowMDAwMDAwNTM4IDAwMDAwIG4gCjAwMDAwMDA1OTUgMDAwMDAgbiAKdHJhaWxlcgo8PCAvU2l6ZSAxMCAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNjY5CiUlRU9GCg=='),x=>x.charCodeAt(0))],'proposal-front-matter.pdf',{type:'application/pdf'})]})
 ,tool('pdf-layer-defaults-inspector','PDF Layer Defaults Inspector','Review named optional-content layers and their baseline settings declared in the PDF. Does not render or remove layers. Use an unlocked classic PDF up to 8 MiB (no xref streams or incremental updates).',async([file])=>{
  const result=typeof window==='undefined'
   ?(await import('./pdf-resource-audits.ts')).inspectPdfLayerDefaults(await bytes(file))
   :await (await import('./pdf-resource-audit-client')).readPdfResourceAudit({kind:'layers',file});
  const rows=result.layers.slice(0,25).map(({name,defaultState,override,locked})=>JSON.stringify(name)+' · '+defaultState+(override?' (explicit)':'')+(locked?' · locked':''));
  const summary=[result.layerCount+' declared layers'+(result.baseState?' · base '+result.baseState:''),rows.join('\n'),result.automaticRules+' automatic rules · '+result.alternateConfigurations+' alternate configurations','Actual visibility can differ by viewer, usage event or configuration. Download JSON for the declaration list.'].filter(Boolean).join('\n\n');
  return out(summary,JSON.stringify(result,null,2)+'\n','application/json','pdf-studio-layer-defaults.json');
 },{maxBytes:8*MiB,sample:()=>[new File([Uint8Array.from(atob('JVBERi0xLjcKJeLjz9MKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgL09DUHJvcGVydGllcyA8PCAvT0NHcyBbNCAwIFIgNSAwIFIgNiAwIFJdIC9EIDw8IC9CYXNlU3RhdGUgL09OIC9PRkYgWzUgMCBSXSAvTG9ja2VkIFs0IDAgUl0gPj4gPj4gPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9Db3VudCAxIC9LaWRzIFszIDAgUl0gPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCAzNjAgMjQwXSA+PgplbmRvYmoKNCAwIG9iago8PCAvVHlwZSAvT0NHIC9OYW1lIChBcnR3b3JrKSA+PgplbmRvYmoKNSAwIG9iago8PCAvVHlwZSAvT0NHIC9OYW1lIChEcmFmdCBjb21tZW50cykgPj4KZW5kb2JqCjYgMCBvYmoKPDwgL1R5cGUgL09DRyAvTmFtZSAoUGFnZSBmdXJuaXR1cmUpID4+CmVuZG9iagp4cmVmCjAgNwowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMTUgMDAwMDAgbiAKMDAwMDAwMDE2MyAwMDAwMCBuIAowMDAwMDAwMjIwIDAwMDAwIG4gCjAwMDAwMDAyOTEgMDAwMDAgbiAKMDAwMDAwMDMzOSAwMDAwMCBuIAowMDAwMDAwMzk0IDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgNyAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNDQ5CiUlRU9GCg=='),x=>x.charCodeAt(0))],'draft-layer-switches.pdf',{type:'application/pdf'})]})
 ,tool('pdf-output-intent-audit','PDF Print Output Intent Audit','List declared print output conditions and profile references without opening profiles or certifying color or print compliance. Use an unlocked classic PDF up to 8 MiB (no xref streams or incremental updates).',async([file])=>{
  const result=typeof window==='undefined'
   ?(await import('./pdf-resource-audits.ts')).inspectPdfOutputIntents(await bytes(file))
   :await (await import('./pdf-resource-audit-client')).readPdfResourceAudit({kind:'intents',file});
  const rows=result.intents.slice(0,20).map(({conditionIdentifier,subtype,profile,encodedBytes,declaredChannels})=>JSON.stringify(conditionIdentifier)+' · '+subtype+' · '+profile+(encodedBytes===null?'':' ('+encodedBytes+' encoded bytes)')+(declaredChannels===null?'':' · '+declaredChannels+' declared channels'));
  const summary=[result.intentCount+' declared output '+(result.intentCount===1?'intent':'intents'),rows.join('\n'),'Download JSON for all declarations. Profile validity and print compliance are not checked.'].filter(Boolean).join('\n\n');
  return out(summary,JSON.stringify(result,null,2)+'\n','application/json','pdf-studio-output-intents.json');
 },{maxBytes:8*MiB,sample:()=>[new File([Uint8Array.from(atob('JVBERi0xLjcKJeLjz9MKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgL091dHB1dEludGVudHMgWzw8IC9UeXBlIC9PdXRwdXRJbnRlbnQgL1MgL0dUU19QREZYIC9PdXRwdXRDb25kaXRpb25JZGVudGlmaWVyIChQcm9vZiB0YXJnZXQpID4+XSA+PgplbmRvYmoKMiAwIG9iago8PCAvVHlwZSAvUGFnZXMgL0NvdW50IDEgL0tpZHMgWzMgMCBSXSA+PgplbmRvYmoKMyAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDM2MCAyNDBdID4+CmVuZG9iagp4cmVmCjAgNAowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMTUgMDAwMDAgbiAKMDAwMDAwMDE2MiAwMDAwMCBuIAowMDAwMDAwMjE5IDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgNCAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKMjkwCiUlRU9GCg=='),x=>x.charCodeAt(0))],'named-print-condition.pdf',{type:'application/pdf'})]})

 ,tool('pdf-viewer-page-label-editor','PDF Viewer Page Label Editor','Change viewer numbering with optional front matter and a separate main sequence. Does not stamp visible page numbers.',pdfDeclarationEdit('labels'),{...pdfDeclarationEditOptions,fields:[
  {id:'front',label:'Front matter style',initial:'Lowercase Roman',choices:pdfDeclarationEditStyle},
  wholeField('startPage','Main range starts at file page',3,1,300),
  {id:'main',label:'Main numbering style',initial:'Decimal',choices:pdfDeclarationEditStyle},
  wholeField('startNumber','Main range starts with label number',1,1,1000),
 ]})
 ,tool('pdf-print-scaling-preference','PDF Print Scaling Preference','Request no scaling or the reader’s default at print time without resizing your PDF.',pdfDeclarationEdit('scaling'),{...pdfDeclarationEditOptions,fields:[
  {id:'scaling',label:'Print scaling preference',initial:'No scaling',choices:['No scaling','Viewer default']},
 ]})
 ,tool('pdf-trim-box-setter','PDF Trim Box Setter','Set a centered finished-size boundary by insetting the CropBox on selected pages. Keeps the visible crop and artwork intact.',pdfDeclarationEdit('trim'),{...pdfDeclarationEditOptions,fields:[
  wholeField('firstPage','First file page',1,1,300),wholeField('lastPage','Last file page (0 for all remaining)',0,0,300),wholeField('inset','Inset on each edge (pt)',12,0,2000),
 ]})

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
  else if(field.color){if(!/^#[0-9A-Fa-f]{6}$/.test(value))throw Error(field.label+' must be a six-digit HEX color.');}
  else if(!(field.min!<0?/^[+-]?\d+$/:/^\d+$/).test(value)||Number(value)<field.min!||Number(value)>field.max!)throw Error(field.label+' must be a whole number from '+field.min+' to '+field.max+'.');
 }
 return t.run(files,values);
}
