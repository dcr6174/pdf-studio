import {SiteFrame} from '@/components/site-frame';
import {BulkQrWorkspace} from '@/components/bulk-qr-workspace';
import {pageMeta} from '@/lib/page-meta';
import {bulkQr} from '@/lib/bulk-qr-info';

export const metadata=pageMeta('/utilities/bulk-qr-codes',bulkQr.title+' — free online',bulkQr.description);
export default function BulkQrCodesPage(){return <SiteFrame><BulkQrWorkspace/></SiteFrame>;}
