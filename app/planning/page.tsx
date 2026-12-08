import {SiteFrame} from '@/components/site-frame';
import Link from '@/components/browser-link';
import {pageMeta} from '@/lib/page-meta';
import {planningTools} from '@/lib/planning-tools';
import {Calculator,LockKeyhole} from 'lucide-react';
import '@/components/planning-studio.css';
export const metadata=pageMeta('/planning','Planning Studio — study, work and business tools','Plan study time, grades, work hours, inventory and project capacity with private interactive calculators.');
export default function PlanningStudio(){return <SiteFrame><main className="planning-page"><header className="planning-head"><div><p className="planning-eyebrow">PDF Studio / Planning Studio</p><h1>Plan smarter. Work better.</h1><p>{planningTools.length} live calculators for study, work and business planning.</p></div><span className="planning-private"><LockKeyhole size={16} aria-hidden="true"/> No sign-in needed</span></header>{(['Study','Work','Business'] as const).map(category=><section key={category} aria-labelledby={'planning-'+category}><h2 id={'planning-'+category}>{category}</h2><div className="planning-directory">{planningTools.filter(t=>t.category===category).map(t=><Link className="planning-card" key={t.slug} href={'/planning/'+t.slug}><Calculator size={22} aria-hidden="true"/><h3>{t.title}</h3><p>{t.description}</p></Link>)}</div></section>)}</main></SiteFrame>;}
