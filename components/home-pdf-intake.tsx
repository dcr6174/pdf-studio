'use client';
import {PdfImportOptions} from '@/components/pdf-import-options';
import {useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type RefObject} from 'react';
import {LayoutGrid, FileText, Search, Upload, X} from 'lucide-react';
import {type HomeTool, pdfEntries} from '@/lib/home-catalog';
import {actionsForFile, fileKind} from '@/lib/home-file-actions';
import {searchToolsDetailed} from '@/lib/tool-search';
import {accepted} from '@/lib/tools';
import {activateHandoff, HANDOFF_READY, handoffForPath, notifyHandoffReady, putHandoff, takeHandoff} from '@/lib/file-handoff';

import {filesFromClipboard, isEditableTarget} from '@/lib/paste';

type Props = {dropTarget:RefObject<HTMLElement|null>; onNavigate: (id: string) => void; onBrowseAll: () => void; onFileSelected: () => void;
  registerFileAction: (handler: ((tool: HomeTool) => boolean) | null) => void};
export function HomePdfIntake({dropTarget,onNavigate,onBrowseAll,onFileSelected,registerFileAction}: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);
  const transferState = useRef({version: 0});
  const notifySelection = useRef(onFileSelected);
  useEffect(() => {notifySelection.current = onFileSelected;}, [onFileSelected]);
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const pick = useCallback((next: File | null) => {
    transferState.current.version++;
    setFile(next); setQuery(''); setError('');
    if (next) notifySelection.current();
  }, []);
  function chooseFile(selected: File) {
    pick(selected);
    requestAnimationFrame(() => removeButton.current?.focus());
  }
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      if (event.defaultPrevented || isEditableTarget(event.target)) return;
      const selected = filesFromClipboard(event.clipboardData)[0];
      if (selected) { event.preventDefault(); pick(selected); }
    };
    const state = transferState.current;
    let active = true;
    const receive = () => {
      const version = transferState.current.version;
      const ticket = handoffForPath('/');
      if (window.location.pathname === '/' && ticket) void takeHandoff(ticket).then(staged => {
        if (active && staged && version === transferState.current.version) pick(staged);
      }).catch(() => undefined);
    };
    receive();
    document.addEventListener('paste', paste, true);
    window.addEventListener(HANDOFF_READY, receive);
    return () => {
      active = false; state.version++;
      document.removeEventListener('paste', paste, true);
      window.removeEventListener(HANDOFF_READY, receive);
    };
  }, [pick]);
  // Use the same picker for the entire banner, including the illustration.
  useEffect(() => {
    const banner=dropTarget.current;
    if (!banner) return;
    const over=(e:DragEvent)=>{
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      setDrag(true);
    };
    const leave=(e:DragEvent)=>{ if(!banner.contains(e.relatedTarget as Node|null)) setDrag(false); };
    const drop=(e:DragEvent)=>{
      const selected=e.dataTransfer?.files[0];
      setDrag(false);
      if (!selected) return;
      e.preventDefault();
      e.stopPropagation();
      pick(selected);
    };
    banner.addEventListener('dragover',over);
    banner.addEventListener('dragleave',leave);
    banner.addEventListener('drop',drop);
    return ()=>{
      banner.removeEventListener('dragover',over);
      banner.removeEventListener('dragleave',leave);
      banner.removeEventListener('drop',drop);
    };
  },[dropTarget,pick]);
  const options = useMemo(() => file ? actionsForFile(file) : null, [file]);
  const matches = useMemo(() => {
    if (!options?.isPdf || !query.trim()) return [];
    return searchToolsDetailed(query).tools.filter(t => accepted(t.id) === '.pdf' && !options.actions.some(a => a.pdfId === t.id))
      .flatMap(t => pdfEntries.find(entry => entry.pdfId === t.id) ?? []).slice(0,6);
  }, [options, query]);

  const open = useCallback(async (tool: HomeTool) => {
    if (!file) return;
    const version = ++transferState.current.version;
    try {
      const ticket = await putHandoff(file, tool.href, fileKind(file).mime);
      if (transferState.current.version !== version) return;
      activateHandoff(ticket);
    } catch {
      if (transferState.current.version === version) setError('Local transfer is unavailable. Open the tool and choose your file there.');
      return;
    }
    if (tool.pdfId) { onNavigate(tool.pdfId); notifyHandoffReady(); }
    else window.location.assign(tool.href);
  }, [file,onNavigate]);
  useEffect(() => {
    if (!file || !options || error) { registerFileAction(null); return; }
    registerFileAction(tool => {
      const directlySupported = options.actions.some(a => a.href === tool.href);
      const acceptsPDF = options.isPdf && tool.pdfId && accepted(tool.pdfId).split(',').some(format => ['.pdf','application/pdf'].includes(format.trim()));
      if (!directlySupported && !acceptsPDF) return false;
      void open(tool);
      return true;
    });
    return () => registerFileAction(null);
  }, [file,options,error,open,registerFileAction]);
  function transfer(event: MouseEvent<HTMLAnchorElement>, tool: HomeTool) {
    if (error || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); void open(tool);
  }
  const action = (tool: HomeTool) => <a key={tool.href} href={tool.href} onClick={e => transfer(e,tool)}>
    {tool.href === '/read' ? 'Read in Studio' : tool.title}</a>;

  return <div className={'hx-drop' + (drag ? ' is-drag' : '') + (file ? ' has-file' : '')}>
    <input ref={fileInput} type="file" aria-label="Choose a local file" hidden onChange={e => {if (e.target.files?.[0]) chooseFile(e.target.files[0]); e.target.value='';}}/>
    <span className="sr-only" role="status">{file && options ? file.name + '. ' + options.actions.length + ' recommended tools.' : ''}</span>
    {file && options ? <>
      <div className="hx-file"><FileText size={23} aria-hidden="true"/><div className="hx-file-name"><b title={file.name}>{file.name}</b><span>{options.label} · {Intl.NumberFormat('en', {maximumFractionDigits: 1}).format(file.size / 1024)} KB</span></div>
        <button ref={removeButton} type="button" className="hx-file-x" aria-label="Remove this file" onClick={() => { pick(null); requestAnimationFrame(() => chooseButton.current?.focus()); }}><X size={18}/></button></div>
      <span className="hx-drop-sub">Recommended for this file</span>
      <div className="hx-actions">{options.actions.map(action)}</div>
      {options.isPdf && <div className="hx-toolfind"><Search size={16} aria-hidden="true"/>
        <input aria-label="Find another tool for this file" placeholder="Find another PDF tool" value={query} onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {if (e.key === 'Enter' && matches[0]) {e.preventDefault(); void open(matches[0]);}}}/></div>}
      {query.trim() && <div className="hx-toolfind-results">{matches.length ? matches.map(action) : 'No matching tools.'}</div>}
      <button type="button" className="hx-choose-pdf" onClick={onBrowseAll}><LayoutGrid size={15} aria-hidden="true"/> Browse all tools</button>
      {error && <span role="alert">{error}</span>}
    </> : <>
      <div className="drop-main">
        <button ref={chooseButton} type="button" className="hx-choose-pdf" onClick={() => fileInput.current?.click()}><span><Upload size={21} aria-hidden="true"/>Choose a file</span></button>
        <span className="drop-hint">or drag and drop here</span>
      </div>
      <PdfImportOptions compact browse={()=>fileInput.current?.click()} onFile={chooseFile}/>
    </>}
  </div>;
}
