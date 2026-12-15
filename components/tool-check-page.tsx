import type {ReactNode} from 'react';
import {StudioGlyph} from '@/components/studio-glyph';
import Link from '@/components/browser-link';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {utilityWorkedGuides} from '@/lib/utility-worked-guides';
import {isRetiredPath} from '@/lib/retired-catalogue';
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
 const guides=utilityWorkedGuides
  .filter(guide=>guide.tool===copy.slug&&!isRetiredPath('/utilities/guides/'+guide.slug))
  .map(guide=>({href:'/utilities/guides/'+guide.slug,title:guide.title}));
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
    {copy.related.length>0&&<><h3>Related tools</h3>
     <ul className="np-related">{copy.related.map(item=><li key={item.href}><Link href={item.href}>{item.title}</Link><span>{item.description}</span></li>)}</ul></>}
    {guides.length>0&&<details>
     <summary>Worked guides ({guides.length})</summary>
     <ul className="np-related" aria-label="Worked guides for this checker">{guides.map(guide=><li key={guide.href}><Link href={guide.href}>{guide.title}</Link></li>)}</ul>
    </details>}
    {copy.faq.length>0&&<><h3>Frequently asked questions</h3>
     {copy.faq.map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</>}
   </section>
  </main>
  <SiteFooter tool={copy.title}/>
 </div>;
}
