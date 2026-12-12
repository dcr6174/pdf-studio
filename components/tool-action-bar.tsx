'use client';
import {type ReactNode} from 'react';
import {Plus,X} from 'lucide-react';
import {StudioGlyph} from './studio-glyph';
import './tool-action-layout.css';
export function ToolActionBar({title,toolId,summary,settings,shortcuts,children,action,onReplace,onClear,disabled}:{title:string;toolId?:string;summary:string;settings:ReactNode;shortcuts?:ReactNode;children?:ReactNode;action:ReactNode;onReplace?:()=>void;onClear:()=>void;disabled:boolean}){
 return <aside className="action-bar shared-tool-action-bar" aria-label="Tool actions">
  <header className="tool-action-heading"><div className="tool-action-title-row"><div className="tool-action-identity">{toolId&&<StudioGlyph id={toolId} size={35}/>}<h2>{title}</h2></div><button type="button" className="icon-button tool-action-clear" title="Clear workspace" aria-label="Clear workspace" disabled={disabled} onClick={onClear}><X size={20}/></button></div><p>{summary}</p>{onReplace&&<div className="row"><button type="button" className="icon-button" title="Add files" aria-label="Add files" disabled={disabled} onClick={onReplace}><Plus size={20}/></button></div>}</header>
  <div className="tool-action-settings">{shortcuts}{children}{settings}</div>
  <div className="tool-action-bottom">{action}</div>
 </aside>;
}

