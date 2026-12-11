import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {zipManifestCompare,zipManifestGuides} from '@/lib/local-comparisons-info';
import {ZipManifestComparison} from '@/components/local-comparisons';
const base='/utilities/'+zipManifestCompare.slug;
export const metadata=pageMeta(base,zipManifestCompare.title+' — free online',zipManifestCompare.description);
export default function Page(){
 return <SiteFrame><main className="local-compare-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug="zip-manifest-compare"/><h1>{zipManifestCompare.title}</h1><p>{zipManifestCompare.description}</p></header>
  <ZipManifestComparison/>
  <aside className="local-compare-card"><h2>How it works</h2><p>Compare exact file paths by stored uncompressed size and CRC-32. Compression method, timestamps, permissions and explicit folder placeholders do not count. This reads the ZIP end and central directory only, never decompresses payloads, and cannot detect all corruption. ZIP64, split and encrypted archives are not supported.</p><p>Your input stays on this device.</p></aside>
  <nav className="local-compare-card" aria-labelledby="comparison-guides"><h2 id="comparison-guides">Worked examples</h2><ul>{zipManifestGuides.map(g=><li key={g.slug}><Link href={base+'/guides/'+g.slug}>{g.title}</Link></li>)}</ul></nav>
 </main></SiteFrame>;
}
