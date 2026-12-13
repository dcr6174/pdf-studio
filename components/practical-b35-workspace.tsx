"use client";
import {StudioGlyph} from './studio-glyph';

import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import {focusTriage,phraseBoard,shoppingList,type PracticalB35Slug} from "@/lib/practical-b35";
import {practicalB35Samples as samples} from "@/lib/practical-b35-samples";
import "./practical-b35.css";

const practicalLabels = {
  "offline-phrase-board":"Build board",
  "multi-recipe-shopping-list":"Combine ingredients",
  "static-keyboard-focus-order":"Check focus candidates",
} as const;
const empty = () => () => {};
function download(data:BlobPart,type:string,name:string) {
  const url = URL.createObjectURL(new Blob([data],{type}));
  const a = document.createElement("a"); a.href=url; a.download=name; a.click();
  setTimeout(() => URL.revokeObjectURL(url),1500);
}

export function PracticalB35Workspace({slug,title,description}:{slug:PracticalB35Slug;title:string;description:string}) {
  const ready=useSyncExternalStore(empty,()=>true,()=>false);
  const phrase=slug==="offline-phrase-board", shop=slug==="multi-recipe-shopping-list";
  const [text,setText]=useState(""), [error,setError]=useState(""), [busy,setBusy]=useState(false);
  const [columns,setColumns]=useState(3), [letter,setLetter]=useState(false);
  const [board,setBoard]=useState<string[]>([]);
  const [list,setList]=useState<ReturnType<typeof shoppingList>>([]);
  const [focus,setFocus]=useState<ReturnType<typeof focusTriage>|null>(null);
  const [active,setActive]=useState<number|null>(null);
  const show=useRef<HTMLDivElement>(null), buttons=useRef<(HTMLButtonElement|null)[]>([]);
  const generation=useRef(0), pendingFocus=useRef<number|null>(null);
  useEffect(()=>{
    if(active!==null) show.current?.focus();
    else if(pendingFocus.current!==null) {buttons.current[pendingFocus.current]?.focus();pendingFocus.current=null;}
  },[active]);
  function edit(value:string) {
    generation.current++; setText(value);setError("");setBusy(false);setBoard([]);setList([]);setFocus(null);setActive(null);
  }
  function run() {
    setError("");
    try {
      if(phrase) setBoard(phraseBoard(text));
      else if(shop) setList(shoppingList(text));
      else setFocus(focusTriage(text));
    } catch (e) {setBoard([]);setList([]);setFocus(null);setError(e instanceof Error?e.message:"Check the input and try again.");}
  }
  async function print() {
    setError("");setBusy(true);
    const id=++generation.current;
    try {
      const {phraseBoardPdf}=await import("@/lib/practical-b35-pdf");
      const bytes=await phraseBoardPdf(board,columns,letter);
      if(id===generation.current) download(Uint8Array.from(bytes),"application/pdf","pdf-studio-phrase-board.pdf");
    } catch (e) {if(id===generation.current) setError(e instanceof Error?e.message:"Could not make the PDF.");}
    finally {if(id===generation.current) setBusy(false);}
  }
  function closeCard() {pendingFocus.current=active;setActive(null);}
  function exportList() {
    const safe=(s:string) => /^[\s\uFEFF]*[=+\-@]/u.test(s) ? "'"+s : s;
    download("Ingredient\tAmount\tUnit\n"+list.map(({name,amount,unit})=>[safe(name),amount,safe(unit)].join("\t")).join("\n")+"\n","text/tab-separated-values;charset=utf-8","pdf-studio-shopping-list.tsv");
  }
  const exampleA=phrase?samples.household:shop?samples.baking:samples.priorities;
  const exampleB=phrase?samples.station:shop?samples.market:samples.visibility;
  return <section className="everyday-shell practical-b35" aria-busy={!ready}>
    <header><h1><StudioGlyph id={slug} size={38}/>{title}</h1><p>{description}</p></header>
    <fieldset className="p35-controls" disabled={!ready} hidden={active!==null}>
      <label>{phrase?"Phrases, one per line":shop?"Ingredients from each recipe":"Simple HTML snippet"}
        <textarea rows={7} maxLength={phrase?1000:shop?18000:65536} value={text} onChange={(e)=>edit(e.currentTarget.value)} spellCheck={false} />
      </label>
      <p>{phrase?"Enter 2–12 short phrases. Tap a phrase to show it in large type.":shop?"One ingredient per line: Recipe | Ingredient | Amount | Unit. Only metric mass and volume are normalized, separately.":"Checks simple static markup only. CSS, scripts, component state and browser settings can change actual focus order. Nothing is loaded or rendered."}</p>
      <div className="p35-actions">
        <button type="button" onClick={()=>{edit(exampleA);if(phrase){setColumns(3);setLetter(false);}}}>{phrase?"Household example":shop?"Baking example":"Priority example"}</button>
        <button type="button" onClick={()=>{edit(exampleB);if(phrase){setColumns(2);setLetter(true);}}}>{phrase?"Station example":shop?"Market example":"Visibility example"}</button>
        <button type="button" onClick={()=>edit("")}>Clear</button>
        <button type="button" className="p35-primary" onClick={run}>{practicalLabels[slug]}</button>
      </div>
      {error&&<p role="alert">{error}</p>}
      {board.length>0&&<>
        <div className="p35-actions">
          <label>Columns<select value={columns} disabled={busy} onChange={(e)=>setColumns(Number(e.currentTarget.value))}><option value="2">Two</option><option value="3">Three</option></select></label>
          <label>Print paper<select value={letter?"letter":"a4"} disabled={busy} onChange={(e)=>setLetter(e.currentTarget.value==="letter")}><option value="a4">A4 portrait</option><option value="letter">Letter landscape</option></select></label>
          <button type="button" onClick={()=>void print()} disabled={busy}>{busy?"Making PDF…":"Download board PDF"}</button>
        </div>
        <div className={`p35-board p35-cols-${columns}`}>{board.map((p,i)=><button ref={(el)=>{buttons.current[i]=el;}} type="button" key={i} onClick={()=>setActive(i)}>{p}</button>)}</div>
      </>}
      {list.length>0&&<section aria-label="Combined shopping list" className="p35-results">
        <h2>{list.length} shopping entries</h2>
        <ul>{list.map((r,i)=><li key={i}><label className="p35-check"><input type="checkbox"/> <strong>{r.name}: {r.amount} {r.unit}</strong></label><ul>{r.sources.map((s,j)=><li key={j}>{s.recipe}: {s.amount} {s.unit}</li>)}</ul></li>)}</ul>
        <button type="button" onClick={exportList}>Download shopping list TSV</button>
      </section>}
      {focus&&<section aria-label="Estimated focus order" className="p35-results">
        <h2>{focus.ordered.length} focus candidates</h2>
        <p>{focus.positive} with positive tabindex. Prefer natural markup order where possible.</p>
        <ol>{focus.ordered.map((r,i)=><li key={i}>{r.id ? `#${r.id}` : r.tag} · line {r.line}{r.tab>0?` · tabindex ${r.tab}`:""}</li>)}</ol>
        {focus.skipped.length>0&&<><h3>Skipped</h3><ul>{focus.skipped.map((r,i)=><li key={i}>{r.id?`#${r.id}`:r.tag} · line {r.line} · {r.skip}</li>)}</ul></>}
        <p>Next, test the real page using Tab and Shift+Tab. This estimate is not a compliance check.</p>
      </section>}
    </fieldset>
    {active!==null&&<div className="p35-show" ref={show} tabIndex={-1} onKeyDown={(e)=>{if(e.key==="Escape")closeCard();}}>
      <p>{board[active]}</p><button type="button" onClick={closeCard}>Back to board</button>
    </div>}
  </section>;
}
