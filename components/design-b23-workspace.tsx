'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import {useRef,useState} from 'react';
import {bentoSample,buildBento,buildCode,buildScale,codeSample,paintCode,scaleSample,type Bento,type DesignB23Slug,type Tile,type Scale} from '@/lib/design-b23';
import './design-b23.css';

const problem=(e:unknown)=>e instanceof Error?e.message:'Could not create the result.';
function save(data:Blob,filename:string){
 const url=URL.createObjectURL(data),link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function NumberField({name,value,set,min,max,step=1}:{name:string;value:number;set:(value:number)=>void;min:number;max:number;step?:number}){
 return <label>{name}<input type="number" value={value} min={min} max={max} step={step} onChange={e=>set(Number(e.target.value))}/></label>;
}
function BentoPanel(){
 const [b,setB]=useState<Bento>(bentoSample),[mode,setMode]=useState<'columns'|'tablet'|'mobile'>('columns'),[selected,select]=useState(0);
 let result:ReturnType<typeof buildBento>|null=null,issue='';
 try{result=buildBento(b);}catch(e){issue=problem(e);}
 const t=b.tiles[selected]??b.tiles[0],n=selected<b.tiles.length?selected:0;
 function update(patch:Partial<Tile>){setB(prev=>({...prev,tiles:prev.tiles.map((item,i)=>i===n?{...item,...patch}:item)}));}
 function add(){
  if(!result||b.tiles.length>=12)return;
  for(let row=1;row<=12;row++)for(let col=1;col<=b.columns;col++){
   if(b.tiles.some(tile=>col>=tile.col&&col<tile.col+tile.wide&&row>=tile.row&&row<tile.row+tile.tall))continue;
   setB({...b,tiles:[...b.tiles,{label:'Card '+(b.tiles.length+1),col,row,wide:1,tall:1,tablet:1,mobile:1}]});select(b.tiles.length);return;
  }
 }
 return <div className="b23-body">
  <div className="b23-fields">
   <NumberField name="Desktop columns" value={b.columns} min={1} max={8} set={v=>setB({...b,columns:v})}/>
   <NumberField name="Tablet columns" value={b.tablet} min={1} max={8} set={v=>setB({...b,tablet:v})}/>
   <NumberField name="Mobile columns" value={b.mobile} min={1} max={8} set={v=>setB({...b,mobile:v})}/>
   <NumberField name="Gap (px)" value={b.gap} min={0} max={48} set={v=>setB({...b,gap:v})}/>
  </div>
  <div className="b23-buttons"><button type="button" onClick={add} disabled={!result||b.tiles.length>=12||b.tiles.reduce((sum,tile)=>sum+tile.tall*tile.wide,0)>=b.columns*12}>Add card</button><button type="button" onClick={()=>{setB(bentoSample);select(0);setMode('columns');}}>Try sample</button></div>
  <div className="b23-fields">
   <label>Card to edit<select aria-label="Card to edit" value={n} onChange={e=>select(Number(e.target.value))}>{b.tiles.map((card,i)=><option value={i} key={i}>{i+1}. {card.label}</option>)}</select></label>
   <label>Card label<input value={t.label} maxLength={80} onChange={e=>update({label:e.target.value})}/></label>
   <NumberField name="Desktop column start" value={t.col} min={1} max={8} set={v=>update({col:v})}/>
   <NumberField name="Desktop row start" value={t.row} min={1} max={12} set={v=>update({row:v})}/>
   <NumberField name="Desktop column span" value={t.wide} min={1} max={8} set={v=>update({wide:v})}/>
   <NumberField name="Desktop row span" value={t.tall} min={1} max={12} set={v=>update({tall:v})}/>
   <NumberField name="Tablet column span" value={t.tablet} min={1} max={8} set={v=>update({tablet:v})}/>
   <NumberField name="Mobile column span" value={t.mobile} min={1} max={8} set={v=>update({mobile:v})}/>
  </div>
  <button type="button" disabled={b.tiles.length<=1} onClick={()=>{setB({...b,tiles:b.tiles.filter((_,i)=>i!==n)});select(Math.max(0,n-1));}}>Remove selected card</button>
  {issue&&<p role="alert">{issue}</p>}
  <div className="b23-preview">
   <p>Desktop uses your coordinates. At 800px and 480px, the exported page reflows cards in list order using the matching spans.</p>
   <div className="b23-buttons" aria-label="Preview width">{(['columns','tablet','mobile'] as const).map(k=><button type="button" key={k} aria-pressed={mode===k} onClick={()=>setMode(k)}>{k==='columns'?'Desktop':k==='tablet'?'Tablet':'Mobile'}</button>)}</div>
   {result&&<div className="b23-cards" role="group" aria-label="Grid preview" style={{gridTemplateColumns:'repeat('+result[mode]+', minmax(0, 1fr))',gap:result.gap}}>{result.tiles.map((tile,i)=><button type="button" key={i} aria-pressed={i===n} onClick={()=>select(i)} style={{gridColumn:mode==='columns'?tile.col+' / span '+tile.wide:'auto / span '+tile[mode],gridRow:mode==='columns'?tile.row+' / span '+tile.tall:'auto'}}>{tile.label}</button>)}</div>}
  </div>
  <div className="b23-buttons"><button type="button" disabled={!result} onClick={()=>result&&save(new Blob([result.html],{type:'text/html'}),'pdf-studio-bento.html')}>Download HTML</button><button type="button" disabled={!result} onClick={()=>result&&save(new Blob([result.css+'\n'],{type:'text/css'}),'pdf-studio-bento.css')}>Download CSS</button></div>
  {result&&<details><summary>Generated CSS</summary><pre>{result.css}</pre></details>}
 </div>;
}

function ScalePanel(){
 const [s,setS]=useState<Scale>(scaleSample),[phrase,setPhrase]=useState('Design that reads well.');
 let result:ReturnType<typeof buildScale>|null=null,issue='';
 try{result=buildScale(s);}catch(e){issue=problem(e);}
 const largest=result?.steps.at(-1)?.px??1,visualScale=Math.min(1,54/largest);
 return <div className="b23-body">
  <div className="b23-fields">
   <NumberField name="Base font size (px)" value={s.base} min={8} max={64} step={0.1} set={v=>setS({...s,base:v})}/>
   <NumberField name="Scale ratio" value={s.ratio} min={1.05} max={2} step={0.01} set={v=>setS({...s,ratio:v})}/>
   <NumberField name="Smaller steps" value={s.lower} min={0} max={4} set={v=>setS({...s,lower:v})}/>
   <NumberField name="Larger steps" value={s.upper} min={0} max={6} set={v=>setS({...s,upper:v})}/>
   <label>Export unit<select aria-label="Export unit" value={s.unit} onChange={e=>setS({...s,unit:e.target.value==='rem'?'rem':'px'})}><option value="px">px</option><option value="rem">rem</option></select></label>
   {s.unit==='rem'&&<NumberField name="Root font size (px)" value={s.root} min={8} max={32} step={0.1} set={v=>setS({...s,root:v})}/>}
   <label>Preview text<input value={phrase} maxLength={70} onChange={e=>setPhrase(e.target.value)}/></label>
  </div>
  {issue&&<p role="alert">{issue}</p>}
  {result&&<section className="b23-preview"><h2>Type scale preview</h2>{visualScale<1&&<p>Preview shrunk proportionally to fit. Exported values are unchanged.</p>}<ul className="b23-steps">{result.steps.map(step=><li key={step.name}><code>{step.name} · {step.value}</code><span style={{fontSize:Math.max(1,step.px*visualScale)}}>{phrase||'Aa'}</span></li>)}</ul></section>}
  <div className="b23-buttons"><button type="button" onClick={()=>{setS(scaleSample);setPhrase('Design that reads well.');}}>Try sample</button><button type="button" disabled={!result} onClick={()=>result&&save(new Blob([result.css+'\n'],{type:'text/css'}),'pdf-studio-type-scale.css')}>Download CSS</button></div>
  {result&&<details><summary>Generated CSS variables</summary><pre>{result.css}</pre></details>}
 </div>;
}

function CodePanel(){
 const [config,setConfig]=useState(codeSample),[message,setMessage]=useState(''),[error,setError]=useState(''),[ready,setReady]=useState(false);
 const canvas=useRef<HTMLCanvasElement>(null),revision=useRef(0);
 function edit(next:typeof codeSample){revision.current++;setConfig(next);setReady(false);setMessage('');setError('');}
 function render(){const surface=canvas.current;if(!surface)return;try{
  const dimensions=paintCode(surface,buildCode(config));setReady(true);setError('');setMessage(dimensions.width+' × '+dimensions.height+' px');
 }catch(e){setReady(false);setMessage('');setError(problem(e));}}
 function download(){
  const latest=revision.current;canvas.current?.toBlob(blob=>{if(latest!==revision.current)return;if(blob)save(blob,'pdf-studio-code.png');else setError('PNG export failed. Please render again.');},'image/png');
 }
 return <div className="b23-body">
  <label>Code or plain text<textarea aria-label="Code or plain text" rows={8} maxLength={6500} value={config.source} onChange={e=>edit({...config,source:e.target.value})} spellCheck={false}/></label>
  <div className="b23-fields">
   <label>Language<select aria-label="Language" value={config.language} onChange={e=>edit({...config,language:e.target.value as typeof config.language})}><option value="js">JavaScript</option><option value="json">JSON</option><option value="plain">Plain text</option></select></label>
   <label>Theme<select aria-label="Theme" value={config.theme} onChange={e=>edit({...config,theme:e.target.value as typeof config.theme})}><option value="dark">Midnight</option><option value="light">Daylight</option></select></label>
   <label className="b23-toggle"><input type="checkbox" aria-label="Show line numbers" checked={config.numbered} onChange={e=>edit({...config,numbered:e.target.checked})}/> Show line numbers</label>
  </div>
  <p>Code is drawn as text, never run. Highlighting covers common keywords, numbers, strings and single-line JavaScript comments. Advanced syntax is shown as text.</p>
  <div className="b23-buttons"><button type="button" onClick={render}>Render preview</button><button type="button" onClick={()=>edit(codeSample)}>Try sample</button><button type="button" disabled={!ready} onClick={download}>Download PNG</button></div>
  {error&&<p role="alert">{error}</p>}
  <p aria-live="polite">{message}</p>
  <canvas hidden={!ready} ref={canvas} role="img" aria-label="Rendered code image"/>
 </div>;
}

export function DesignB23Workspace({slug,title,description}:{slug:DesignB23Slug;title:string;description:string}){
 return <section className="b23-shell"><header><p className="everyday-kicker">On-device design tools</p><h1><StudioGlyph id={slug} size={36}/>{title}</h1><p>{description}</p></header>{slug==='css-bento-grid'?<BentoPanel/>:slug==='css-type-scale'?<ScalePanel/>:<CodePanel/>}</section>;
}
