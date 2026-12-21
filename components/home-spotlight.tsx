'use client';
import {useEffect, useRef, type MouseEvent} from 'react';
import {ArrowRight, ChevronRight, Copy, FilePenLine, Minimize2, Scissors, ShieldCheck, Sparkles, X, Zap} from 'lucide-react';
import {handoffForPath} from '@/lib/file-handoff';
import {findFeaturedTool, type HomeTool} from '@/lib/home-catalog';
import Image from './browser-image';
import Link from './browser-link';
import './home-spotlight.css';

type Highlight = {tool: HomeTool; art: string; title: string; action: string; description: string; detail: string};
// A featured page that leaves the catalogue drops its card; it must not fail the module.
const highlights: Highlight[] = [
  {href: '/read', art: 'reader', title: 'PDF Reader', action: 'Open reader',
    description: 'Read, search and highlight PDFs.', detail: 'Save your reading position.'},
  {href: '/convert', art: 'converter', title: 'Universal Converter', action: 'Start converting',
    description: 'Convert documents, images and more.', detail: 'Work right on your device.'},
].flatMap(({href, ...card}) => { const tool = findFeaturedTool(href); return tool ? [{...card, tool}] : []; });
type Shortcut = {tool: HomeTool; icon: typeof FilePenLine; name: string; note: string};
const shortcuts: Shortcut[] = [
  {href: '/tools/edit-pdf-text', icon: FilePenLine, name: 'Edit PDF', note: 'Edit existing text'},
  {href: '/tools/merge-pdf', icon: Copy, name: 'Merge PDF', note: 'Combine files'},
  {href: '/tools/compress-pdf', icon: Minimize2, name: 'Compress PDF', note: 'Reduce file size'},
  {href: '/tools/split-pdf', icon: Scissors, name: 'Split PDF', note: 'Separate pages'},
].flatMap(({href, ...shortcut}) => { const tool = findFeaturedTool(href); return tool ? [{...shortcut, tool}] : []; });
type Props = {
  follow: (event: MouseEvent<HTMLAnchorElement>, tool: HomeTool) => void;
  explore: () => void;
  welcome: boolean;
};
const welcomeKey = 'pdf-studio:welcome:v1';
let shownInDocument = false;

export function HomeSpotlight({follow, explore, welcome}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const panel = dialog.current;
    if (!panel?.showModal || shownInDocument || location.pathname !== '/' || location.hash || handoffForPath('/')) return;
    try { if (sessionStorage.getItem(welcomeKey)) return; } catch { /* Storage may be blocked. */ }
    const frame = requestAnimationFrame(() => {
      if (!panel.isConnected || document.querySelector('dialog[open]') || document.activeElement !== document.body) return;
      panel.showModal();
      shownInDocument = true;
      try { sessionStorage.setItem(welcomeKey, '1'); } catch { /* Keep the in-memory guard. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [welcome]);

  const close = () => dialog.current?.close();
  const open = (event: MouseEvent<HTMLAnchorElement>, tool: HomeTool) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    close();
    follow(event, tool);
  };
  const cards = (intro: boolean) => highlights.map(({tool, art, title, action, description, detail}) =>
    <Link key={art} href={tool.href} className={'spot-card spot-' + art} onClick={e => open(e, tool)}>
      <Image className="spot-art" src={'/brand/spotlight-' + art + '-v1.svg'} alt="" aria-hidden="true" width={230} height={168}/>
      <span className="spot-new">New</span>
      <strong>{title}</strong>
      <span className="spot-description">{description}{intro && <span> {detail}</span>}</span>
      <span className="spot-action">{action} <ArrowRight size={19} aria-hidden="true"/></span>
    </Link>);

  return <section className="home-spotlight" aria-label="Featured tools">
    {cards(false)}
    {welcome && <dialog className="welcome-panel" ref={dialog} aria-labelledby="welcome-title"
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      onKeyDown={event => event.stopPropagation()}>
      <div className="welcome-layout">
        <button type="button" className="welcome-close" aria-label="Close welcome" onClick={close}><X aria-hidden="true"/></button>
        <div className="welcome-brand">
          <Image className="welcome-logo" src="/brand/pdf-studio-lockup-v9.svg" alt="" aria-hidden="true" width={402} height={100}/>
          <strong>Welcome to <span>PDF Studio</span></strong>
          <p>Read, edit and convert files without leaving your browser.</p>
          <span><ShieldCheck aria-hidden="true"/>Files stay on your device</span>
          <span><Zap aria-hidden="true"/>Free to use. No sign-up.</span>
          <Image className="welcome-folder" src="/brand/file-folder-v1.webp" srcSet="/brand/file-folder-v1-280.webp 280w, /brand/file-folder-v1-440.webp 440w, /brand/file-folder-v1-560.webp 560w, /brand/file-folder-v1-900.webp 900w, /brand/file-folder-v1.webp 1120w" sizes="(max-width:680px) 40vw, 420px" alt="" aria-hidden="true" loading="lazy" width={1120} height={747}/>
        </div>
        <div className="welcome-tools">
          <span className="welcome-kicker"><Sparkles size={17} aria-hidden="true"/> Quick start</span>
          <h2 id="welcome-title">What would you like to do?</h2>
          <div className="welcome-picks">{cards(true)}</div>
          <h3>Quick tools</h3>
          <div className="welcome-shortcuts">
            {shortcuts.map(({tool, icon: Icon, name, note}) =>
              <Link key={tool.href} href={tool.href} onClick={e => open(e, tool)}>
                <Icon aria-hidden="true"/><span><strong>{name}</strong><small>{note}</small></span>
                <ChevronRight size={18} aria-hidden="true"/>
              </Link>)}
          </div>
          <button className="welcome-explore" type="button" onClick={() => { close(); explore(); }}>
            Explore all tools <ArrowRight size={22} aria-hidden="true"/>
          </button>
        </div>
      </div>
    </dialog>}
  </section>;
}
