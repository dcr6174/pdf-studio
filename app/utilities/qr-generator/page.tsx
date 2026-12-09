import {SiteFrame} from '@/components/site-frame';
import {QrGeneratorWorkspace} from '@/components/qr-generator-workspace';
import {pageMeta} from '@/lib/page-meta';
import {qrGenerator} from '@/lib/qr-generator-info';

export const metadata=pageMeta('/utilities/qr-generator',qrGenerator.title+' — free online',qrGenerator.description);
export default function QrGeneratorPage(){return <SiteFrame><QrGeneratorWorkspace/></SiteFrame>;}
