import Link from '@/components/browser-link';
import {tools,PDF_TOOL_COUNT} from '@/lib/tools';
import {seoTools} from '@/lib/seo-tools';
import {imageTools} from '@/lib/image-tools';
import {articles,type Article} from '@/lib/articles';
import {isRetiredToolPath} from '@/lib/retired-tool-paths';

const spread=(s:string)=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h;};

/** Lab tools worth linking from a PDF task. Slugs are looked up in the live Lab catalogue, so a rename drops the link instead of breaking it. */
const labByTool:Record<string,string[]>={
 'pdf-to-jpg':['image-compressor','image-resizer'],'pdf-to-png':['image-compressor','image-resizer'],'pdf-to-webp':['image-to-webp','image-compressor'],
 'images-to-pdf':['image-compressor','image-resizer'],'scan-to-pdf':['image-adjustments','image-compressor'],
 'compress-pdf':['image-size-reducer','image-compressor'],'compress-pdf-to-100kb':['image-size-reducer','image-compressor'],
 'sign-pdf':['signature-cleaner'],'remove-pdf-metadata':['image-metadata-remover'],'privacy-scanner':['image-metadata-remover'],
 'redact-pdf':['image-blur','image-pixelate'],'grayscale-pdf':['image-grayscale'],'add-watermark':['image-watermark'],
};

/**
 * Internal links to other tools in the same category, built from the live catalogue so new tools show up
 * without editing any article. Tools that have no guide yet come first, so they get links from the blog too.
 * The count comes from PDF_TOOL_COUNT and is never typed into copy.
 */
export function RelatedTools({article:a}:{article:Pick<Article,'slug'|'tool'|'toolId'>}){
 const group=tools.find(t=>t.id===a.toolId)?.group;
 const guided=new Set(articles.map(b=>b.tool));
 const picks=group?seoTools
  .filter(t=>t.group===group&&t.slug!==a.tool&&t.id!==a.toolId&&!t.slug.startsWith('compress-pdf-to-')&&!isRetiredToolPath('/tools/'+t.slug))
  .map(t=>({t,k:(guided.has(t.slug)?1:0)*1e10+spread(a.slug+t.slug)}))
  .sort((x,y)=>x.k-y.k).slice(0,4).map(x=>x.t):[];
 const lab=(labByTool[a.tool]||[]).map(s=>imageTools.find(t=>t.slug===s)).filter((t):t is NonNullable<typeof t>=>!!t&&!isRetiredToolPath('/lab/'+t.slug));
 if(!picks.length&&!lab.length)return null;
 return <section aria-labelledby="related-tools"><h2 id="related-tools">Related tools</h2>
  {picks.length>0&&<ul className="guide-related">{picks.map(t=><li key={t.slug}><Link href={'/tools/'+t.slug}>{t.title}</Link>: {t.heading}</li>)}</ul>}
  {lab.length>0&&<><p>Working with the pictures inside or around your PDF? These free Lab tools also run in your browser.</p><ul className="guide-related">{lab.map(t=><li key={t.slug}><Link href={'/lab/'+t.slug}>{t.title}</Link>: {t.description}</li>)}</ul></>}
  <p><Link href="/tools">Browse all {PDF_TOOL_COUNT} PDF tools →</Link> · <Link href="/utilities">Everyday utilities →</Link> · <Link href="/lab">Lab</Link></p>
 </section>;
}
