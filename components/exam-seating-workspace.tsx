'use client';
import {useState,useSyncExternalStore} from 'react';
import {nativeSaveToDownloads} from '@/lib/app-bridge';
import {buildSeatingPlan,seatingCsv,SAMPLE_IDS,SAMPLE_ROOMS,type Plan} from '@/lib/exam-seating';

const subscribe=()=>()=>{};
export function ExamSeatingWorkspace(){
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [ids,setIds]=useState(''),[rooms,setRooms]=useState(''),[spaced,setSpaced]=useState(false);
 const [plan,setPlan]=useState<Plan|null>(null),[error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const invalidate=()=>{setPlan(null);setError('');};
 async function download(){
   if(!plan||busy)return;
   setBusy(true);
   setError('');
   try{
     const file=new Blob([seatingCsv(plan)],{type:'text/csv;charset=utf-8'});
     const name='pdf-studio-exam-seating.csv';
     if(await nativeSaveToDownloads(file,name))return;
     const url=URL.createObjectURL(file);
     const link=Object.assign(document.createElement('a'),{href:url,download:name});
     link.click();
     setTimeout(()=>URL.revokeObjectURL(url),60_000);
   }catch{setError('Could not download the CSV. Try again.');}
   finally{setBusy(false);}
 }
 return <div className="seat-layout">
  <form className="seat-panel seat-controls" onSubmit={event=>{
    event.preventDefault();
    try{setPlan(buildSeatingPlan(ids,rooms,spaced));setError('');}
    catch(cause){setPlan(null);setError(cause instanceof Error?cause.message:'Could not build the seating plan.');}
  }}>
    <h2>1. Enter room sizes and IDs</h2>
    <label htmlFor="seat-ids">Student IDs</label>
    <p id="seat-ids-tip">Use short, non-name IDs, one per line. Avoid names, email addresses and other identifying details.</p>
    <textarea id="seat-ids" value={ids} rows={5} maxLength={14_000} aria-describedby="seat-ids-tip" spellCheck={false} autoCapitalize="none" autoComplete="off"
      onChange={event=>{setIds(event.target.value);invalidate();}}/>
    <label htmlFor="seat-rooms">Rooms</label>
    <p id="seat-rooms-tip">Enter one room per line, like Hall A | 2 x 3 (two rows, three desks in each row).</p>
    <textarea id="seat-rooms" value={rooms} rows={3} maxLength={8000} aria-describedby="seat-rooms-tip" spellCheck={false} autoCapitalize="none" autoComplete="off"
      onChange={event=>{setRooms(event.target.value);invalidate();}}/>
    <label>Desk spacing<select value={spaced?'alternate':'all'} onChange={event=>{setSpaced(event.target.value==='alternate');invalidate();}}>
      <option value="all">All desks</option><option value="alternate">Alternate desks</option>
    </select></label>
    <div className="seat-actions">
      <button type="button" disabled={!ready} onClick={()=>{setIds(SAMPLE_IDS);setRooms(SAMPLE_ROOMS);setSpaced(false);invalidate();}}>Load sample</button>
      <button type="submit" className="seat-primary" disabled={!ready}>Build seating plan</button>
    </div>
    {error&&<p role="alert">{error}</p>}
  </form>
  <section className="seat-panel seat-result" aria-labelledby="seat-result-heading">
    <h2 id="seat-result-heading">2. Review rooms and desks</h2>
    <p className="seat-summary" aria-live="polite">{plan?`${plan.total} assigned · ${plan.vacant} vacant · ${plan.reserved} reserved`:'Build a plan to preview the desk assignments.'}</p>
    {plan&&<>
      <div className="seat-actions">
        <button className="seat-primary" type="button" disabled={busy} onClick={()=>void download()}>Download CSV</button>
        <button type="button" onClick={()=>window.print()}>Print room charts</button>
      </div>
      <p className="seat-hint">Rooms and IDs stay in the order you entered. Check room direction, desk labels and individual needs before using this plan. If your IDs start with zero, import the Student ID column as text.</p>
      {plan.rooms.map(room=><section className="seat-room" key={room.name}>
        <h3>{room.name}</h3>
        <p>{room.assigned} assigned · {room.rows} rows × {room.cols} desks</p>
        <div className="seat-chart" tabIndex={0} role="region" aria-label={room.name+' desk chart'}>
          <table><caption>Front of room</caption><thead><tr><th scope="col">Row</th>
            {Array.from({length:room.cols},(_,i)=><th key={i} scope="col">Desk {i+1}</th>)}</tr></thead>
            <tbody>{Array.from({length:room.rows},(_,row)=><tr key={row}><th scope="row">{row+1}</th>
              {room.seats.slice(row*room.cols,(row+1)*room.cols).map(seat=><td key={seat.code} data-status={seat.student?'assigned':seat.reserved?'reserved':'vacant'}>
                <small>{seat.code}</small><span>{seat.student??(seat.reserved?'Reserved':'Vacant')}</span>
              </td>)}</tr>)}</tbody>
          </table>
        </div>
      </section>)}
    </>}
  </section>
 </div>;
}
