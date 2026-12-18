'use client';
import {useRef,useState} from 'react';
import {BadgeCheck,CircleAlert,FileQuestion,FileWarning,Loader2,Lock,ShieldAlert,Upload} from 'lucide-react';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {PdfImportOptions} from '@/components/pdf-import-options';
import {readLocalBytes} from '@/lib/local-file-read';
import {formatBytes} from '@/components/file-facts';
import {verifyPdfSignatures,type SignatureReport,type Verdict} from '@/lib/pdf-signature/verify';
import '@/app/verify-signature.css';

const INTEGRITY:Record<Verdict,{title:string;detail:string;tone:'good'|'warn'|'bad'|'plain'}> = {
 valid:{title:'This file matches its signature',detail:'The signed ranges run from the start of the file to its end, and the bytes in them still match the digest that was signed. The file has not changed since it was signed.',tone:'good'},
 appended:{title:'The signed part is unchanged, but the file grew afterwards',detail:'What was signed still matches. Extra bytes were added to the file after signing, so read the whole document before you rely on it.',tone:'warn'},
 changed:{title:'This file was changed after it was signed',detail:'The bytes no longer match the signature. Treat the file as unsigned and ask the sender for a fresh copy.',tone:'bad'},
 invalid:{title:'The signature does not verify',detail:'A signature is present but it does not match the signer certificate. Treat the file as unsigned.',tone:'bad'},
 unsigned:{title:'This file has no signature',detail:'Nothing in this PDF proves it has not been changed since it was made.',tone:'plain'},
 unreadable:{title:'This file could not be read',detail:'It is not a readable PDF, so no signature could be checked.',tone:'plain'},
};

function dateText(iso:string){
 if(!iso)return '';
 const d=new Date(iso);
 if(Number.isNaN(d.getTime()))return '';
 return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
}

function SignerDetails({signature}:{signature:SignatureReport}){
 const state=signature.certificateState==='valid'?'valid today':signature.certificateState==='expired'?'expired':signature.certificateState==='not-yet'?'not valid yet':'unknown';
 return <details className="verify-details">
  <summary>Signature details</summary>
  <dl>
   <div><dt>Name on the certificate</dt><dd>{signature.signerName||'Not stated'}</dd></div>
   {signature.issuerName&&<div><dt>Certificate issued by</dt><dd>{signature.issuerName}</dd></div>}
   {signature.signingTime&&<div><dt>Signed on</dt><dd>{dateText(signature.signingTime)}</dd></div>}
   {signature.notAfter&&<div><dt>Certificate valid</dt><dd>{dateText(signature.notBefore)} to {dateText(signature.notAfter)} ({state})</dd></div>}
   <div><dt>Format</dt><dd>{signature.subFilter==='adbe.pkcs7.detached'?'PKCS#7 detached':signature.subFilter||'Not stated'}{signature.digestAlgorithm?` · ${signature.digestAlgorithm.toUpperCase()}`:''}</dd></div>
   <div><dt>Bytes covered</dt><dd>{signature.coversWholeFile?'The whole file':`All but the ${formatBytes(signature.bytesAfterSignature)} added after signing`}{signature.uncoveredInside>0?`; ${formatBytes(signature.uncoveredInside)} inside the file are not covered`:''}</dd></div>
  </dl>
 </details>;
}

function TrustBlock({signature}:{signature:SignatureReport}){
 const selfSigned=signature.selfSigned;
 return <section className={`verify-trust${selfSigned?' is-warning':''}`} aria-label="Signer trust">
  <div className="verify-trust-head">
   <ShieldAlert size={24} aria-hidden="true"/>
   <div>
    <h3>Signer identity is not verified</h3>
    <p>This check proves the file matches its signature. It does not prove the certificate belongs to the person or company it names, because that needs a list of trusted certificate authorities that a web page cannot read.</p>
   </div>
  </div>
  {selfSigned&&<p className="verify-selfsigned"><strong>Self-signed certificate.</strong> It vouches for the file&rsquo;s integrity and for nothing else: anyone can make one with any name on it. Do not read this as a verified signer.</p>}
  {signature.problems.length>0&&<ul className="verify-problems">{signature.problems.map((p)=><li key={p}>{p}</li>)}</ul>}
 </section>;
}

export function VerifySignatureStudio(){
 const input=useRef<HTMLInputElement>(null);
 const [name,setName]=useState(''),[size,setSize]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [report,setReport]=useState<{verdict:Verdict;signatures:SignatureReport[];note:string}&{checkedAt:string}|null>(null);
 async function open(file:File|undefined){
  if(!file)return;
  setName(file.name);setSize(file.size);setError('');setReport(null);setBusy(true);
  try{
   const bytes=await readLocalBytes(file);
   const result=await verifyPdfSignatures(bytes);
   setReport({...result,checkedAt:new Date().toISOString()});
  }catch(reason){
   setError(reason instanceof Error?reason.message:'That file could not be checked.');
  }finally{setBusy(false);}
 }
 const tone=report?INTEGRITY[report.verdict]:null;
 const Icon=tone?.tone==='good'?BadgeCheck:tone?.tone==='warn'?ShieldAlert:tone?.tone==='bad'?CircleAlert:report?.verdict==='unsigned'?FileQuestion:FileWarning;
 return <div className="verify-shell">
  <SiteHeader/>
  <main className="verify-main">
   <header className="verify-intro">
    <h1>Check a signed PDF</h1>
    <p>See whether a PDF was changed after it was signed, and the name listed on its certificate. The file is read on your device and never uploaded.</p>
   </header>
   <input ref={input} type="file" accept=".pdf,application/pdf" hidden aria-label="Choose a PDF to check" onChange={(event)=>{void open(event.target.files?.[0]);event.target.value='';}}/>
   {!name&&<div className="verify-drop">
    <Lock size={30} aria-hidden="true"/>
    <p>Choose the PDF you received. Nothing leaves this browser.</p>
    <button type="button" className="verify-primary" onClick={()=>input.current?.click()}><Upload size={18} aria-hidden="true"/>Choose a PDF</button>
    <PdfImportOptions browse={()=>input.current?.click()} onPDF={(file)=>void open(file)} compact/>
   </div>}
   {name&&<div className="verify-file">
    <span>{name}</span><span>{size?formatBytes(size):''}</span>
    <button type="button" onClick={()=>input.current?.click()}>Choose another file</button>
   </div>}
   {busy&&<p className="verify-busy" role="status"><Loader2 className="spin" size={18} aria-hidden="true"/>Reading the signature…</p>}
   {error&&<p className="verify-error" role="alert">{error}</p>}
   {report&&tone&&<section className={`verify-result is-${tone.tone}`} role="status" aria-live="polite">
    <div className="verify-verdict">
     <Icon size={34} aria-hidden="true"/>
     <div>
      <h2>{tone.title}</h2>
      <p>{tone.detail}</p>
     </div>
    </div>
    {report.signatures.map((signature,index)=><TrustBlock key={`trust-${index}`} signature={signature}/>)}
    {report.signatures.length>0&&<section className="verify-secondary" aria-label="Signature details">{report.signatures.map((signature,index)=><SignerDetails key={`details-${index}`} signature={signature}/>)}</section>}
    <section className="verify-limit" aria-label="What this check does not prove">
     <h3>What this check does not prove</h3>
     <p>The signature is checked against the certificate inside the file. This page does not confirm that the certificate was issued to the person or company named in it, because that needs a list of trusted certificate authorities that a web page cannot read. If you need that assurance, open the file in a desktop PDF reader that shows the certificate chain.</p>
    </section>
   </section>}
   <section className="verify-how" aria-label="How it works">
    <h2>What gets checked</h2>
    <ol>
     <li>The signature covers the whole file, not just part of it.</li>
     <li>The file still hashes to the digest that was signed.</li>
     <li>The signature verifies against the signer certificate.</li>
     <li>You see the name listed on the certificate, when it was signed, and whether the certificate has expired.</li>
    </ol>
   </section>
  </main>
  <SiteFooter tool="Verify Signed PDF"/>
 </div>;
}
