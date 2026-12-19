import {toolFor} from '@/lib/merge-guide/routes';
import {ToolLanguages,toolAlternates} from '@/components/local-tools/languages';
import {socialCard} from '@/lib/social-card';
import Link from '@/components/browser-link';
import {CreativePdfWorkspace} from '@/components/creative-pdf-workspace';
import {LabVisualStudio} from '@/components/lab-visual-studio';
import '@/app/lab/lab.css';
import {canonicalToolRoutes} from '@/lib/canonical-routes';
import {redirect} from 'next/navigation';
import {toolMeta,fullTitle} from '@/lib/seo-meta';
import {conversionGuides} from '@/lib/conversion-guides';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import Studio from '@/app/page';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {OCRStudio} from '@/components/ocr-studio';
import {VerifySignatureStudio} from '@/components/verify-signature-studio';
import {HandwritingStudio} from '@/components/handwriting-studio';
import '@/app/creative/creative.css';
import {seoPages} from '@/lib/seo-tools';
import {PdfToolPage} from '@/components/pdf-tool-page';
import {NEW_TOOL_IDS} from '@/lib/new-tools/ids';
import {toolGuidance} from '@/lib/tool-guidance';
import {newToolGenericFaq} from '@/lib/page-faq';
import {ToolInstructions,toolContent} from '@/components/tool-instructions';
import {ToolSponsorSlot} from '@/components/tool-sponsor-slot';
import {AFFILIATE_TOOL_SLUGS} from '@/lib/advertising';

/** Size-target landing pages open the compressor with its limit already set; the engine then tries stronger settings until the file fits. */
const compressTargets:Record<string,string>={'compress-pdf-to-50kb':'50','compress-pdf-to-100kb':'100','compress-pdf-to-200kb':'200'};

export function generateStaticParams(){return [...seoPages,...conversionGuides].map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params, t=[...seoPages,...conversionGuides].find(t=>t.slug===slug);if(!t)return {};
 const localized=toolFor('/tools/'+slug);
 const image={url:socialCard(t.slug),width:1200,height:630,alt:t.title+' — PDF Studio'};
 const meta=toolMeta[slug]??{title:t.title+('id' in t?' — Free Online':''),description:t.intro};
 return {title:{absolute:fullTitle(meta.title)},description:meta.description,alternates:localized?toolAlternates(localized,'en'):{canonical:'/tools/'+t.slug},twitter:{card:'summary_large_image',images:[image.url],title:fullTitle(meta.title),description:meta.description},openGraph:{images:[image],title:fullTitle(meta.title),description:meta.description,url:'https://pdf-studio.in/tools/'+t.slug}};
}
export default async function ToolPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;if(canonicalToolRoutes[slug])redirect('/tools/'+canonicalToolRoutes[slug]);const conversion=conversionGuides.find(g=>g.slug===slug);if(conversion)redirect('/guides/'+slug);const t=seoPages.find(t=>t.slug===slug);if(!t)notFound();
 const url='https://pdf-studio.in/tools/'+t.slug;
 const standalone=NEW_TOOL_IDS.includes(t.id);
 const content=standalone?undefined:toolContent(t);
 const faq:[string,string][]|undefined=standalone?[...toolGuidance[t.id].faq,...newToolGenericFaq]:content?.faq;
 const schema={"@context":"https://schema.org","@graph":[
  {"@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:'PDF Studio',item:'https://pdf-studio.in/'},{"@type":"ListItem",position:2,name:t.title,item:url}]},
  {"@type":"WebApplication",name:t.title+' | PDF Studio',url,description:t.intro,applicationCategory:'UtilitiesApplication',operatingSystem:'Web browser',browserRequirements:'JavaScript enabled; a modern browser',offers:{"@type":"Offer",price:'0',priceCurrency:'INR'}},
  ...(content?[{"@type":"HowTo",name:t.heading,description:t.intro,step:content.guidance.steps.map((text,i)=>({"@type":"HowToStep",position:i+1,name:'Step '+(i+1),text}))}]:[]),
 ...(faq?[{"@type":"FAQPage",mainEntity:faq.map(([name,text])=>({"@type":"Question",name,acceptedAnswer:{"@type":"Answer",text}}))}]:[]),
 ]};
 const localized=toolFor('/tools/'+slug);
 return <div className="tool-page">
  {localized&&<ToolLanguages id={localized}/>}
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
  {standalone?<PdfToolPage id={t.id}/>:t.id==='pdf-to-handwriting'?<div className="creative-shell"><SiteHeader/><HandwritingStudio mode="pdf-to-handwriting"/><ToolInstructions t={t}/></div>:['cut-collect','fold-lab','attachment-map'].includes(t.id)?<><CreativePdfWorkspace mode={t.id as 'cut-collect'|'fold-lab'|'attachment-map'}/><ToolInstructions t={t}/></>:t.id==='sketch-pdf'?<div className="creative-shell"><SiteHeader/><LabVisualStudio mode="sketch-pdf" mainTool/><ToolInstructions t={t}/></div>:t.id==='verify-signature'?<VerifySignatureStudio/>:t.id==='ocr'?<><SiteHeader/><OCRStudio/><ToolInstructions t={t}/><SiteFooter tool="Searchable PDF"/></>:<Studio initialTool={t.id} initialHeading={t.title} initialActionLabel={t.slug==='delete-pdf-pages'?'Delete pages & download':undefined} initialPageAction={t.slug==='delete-pdf-pages'?'delete':undefined} initialOptions={compressTargets[t.slug]?{compressTarget:compressTargets[t.slug]}:undefined} guide={<>{<ToolInstructions t={t}/>}{AFFILIATE_TOOL_SLUGS.includes(t.slug)&&<ToolSponsorSlot/>}</>}/>}
  {t.id==='xlsx'&&<aside className="tool-instructions" aria-label="Review PDF tables"><h2>Need to check your columns first?</h2><p><Link href="/utilities/pdf-table-region-review">Open PDF Table Review by Region</Link> to choose the exact table area, review the rows, and export a spreadsheet with numbers you can total.</p></aside>}
  {['pdf-to-handwriting','edit','watermark','sketch-pdf','cut-collect','fold-lab','attachment-map'].includes(t.id)&&<SiteFooter tool={t.title}/>}
 </div>;
}
