import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {barcodePairGuides} from '@/lib/barcode-pair-info';
import {bulkQrGuides} from '@/lib/bulk-qr-info';
import {qrCheckerGuides} from '@/lib/qr-checker-info';
import {qrGeneratorGuides} from '@/lib/qr-generator-info';
import {qrLabelSheetGuides} from '@/lib/qr-label-sheet-info';
import {qrScannerGuides} from '@/lib/qr-scanner';
import {pageMeta} from '@/lib/page-meta';
import {notFound} from 'next/navigation';
import '@/components/audio-studio.css';

const guides=[...qrScannerGuides,...qrGeneratorGuides,...qrCheckerGuides,...bulkQrGuides,...barcodePairGuides,...qrLabelSheetGuides];
export function generateStaticParams(){return guides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,guide=guides.find(g=>g.slug===slug);
 return guide?pageMeta('/utilities/qr-guides/'+slug,guide.title,guide.intro):{};
}
export default async function QrGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,guide=guides.find(g=>g.slug===slug);
 if(!guide)notFound();
 const collection = [
  {guides:qrLabelSheetGuides, href:'/utilities/qr-label-sheet', title:'QR Label Sheet Maker'},
  {guides:bulkQrGuides, href:'/utilities/bulk-qr-codes', title:'Bulk QR Code Maker'},
  {guides:barcodePairGuides, href:'/utilities/barcode-with-text', title:'Barcode With Text'},
  {guides:qrCheckerGuides, href:'/utilities/qr-code-checker', title:'QR Code Checker'},
  {guides:qrGeneratorGuides, href:'/utilities/qr-generator', title:'QR Code Generator'},
  {guides:qrScannerGuides, href:'/utilities/qr-scanner', title:'QR Code Scanner'},
 ].find(item=>item.guides.some(g=>g.slug===slug));
 if(!collection)notFound();
 return <SiteFrame><main className="audio-page"><Link className="audio-back" href={collection.href}>Back to {collection.title}</Link><article className="audio-panel"><h1>{guide.title}</h1><p>{guide.intro}</p><ol>{guide.steps.map(step=><li key={step}><p>{step}</p></li>)}</ol><h2>Check the result</h2><p>{guide.check}</p>{collection.guides.filter(g=>g.slug!==slug).map(g=><p key={g.slug}><Link className="audio-back" href={'/utilities/qr-guides/'+g.slug}>{g.title}</Link></p>)}</article></main></SiteFrame>;
}
