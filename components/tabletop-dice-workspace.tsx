'use client';

import {Coins,Dices,LockKeyhole} from 'lucide-react';
import {useState} from 'react';
import {flipTabletopCoin,rollTabletop} from '@/lib/tabletop-dice';
import './tabletop-dice-workspace.css';

type DiceResult=ReturnType<typeof rollTabletop>;
type Turn={type:'dice';value:DiceResult}|{type:'coin';value:'Heads'|'Tails'};
const presets=[4,6,8,10,12,20,100];
const turnText=(turn:Turn)=>turn.type==='coin'?'Coin · '+turn.value:turn.value.notation+' · '+turn.value.total;
const resultText=(turn:Turn)=>turn.type==='coin'?'Coin landed '+turn.value+'.':turn.value.notation+' total: '+turn.value.total+'. Dice: '+turn.value.faces.join(', ')+'.';

export function TabletopDiceWorkspace({title,description}:{title:string;description:string}){
 const [count,setCount]=useState('1'),[sides,setSides]=useState('6'),[modifier,setModifier]=useState('0');
 const [turns,setTurns]=useState<Turn[]>([]),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const latest=turns[0];

 function perform(kind:'dice'|'coin'){
  try{const turn:Turn=kind==='coin'?{type:kind,value:flipTabletopCoin()}:{type:kind,value:rollTabletop(count,sides,modifier)};
   setTurns(old=>[turn,...old].slice(0,6));setError('');setNotice(resultText(turn));
  }catch(cause){setError(cause instanceof Error?cause.message:'Could not complete this roll.');setNotice('');}
 }
 function edit(set:(s:string)=>void,value:string){set(value);setError('');}
 return <section className="tabletop-workspace">
  <div className="tabletop-heading"><Dices aria-hidden="true"/><div><h1>{title}</h1><p>{description}</p></div></div>
  <div className="tabletop-grid">
   <form noValidate className="tabletop-card" onSubmit={e=>{e.preventDefault();perform('dice');}}>
    <h2>Set up your roll</h2>
    <div className="tabletop-presets" role="group" aria-label="Common dice">
     {presets.map(n=><button key={n} type="button" aria-pressed={Number(sides)===n} onClick={()=>edit(setSides,String(n))}>D{n}</button>)}
    </div>
    <div className="tabletop-settings">
     <label>Dice count<input type="number" inputMode="numeric" min={1} max={20} value={count} onChange={e=>edit(setCount,e.target.value)}/></label>
     <label>Sides per die<input type="number" inputMode="numeric" min={2} max={100} value={sides} onChange={e=>edit(setSides,e.target.value)}/></label>
     <label>Modifier<input type="number" min={-99} max={99} value={modifier} onChange={e=>edit(setModifier,e.target.value)}/></label>
    </div>
    <p>Add or subtract the modifier once, after adding the dice.</p>
    <div className="tabletop-actions">
     <button type="submit" className="tabletop-primary"><Dices size={17} aria-hidden="true"/>Roll dice</button>
     <button type="button" onClick={()=>perform('coin')}><Coins size={17} aria-hidden="true"/>Flip coin</button>
    </div>
    {error&&<p role="alert">{error}</p>}
   </form>
   <section className="tabletop-card tabletop-result" aria-labelledby="tabletop-result-title">
    <h2 id="tabletop-result-title">Latest result</h2>
    {latest?.type==='dice'?<>
     <span className="tabletop-total" aria-label={'Total '+latest.value.total}>{latest.value.total}</span>
     <p>{latest.value.notation} · Dice subtotal {latest.value.subtotal}</p>
     <ul className="tabletop-faces" aria-label="Individual dice">
      {latest.value.faces.map((value,i)=><li key={i} aria-label={'Die '+(i+1)+': '+value}>{value}</li>)}
     </ul>
    </>:latest?.type==='coin'?<span className="tabletop-total">{latest.value}</span>:<p>Roll dice or flip a coin to see the result here.</p>}
    <span className="tabletop-screen-reader" role="status">{notice}</span>
    {turns.length>0&&<div className="tabletop-history">
     <div><h3>Recent rolls</h3><button type="button" onClick={()=>{setTurns([]);setNotice('Roll history cleared.');}}>Clear history</button></div>
     <ol>{turns.map((turn,i)=><li key={i}>{turnText(turn)}</li>)}</ol>
    </div>}
   </section>
  </div>
  <p className="tabletop-private"><LockKeyhole size={15} aria-hidden="true"/>Runs on this device. Roll history clears when you leave.</p>
 </section>;
}
