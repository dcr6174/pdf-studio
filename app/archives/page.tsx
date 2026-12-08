import {Archive,ArrowUpRight,LockKeyhole} from 'lucide-react';
import {SiteFrame} from '@/components/site-frame';
import Link from '@/components/browser-link';
import {pageMeta} from '@/lib/page-meta';
import {archiveTools} from '@/lib/archive-tools';
import '@/components/archive-tools.css';

export const metadata=pageMeta('/archives','ZIP and file tools — PDF Studio','Create ZIP files, browse and extract files from an archive, or rename several files locally.');

export default function ArchivesPage(){
 return <SiteFrame><main className="archive-page">
  <Link href="/utilities" className="archive-back">← All utilities</Link>
  <header className="archive-head"><div><p className="archive-kicker">PDF Studio / Files</p><h1>ZIP and file tools</h1><p>Bundle, unpack, and rename files, right in your browser.</p></div><span><LockKeyhole size={16} aria-hidden="true"/> No uploads</span></header>
  <div className="archive-directory">{archiveTools.map(t=><Link key={t.slug} href={'/archives/'+t.slug}><div><Archive size={21} aria-hidden="true"/><ArrowUpRight size={17} aria-hidden="true"/></div><h2>{t.title}</h2><p>{t.description}</p></Link>)}</div>
 </main></SiteFrame>;
}
