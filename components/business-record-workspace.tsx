'use client';

import {useId,type ReactNode} from 'react';
import {DocumentDesign,DocumentPaper,type Design} from './document-design';
import {Download,FlaskConical,RotateCcw,Undo2} from 'lucide-react';
import './business-record-workspace.css';

type Props={
 design:Design;setDesign:(d:Design)=>void;onUndo?:()=>void;children:ReactNode; ready:boolean; busy:boolean; error:string; validHint:string;
 preview:{text:string;total:string}|null; totalLabel:string; note:string;
 onSample:()=>void; onClear:()=>void; onDownload:()=>void;
};

export function BusinessRecordWorkspace({design,setDesign,onUndo,children,ready,busy,error,validHint,preview,totalLabel,note,onSample,onClear,onDownload}:Props){
 const id=useId(),reviewId=id+'-review',statusId=id+'-status',formId=id+'-form';

 return <div className="biz-record biz-layout">
  <form id={formId} className="biz-form" tabIndex={-1} noValidate onSubmit={event=>{event.preventDefault();if(ready&&!busy&&preview)onDownload();}}>
   <div className="biz-record-toolbar">
    <div>
     <button className="biz-button" type="button" disabled={!ready||busy} onClick={onSample}><FlaskConical size={16}/>Try sample</button>
     <button className="biz-button" type="button" disabled={!ready||busy} onClick={onClear}><RotateCcw size={16}/>Clear</button>
     {onUndo&&<button type="button" className="biz-button" disabled={busy} onClick={onUndo}><Undo2 size={16}/>Undo</button>}
     <a href={'#'+reviewId}>Jump to preview ↓</a>
    </div>
   </div>
   <DocumentDesign design={design} change={setDesign} disabled={!ready||busy}/>
   {children}
  </form>
  <section className="biz-record-review" aria-labelledby={reviewId} aria-busy={busy}>
   <div className="biz-record-review-header">
    <h2 id={reviewId} tabIndex={-1}>Live preview</h2>
    <p>Check the details before saving your PDF.</p>
   </div>
   {preview?
    <div className="biz-record-paper">
     <DocumentPaper design={design} text={preview.text} label={totalLabel} total={preview.total}/>
    </div>:
    <div className="biz-record-empty"><strong>Your preview will appear here</strong><p>Enter the required details or choose Try sample.</p></div>
   }
   <p id={statusId} className="biz-record-status">{preview?'PDF ready to download.':validHint}</p>
   <div className="record-actions"><a className="biz-button" href={'#'+formId}>Back to edit</a>
   <button className="biz-button biz-primary biz-record-download" type="submit" form={formId} aria-describedby={statusId} disabled={!ready||busy||!preview}>
    <Download size={17}/>{busy?'Creating PDF…':'Download PDF'}
   </button></div>
   {error&&<p role="alert" className="biz-error">{error}</p>}
   <p className="biz-footnote biz-record-privacy"><strong>Files stay on this device.</strong> {note}</p>
  </section>
 </div>;
}
