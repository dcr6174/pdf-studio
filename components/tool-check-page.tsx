import type {ReactNode} from 'react';
import {StudioGlyph} from '@/components/studio-glyph';
import Link from '@/components/browser-link';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {UtilityExamples} from './utility-examples';
import {isLiveUtilityPath} from '@/lib/utility-link-policy';
import '@/app/pdf-tool-page.css';
import '@/app/tool-check.css';

export type CheckRelated={href:string;title:string;description:string};
export type CheckPageCopy={
 slug:string;
 title:string;
 subtitle:string;
 heading:string;
 intro:string;
 steps:string[];
 detail:string;
 checks:string;
 related:CheckRelated[];
 faq:[string,string][];
};

/**
 * The shell every stored-property check page shares: the same hero, cards, spacing
 * and type scale as the standalone PDF tools, so a check page reads as one of them.
 */
export function ToolCheckPage({copy,children}:{copy:CheckPageCopy;children:ReactNode}){
 const page=copy.slug==='pdf-inspector'?'/tools/pdf-inspector':copy.slug==='audio-inspector'?'/media/audio-inspector':'/utilities/'+copy.slug;
 // A related link is authored content; drop any that now answers a redirect or 410.
 const related=copy.related.filter(item=>isLiveUtilityPath(item.href));
 return <div className="studio-shell np-shell">
  <SiteHeader/>
  <main className="content np-main">
   <div className="tool-heading np-heading">
    <h1><StudioGlyph id={copy.slug} size={42}/>{copy.title}</h1>
    <p>{copy.subtitle}</p>
   </div>
   {children}
   <section className="np-about" aria-labelledby="check-about">
    <h2 id="check-about">{copy.heading}</h2>
    <p>{copy.intro}</p>
    <h3>How it works</h3>
    <ol>{copy.steps.map(step=><li key={step}>{step}</li>)}</ol>
    <p>{copy.detail}</p>
    <h3>What each check reports</h3>
    <p>{copy.checks}</p>
    {related.length>0&&<><h3>Related tools</h3>
     <ul className="np-related">{related.map(item=><li key={item.href}><Link href={item.href}>{item.title}</Link><span>{item.description}</span></li>)}</ul></>}
    <UtilityExamples page={page}/>
    {copy.faq.length>0&&<><h3>Frequently asked questions</h3>
     {copy.faq.map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</>}
   </section>
  </main>
  <SiteFooter tool={copy.title}/>
 </div>;
}
