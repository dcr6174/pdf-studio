import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {qrGeneratorGuides} from '@/lib/qr-generator-info';
import {qrScannerGuides} from '@/lib/qr-scanner';
import {pageMeta} from '@/lib/page-meta';
import {notFound} from 'next/navigation';
import '@/components/audio-studio.css';

const guides=[...qrScannerGuides,...qrGeneratorGuides];
export function generateStaticParams(){return guides.map(g=>({slug:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,guide=guides.find(g=>g.slug===slug);
 return guide?pageMeta('/utilities/qr-guides/'+slug,guide.title,guide.intro):{};
}
export default async function QrGuide({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,guide=guides.find(g=>g.slug===slug);
 if(!guide)notFound();
 const generate=qrGeneratorGuides.some(g=>g.slug===slug), pair=generate?qrGeneratorGuides:qrScannerGuides;
 return <SiteFrame><main className="audio-page"><Link className="audio-back" href={generate?"/utilities/qr-generator":"/utilities/qr-scanner"}>{generate?"Back to QR Code Generator":"Back to QR Code Scanner"}</Link><article className="audio-panel"><h1>{guide.title}</h1><p>{guide.intro}</p><ol>{guide.steps.map(step=><li key={step}><p>{step}</p></li>)}</ol><h2>Check the result</h2><p>{guide.check}</p>{pair.filter(g=>g.slug!==slug).map(g=><p key={g.slug}><Link className="audio-back" href={'/utilities/qr-guides/'+g.slug}>{g.title}</Link></p>)}</article></main></SiteFrame>;
}
