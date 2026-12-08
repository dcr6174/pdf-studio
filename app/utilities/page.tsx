import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {everydayTools} from '@/lib/everyday-tools';
import {EverydayDirectory} from '@/components/everyday-directory';
export const metadata=pageMeta('/utilities','Free everyday utilities','Local text, developer, calculator and conversion tools. No account required.');
export default function Utilities(){return <SiteFrame><main className="everyday-page"><h1>Everyday utilities</h1><p>{everydayTools.length} browser-based tools for text, code, calculations and conversions.</p><EverydayDirectory/></main></SiteFrame>;}
