"use client";
import {useRef,useState} from 'react';
import {Upload,Download,LoaderCircle,Check,X} from 'lucide-react';
import {compressDocument} from '@/lib/compress-document';
import Link from './browser-link';

/* One workspace for the exam-form checks: resize a scan to a stated pixel box,
   squeeze an image or a PDF under a stated size, and say pass or fail on the
   numbers the form actually asks for. Everything runs in the tab. */

export type ExamMode='thumb-impression'|'signature'|'image-kb'|'jpg-to-pdf'|'pdf-kb';

type Preset={id:string;label:string;width:number;height:number;minKb:number;maxKb:number;note:string;authority:string};

const signaturePresets:Preset[]=[
 {id:'ibps',label:'IBPS',width:140,height:60,minKb:10,maxKb:20,note:'140 × 60 px, 10–20 KB',authority:'IBPS CRP guidelines for scanning and upload'},
 {id:'sbi',label:'SBI',width:140,height:60,minKb:10,maxKb:20,note:'140 × 60 px, 10–20 KB',authority:'SBI how-to-apply guide'},
 {id:'ssc',label:'SSC',width:472,height:157,minKb:10,maxKb:20,note:'6.0 × 2.0 cm at 200 dpi, 10–20 KB',authority:'SSC examination notice'},
 {id:'upsc',label:'UPSC',width:0,height:0,minKb:20,maxKb:100,note:'JPG, 20–100 KB, no pixel size stated',authority:'UPSC instructions for uploading documents'}
];

const thumbPresets:Preset[]=[
 {id:'ibps',label:'IBPS left thumb',width:240,height:240,minKb:20,maxKb:50,note:'240 × 240 px, 3 × 3 cm at 200 dpi, 20–50 KB',authority:'IBPS CRP guidelines for scanning and upload'}
];

const kbTargets=[20,50,100];

type Row={id:number;name:string;before:number;after:number;width:number;height:number;pass:boolean;reasons:string[];url:string;download:string};

const kb=(n:number)=>n/1024;

function loadImage(file:File):Promise<HTMLImageElement>{
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file);
  const image=new Image();
  image.onload=()=>{URL.revokeObjectURL(url);resolve(image);};
  image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('That file could not be read as an image.'));};
  image.src=url;
 });
}

function drawTo(image:HTMLImageElement,width:number,height:number):HTMLCanvasElement{
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d');
 if(!context)throw new Error('This browser could not open a drawing canvas.');
 context.fillStyle='#ffffff';context.fillRect(0,0,width,height);
 context.imageSmoothingQuality='high';
 const scale=Math.min(width/image.width,height/image.height);
 const drawWidth=Math.round(image.width*scale),drawHeight=Math.round(image.height*scale);
 context.drawImage(image,Math.round((width-drawWidth)/2),Math.round((height-drawHeight)/2),drawWidth,drawHeight);
 return canvas;
}

function encode(canvas:HTMLCanvasElement,quality:number,type:string):Promise<Blob>{
 return new Promise((resolve,reject)=>{
  canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('The browser could not encode this image.')),type,quality);
 });
}

async function underLimit(canvas:HTMLCanvasElement,maxKb:number):Promise<Blob>{
 let low=0.2,high=0.95,best=await encode(canvas,0.95,'image/jpeg');
 if(kb(best.size)<=maxKb)return best;
 for(let step=0;step<8;step+=1){
  const quality=(low+high)/2;
  const blob=await encode(canvas,quality,'image/jpeg');
  if(kb(blob.size)<=maxKb){best=blob;low=quality;}else high=quality;
 }
 return best;
}

export function ExamFormStudio({mode}:{mode:ExamMode}){
 const input=useRef<HTMLInputElement>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [rows,setRows]=useState<Row[]>([]);
 const [presetId,setPresetId]=useState(mode==='thumb-impression'?thumbPresets[0].id:signaturePresets[0].id);
 const [targetKb,setTargetKb]=useState(mode==='image-kb'?20:mode==='jpg-to-pdf'?100:500);
 const presets=mode==='thumb-impression'?thumbPresets:mode==='signature'?signaturePresets:[];
 const preset=presets.find(item=>item.id===presetId);

 const run=async(files:File[])=>{
  setError('');setBusy(true);
  try{
   const next:Row[]=[];
   for(const [index,file] of files.entries()){
    if(mode==='pdf-kb'){
     const source=new Uint8Array(await file.arrayBuffer());
     let bytes=source;
     for(const quality of ['image-small','images','compact']){
      const result=await compressDocument(bytes,quality,0.6,1400);
      if(result.bytes.length<bytes.length)bytes=new Uint8Array(result.bytes);
      if(kb(bytes.length)<=targetKb)break;
     }
     const blob=new Blob([bytes as unknown as BlobPart],{type:'application/pdf'});
     next.push({id:index,name:file.name,before:file.size,after:blob.size,width:0,height:0,pass:kb(blob.size)<=targetKb,reasons:kb(blob.size)<=targetKb?[]:[`Still ${kb(blob.size).toFixed(0)} KB, above ${targetKb} KB`],url:URL.createObjectURL(blob),download:file.name.replace(/\.pdf$/i,'')+'-compressed.pdf'});
     continue;
    }
    const image=await loadImage(file);
    if(mode==='jpg-to-pdf'){
     const {PDFDocument}=await import('pdf-lib');
     const doc=await PDFDocument.create();
     let quality=0.9;
     let bytes:Uint8Array|null=null;
     for(let attempt=0;attempt<6;attempt+=1){
      const canvas=drawTo(image,Math.min(image.width,1240),Math.round(Math.min(image.width,1240)*(image.height/image.width)));
      const jpeg=await encode(canvas,quality,'image/jpeg');
      const fresh=await PDFDocument.create();
      const embedded=await fresh.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
      const page=fresh.addPage([595.28,841.89]);
      const scale=Math.min(535/embedded.width,781/embedded.height);
      const width=embedded.width*scale,height=embedded.height*scale;
      page.drawImage(embedded,{x:(595.28-width)/2,y:841.89-height-40,width,height});
      const saved=await fresh.save();
      if(bytes===null||saved.length<bytes.length)bytes=new Uint8Array(saved);
      if(kb(saved.length)<=targetKb)break;
      quality=Math.max(0.25,quality-0.15);
     }
     void doc;
     const blob=new Blob([(bytes??new Uint8Array()) as unknown as BlobPart],{type:'application/pdf'});
     next.push({id:index,name:file.name,before:file.size,after:blob.size,width:image.width,height:image.height,pass:kb(blob.size)<=targetKb,reasons:kb(blob.size)<=targetKb?[]:[`Still ${kb(blob.size).toFixed(0)} KB, above ${targetKb} KB`],url:URL.createObjectURL(blob),download:file.name.replace(/\.[a-z0-9]+$/i,'')+'.pdf'});
     continue;
    }
    const width=preset&&preset.width?preset.width:image.width;
    const height=preset&&preset.height?preset.height:image.height;
    const canvas=drawTo(image,width,height);
    const cap=preset?preset.maxKb:targetKb;
    const encoded=await underLimit(canvas,cap);
    const unchanged=!preset&&encoded.size>=file.size;
    const blob:Blob=unchanged?file:encoded;
    const sizeKb=kb(blob.size);
    const reasons:string[]=[];
    if(preset){
     if(preset.width&&(image.width<preset.width||image.height<preset.height))reasons.push(`The scan is smaller than ${preset.width} × ${preset.height} px, so it was scaled up`);
     if(sizeKb<preset.minKb)reasons.push(`Under ${preset.minKb} KB. Some forms reject a file that small, so raise the size if the portal complains`);
    }
    if(sizeKb>cap)reasons.push(`${sizeKb.toFixed(0)} KB is above ${cap} KB`);
    next.push({id:index,name:file.name,before:file.size,after:blob.size,width,height,pass:sizeKb<=cap,reasons,url:URL.createObjectURL(blob),download:unchanged?file.name:file.name.replace(/\.[a-z0-9]+$/i,'')+'-'+width+'x'+height+'.jpg'});
   }
   setRows(next);
  }catch(caught){
   setError(caught instanceof Error?caught.message:'That file could not be processed.');
  }finally{
   setBusy(false);
  }
 };

 const label=mode==='thumb-impression'?'thumb impression':mode==='signature'?'signature':mode==='image-kb'?'image':mode==='jpg-to-pdf'?'JPG':'PDF';

 return <section style={{display:'grid',gap:18,padding:'22px 0'}}>
  {mode==='image-kb'&&<p>Need an exact byte count or a custom limit? <Link href="/lab/image-size-reducer">Choose a target size in KB</Link>.</p>}
  <div
   onDragOver={event=>event.preventDefault()}
   onDrop={event=>{event.preventDefault();void run(Array.from(event.dataTransfer.files));}}
   style={{border:'1.5px dashed #c8cdd6',borderRadius:16,padding:'28px 20px',textAlign:'center',background:'#fbfbfd'}}>
   <input ref={input} type="file" accept={mode==='pdf-kb'?'.pdf,application/pdf':mode==='jpg-to-pdf'?'.jpg,.jpeg,image/jpeg':'image/*'} multiple={mode!=='pdf-kb'&&mode!=='jpg-to-pdf'} hidden onChange={event=>{const files=Array.from(event.target.files??[]);if(files.length)void run(files);event.target.value='';}}/>
   <button type="button" onClick={()=>input.current?.click()} disabled={busy} style={{display:'inline-flex',alignItems:'center',gap:8,border:0,borderRadius:999,padding:'12px 22px',fontWeight:600,cursor:busy?'default':'pointer',background:'#111318',color:'#fff'}}>
    {busy?<LoaderCircle size={16} className="spin"/>:<Upload size={16}/>}
    {busy?'Working':'Choose '+('aeiou'.includes(label[0].toLowerCase())?'an ':'a ')+label+' file'}
   </button>
   <p style={{margin:'12px 0 0',color:'#5a6070',fontSize:14}}>or drop it here. Nothing leaves this tab.</p>
  </div>

  {presets.length>0&&<div style={{display:'flex',flexWrap:'wrap',gap:8}}>
   {presets.map(item=><button key={item.id} type="button" onClick={()=>setPresetId(item.id)} style={{border:'1px solid '+(item.id===presetId?'#111318':'#d6dae2'),borderRadius:10,padding:'10px 14px',background:item.id===presetId?'#111318':'#fff',color:item.id===presetId?'#fff':'#22252d',cursor:'pointer',textAlign:'left'}}>
    <strong style={{display:'block',fontSize:14}}>{item.label}</strong>
    <span style={{fontSize:12,opacity:.8}}>{item.note}</span>
   </button>)}
  </div>}

  {presets.length>0&&preset&&<p style={{margin:0,fontSize:13,color:'#5a6070'}}>Checked against {preset.authority}. Open your own notice and compare before you upload; a commission can change the numbers between cycles.</p>}

  {(mode==='image-kb'||mode==='jpg-to-pdf'||mode==='pdf-kb')&&<div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
   {(mode==='image-kb'?kbTargets:[targetKb]).map(value=><button key={value} type="button" onClick={()=>setTargetKb(value)} style={{border:'1px solid '+(value===targetKb?'#111318':'#d6dae2'),borderRadius:999,padding:'8px 16px',background:value===targetKb?'#111318':'#fff',color:value===targetKb?'#fff':'#22252d',cursor:'pointer',fontSize:14}}>under {value} KB</button>)}
  </div>}

  {error&&<p role="alert" style={{margin:0,color:'#a3251f',fontSize:14}}>{error}</p>}

  {rows.length>0&&<div style={{display:'grid',gap:10}}>
   {rows.map(row=><div key={row.id} style={{border:'1px solid #e3e6ec',borderRadius:12,padding:'14px 16px',display:'grid',gap:6}}>
    <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap'}}>
     <span style={{display:'inline-flex',alignItems:'center',gap:6,fontWeight:600,fontSize:13,borderRadius:999,padding:'4px 10px',background:row.pass?'#e7f6ec':'#fdeceb',color:row.pass?'#146c2e':'#a3251f'}}>
      {row.pass?<Check size={14}/>:<X size={14}/>}{row.pass?'Pass':'Check'}
     </span>
     <strong style={{fontSize:14,wordBreak:'break-all'}}>{row.name}</strong>
    </div>
    <p style={{margin:0,fontSize:13,color:'#3b414d'}}>
     {row.width?`${row.width} × ${row.height} px · `:''}{kb(row.before).toFixed(0)} KB → {kb(row.after).toFixed(1)} KB
    </p>
    {row.reasons.map(reason=><p key={reason} style={{margin:0,fontSize:13,color:'#7a5b12'}}>{reason}</p>)}
    <a href={row.url} download={row.download} style={{display:'inline-flex',alignItems:'center',gap:8,justifySelf:'start',marginTop:4,fontWeight:600,fontSize:14,color:'#111318'}}><Download size={15}/>Download</a>
   </div>)}
  </div>}
 </section>;
}
