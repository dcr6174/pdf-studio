'use client'
import {useState} from 'react'
import {inspectPdf,summarizePdfInspection,type InspectorSection} from '@/lib/pdf-inspector'
import './pdf-inspector.css'

const MAX_BYTES=50*1024*1024
const groups:InspectorSection['group'][]=['Structure','Print','Links','Forms','Text']

export function PdfInspector(){
 const [sections,setSections]=useState<InspectorSection[]>()
 const [name,setName]=useState('')
 const [busy,setBusy]=useState(false)
 const [step,setStep]=useState({done:0,total:21})
 const [error,setError]=useState('')
 async function open(file:File){
  setError('');setSections(undefined);setName(file.name)
  if(file.size>MAX_BYTES){setError('This PDF exceeds the 50 MiB limit.');return}
  setBusy(true);setStep({done:0,total:21})
  try{
   setSections(await inspectPdf(file,(done,total)=>setStep({done,total})))
  }catch(failure){
   setError(failure instanceof Error&&failure.message?failure.message:'This PDF could not be inspected.')
  }finally{setBusy(false)}
 }
 const summary=sections?summarizePdfInspection(sections):''
 return <div className="pdf-inspector">
  <label htmlFor="inspector-pdf">Choose a PDF (up to 50 MiB)</label>
  <input id="inspector-pdf" type="file" accept=".pdf,application/pdf" onChange={event=>{
   const file=event.currentTarget.files?.[0]
   event.currentTarget.value=''
   if(file)void open(file)
  }}/>
  {error&&<p role="alert">{error}</p>}
  {busy&&<p role="status">Checking {step.done} of {step.total} properties on this device…</p>}
  {sections&&<>
   <p className="pdf-inspector-file">{name}</p>
   <p role="status">{summary.split('\n')[0]}</p>
   <div className="pdf-inspector-actions">
    <button type="button" onClick={()=>{
     const blob=new Blob([JSON.stringify({file:name,checks:sections},null,2)],{type:'application/json'})
     const url=URL.createObjectURL(blob),link=document.createElement('a')
     link.href=url;link.download='pdf-studio-pdf-inspector.json';link.click()
     setTimeout(()=>URL.revokeObjectURL(url),1000)
    }}>Download report</button>
   </div>
   {groups.map(group=>{
    const inGroup=sections.filter(section=>section.group===group)
    if(!inGroup.length)return null
    const typed=group==='Text'
    return <section key={group} className="pdf-inspector-group" aria-label={group}>
     <h2>{group==='Text'?'Searchable text and reading order':group}</h2>
     {inGroup.map(section=>typed
      ?<div key={section.key} className="pdf-inspector-typed">
        <h3>{section.label}</h3>
        {section.error?<p role="alert">{section.error}</p>:<pre>{JSON.stringify(section.report,null,2)}</pre>}
       </div>
      :<details key={section.key}>
        <summary>{section.label}</summary>
        {section.error?<p role="alert">{section.error}</p>:<pre>{JSON.stringify(section.report,null,2)}</pre>}
       </details>)}
    </section>
   })}
  </>}
  <p className="pdf-inspector-note">Files are read locally. No page text, annotation or attachment content is shown or uploaded.</p>
 </div>
}
