import {SiteFrame} from '@/components/site-frame';
import {QrCheckerWorkspace} from '@/components/qr-checker-workspace';
import {pageMeta} from '@/lib/page-meta';
import {qrChecker} from '@/lib/qr-checker-info';

export const metadata=pageMeta('/utilities/qr-code-checker',qrChecker.title+' — free online',qrChecker.description);
export default function QrCodeCheckerPage(){return <SiteFrame><QrCheckerWorkspace/></SiteFrame>;}
