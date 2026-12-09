import {SiteFrame} from '@/components/site-frame';
import {QrScanWorkspace} from '@/components/qr-scan-workspace';
import {pageMeta} from '@/lib/page-meta';
import {qrScanner} from '@/lib/qr-scanner';

export const metadata=pageMeta('/utilities/qr-scanner',qrScanner.title+' — free online',qrScanner.description);
export default function QrScannerPage(){return <SiteFrame><QrScanWorkspace/></SiteFrame>;}
