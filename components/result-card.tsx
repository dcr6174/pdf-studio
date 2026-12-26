'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowLeft,Download,FolderOpen,Pencil,Copy,FileText} from 'lucide-react';
import {formatBytes} from '@/components/file-facts';
import {StudioGlyph} from './studio-glyph';
import {toolIcons} from '@/lib/tool-icons';
import './result-screen.css';
import {ExportStamp} from './export-stamp';
import {PrivacyResult} from './privacy-result';
import {BlankReviewResult} from './blank-review-result';
import {SupportLink} from '@/components/support-link';

type Output={keptOriginal?:boolean;blob:Blob;name:string;report?:string;inputSize?:number;warnings?:string[];blankCandidates?:number[];target?:{requestedKB:number;met:boolean}};
type Props={
 output:Output;open:boolean;fullPage?:boolean;toolId?:string;resultTitle?:string;onOpenChange?:(value:boolean)=>void;
 before?:{files:number;pages:number;size:number;unit:'page'|'image'};compress?:boolean;
 onReviewCandidates?:()=>void;onDownload:()=>void;onOriginal?:()=>void;onContinue?:()=>void;onNextTool?:(id:string)=>void;onStartOver?:()=>void;onSave?:()=>void;onSettings:()=>void;onProtect?:()=>void;error?:string;previewContent?:ReactNode;support?:boolean;
};
export function ResultCard({output,open,toolId,resultTitle,before,compress,onDownload,onOriginal,onContinue,onNextTool,onSave,onSettings,onProtect,error,previewContent,onReviewCandidates,support}:Props){
 const [preview,setPreview]=useState(false),[copied,setCopied]=useState(false),[copyError,setCopyError]=useState('');

 const downloadButton=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(!open)return;const frame=requestAnimationFrame(()=>{setPreview(false);setCopied(false);setCopyError('');downloadButton.current?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});});return()=>cancelAnimationFrame(frame);},[open,output]);
 if(!open)return null;
 if(toolId==='privacy')return <PrivacyResult output={output} onDownload={onDownload} onBack={onSettings}/>;
 if(toolId==='blank-check')return <BlankReviewResult output={output} totalPages={before?.pages} onReview={onReviewCandidates} onDownload={onDownload} onBack={onSettings} error={error}/>;
 const pdf=output.blob.type==='application/pdf',ext=output.name.split('.').pop()?.toUpperCase();
 const label=pdf?'PDF':ext&&ext.length<=5?ext:'file';
 const inputSize=output.inputSize??before?.size??0;
 const larger=!!compress&&inputSize>0&&output.blob.size>inputSize;
 const reduction=compress&&inputSize>0?Math.max(0,Math.min(100,(1-output.blob.size/inputSize)*100)):0;
 const saved=output.blob.size>0?Math.min(99.9,Math.round(reduction*10)/10):100,savingsLabel=reduction>0&&saved===0?'<0.1%':`${saved}%`;
 const originalPreferred=(larger||output.keptOriginal)&&!!onOriginal;
 const next=[['compress','Compress PDF'],['sign','Sign PDF'],['watermark','Add watermark'],['edit','Edit PDF']].filter(([id])=>id!==toolId).slice(0,3);
 const heading=output.keptOriginal?(output.target?'Already below target':'No smaller file found'):resultTitle??(compress?(reduction>0?'Your PDF has been compressed!':'Compression complete'):`Your ${label} is ready`);
 return <section className="merge-result-page export-result-page" aria-labelledby="export-result-heading">
  <ExportStamp/>
  <h1 id="export-result-heading">{heading}</h1>
  {/* A screen reader gets no signal when the workspace swaps to the result, because the heading
      appears without a live region and focus lands on a button. This says it once, in words. */}
  <p className="sr-only" role="status" aria-live="polite">{heading}{/[.!?]$/.test(heading) ? '' : '.'} {output.name}, {formatBytes(output.blob.size)}. Download is ready.</p>
  <div className="ps-output" role="status">{toolId&&<StudioGlyph id={toolId} size={42}/>}<p className="merge-result-file"><strong>{output.name}</strong><span>{label} · {formatBytes(output.blob.size)}</span></p></div>
  
  {output.target&&<p className="export-size-summary" role="status">{output.target.met?'Target met':'Target not met'} · Result {(output.blob.size/1000).toFixed(1)} KB / target {output.target.requestedKB} KB</p>}
  <button ref={downloadButton} className="primary merge-result-download" onClick={originalPreferred?onOriginal:onDownload}><Download size={26}/>{originalPreferred?'Download original PDF':toolId==='merge'?'Download merged PDF':compress?'Download compressed PDF':`Download ${label}`}</button>
  <div className="merge-result-secondary"><button className="secondary" onClick={onSettings}><ArrowLeft size={17}/>Back to {toolId==='merge'?'files':toolId==='workflow'?'workflow':'workspace'}</button>{onSave&&<button className="secondary tonal" onClick={onSave}><FolderOpen size={17}/>Save to My files</button>}{onOriginal&&<button className="secondary" onClick={originalPreferred?onDownload:onOriginal}><Download size={17}/>{originalPreferred?'Download processed PDF':'Download original PDF'}</button>}{onProtect&&<button className="secondary" onClick={onProtect}>Add password</button>}</div>
  {compress&&inputSize>0&&<div className="compression-result-summary" role="status">
   {reduction>0&&<div className="compression-savings-ring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle className="compression-ring-track" cx="60" cy="60" r="50"/><circle className="compression-ring-value" cx="60" cy="60" r="50" pathLength="100" strokeDasharray={`${reduction} 100`}/></svg><div><strong>{savingsLabel}</strong><span>SAVED</span></div></div>}
   <div className="compression-savings-copy"><p>{reduction>0?`Your PDF is ${savingsLabel} smaller!`:larger?'The original PDF is smaller.':'Your PDF is already compact.'}</p><strong>{formatBytes(inputSize)} <span aria-hidden="true">→</span> {formatBytes(output.blob.size)}</strong><small>{before&&before.size!==inputSize?`Savings compare with the PDF sent to compression after page changes. Uploaded files: ${formatBytes(before.size)}.`:'Savings compare with the uploaded PDF.'}</small>{reduction===0&&<small>{larger?'Download the original for the smallest file.':'No size reduction with these settings.'}</small>}</div>
  </div>}
  {output.warnings?.map(warning=><p className="export-warning" key={warning} role="status">{warning}</p>)}
  {error&&<p className="native-error" role="alert">{error}</p>}
  {compress&&reduction===0&&<details className="merge-result-preview"><summary>How to make it smaller</summary><div><p>This file may already be optimized. Return to settings to try stronger compression or lower image quality. Check text and image clarity before sharing.</p><button className="secondary" onClick={onSettings}>Adjust compression</button></div></details>}
  {pdf&&previewContent&&<details className="merge-result-preview" onToggle={event=>setPreview(event.currentTarget.open)}><summary>Preview {toolId==='merge'?'merged PDF':label}</summary>{preview&&previewContent}</details>}
  {output.report&&<details className="merge-result-preview" open={!pdf&&output.blob.type.startsWith('text/')}><summary>{pdf?'What changed':'Result details'}</summary><div><pre className="export-report">{output.report}</pre>{!pdf&&<button className="secondary" onClick={()=>{void navigator.clipboard.writeText(output.report!).then(()=>setCopied(true)).catch(()=>setCopyError('Copy unavailable. Select the report text or download the file.'));}}><Copy size={16}/>{copied?'Copied':'Copy report'}</button>}{copyError&&<p role="status">{copyError}</p>}</div></details>}
  {pdf&&(onContinue||onNextTool)&&<div className="merge-result-next"><h2>Continue with this PDF</h2><div>{onNextTool?next.map(([id,text])=>{const Icon=toolIcons[id]??FileText;return <button key={id} className="secondary" onClick={()=>onNextTool(id)}><span className={`merge-next-icon merge-next-icon-${id}`}><Icon size={19}/></span>{text}</button>;}):onContinue&&<button className="secondary" onClick={onContinue}><Pencil size={19}/>Continue editing</button>}</div></div>}
 {support&&<div className="merge-result-support"><SupportLink success/></div>}
 </section>;
}


