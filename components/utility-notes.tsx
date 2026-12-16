import {StudioGlyph} from './studio-glyph';
import {ArrowUpRight,ChevronDown,BookOpen} from 'lucide-react';
import Link from '@/components/browser-link';
import {utilityWorkedGuides} from '@/lib/utility-worked-guides';
import {seoPages} from '@/lib/seo-tools';
import {everydayTools,getEverydayTool,runEverydayTool,type Utility} from '@/lib/everyday-tools';
import {fileTools,getFileTool,type FileUtility} from '@/lib/file-tools';
import {isRetiredToolPath} from '@/lib/retired-tool-paths';
import {isLiveUtilityPath} from '@/lib/utility-link-policy';

type UtilityRow=Utility|FileUtility;
type Card={href:string;title:string;description:string};
const clip=(text:string,limit:number)=>text.length>limit?text.slice(0,limit).trimEnd()+'…':text;
const card=(t:UtilityRow):Card=>({href:'/utilities/'+t.slug,title:t.title,description:t.description});
const pdfCard=(slug:string):Card[]=>{const t=seoPages.find(p=>p.slug===slug);return t?[{href:'/tools/'+t.slug,title:t.title,description:t.heading}]:[];};
// Reuse catalogue indexes across requests and score each candidate once.
const byCategory=new Map<string,UtilityRow[]>();
for (const entry of [...everydayTools,...fileTools]) {
 const category=byCategory.get(entry.category)??[];
 category.push(entry);
 byCategory.set(entry.category,category);
}
const guidesByTool=new Map<string, (typeof utilityWorkedGuides)[number][]>();
for (const guide of utilityWorkedGuides) {
 const rows=guidesByTool.get(guide.tool)??[];
 rows.push(guide);
 guidesByTool.set(guide.tool,rows);
}
function pickRelated(tool:UtilityRow):UtilityRow[]{
 const scoped=tool.slug.startsWith('print-')||('printFields' in tool&&!!tool.printFields);
 const groups=[
  ['pdf-table-region-review','pdf-searchability-check','csv-to-xlsx-literal','attachment-size-budget'],
  ['browser-support-report','webcam-test','css-viewport-unit-calculator','color-contrast'],
  ['split-pdf-by-size-limit','application-upload-check','pdf-searchability-check'],
  ['doorway-fit-planner','moving-box-finder','rental-condition-photo-report'],
  ['lost-pet-flyer','pet-sitter-handoff-sheet','contact-duplicate-review','moving-box-finder','return-warranty-desk'],
  ['chronological-photo-copies','jpeg-exif-audit','jpeg-encoding-inspector','attachment-size-budget'],
  ['contact-duplicate-review','vcard-sharing-copy','vcard-contacts-to-json','browser-support-report'],
  ['screen-uniformity-check','browser-support-report','color-contrast','webcam-test'],
 ['calendar-busy-time-snapshot','weekly-availability-overlap','return-warranty-desk','countdown-timer'],
 ['moving-box-finder','rental-condition-photo-report','freezer-label-maker','return-warranty-desk'],
 ['recording-timestamp-notebook','timed-caption-editor','subtitle-transcript','subtitle-timing-report'],
 ['whatsapp-text-export-reader','text-difference','html-to-text','text-file-line-ending-audit'],
  ['invoice-payment-mapper','invoice-aging-snapshot','csv-select-columns','billable-session-summary'],
  ['screenshot-redactor','png-metadata-audit','file-signature','image-compare'],
  ['freezer-label-maker','pantry-use-first-list','multi-recipe-shopping-list','recipe-scale-exact'],
  ['return-warranty-desk','days-between','event-countdown','pantry-use-first-list'],
  ['timed-caption-editor','subtitle-timing-report','subtitle-transcript','srt-to-vtt'],
  ['html-to-text','html-to-pdf','html-snippet-to-markdown','html-table-grid-to-csv'],
  ['dice-roller','random-number','random-name-picker','permutations'],
  ['html-to-pdf','docx-structured-to-pdf','pptx-text-to-pdf','docx-to-markdown'],
  ['countdown-timer','pomodoro-timer','event-countdown','lap-stopwatch'],
  ['age-calculator','days-between','add-days','day-of-week'],
  ['webcam-test','qr-scanner','image-compare','keyboard-inspector'],
  ['dtmf-tone-generator','stereo-tone-pair','frequency-sweep','metronome'],
  ['docx','docx-structured-to-pdf','docx-to-markdown','docx-page-setup-audit','pdf-print-bleed-audit'],
  ['webvtt', 'srt-to-vtt', 'subtitle-transcript', 'subtitle-timing-report'],
  ['json', 'json-structural-diff', 'json-duplicate-key-audit','json-formatter','json-validator','json-minifier','csv-to-json'],
  ['csv', 'csv-to-json','csv-pivot-count','csv-unpivot-columns','csv-deduplicate-by-keys'],
  ['subtitle', 'subtitle-transcript','subtitle-timing-report','srt-to-vtt','vtt-to-srt'],
  ['file', 'find-duplicate-files','file-compare','file-signature','file-information'],
  ['image', 'attachment-size-budget','file-signature','find-duplicate-files'],
 ];
 const matched=groups.find(([prefix])=>tool.slug.startsWith(prefix)||prefix==='file'&&['find-duplicate-files','attachment-size-budget'].includes(tool.slug));
 const candidates=matched?.slice(1).map(key=>getEverydayTool(key)??getFileTool(key)).filter((t):t is UtilityRow=>!!t)??[];
 const category=tool.category==='Files'?fileTools:byCategory.get(tool.category)??[];
 const words=new Set(tool.slug.split('-').filter(x=>x.length>2));
 const score=(slug:string)=>slug.split('-').filter(x=>words.has(x)).length;
 const byRelevance=category.filter(t=>!scoped||('printFields' in t&&t.printFields))
  .map(entry=>({entry,score:score(entry.slug)}))
  .sort((a,b)=>b.score-a.score).map(row=>row.entry);
 const seen=new Set([tool.slug]);
 return [...candidates,...byRelevance].filter(t=>{if(seen.has(t.slug))return false;if(!isLiveUtilityPath('/utilities/'+t.slug))return false;seen.add(t.slug);return true;}).slice(0,3);
}
function CardGroup({items}:{items:Card[]}){
 return <ul className="utility-link-grid">{items.map(t=><li key={t.href}><Link className="utility-link-card" href={t.href}>
  {t.href.includes('/guides/')?<BookOpen size={22} aria-hidden="true"/>:<StudioGlyph id={t.href.split('/').pop()!} size={32}/>}
  <span className="utility-link-label">{t.title}<ArrowUpRight size={17} aria-hidden="true"/></span>
  <span className="utility-link-description">{clip(t.description,135)}</span>
 </Link></li>)}</ul>;
}

/** Navigation appears as real links before optional help; the action panel stays separate. */
export async function UtilityNotes({tool}:{tool:UtilityRow}){
 const related=pickRelated(tool);
 const workedGuides=(guidesByTool.get(tool.slug)??[]).filter(g=>isLiveUtilityPath('/utilities/guides/'+g.slug));
 let output='';
 // These action panels have their own instructions or quick samples; the generic
 // "Try sample" directions do not apply to them.
 const hasOwnExampleUi=['doorway-fit-planner','lost-pet-flyer','split-pdf-by-size-limit','pet-sitter-handoff-sheet','chronological-photo-copies','contact-duplicate-review','screen-uniformity-check','browser-support-report','calendar-busy-time-snapshot','moving-box-finder','recording-timestamp-notebook','whatsapp-text-export-reader','invoice-payment-mapper','screenshot-redactor','freezer-label-maker','pdf-table-region-review','return-warranty-desk','timed-caption-editor','application-upload-check','rental-condition-photo-report','roommate-utility-split','pantry-use-first-list','dice-roller','countdown-timer','age-calculator','webcam-test','dtmf-tone-generator'].includes(tool.slug);
 if(!hasOwnExampleUi&&'label' in tool)try{output=String(await runEverydayTool(tool.slug,tool.sample)).trim();}catch{/* No example to show. */}
 const pdf=tool.slug==='invoice-payment-mapper'?[
  {href:'/business/invoice',title:'Create a new invoice',description:'Fill in customer and item details and make a separate invoice PDF.'},
 ]:tool.slug==='screenshot-redactor'?[
  {href:'/lab/image-metadata-remover',title:'Remove image metadata',description:'Remove supported image tags without covering visible content.'},
  ...pdfCard('redact-pdf'),
 ]:tool.slug==='html-to-pdf'?[...pdfCard('markdown-to-pdf'),...pdfCard('extract-text')]:tool.slug==='pptx-text-to-pdf'?[
  {href:'/guides/powerpoint-to-pdf',title:'Keep the original slide appearance',description:'Export a full-layout PDF in PowerPoint, then review it in PDF Studio.'},
  ...pdfCard('pdf-to-powerpoint'),
 ]:tool.slug==='docx-structured-to-pdf'?[
  {href:'/tools/word-to-pdf',title:'Create a plain text PDF from Word',description:'Use the separate text-only converter if you do not need headings or table layout.'},
 ]:tool.slug==='jpeg-exif-audit'?[
  {href:'/lab/image-metadata-remover',title:'Remove image metadata',description:'Make a separate copy with supported descriptive tags removed, then inspect it again.'},
 ]:tool.slug==='billable-session-summary'?[{href:'/business/invoice',title:'Create an invoice from reviewed amounts',description:'Enter the reviewed project totals and download a separate invoice.'}]:tool.category==='Text'?[...pdfCard('pdf-word-counter'),...pdfCard('extract-text')]:[];
 return <div className="utility-below">
  {related.length>0&&<nav className="utility-related-panel" aria-labelledby="utility-related-heading">
   <header><div><p className="everyday-kicker">Keep working</p><h2 id="utility-related-heading">Related tools</h2></div><Link className="utility-browse" href="/utilities">Browse all utilities <ArrowUpRight size={16} aria-hidden="true"/></Link></header>
   <CardGroup items={related.map(card)}/>
  </nav>}
  {pdf.length>0&&<nav className="utility-related-panel" aria-labelledby="utility-pdf-heading">
   <header><div><p className="everyday-kicker">PDF and Office</p><h2 id="utility-pdf-heading">Related PDF workflows</h2></div></header>
   <CardGroup items={pdf}/>
  </nav>}
  {workedGuides.length>0&&<nav className="utility-related-panel" aria-labelledby="utility-guides-heading">
   <header><div><p className="everyday-kicker">See how it works</p><h2 id="utility-guides-heading">Worked guides</h2></div></header>
   <CardGroup items={workedGuides.map(g=>({href:'/utilities/guides/'+g.slug,title:g.title,description:g.interpretation}))}/>
  </nav>}
  {output&&'label' in tool&&<details className="utility-example"><summary>See a worked example <ChevronDown size={18} aria-hidden="true"/></summary>
   <p><strong>{tool.label}:</strong> <code>{clip(tool.sample,300)}</code></p>
   <p><strong>Result:</strong></p><pre>{clip(output,500)}</pre>
   <p>Use Try sample above to load this example.</p>
  </details>}
  <nav className="utility-browse-strip" aria-label="More tool collections"><Link href="/tools">PDF tools <ArrowUpRight size={15} aria-hidden="true"/></Link><Link href="/lab">Image & creative tools <ArrowUpRight size={15} aria-hidden="true"/></Link><Link href="/media">Audio & video tools <ArrowUpRight size={15} aria-hidden="true"/></Link></nav>
 </div>;
}
