import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {QrLabelSheetWorkspace} from '@/components/qr-label-sheet-workspace';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {qrLabelSheet, qrLabelSheetGuides} from '@/lib/qr-label-sheet-info';
import './sheet.css';

export const metadata = pageMeta('/utilities/qr-label-sheet', qrLabelSheet.title + ' — free online', qrLabelSheet.description);

export default function QrLabelSheetPage() {
  return <SiteFrame><main className="qr-sheet">
    <header className="qr-sheet-header">
      <Link href="/utilities">All utilities</Link>
      <UtilityMark slug="qr-label-sheet"/><h1>{qrLabelSheet.title}</h1>
      <p>Print different QR codes together, or make copies of one code. Nothing you enter is uploaded.</p>
    </header>
    <QrLabelSheetWorkspace/>
    <nav className="qr-sheet-guides" aria-labelledby="qr-sheet-guides-title">
      <h2 id="qr-sheet-guides-title">Printing guides</h2>
      {qrLabelSheetGuides.map(guide => <UtilityExample key={guide.slug} guide={guide}/>)}
      <Link href="/utilities/qr-generator">Need just one code as PNG or SVG? Try QR Code Generator</Link>
    </nav>
  </main></SiteFrame>;
}
