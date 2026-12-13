'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {Cake,CalendarDays,Clipboard,RotateCcw,ShieldCheck} from 'lucide-react';
import {calculateAge,localAgeToday,readAgeDate,type LeapBirthday} from '@/lib/age-calendar';
import './age-calculator.css';

const empty = {day:'',month:'',year:''};
type Parts = typeof empty;
const keys = ['day','month','year'] as const;
const examples = [
 {label:'Birthday planning', birth:'1990-08-17', check:'2026-07-01',rule:'feb-28'},
 {label:'Leap-day birthday',birth:'2004-02-29',check:'2025-02-28',rule:'mar-1'},
] as const;
const parts = (iso:string):Parts => ({year:iso.slice(0,4),month:iso.slice(5,7),day:iso.slice(8,10)});
const complete=(v:Parts)=>v.year.length===4 && !!v.month && !!v.day;
const asIso=(v:Parts)=>v.year+'-'+v.month.padStart(2,'0')+'-'+v.day.padStart(2,'0');
const qty=(n:number,u:string)=>n.toLocaleString()+' '+u+(n===1?'':'s');
const dateLabel=(iso:string)=>new Intl.DateTimeFormat(undefined,{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(iso+'T00:00:00Z'));

export function AgeCalculator({title,description,children}:{title:string;description:string;children?:ReactNode}){
 const id=useId();
 const [birth,setBirth]=useState<Parts>(empty);
 const [check,setCheck]=useState<Parts>(empty);
 const [today,setToday]=useState('');
 const [notice,setNotice]=useState('');
 const copyRevision=useRef(0);
 function clearNotice(){copyRevision.current++;setNotice('');}
 const [rule,setRule]=useState<LeapBirthday>('feb-28');
 useEffect(()=>{
  const frame=requestAnimationFrame(()=>{const date=localAgeToday();setToday(date);setCheck(old=>old===empty?parts(date):old);});
  return ()=>cancelAnimationFrame(frame);
 },[]);
 const isLeap=complete(birth)&&readAgeDate(asIso(birth))!==null&&Number(birth.month)===2&&Number(birth.day)===29;
 let result:ReturnType<typeof calculateAge>|null=null,problem='';
 if(complete(birth)&&complete(check)){
  try{result=calculateAge(asIso(birth),asIso(check),isLeap?rule:'feb-28');}catch(e){problem=e instanceof Error?e.message:'Check the dates and try again.';}
 }
 async function copyAge(){
  if(!result)return;
  const line=[qty(result.years,'year'),qty(result.months,'month'),qty(result.days,'day')].join(', ')+'. '+qty(result.totalDays,'day')+' since birth.';
  const revision=++copyRevision.current;
  try{await navigator.clipboard.writeText(line);if(revision===copyRevision.current)setNotice('Age copied.');}
  catch{if(revision===copyRevision.current)setNotice('Could not copy automatically. You can select the result above.');}
 }
 function dateFields(label:string, value:Parts, update:(v:Parts)=>void, action?:ReactNode){
  return <fieldset className="age-date">
   <legend>{label}</legend>{action}
   <div className="age-date-parts">{keys.map(k=>{
    const inputId=id+label.replace(/\W/g,'')+k;
    return <div key={k}><label htmlFor={inputId}>{k[0].toUpperCase()+k.slice(1)}</label>
     <input id={inputId} type="text" inputMode="numeric" autoComplete="off" maxLength={k==='year'?4:2} placeholder={k==='day'?'DD':k==='month'?'MM':'YYYY'} value={value[k]} onChange={e=>{clearNotice();update({...value,[k]:e.target.value.replace(/[^0-9]/g,'').slice(0,k==='year'?4:2)});}}/>
    </div>;
   })}</div>
  </fieldset>;
 }
 return <section className="age-calculator" aria-labelledby={id+'title'}>
  <header className="age-heading"><span className="age-icon"><CalendarDays size={24} aria-hidden="true"/></span><div><p>Dates &amp; time</p><h1 id={id+'title'}>{title}</h1><p>{description}</p></div></header>
  <div className="age-layout">
   <div className="age-card age-form">
    {dateFields('Date of birth',birth,setBirth)}
    {dateFields('Age on this date',check,setCheck,today&&<button type="button" className="age-today" onClick={()=>{const date=localAgeToday();clearNotice();setToday(date);setCheck(parts(date));}}>Use today</button>)}
    {isLeap&&<div className="age-rule"><label htmlFor={id+'leap'}>Non-leap-year birthday</label>
     <select id={id+'leap'} value={rule} onChange={e=>{clearNotice();setRule(e.target.value==='mar-1'?'mar-1':'feb-28');}}><option value="feb-28">February 28</option><option value="mar-1">March 1</option></select>
     <p>Choose how to count February 29 in other years. This is not a legal eligibility rule.</p>
    </div>}
    {problem&&<p className="age-error" role="alert">{problem}</p>}
    <div className="age-samples"><span>Try an example</span> {examples.map(x=><button type="button" key={x.label} onClick={()=>{clearNotice();setBirth(parts(x.birth));setCheck(parts(x.check));setRule(x.rule);}}>{x.label}</button>)}</div>
   </div>
   <section className="age-card age-result" aria-label="Age result">
    <h2>Age breakdown</h2>
    <div role="status" aria-atomic="true">
     {result?<><dl className="age-numbers">{(['years','months','days'] as const).map(k=><div key={k}><dt>{k}</dt><dd>{result[k].toLocaleString()}</dd></div>)}</dl>
      <p className="age-days">{qty(result.totalDays,'day')} since birth</p>
      {result.next&&<div className="age-birthday"><Cake size={22} aria-hidden="true"/><div><strong>{result.birthdayToday?'Birthday on this date':'Next birthday'}</strong>
        <p>{dateLabel(result.next)} · {result.birthdayToday?'Turns '+result.nextAge:'Turns '+result.nextAge+' in '+qty(result.untilBirthday??0,'day')}</p></div></div>}
     </>:<p className="age-placeholder">Enter a birth date and the date you want to check.</p>}
    </div>
    {birth!==empty&&<div className="age-result-actions">{result&&<button type="button" className="age-copy" onClick={()=>void copyAge()}><Clipboard size={16} aria-hidden="true"/> Copy age</button>}<button type="button" className="age-clear" onClick={()=>{clearNotice();setBirth(empty);setCheck(today?parts(today):empty);setRule('feb-28');}}><RotateCcw size={16} aria-hidden="true"/> Clear</button></div>}{notice&&<p role="status">{notice}</p>}
   </section>
  </div>
  <p className="age-privacy"><ShieldCheck size={16} aria-hidden="true"/> Dates stay in this tab. Nothing you enter is uploaded or saved.</p>
  {children}
 </section>;
}
