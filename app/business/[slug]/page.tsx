import {InvoiceStudio} from '@/components/invoice-studio';
import {notFound} from 'next/navigation';
import {BusinessDocumentWorkspace} from '@/components/business-document-workspace';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {businessDocuments,getBusinessDocument} from '@/lib/business-documents';
import '../business.css';

export function generateStaticParams(){return businessDocuments.map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const t=getBusinessDocument((await params).slug);return t?pageMeta('/business/'+t.slug,t.title+' — PDF Studio',t.description):{};}
export default async function BusinessToolPage({params}:{params:Promise<{slug:string}>}){const t=getBusinessDocument((await params).slug);if(!t)notFound();return <SiteFrame>{t.slug==='invoice'?<InvoiceStudio/>:<BusinessDocumentWorkspace slug={t.slug} key={t.slug}/>}</SiteFrame>;}
