import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {LinearBarcodeWorkspace} from '@/components/linear-barcode-workspace';
import {pageMeta} from '@/lib/page-meta';
import {linearBarcodeTool,barcodeGuides} from '@/lib/linear-barcode-info';
import './barcode.css';

export const metadata=pageMeta('/utilities/barcode-generator',linearBarcodeTool.title+' — free online',linearBarcodeTool.description);
export default function LinearBarcodePage(){
 return <SiteFrame><main className="linbar-shell">
  <header className="linbar-header"><Link href="/utilities">All utilities</Link><UtilityMark slug="barcode-generator"/><h1>{linearBarcodeTool.title}</h1>
    <p>Draw a product barcode from digits you already have. The barcode is generated in this browser; your digits are not uploaded.</p>
  </header>
  <LinearBarcodeWorkspace/>
  <nav className="linbar-card linbar-guides" aria-labelledby="linbar-guide-title"><h2 id="linbar-guide-title">Worked barcode examples</h2>
    {barcodeGuides.map(guide=><UtilityExample key={guide.slug} guide={guide}/>)}
    <Link href="/utilities/qr-generator">Need a QR code instead? Open QR Code Generator</Link>
  </nav>
 </main></SiteFrame>;
}
