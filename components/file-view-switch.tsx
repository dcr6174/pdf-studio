'use client';
import { useEffect, useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { FILE_VIEW_KEY, type FileView } from '@/lib/file-view-policy';
import './file-view-switch.css';

function savedView(): FileView {
  if (typeof document === 'undefined') return 'cards';
  return document.documentElement.dataset.fileView === 'list' ? 'list' : 'cards';
}

/**
 * Card / list switch for file workspaces. The visible layout is driven by
 * data-file-view on the root element, which the pre-paint bootstrap sets from
 * the same saved preference, so the saved view is right on the first frame.
 */
export function FileViewSwitch({ label = 'Files' }: { label?: string }) {
  const [view, setView] = useState<FileView>('cards');
  const [ready, setReady] = useState(false);
  useEffect(() => { setView(savedView()); setReady(true); }, []);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.fileView = view;
    try { localStorage.setItem(FILE_VIEW_KEY, view); } catch {}
  }, [view, ready]);
  return <div className="file-view-switch" role="group" aria-label={`${label} layout`}>
    <button type="button" aria-pressed={view === 'cards'} aria-label="Card view" title="Card view" onClick={() => setView('cards')}><LayoutGrid size={16} /></button>
    <button type="button" aria-pressed={view === 'list'} aria-label="List view" title="List view" onClick={() => setView('list')}><List size={16} /></button>
  </div>;
}
