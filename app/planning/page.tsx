import {PlanningBrowse} from '@/components/planning-browse';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {planningTools} from '@/lib/planning-tools';
import {LockKeyhole} from 'lucide-react';
import '@/components/planning-studio.css';
export const metadata=pageMeta('/planning','Planning Studio — study, work, business and engineering tools','Plan study time, grades, work hours, inventory, project capacity, engineering and mathematics with private interactive calculators.');
export default function PlanningStudio(){return <SiteFrame><main className="planning-page"><header className="planning-head"><div><p className="planning-eyebrow">Planning Studio</p><h1>Planning tools</h1><p>{planningTools.length} live calculators for study, work, business and engineering.</p></div><span className="planning-private"><LockKeyhole size={16} aria-hidden="true"/> No sign-in needed</span></header><PlanningBrowse/></main></SiteFrame>;}
