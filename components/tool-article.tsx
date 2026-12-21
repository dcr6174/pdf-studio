import Image from '@/components/browser-image';
import Link from '@/components/browser-link';
import {AUTHOR_BIO,authorNode} from '@/lib/site-author';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {BuddyGuideStory} from '@/components/buddy-guide-story';
import {ToolArticleHero} from '@/components/tool-article-hero';
import {VerifiedWorkedExample} from '@/components/verified-worked-example';
import {tools} from '@/lib/tools';
import {articles,type Article} from '@/lib/articles';
import {RelatedTools} from '@/components/related-tools';

export function ToolArticle({article:a}:{article:Article}){
 const related=articles.filter(b=>b.slug!==a.slug&&b.toolId===a.toolId).slice(0,3);
 const published=a.published||'2026-10-07',updated=a.updated||published;
 const schema={'@context':'https://schema.org','@type':'Article',headline:a.title,description:a.summary,datePublished:published,dateModified:updated,author:authorNode(),mainEntityOfPage:'https://pdf-studio.in/blog/'+a.slug};
 return <div className="blog-shell"><SiteHeader/><main className="blog-main tool-guide-main">
  <nav aria-label="Breadcrumb"><Link href="/">PDF Studio</Link> / <Link href="/blog">Blog</Link> / {a.category}</nav>
  <article>
   <header>
    <section id="questions"><h2>Questions</h2><div className="guide-faq">{a.faq?.map((f,i)=><details key={i}><summary>{f.question}</summary><p>{f.answer}</p></details>)}</div><Link className="guide-cta" href={'/tools/'+a.tool}>{a.cta||'Try the tool →'}</Link></section>
   <p className="guide-byline">{a.category} · {a.intent||'Practical guide'} · By PDF Studio<br/>{published!==updated&&<>Published <time dateTime={published}>{new Date(published+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</time> · </>}Updated <time dateTime={updated}>{new Date(updated+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</time></p><p className="guide-byline"><b>PDF Studio</b> · {AUTHOR_BIO} <Link href="/about">About PDF Studio</Link></p>
    <h1>{a.title}</h1><p className="blog-intro">{a.summary}</p>
    <Link className="guide-cta" href={'/tools/'+a.tool}>{a.cta||'Open the tool →'}</Link>
   </header>
   <ToolArticleHero id={a.toolId||''} input={a.hero?.input||'Your source document'} output={a.hero?.output||a.title}/>
   <nav className="guide-contents" aria-label="Article contents">
    <Link href="#steps">Steps</Link>
    <Link href={a.workedExample?'#worked-example':a.evidence?'#tested-example':'#example'}>{a.workedExample?'Reproducible example':a.evidence?'Checked example':'Practical explanation'}</Link>
    <Link href="#buddy-story">Buddy’s story</Link><Link href="#checks">Check the result</Link><Link href="#questions">Questions</Link>
   </nav>
   <section id="steps"><h2>Follow these steps</h2><ol className="guide-steps">{a.steps.map((s,i)=><li key={i}>{s}</li>)}</ol></section>
   <div id="example">{a.sections?.map((s,i)=><section key={i}><h2>{s.heading}</h2>{s.paragraphs.map((p,j)=><p key={j}>{p}</p>)}</section>)}</div>
   {a.workedExample&&<><VerifiedWorkedExample example={a.workedExample}/><Link className="guide-cta" href={'/tools/'+a.tool}>{a.cta||'Try the tool →'}</Link></>}
   {a.evidence&&<section id="tested-example">
    <h2>A checked example you can try</h2><p>{a.evidence.check}</p>
    <p className="guide-byline">Tested {a.evidence.date} · {a.evidence.environment}<br/>{a.evidence.scope}</p>
    {a.evidence.preview&&<div className="guide-proof-grid">
     <figure><Image src={a.evidence.preview.input} width="460" height="650" loading="lazy" alt="First page of the exact synthetic input"/><figcaption>Input · first page</figcaption></figure>
     <figure><Image src={a.evidence.preview.output} width="460" height="650" loading="lazy" alt="First page rendered from the checked output"/><figcaption>Output · first page</figcaption></figure>
    </div>}
    <div className="guide-sample-links"><a href={a.evidence.input} download>Download the input PDF</a>{a.evidence.inputs?.map(f=><a key={f.href} href={f.href} download>{f.label}</a>)}<a href={a.evidence.output} download>Download the checked result</a></div>
    <details className="guide-test-settings"><summary>Settings used in this engine check</summary><dl>{Object.entries(a.evidence.options).filter(([,v])=>v!==''&&!(typeof v==='object'&&Object.keys(v as object).length===0)).map(([key,v])=><div key={key}><dt>{key}</dt><dd>{typeof v==='object'?JSON.stringify(v):String(v)}</dd></div>)}</dl></details>
   </section>}
   <div id="buddy-story"><BuddyGuideStory toolId={a.toolId} steps={a.steps} check={a.check} toolName={tools.find(t=>t.id===a.toolId)?.name||'This PDF task'}/></div>
   {a.workedExample&&<Link className="guide-cta" href={'/tools/'+a.tool}>{a.cta||'Try the tool →'}</Link>}
   <section id="checks"><h2>Check the result</h2><p>{a.check}</p><aside className="guide-limit"><strong>Know the limits</strong><p>{a.limit}</p></aside><p>Keep the original. When this task produces a file, reopen the download in the application where you will use it and inspect the affected pages. An illustration explains the operation; it is not a recorded processing test.</p></section>
   <section><h2>Practical tips</h2><ul className="guide-tips">{a.tips?.map((t,i)=><li key={i}>{t}</li>)}</ul></section>
   
   <RelatedTools article={a}/>
   {related.length>0&&<section><h2>More about this tool</h2><ul className="guide-related">{related.map(b=><li key={b.slug}><Link href={'/blog/'+b.slug}>{b.title}</Link></li>)}</ul></section>}
   <p className="guide-byline">Guides and examples stay here; the action page stays focused on your document. <Link href="/privacy">Privacy and local storage →</Link></p>
  </article>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
 </main><SiteFooter/></div>;
}
