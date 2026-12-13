'use client';
import {StudioGlyph} from './studio-glyph';
import {useEffect,useId,useState} from 'react';
import {calibrateRuler,flexAlign,flexDirections,flexJustify,flexLayout,flexWraps,postFold,rulerDistance,rulerScale,type PracticalB44Slug} from '@/lib/practical-b44';
import {practicalB44Samples} from '@/lib/practical-b44-samples';
import './practical-b26.css';
import './practical-b44.css';

const blank={source:'',second:'',third:'',fourth:'',fifth:''};
type Key=keyof typeof blank;
type Result={summary:string;exportBody:string;ext:'css'|'txt';flex?:ReturnType<typeof flexLayout>;fold?:ReturnType<typeof postFold>};
const rulerWidth=(raw:string)=>/^[0-9]{1,4}$/.test(raw)&&Number(raw)>0&&Number(raw)<=4000?Number(raw):0;

export function PracticalB44Workspace({slug,title,description}:{slug:PracticalB44Slug;title:string;description:string}){
 const [ready,setReady]=useState(false),[fields,setFields]=useState(blank),[error,setError]=useState(''),[result,setResult]=useState<Result|null>(null);
 const id=useId(),flex=slug==='css-flex-layout-builder',ruler=slug==='calibrated-screen-ruler';
 const action=flex?'Build flex layout':ruler?'Measure calibrated span':'Preview both folds';
 useEffect(()=>{const frame=requestAnimationFrame(()=>setReady(true));return()=>cancelAnimationFrame(frame);},[]);
 useEffect(()=>{
  if(!ruler)return;
  const viewport=window.visualViewport,readScale=()=>[window.devicePixelRatio,viewport?.scale??1] as const;
  let previous=readScale(),resolution=window.matchMedia('(resolution: '+previous[0]+'dppx)');
  function check(){
   const next=readScale();
   if(Math.abs(next[0]-previous[0])<.001&&Math.abs(next[1]-previous[1])<.001)return;
   if(next[0]!==previous[0]){
    resolution.removeEventListener('change',check);
    resolution=window.matchMedia('(resolution: '+next[0]+'dppx)');
    resolution.addEventListener('change',check);
   }
   previous=next;
   setResult(null);setFields(old=>({...old,source:''}));setError('Display scale changed. Recalibrate the reference bar before measuring again.');
  }
  window.addEventListener('resize',check);viewport?.addEventListener('resize',check);resolution.addEventListener('change',check);
  return ()=>{window.removeEventListener('resize',check);viewport?.removeEventListener('resize',check);resolution.removeEventListener('change',check);};
 },[ruler]);
 function clear(){setResult(null);setError('');}
 function edit(key:Key,value:string){clear();setFields(old=>({...old,[key]:value}));}
 function run(){
  clear();
  const {source,second,third,fourth,fifth}=fields;
  try{
   if(flex){
    const output=flexLayout(source,second,third,fourth,fifth);
    setResult({summary:'Flex '+output.style.flexDirection+' · '+output.style.flexWrap+' · '+output.style.gap+' gap',exportBody:output.css,ext:'css',flex:output});
   }else if(ruler){
    const data=calibrateRuler(source,second,third);
    const summary=rulerDistance(data.distance)+' mm estimated';
    setResult({summary,exportBody:summary+'\nReference: '+data.reference+' CSS px = '+data.known+' mm\nScale: '+rulerScale(data.scale)+' mm per CSS px\nMeasured: '+data.target+' CSS px\nRecalibrate after zoom or display changes.\n',ext:'txt'});
   }else{
    const output=postFold(source,second,third,fourth);
    const summary='Compact: '+output.compact.count+' of '+output.total+' · Roomy: '+output.roomy.count+' of '+output.total;
    const block=(label:string,view:typeof output.compact)=>label+' ('+view.remaining+' hidden)\n'+view.text+'\n';
    setResult({summary,exportBody:summary+'\n\n'+block('Compact',output.compact)+'\n'+block('Roomy',output.roomy),ext:'txt',fold:output});
   }
  }catch(err){setError(err instanceof Error?err.message:'Check your entries and try again.');}
 }
 function save(data:Result){
  const type=data.ext==='css'?'text/css':'text/plain';
  const url=URL.createObjectURL(new Blob([data.exportBody],{type:type+';charset=utf-8'})),a=document.createElement('a');
  a.href=url;a.download='pdf-studio-'+slug+'.'+data.ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 const small=(key:Key,label:string,mode:'decimal'|'numeric'='numeric')=><div><label htmlFor={id+key}>{label}</label><input id={id+key} inputMode={mode} maxLength={9} value={fields[key]} onChange={e=>edit(key,e.target.value)}/></div>;
 const select=(key:Key,label:string,values:readonly string[])=><div><label htmlFor={id+key}>{label}</label><select id={id+key} value={fields[key]} onChange={e=>edit(key,e.target.value)}><option value="">Choose…</option>{values.map(v=><option key={v} value={v}>{v}</option>)}</select></div>;
 const bar=(name:string,raw:string)=><div className="p44-ruler-scroll" aria-label={name+' ruler'} tabIndex={0}><div className="p44-ruler-bar" style={{width:rulerWidth(raw)}} aria-hidden="true"/></div>;
 return <section className="p26 p44" data-layout={flex?'flex':ruler?'ruler':'post'} aria-labelledby={id+'title'}>
  <header><p>ON YOUR DEVICE</p><h1 id={id+'title'}><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
  <fieldset aria-label={title} disabled={!ready}>
   <form className="p26-stack" onSubmit={e=>{e.preventDefault();run();}}>
    <div className="p26-actions p44-samples" role="group" aria-label="Try a sample">{practicalB44Samples[slug].map(({name,...values})=><button type="button" key={name} onClick={()=>{clear();setFields({...blank,...values});}}>{name}</button>)}</div>
    {flex?<><p>Arrange three example items and export the container CSS. Check keyboard order separately.</p><div className="p26-fields">
     {select('source','Flex direction',flexDirections)}{select('second','Wrapping',flexWraps)}{select('third','Main-axis alignment',flexJustify)}{select('fourth','Cross-axis alignment',flexAlign)}{small('fifth','Gap (CSS px)')}
    </div></>:ruler?<><p>Place a known ruler against this screen. Change the reference bar until it matches a known physical span, then enter that length. Recalibrate when you change zoom or displays, even if the browser does not detect the change.</p>
     <div className="p26-fields">{small('source','Reference span (CSS px)')}{small('second','Known length (mm)','decimal')}{small('third','Measured span (CSS px)')}</div>
     <div>Reference bar (10 CSS px per tick){bar('Reference',fields.source)}</div>
     <div>Target bar (10 CSS px per tick){bar('Target',fields.third)}</div>
     <p>Measure only within the displayed bar; choose a shorter span if it extends beyond the visible pane. These are horizontal estimates, not a hardware calibration guarantee.</p>
    </>:<><p>Compare the start of a draft at two budgets. Explicit newlines count; visual line wrapping and platform rules are not simulated.</p>
     <div><label htmlFor={id+'source'}>Post draft</label><textarea id={id+'source'} maxLength={6000} rows={6} value={fields.source} onChange={e=>edit('source',e.target.value)}/></div>
     <div className="p26-fields">{small('second','Compact character budget')}{small('third','Roomy character budget')}{small('fourth','Explicit line limit')}</div>
    </>}
    <div className="p26-actions p44-primary-row"><button type="submit">{action}</button><button type="button" onClick={()=>{clear();setFields(blank);}}>Reset</button></div>
   </form>
   {error&&<p role="alert">{error}</p>}
   {result&&<section aria-label="Result" className="p44-result"><p role="status">{result.summary}</p>
    {result.flex&&<div className="p44-flex-scroll"><div className="p44-flex-example" aria-label="Flex preview" style={result.flex.style}><div>First</div><div>Middle</div><div>Last</div></div></div>}
    {result.fold?<div className="p44-folds">{(['compact','roomy'] as const).map(k=><section key={k}><h2>{k==='compact'?'Compact hook':'Roomy hook'}</h2><p className="p44-draft">{result.fold![k].text}</p><p>{result.fold![k].remaining} hidden</p></section>)}</div>:<pre>{result.exportBody}</pre>}
    <button type="button" onClick={()=>save(result)}>{result.ext==='css'?'Download CSS':'Download text report'}</button></section>}
  </fieldset>
 </section>;
}
