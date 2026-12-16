import {SiteFrame} from '@/components/site-frame';
import {BarcodePairWorkspace} from '@/components/barcode-pair-workspace';
import {pageMeta} from '@/lib/page-meta';
import {barcodePair} from '@/lib/barcode-pair-info';

export const metadata=pageMeta('/utilities/barcode-with-text',barcodePair.title+' — free online',barcodePair.description);
export default function BarcodeWithTextPage(){return <SiteFrame><BarcodePairWorkspace/></SiteFrame>;}
