'use client'
import {useRef,useState,type DragEvent} from 'react'
import {Upload,Loader2,ClipboardCheck,Download,X} from 'lucide-react'
import {StudioGlyph} from '@/components/studio-glyph'
import {inspectPdf,summarizePdfInspection,PDF_INSPECTOR_CHECK_COUNT,type InspectorSection} from '@/lib/pdf-inspector'
import type {PdfImageColorReport} from '@/lib/pdf-resource-audits'
import {SizePanel} from './pdf-size-panel'
import type {inspectPdfEncodedSizes} from '@/lib/pdf-resource-audits'
import './pdf-inspector.css'

const MAX_BYTES=50*1024*1024
const groups:InspectorSection['group'][]=['Structure','Print','Links','Forms','Text']
const formatBytes=(bytes:number)=>bytes<1048576?(bytes/1024).toFixed(1)+' KB':(bytes/1048576).toFixed(1)+' MB'

function ColorReport({report}:{report:PdfImageColorReport}){
 const shown=report.images.slice(0,20)
 return <div className="pdf-image-color-report">
  {report.uniqueImageResources>0
   ?<>
    <p>{report.uniqueImageResources} distinct {report.uniqueImageResources===1?'image resource':'image resources'} across {report.pageCount} {report.pageCount===1?'page':'pages'} checked.</p>
    <ul className="pdf-image-color-counts" aria-label="Color-space totals">
     {report.counts.map(item=><li key={item.space}><b>{item.resources}</b> {item.space}</li>)}
    </ul>
    <ul className="pdf-image-color-list" aria-label="Image color declarations">
     {shown.map(image=><li key={image.resource}>
      <b>Image {image.resource}</b>
      <ul>{image.declarations.map((item,i)=><li key={i}>
       <span>{item.space}{item.baseSpace?' · base '+item.baseSpace:''}{item.components!==null?' · '+item.components+' '+(item.components===1?'component':'components'):''}</span>
       <small>{item.pages.length===1?'Page ':'Pages '}{item.pages.slice(0,8).join(', ')}{item.pages.length>8?' +'+(item.pages.length-8)+' more':''}</small>
      </li>)}</ul>
     </li>)}
    </ul>
    {report.images.length>shown.length&&<p>Showing {shown.length} images. Download the report for all {report.images.length}.</p>}
   </>
   :<p>No declared image resources were found in the checked locations.</p>}
  <p className="check-note">{report.scope}</p>
 </div>
}

export function PdfInspector(){
 const input=useRef<HTMLInputElement>(null)
 const [sections,setSections]=useState<InspectorSection[]>()
 const [source,setSource]=useState<File>()
 const [name,setName]=useState('')
 const [size,setSize]=useState(0)
 const [busy,setBusy]=useState(false)
 const [drag,setDrag]=useState(false)
 const [copied,setCopied]=useState(false)
 const [step,setStep]=useState({done:0,total:PDF_INSPECTOR_CHECK_COUNT})
 const [error,setError]=useState('')
 async function open(file:File){
  setError('');setSections(undefined);setName(file.name);setSize(file.size);setCopied(false)
  if(file.size>MAX_BYTES){setError('This PDF exceeds the 50 MiB limit.');return}
  setSource(file);setBusy(true);setStep({done:0,total:PDF_INSPECTOR_CHECK_COUNT})
  try{
   setSections(await inspectPdf(file,(done,total)=>setStep({done,total})))
  }catch(failure){
   setError(failure instanceof Error&&failure.message?failure.message:'This PDF could not be inspected.')
  }finally{setBusy(false)}
 }
 function drop(event:DragEvent<HTMLButtonElement>){
  event.preventDefault();setDrag(false)
  const file=event.dataTransfer.files?.[0]
  if(file)void open(file)
 }
 const summary=sections?summarizePdfInspection(sections):''
 const found=sections??[]
 const grouped=groups.map(group=>({group,items:found.filter(section=>section.group===group)})).filter(entry=>entry.items.length>0)
 function download(){
  if(!sections)return
  const blob=new Blob([JSON.stringify({file:name,checks:sections},null,2)],{type:'application/json'})
  const url=URL.createObjectURL(blob),link=document.createElement('a')
  link.href=url;link.download='pdf-studio-pdf-inspector.json';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 async function copy(){
  if(!summary)return
  try{await navigator.clipboard.writeText(summary);setCopied(true);setTimeout(()=>setCopied(false),1600)}catch{setError('Copying was blocked by the browser. Select the report text and copy it.')}
 }
 return <div className="check-workspace">
  <input ref={input} type="file" accept=".pdf,application/pdf" aria-label="Choose your PDF" hidden onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file)void open(file)}}/>
  {!sections&&!busy
   ?<>
    <button type="button" className={'dropzone tool-drop np-drop'+(drag?' is-drag':'')} onClick={()=>input.current?.click()} onDragOver={event=>{event.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={drop}>
     <StudioGlyph id="pdf-inspector" size={76}/>
     <h2>Choose your PDF</h2>
     <p>Drag and drop here, or choose from your device.</p>
     <span className="primary"><Upload size={19} aria-hidden="true"/>Choose file</span>
     <small>PDF · Stays on your device</small>
    </button>
    {error&&<p className="native-error np-error" role="alert">{error}</p>}
   </>
   :busy
   ?<section className="np-card" aria-busy="true">
     <div className="check-file-row"><StudioGlyph id="pdf-inspector" size={40}/><div className="np-file-info"><b>{name}</b><span>{formatBytes(size)}</span></div></div>
     <p className="pdf-inspector-status" role="status"><Loader2 size={18} className="np-spin"/>Checking {step.done} of {step.total} properties on this device…</p>
    </section>
   :<section className="np-card check-result" aria-label="Result">
     <div className="check-file-row"><StudioGlyph id="pdf-inspector" size={40}/><div className="np-file-info"><b title={name}>{name}</b><span>{formatBytes(size)}</span>
      <button type="button" className="secondary np-clear" onClick={()=>{setSource(undefined);setSections(undefined);setName('');setSize(0);setError('')}}><X size={15}/>Choose another file</button></div></div>
     <div className="check-result-head"><h2>Result</h2></div>
     <p className="pdf-inspector-summary" role="status">{summary.split('\n')[0]}</p>
     <div className="check-result-actions">
      <button type="button" className="secondary" onClick={()=>void copy()}>{copied?<><ClipboardCheck size={16}/>Copied</>:<><ClipboardCheck size={16}/>Copy report</>}</button>
      <button type="button" className="secondary" onClick={download}><Download size={16}/>Download report</button>
     </div>
     {error&&<p className="native-error np-error" role="alert">{error}</p>}
     {source&&<SizePanel file={source} report={found.find(item=>item.key==='sizes')?.report as ReturnType<typeof inspectPdfEncodedSizes>|undefined}/>}
     {grouped.map(({group,items:inGroup})=>{
      const typed=group==='Text'
      return <section key={group} className="pdf-inspector-group" aria-label={group}>
       <h3>{group==='Text'?'Searchable text and reading order':group}</h3>
       {inGroup.map(section=>typed
        ?<div key={section.key} className="pdf-inspector-typed">
          <h4>{section.label}</h4>
          {section.error?<p role="alert">{section.error}</p>:<pre className="check-report">{JSON.stringify(section.report,null,2)}</pre>}
         </div>
        :<details key={section.key} className={section.key==='imageColorSpaces'?'pdf-image-color-section':undefined}>
          <summary>{section.label}</summary>
          {section.error?<p role="alert">{section.error}</p>:section.key==='imageColorSpaces'
           ?(section.report?<ColorReport report={section.report as PdfImageColorReport}/>:<p role="alert">This check did not return a report. Choose the PDF again.</p>)
           :<pre className="check-report">{JSON.stringify(section.report,null,2)}</pre>}
         </details>)}
      </section>
     })}
     <p className="check-note">Files are read locally. No page text, annotation or attachment content is shown or uploaded.</p>
    </section>}
 </div>
}
