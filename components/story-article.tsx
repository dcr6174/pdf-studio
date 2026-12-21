import Link from '@/components/browser-link';
import {AUTHOR_BIO,authorNode} from '@/lib/site-author';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {RelatedTools} from '@/components/related-tools';
import {articles,type Article} from '@/lib/articles';

/** First-person builder notes. A paragraph that starts with "> " is a short, punchy beat shown on its own line. */
export function StoryArticle({article:a}:{article:Article}){
 const published=a.published||'2026-12-08',updated=a.updated||published;
 const schema={'@context':'https://schema.org','@type':'Article',headline:a.title,description:a.summary,datePublished:published,dateModified:updated,author:authorNode(),mainEntityOfPage:'https://pdf-studio.in/blog/'+a.slug};
 const series=a.series;
 const next=series?articles.find(b=>b.series?.name===series.name&&b.series.part===series.part+1):undefined;
 return <div className="blog-shell"><SiteHeader/><main className="blog-main tool-guide-main story-main">
  <nav aria-label="Breadcrumb"><Link href="/">PDF Studio</Link> / <Link href="/blog">Blog</Link> / {a.category}</nav>
  <article>
   <header>
    <p className="guide-byline">{series?series.name+' · Part '+series.part:a.category} · By PDF Studio<br/>Published <time dateTime={published}>{new Date(published+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</time></p><p className="guide-byline"><b>PDF Studio</b> · {AUTHOR_BIO} <Link href="/about">About PDF Studio</Link></p>
    <h1>{a.title}</h1><p className="blog-intro">{a.summary}</p>
   </header>
   {a.sections?.map((s,i)=><section key={i}><h2>{s.heading}</h2>{s.paragraphs.map((p,j)=>p.startsWith('> ')?<p key={j} className="story-beat"><strong>{p.slice(2)}</strong></p>:<p key={j}>{p}</p>)}</section>)}
   {series?.nextHook&&<aside className="guide-limit"><strong>{next?'Next in the series':'Coming next'}</strong><p>{next?<Link href={'/blog/'+next.slug}>{next.title}</Link>:series.nextTitle}</p><p>{series.nextHook}</p></aside>}
   <Link className="guide-cta" href={'/tools/'+a.tool}>{a.cta||'Try the tool →'}</Link>
   <RelatedTools article={a}/>
   <p className="guide-byline">Your files stay on your device while you use these tools. <Link href="/privacy">Privacy and local storage →</Link></p>
  </article>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
 </main><SiteFooter/></div>;
}
