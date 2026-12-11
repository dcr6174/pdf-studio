'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,ArrowLeftRight,Clipboard,Download,FileUp,FlaskConical,LockKeyhole,RotateCcw} from 'lucide-react';
import Link from '@/components/browser-link';
import {defaultFileValues,fileCountLabel,getFileTool,runFileTool,validFileCount,type FileResult} from '@/lib/file-tools';
import './everyday-tools.css';

const runLabels:Record<string,string>={'docx-structured-to-pdf':'Create PDF','pdf-annotation-inventory':'Inspect annotations','pdf-form-structure-compare':'Compare form structure','srt-track-coverage':'Compare tracks','srt-merge-repeated':'Merge repeats','pdf-print-bleed-audit':'Check print bleed','docx-page-setup-audit':'Check page setup','file-sha-256':'Get SHA-256','file-sha-384':'Get SHA-384','file-sha-512':'Get SHA-512','file-compare':'Compare files','file-signature':'Inspect signature','file-hex-preview':'Show hex view','file-to-base64':'Convert to Base64','base64-to-file':'Decode to file','utf8-file-validator':'Check UTF-8','remove-utf8-bom':'Remove BOM','normalize-file-newlines':'Fix line endings','file-information':'Show file details','srt-to-vtt':'Convert to WebVTT','vtt-to-srt':'Convert to SRT','subtitle-transcript':'Extract transcript','subtitle-timing-report':'Check timing','srt-reading-load':'Check reading load','subtitle-trim-overlaps':'Trim overlaps','subtitle-offset':'Shift subtitles','csv-header-compare':'Compare headers','png-metadata-audit':'Inspect PNG chunks','jpeg-exif-audit':'Inspect JPEG metadata','image-requirements-audit':'Check photo','attachment-size-budget':'Check size budget','find-duplicate-files':'Find duplicates','utf16-to-utf8-file':'Convert to UTF-8','text-file-line-length-audit':'Check line length','pptx-visual-to-pdf':'Create PDF','pptx-text-to-pdf':'Create PDF'};
export function FileUtilityWorkspace({slug}:{slug:string}){
 const tool=getFileTool(slug);
 const compareHeaders=slug==='csv-header-compare';
 const compareSrt=slug==='srt-track-coverage';
 const pdfReview=slug==='pdf-annotation-inventory'||slug==='pdf-form-structure-compare';
 const orderedPair=compareHeaders||compareSrt||slug==='pdf-form-structure-compare';
 const [options,setOptions]=useState<Record<string,string>>(()=>tool?defaultFileValues(tool):{});
 const [files,setFiles]=useState<File[]>([]),[result,setResult]=useState<FileResult|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const input=useRef<HTMLInputElement>(null),output=useRef<HTMLTextAreaElement>(null),request=useRef(0);
 useEffect(()=>()=>{request.current++;},[]);
 if(!tool)return null;
 function reset(next:File[]=[]){request.current++;setFiles(next);setResult(null);setError('');setNotice('');setBusy(false);}
 function choose(next:File[]){reset(next);}
 async function process(next:File[],values=options){
  const current=++request.current;setBusy(true);setError('');setNotice('');setResult(null);
  try{const value=await runFileTool(slug,next,values);if(current===request.current)setResult(value);}
  catch(e){if(current===request.current)setError(e instanceof Error?e.message:'Could not process the files.');}
  finally{if(current===request.current)setBusy(false);}
 }
 async function copy(){
  if(!result)return;const current=request.current;
  try{await navigator.clipboard.writeText(result.summary);if(current===request.current)setNotice('Report copied.');}
  catch{if(current===request.current){output.current?.focus();output.current?.select();setNotice('Report selected. Copy it manually.');}}
 }
 function download(){
  if(!result)return;
  const blob=result.download??new Blob([result.summary],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=result.filename??'pdf-studio-'+slug+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('Download started.');
 }
 return <section className="everyday-workspace" aria-labelledby="utility-title">
  <Link className="everyday-back" href="/utilities"><ArrowLeft size={19} aria-hidden="true"/> All utilities</Link>
  <header className="everyday-workspace-head"><div><p className="everyday-eyebrow">Files / Utility</p><h1 id="utility-title">{tool.title}</h1><p>{tool.description}</p></div><span className="everyday-local"><LockKeyhole size={16} aria-hidden="true"/> Runs on this device</span></header>
  <form className="everyday-editor" onSubmit={e=>{e.preventDefault();if(validFileCount(tool,files.length)&&!busy)void process(files);}}>
   <div className="everyday-pane"><div className="everyday-pane-header"><span className="everyday-step" aria-hidden="true">01</span><h2>Choose {fileCountLabel(tool)}</h2><button type="button" className="everyday-button everyday-sample" onClick={()=>{const next=tool.sample(),defaults=defaultFileValues(tool);setOptions(defaults);reset(next);void process(next,defaults);}}><FlaskConical size={16} aria-hidden="true"/> Try sample</button></div>
    <div className="everyday-pane-content">
     <input ref={input} type="file" accept={pdfReview||slug==='pdf-print-bleed-audit'?'.pdf,application/pdf':(slug==='docx-page-setup-audit'||slug==='docx-structured-to-pdf')?'.docx':slug==='png-metadata-audit'?'.png,image/png':slug==='jpeg-exif-audit'?'.jpeg,.jpg,image/jpeg':(slug==='subtitle-offset'||slug==='srt-reading-load'||compareSrt||slug==='srt-merge-repeated')?'.srt,application/x-subrip':undefined} multiple={(tool.maxCount??tool.count)>1} hidden onChange={e=>{const selected=Array.from(e.target.files??[]);if(selected.length)choose(selected);e.target.value='';}}/>
     <button type="button" className="everyday-file-picker" onClick={()=>input.current?.click()}><FileUp size={28} aria-hidden="true"/><strong>{files.length?((tool.maxCount??tool.count)>1?'Choose different files':'Choose a different file'):(tool.maxCount??tool.count)>1?'Select files':'Select file'}</strong><span>Up to {tool.maxBytes/1048576} MiB per file{tool.maxBatchBytes?' · '+tool.maxBatchBytes/1048576+' MiB total':''}</span></button>
     {files.length>0&&<ul className="everyday-file-list">{files.map((f,i)=><li key={i}><strong>{orderedPair&&i<2?(compareSrt?(i===0?'First track: ':'Second track: '):(i===0?'Reference: ':'Candidate: ')):''}{f.name}</strong><span>{f.size.toLocaleString()} bytes</span></li>)}</ul>}
     {orderedPair&&files.length===2&&<button type="button" className="everyday-button" onClick={()=>reset([files[1],files[0]])}><ArrowLeftRight size={16} aria-hidden="true"/> {compareSrt?'Swap first and second tracks':'Swap reference and candidate'}</button>}
     {files.length>0&&!validFileCount(tool,files.length)&&<p>Select {fileCountLabel(tool)} together.</p>}
     {!!tool.fields?.length&&<fieldset className="file-utility-settings"><legend>Requirements</legend>{tool.fields.map(f=>{
      const change=(value:string)=>{setOptions({...options,[f.id]:value});reset(files);};
      return <label key={f.id}>{f.label}{f.choices?<select value={options[f.id]??''} onChange={e=>change(e.target.value)}>{f.choices.map(value=><option key={value}>{value}</option>)}</select>:<input type="number" min={f.min} max={f.max} step="1" required value={options[f.id]??''} onChange={e=>change(e.target.value)}/>}</label>;
     })}</fieldset>}
     {error&&<p role="alert" className="everyday-error">{error}</p>}
    </div><div className="everyday-pane-actions"><button type="button" className="everyday-button" disabled={!files.length&&!error} onClick={()=>reset()}><RotateCcw size={16} aria-hidden="true"/> Clear</button><button type="submit" className="everyday-button everyday-run" disabled={busy||!validFileCount(tool,files.length)}>{busy?'Processing…':runLabels[slug]??'Run tool'} <ArrowRight size={18} aria-hidden="true"/></button></div>
   </div>
   <div className="everyday-pane everyday-output" aria-busy={busy}><div className="everyday-pane-header"><span className="everyday-step" aria-hidden="true">02</span><h2><label htmlFor="file-utility-output">Result</label></h2></div><div className="everyday-pane-content"><textarea id="file-utility-output" ref={output} readOnly value={result?.summary??''} placeholder="Your result will appear here."/></div><div className="everyday-pane-actions"><button type="button" className="everyday-button" disabled={!result} onClick={()=>void copy()}><Clipboard size={16} aria-hidden="true"/> Copy report</button><button type="button" className="everyday-button" disabled={!result} onClick={download}><Download size={16} aria-hidden="true"/> {result?.download?((pdfReview||slug==='srt-reading-load'||slug==='pdf-print-bleed-audit'||compareSrt)?'Download JSON report':slug==='srt-merge-repeated'?'Download SRT':slug==='docx-structured-to-pdf'?'Download PDF':'Download file'):'Download report'}</button></div></div>
  </form>
  <p role="status" className="everyday-notice">{notice||(result?'Result ready.':'')}</p>
  {slug==='pdf-form-structure-compare'&&<p className="everyday-privacy">This compares field names, types, required/read-only/no-export flags and widget counts. It does not compare page layout, field order, choices, answers, calculations, signature validity or the behavior of a specific reader. Review field names before sharing the report.</p>}
  {slug==='pdf-annotation-inventory'&&<p className="everyday-privacy">A redaction mark does not prove that content was removed. This checks the annotation layer only, not marks baked into page content. A Print flag is not proof that a viewer or printer will render the mark.</p>}
  {slug==='pdf-print-bleed-audit'&&<p className="everyday-privacy">Set the minimum from your printer’s brief. Edge names follow the PDF’s unrotated box coordinates. Missing boxes are flagged, not guessed; this audit does not check ink coverage, trim marks or print readiness.</p>}
  {slug==='docx-structured-to-pdf'&&<p className="everyday-privacy">Use a single-column document with paragraphs, built-in headings and unmerged tables. Helvetica and even-width table columns replace original styling. Photos, links, numbered lists, headers, mixed sections and other complex layouts are not supported.</p>}
  {slug==='srt-reading-load'&&<p className="everyday-privacy">Choose a review limit for your audience; the sample limit is not a standard. Spaces between words or lines count once. Basic bold, italic, underline and strike tags do not count; use UTF-8 text or common HTML entities. Reports omit dialogue but include cue times.</p>}
  {slug==='jpeg-exif-audit'&&<p className="everyday-privacy">Reports may include the camera model and capture time. Check them before sharing. This tool does not change or clean the JPEG.</p>}
  <p className="everyday-privacy">Files are read locally. No file content or filename is uploaded. A matching signature or checksum does not establish whether a file is safe.</p>
 </section>;
}
