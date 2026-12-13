'use client';

import {useRef,useState,type CSSProperties} from 'react';
import {Check,ImagePlus,X} from 'lucide-react';
import Image from './browser-image';
import {inks,readLogo} from './document-brand';
import './document-design.css';

export type Design={ink:string;logo?:string};
export const initialDesign:Design={ink:inks.Iris};

export function DocumentDesign({design,change,disabled}:{design:Design;change:(v:Design)=>void;disabled:boolean}){
 const picker=useRef<HTMLInputElement>(null);
 const [error,setError]=useState('');
 const [reading,setReading]=useState(false);
 return <div className="paper-design">
  <input hidden ref={picker} type="file" aria-label="Business logo" accept="image/png,image/jpeg" onChange={async event=>{
   const file=event.target.files?.[0];
   event.target.value='';
   if(!file)return;
   setReading(true);setError('');
   try{change({...design,logo:await readLogo(file)});}
   catch{setError('Choose a readable PNG or JPEG logo up to 3 MB.');}
   finally{setReading(false);}
  }}/>
  <button type="button" disabled={disabled||reading} className="biz-button" onClick={()=>picker.current?.click()}>
   {design.logo?<Image alt="" src={design.logo} width={24} height={24}/>:<ImagePlus size={17}/>}
   {reading?'Reading…':design.logo?'Change logo':'Add logo'}
  </button>
  {design.logo&&<button className="biz-button" disabled={disabled||reading} type="button" aria-label="Remove logo" onClick={()=>{change({ink:design.ink});setError('');}}><X size={16}/></button>}
  <div role="group" aria-label="Document accent colour">
   {Object.entries(inks).map(([name,ink])=><button type="button" key={name} aria-label={name} title={name} aria-pressed={ink===design.ink}
    style={{'--swatch':ink} as CSSProperties} disabled={disabled||reading} onClick={()=>change({...design,ink})}>
    {ink===design.ink&&<Check size={16}/>}
   </button>)}
  </div>
  {error&&<p role="alert" className="biz-error">{error}</p>}
 </div>;
}

export function DocumentPaper({design,text,total,label}:{design:Design;text:string;total?:string|null;label:string}){
 const [title,...body]=text.split('\n');
 return <div className="studio-document" style={{'--ink':design.ink} as CSSProperties}>
  <header>{design.logo&&<Image alt="Business logo" src={design.logo} width={86} height={44}/>}<h3>{title}</h3></header>
  {total&&<div className="document-summary"><span>{label}</span><strong>{total}</strong></div>}
  <pre>{body.join('\n')}</pre>
 </div>;
}
