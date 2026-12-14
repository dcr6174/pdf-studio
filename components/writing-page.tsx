'use client';

import {useLayoutEffect, useMemo, type CSSProperties, type MouseEvent, type RefObject} from 'react';
import type {TextObject} from '@/lib/text-worker-protocol';
import type {TextScope} from '@/lib/text-selection';
import type {TextClick} from './native-inline-text';

type Props = {
  objects: TextObject[];
  selected?: number;
  selection: TextObject[];
  scope: TextScope;
  value: string;
  zoom: number;
  page: number;
  busy: boolean;
  click?: TextClick;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  style: CSSProperties;
  onSelect: (object: TextObject, hit: TextClick) => void;
  change: (value: string) => void;
  finish: () => void;
  cancel: () => void;
};

// Keep each visible run attached to its PDF object. Never flatten unrelated
// columns into one string or rebuild the file from the writing view.
function readingRows(objects: TextObject[]) {
  const sorted = [...objects].sort((a,b) => a.top - b.top || a.left - b.left);
  const rows: TextObject[][] = [];
  for (const o of sorted) {
    if (!o.text.trim()) continue;
    const row = rows.at(-1);
    if (row && Math.abs(o.top + o.height - row[0].top - row[0].height) <= Math.max(.002, Math.min(o.height,row[0].height)*.45)) {
      row.push(o);
    } else rows.push([o]);
  }
  return rows.map(row => row.sort((a,b) => a.left-b.left));
}

function position(event: MouseEvent<HTMLButtonElement>) {
  const target = event.currentTarget;
  const text = target.textContent ?? '';
  if (!event.detail) return text.length;
  const {clientX:x, clientY:y} = event;
  const dom = document as Document & {
    caretPositionFromPoint?: (x:number,y:number) => {offsetNode: Node;offset: number} | null;
    caretRangeFromPoint?: (x:number,y:number) => Range | null;
  };
  const caret = dom.caretPositionFromPoint?.(x,y);
  if (caret && caret.offsetNode === target.firstChild) return caret.offset;
  const range = dom.caretRangeFromPoint?.(x,y);
  if (range && range.startContainer === target.firstChild) return range.startOffset;
  const rect = target.getBoundingClientRect();
  return Math.max(0, Math.min(text.length, Math.round(text.length*(x-rect.left)/Math.max(rect.width,1))));
}

function Draft({busy,inputRef,click,selection,scope,value,style,change,finish,cancel,step}: Props & {step:(delta:number,end:boolean)=>boolean}) {
  useLayoutEffect(()=>{
    const input = inputRef.current;
    if (!input) return;
    const hit = click?.object;
    let start = 0;
    if (hit) {
      for (const item of selection) {
        const text = selection.length === 1 ? item.text : item.text.trim();
        const index = Math.max(start,input.value.indexOf(text,start));
        if (item.index === hit.index) {
          start = index + Math.max(0, (click.offset ?? 0) - (item.text.length - item.text.trimStart().length)*(selection.length === 1 ? 0 : 1));
          break;
        }
        start = index+text.length;
      }
    }
    input.focus({preventScroll:true});
    input.setSelectionRange(start,start);
    if (click?.word) {
      for (const word of new Intl.Segmenter(undefined,{granularity:'word'}).segment(input.value)) {
        if (word.isWordLike && word.index <= start && word.index + word.segment.length >= start) {
          input.setSelectionRange(word.index, word.index + word.segment.length);
          break;
        }
      }
    }
    input.scrollIntoView({block:'nearest',inline:'nearest'});
    // Only place the caret on entry. Typing, formatting and undo keep their own selection.
  }, [click, inputRef, selection, scope]);

  return <div className="wp-draft" style={style}>
    <span aria-hidden="true">{value+'\u200b'}</span>
    <textarea ref={inputRef} value={value} aria-label="Edit text on PDF" readOnly={busy} rows={1}
      dir={style.direction === 'rtl'||style.direction === 'ltr'?style.direction:'auto'} spellCheck autoCapitalize="sentences" autoComplete="off" onChange={e=>change(e.target.value)}
      onKeyDown={e=>{
        if(e.nativeEvent.isComposing || e.altKey) return;
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();return;}
        if(e.key==='Enter' && (e.metaKey||e.ctrlKey)){e.preventDefault();finish();return;}
        if(e.metaKey||e.ctrlKey)return;
        const input=e.currentTarget;
        const collapsed = input.selectionStart===input.selectionEnd && !e.shiftKey;
        const left=collapsed && input.selectionStart===0 && (e.key==='ArrowLeft'||e.key==='ArrowUp');
        const right=collapsed && input.selectionEnd===value.length && (e.key==='ArrowRight'||e.key==='ArrowDown');
        if((e.key==='Tab'||left||right)&&step(left||e.shiftKey?-1:1,left)) e.preventDefault();
      }}/>
  </div>;
}

export function WritingPage(props: Props) {
  const {objects,selection,onSelect,selected,zoom,busy,page}=props;
  const rows=useMemo(()=>readingRows(objects),[objects]);
  const indices=new Set(selection.map(o=>o.index));
  const first=rows.flat().find(o=>indices.has(o.index));
  const sizes=useMemo(()=>objects.map(o=>o.size??12).sort((a,b)=>a-b),[objects]);
  const base=Math.max(1,sizes[Math.floor(sizes.length/2)]??12);
  function step(delta:number,end:boolean) {
    const sequence=rows.flat();
    const at = delta<0 ? sequence.findIndex(o=>indices.has(o.index)) : sequence.findLastIndex(o=>indices.has(o.index));
    const object=sequence[at+delta];
    if(!object||busy)return false;
    onSelect(object,{object,time:Date.now(),fraction:end?1:0,word:false,offset:end?object.text.length:0});
    return true;
  }
  const words=(s:string)=>s.match(/\S+/gu)?.length??0;
  const total=objects.reduce((n,o)=>indices.has(o.index)?n:n+words(o.text),0)+(selection.length?words(props.value):0);
  return <article className="wp-sheet" aria-label={'Writing view, page '+(page+1)}
    style={{fontSize:Math.max(16,18*zoom)+'px'}}
    onClick={e=>{if(!busy && !(e.target as Element).closest('button,textarea'))props.finish();}}>
    <div className="wp-sheet-meta"><span>Page {page+1}</span><span>{total.toLocaleString()} {total===1?'word':'words'}</span></div>
    {rows.map((row,i)=>{
      const prev=rows[i-1]?.[0];
      const gap = prev ? Math.min(1.6,Math.max(0,(row[0].top-prev.top)/Math.max(prev.height,.003)-1.65)*.5) : 0;
      if (row.every(o=>indices.has(o.index)&&o!==first))return null;
      return <div key={row[0].index} className="wp-row" style={{marginBlockStart:gap+'em'}}>
        {row.map((o,j)=>{
          const scale=Math.min(2.1,Math.max(.92,(o.size??base)/base));
          const runStyle:CSSProperties={fontWeight:/bold|heavy/i.test(o.font)?700:400,fontStyle:/italic|oblique/i.test(o.font)?'italic':'normal',
            fontFamily:/courier|mono/i.test(o.font)?'monospace':/times|serif/i.test(o.font)?'Georgia,serif':undefined,
            textDecoration:o.underline?'underline':undefined, fontSize:scale+'em'};
          const previous=row[j-1];
          const space=previous ? (o.left-previous.left-previous.width)/Math.max(o.height,.001) : 0;
          runStyle.marginInlineStart=space>2?'auto':space>.1?'.3em':0;
          if(indices.has(o.index)){
            if(o!==first)return null;
            return <Draft {...props} key={'draft-'+selected+'-'+props.scope} step={step} style={{...runStyle,...props.style}}/>;
          }
          return <button key={o.index} type="button" className="wp-run" dir="auto" aria-label={'Edit text: '+o.text}
            style={runStyle}
            onClick={e=>{
              if(busy)return;
              const offset=position(e);
              onSelect(o,{object:o,offset,word:e.detail>1,time:Date.now(),fraction:offset/Math.max(1,o.text.length)});
            }}>{o.text}</button>;
        })}
      </div>;
    })}
  </article>;
}
