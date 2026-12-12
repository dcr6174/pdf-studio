export type PomodoroConfig={focus:number;short:number;long:number;rounds:number};
export const pomodoroDefaults={focus:'25',short:'5',long:'15',rounds:'4'};
export type PomodoroPhase='Focus'|'Short break'|'Long break';
export type PomodoroState={phase:PomodoroPhase;completed:number;remaining:number;deadline:number|null};
export function pomodoroConfig(input:Record<string,string>):PomodoroConfig{
 const read=(key:string,max:number,label:string)=>{
  const raw=input[key]??'';
  if(!/^\d{1,3}$/.test(raw)||Number(raw)<1||Number(raw)>max)throw Error(label+': choose a whole number from 1 to '+max+'.');
  return Number(raw);
 };
 return {focus:read('focus',120,'Focus minutes'),short:read('short',60,'Short-break minutes'),long:read('long',120,'Long-break minutes'),rounds:read('rounds',12,'Focus rounds per long break')};
}
export function pomodoroReset(c:PomodoroConfig):PomodoroState{ return {phase:'Focus',completed:0,remaining:c.focus*60000,deadline:null};}
export function pomodoroTick(s:PomodoroState,c:PomodoroConfig,now:number):PomodoroState{
 if(s.deadline===null)return s;
 const remaining=s.deadline-now;
 if(remaining>0)return {...s,remaining};
 const completed=s.completed+(s.phase==='Focus'?1:0);
 const phase=s.phase==='Focus'?(completed%c.rounds===0?'Long break':'Short break'):'Focus';
 return {phase,completed,remaining:60000*(phase==='Focus'?c.focus:phase==='Long break'?c.long:c.short),deadline:null};
}
export function pomodoroStart(s:PomodoroState,now:number):PomodoroState{
 return s.deadline===null?{...s,deadline:now+s.remaining}:s;
}
export function pomodoroPause(s:PomodoroState,c:PomodoroConfig,now:number):PomodoroState{
 return {...pomodoroTick(s,c,now),deadline:null};
}
export function pomodoroTime(ms:number){
 const seconds=Math.ceil(Math.max(0,ms)/1000);
 return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
export function pomodoroSummary(raw:string){
 const c=pomodoroConfig(JSON.parse(raw));
 return c.focus+' min focus · '+c.short+' min break · '+c.long+' min long break after every '+c.rounds+' focus session(s).';
}
