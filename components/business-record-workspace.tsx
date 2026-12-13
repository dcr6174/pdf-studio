'use client';

import {useId,type ReactNode} from 'react';
import './business-record-workspace.css';

type Props={
 children:ReactNode; ready:boolean; busy:boolean; error:string; validHint:string;
 preview:{text:string;total:string}|null; totalLabel:string; note:string;
 onSample:()=>void; onClear:()=>void; onDownload:()=>void;
};

export function BusinessRecordWorkspace({children,ready,busy,error,validHint,preview,totalLabel,note,onSample,onClear,onDownload}:Props){
 const id=useId(),reviewId=id+'-review',statusId=id+'-status',formId=id+'-form';
 const newline=preview?.text.indexOf('\n')??-1;
 return <div className="biz-record biz-layout">
  <form id={formId} className="biz-form" noValidate onSubmit={event=>{event.preventDefault();if(ready&&!busy&&preview)onDownload();}}>
   <div className="biz-record-toolbar">
    <p>Fill in your details or start with an example.</p>
    <div>
     <button className="biz-button" type="button" disabled={!ready||busy} onClick={onSample}>Try sample</button>
     <button className="biz-button" type="button" disabled={!ready||busy} onClick={onClear}>Clear</button>
     <a href={'#'+reviewId}>Jump to preview ↓</a>
    </div>
   </div>
   {children}
  </form>
  <section className="biz-record-review" aria-labelledby={reviewId} aria-busy={busy}>
   <div className="biz-record-review-header">
    <h2 id={reviewId} tabIndex={-1}>3. Review and download</h2>
    <p>Check the details before saving your PDF.</p>
   </div>
   {preview?
    <div className="biz-record-paper">
     <div className="biz-record-paper-head">
      <h3>{newline<0?preview.text:preview.text.slice(0,newline)}</h3>
      <div className="biz-record-total"><span>{totalLabel}</span><strong>{preview.total}</strong></div>
     </div>
     {newline>=0&&<pre>{preview.text.slice(newline+1)}</pre>}
    </div>:
    <div className="biz-record-empty"><strong>Your preview will appear here</strong><p>Enter the required details or choose Try sample.</p></div>
   }
   <p id={statusId} className="biz-record-status">{preview?'PDF ready to download.':validHint}</p>
   <button className="biz-button biz-primary biz-record-download" type="submit" form={formId} aria-describedby={statusId} disabled={!ready||busy||!preview}>
    {busy?'Creating PDF…':'Download PDF'}
   </button>
   {error&&<p role="alert" className="biz-error">{error}</p>}
   <p className="biz-footnote biz-record-privacy"><strong>Files stay on this device.</strong> {note}</p>
  </section>
 </div>;
}
