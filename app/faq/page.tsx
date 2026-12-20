import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {PDF_TOOL_COUNT} from '@/lib/tools';
export const metadata=pageMeta('/faq','PDF Studio FAQ','Answers about free PDF tools, local processing, OCR, editing and downloads.');
/** One list feeds the visible answers and the FAQPage markup, so they cannot drift. */
const faqs=[
 {question:'Is PDF Studio free?',answer:'Core tools require no account, subscription or installation and add no watermark.'},
 {question:'Are my documents uploaded?',answer:'Document processing runs in your browser. Saved files and drafts remain in this browser. See Privacy for storage, usage analytics and browser voice-service details.'},
 {question:'Can I edit a scan?',answer:'Run OCR first and review the recognized text. Existing-text editing needs supported selectable text and has font and layout limitations.'},
 {question:'Why is my output larger?',answer:'Image-based tools rebuild pages as images and can enlarge small text PDFs. Compression keeps the smaller source when its tested result grows. A requested target size is best effort; the result reports whether the target was met.'},
 {question:'Does the site work offline?',answer:'Offline operation is not guaranteed. Fonts, libraries and OCR models may need a network connection.'},
 {question:'Where is my download?',answer:'On the result page, choose Download and check your browser downloads. Save to My files is separate browser storage.'}
];
const schema={'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqs.map(({question,answer})=>({'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}}))};
export default function FAQ(){return <SiteFrame><main className="seo-page"><h1>Common questions</h1>{faqs.map(({question,answer})=><section key={question}><h2>{question}</h2><p>{answer}</p></section>)}<p><Link href="/help">More help</Link> · <Link href="/tools">Browse all {PDF_TOOL_COUNT} PDF tools</Link> · <Link href="/privacy">Privacy</Link></p><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/></main></SiteFrame>;}
