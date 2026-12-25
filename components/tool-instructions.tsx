import Link from '@/components/browser-link';
import {searchGuidance} from '@/lib/search-guidance';
import {toolGuidance} from '@/lib/tool-guidance';
import {studioGenericFaq} from '@/lib/page-faq';
import {inspectorHref,inspectorLabel,preflightFor} from '@/lib/tool-preflight';
import type {seoPages} from '@/lib/seo-tools';

export type SeoPage=(typeof seoPages)[number];

/** One content source for the visible tool-page section and its JSON-LD, so the two never drift. */
export function toolContent(t:SeoPage){
 const guidance=searchGuidance[t.slug]??toolGuidance[t.id];
 // Keep every question: the tool's own first, then the standard three (plus a tool-specific extra where one exists).
 const faq=([...guidance.faq,...studioGenericFaq(t.id)] as [string,string][]);
 return {guidance,faq};
}

/** Server-rendered primer under each Studio tool: answers the searcher's worry, then shows steps, checks and questions. */
export function ToolInstructions({t}:{t:SeoPage}){
 const {guidance,faq}=toolContent(t);
 return <section className="tool-instructions" aria-labelledby="tool-about-title">
  <nav aria-label="Breadcrumb"><Link href="/">PDF Studio</Link> / <span>{t.title}</span></nav>
  <h2 id="tool-about-title">{t.heading}</h2>
  <p>{t.intro}</p>
  {preflightFor(t.id)&&<p className="tool-preflight"><b>Before you start.</b> {preflightFor(t.id)} <Link href={inspectorHref}>Check the file first in {inspectorLabel}</Link>.</p>}
  {/* On a phone these three blocks are most of the page below the tool, and they are
      read once at most. Each folds to its heading below 600 px and stays open above it,
      where the room exists. */}
  <details className="ti-block">
   <summary><span>How it works</span></summary>
   <ol>{guidance.steps.map(step=><li key={step}>{step}</li>)}</ol>
   <p>{t.detail}</p>
  </details>
  <details className="ti-block">
   <summary><span>When to use this tool</span></summary>
   <p>{guidance.useCase}</p>
  </details>
  <details className="ti-block">
   <summary><span>What to check before sharing</span></summary>
   <p>{guidance.checks}</p>
  </details>
  <h3>Common questions</h3>
  <div className="tool-faq">{faq.map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
  {t.slug==='pdf-workflows'&&<p><Link href="/tools/universal-automation">Need branches for mixed files? Try Universal Automation.</Link></p>}
  <p className="tool-test-file"><Link href="/test-files">Want a sample to try this on? The test file library has an input for this tool.</Link></p>
  <p className="back-to-tool"><Link className="secondary" href={'/guides/'+t.slug}>Read the full {t.title} guide</Link></p>
 </section>;
}
