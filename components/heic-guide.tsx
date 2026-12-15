import type {Metadata} from 'next';
import Link from '@/components/browser-link';
import {ArrowRight,BookOpen} from 'lucide-react';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {pageMeta} from '@/lib/page-meta';
import '@/app/pdf-tool-page.css';
import '@/app/tool-check.css';

export type HeicGuideCopy={
 slug:string;
 title:string;
 description:string;
 intro:string;
 toolHref:string;
 toolLabel:string;
 steps:string[];
 check:string;
 limits:string;
 faq:[string,string][];
 sibling:{href:string;title:string};
};

export function heicGuideMeta(copy:HeicGuideCopy):Metadata{
 return pageMeta('/guides/'+copy.slug,copy.title,copy.description);
}

/** A step-by-step guide page for a standalone tool, in the same shell as the tool it explains. */
export function HeicGuidePage({copy}:{copy:HeicGuideCopy}){
 return <div className="studio-shell np-shell">
  <SiteHeader/>
  <main className="content np-main">
   <div className="tool-heading np-heading">
    <h1><BookOpen size={36} aria-hidden="true"/>{copy.title}</h1>
    <p>{copy.description}</p>
   </div>
   <section className="np-about">
    <p>{copy.intro}</p>
    <h2>Step by step</h2>
    <ol>{copy.steps.map(step=><li key={step}>{step}</li>)}</ol>
    <p><Link className="np-open" href={copy.toolHref}>{copy.toolLabel} <ArrowRight size={17} aria-hidden="true"/></Link></p>
    <h2>What to check in the result</h2>
    <p>{copy.check}</p>
    <h2>What it does not do</h2>
    <p>{copy.limits}</p>
    <h2>Frequently asked questions</h2>
    {copy.faq.map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
    <h2>Another guide</h2>
    <ul className="np-related"><li><Link href={copy.sibling.href}>{copy.sibling.title}</Link><span>The other half of the same job.</span></li></ul>
   </section>
  </main>
  <SiteFooter tool="PDF Studio"/>
 </div>;
}
