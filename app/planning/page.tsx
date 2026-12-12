import {StudioGlyph} from '@/components/studio-glyph';
import {SiteFrame} from '@/components/site-frame';
import Link from '@/components/browser-link';
import {pageMeta} from '@/lib/page-meta';
import {planningTools} from '@/lib/planning-tools';
import {LockKeyhole} from 'lucide-react';
import '@/components/planning-studio.css';
export const metadata=pageMeta('/planning','Planning Studio — study, work, business and engineering tools','Plan study time, grades, work hours, inventory, project capacity, engineering and mathematics with private interactive calculators.');
export default function PlanningStudio(){return <SiteFrame><main className="planning-page"><header className="planning-head"><div><p className="planning-eyebrow">PDF Studio / Planning Studio</p><h1>Planning tools</h1><p>{planningTools.length} live calculators for study, work, business and engineering.</p></div><span className="planning-private"><LockKeyhole size={16} aria-hidden="true"/> No sign-in needed</span></header>{(['Study','Work','Business','Engineering'] as const).map(category=><section key={category} aria-labelledby={'planning-'+category}><h2 id={'planning-'+category}>{category}</h2><div className="planning-directory">{planningTools.filter(t=>t.category===category).map(t=><Link className="planning-card" key={t.slug} href={'/planning/'+t.slug}><StudioGlyph id={t.slug} category="planning" size={44}/><h3>{t.title}</h3><p>{t.description}</p></Link>)}</div></section>)}</main></SiteFrame>;}
