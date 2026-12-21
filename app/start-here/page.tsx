import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';

export const metadata=pageMeta('/start-here','Start here: find the right PDF tool','Ten common PDF problems, the tool that fixes each one, and the guide that walks through it.');

const problems:[string,string,string,string][]=[
 ['My PDF is too big to upload','Most portals cap the file size, and image-heavy pages are what push it over. Compress keeps text and links; the image modes shrink further by turning pages into pictures.','/tools/compress-pdf','/guides/compress-pdf'],
 ['My scan is sideways or upside down','Turn the page rather than the view: the rotation is saved inside the file, so the next reader sees it upright too.','/tools/rotate-pdf','/guides/rotate-pdf'],
 ['I cannot select or search the text','A scan is a picture of words. Recognition adds a text layer you can select and search, and keeps the page looking the same.','/tools/ocr-pdf','/guides/ocr-pdf'],
 ['The form will not let me type','If the fields are missing, the PDF is flat and there is nothing to fill. If the fields are there but locked, they were made read-only.','/tools/fill-pdf-forms','/guides/fill-pdf-forms'],
 ['I need to change a word in the PDF','Words that select like text can be replaced in place. A scanned page has to be recognised first, and that page is rebuilt as an image.','/tools/edit-pdf-text','/guides/edit-pdf-text'],
 ['I need to remove something private','Covering text with a shape leaves it in the file. Redaction rebuilds the pages so the content is gone, and Remove metadata clears the document properties.','/tools/redact-pdf','/guides/redact-pdf'],
 ['The pages are in the wrong order','Reorder, rotate, duplicate or delete pages in one workspace, then export the new order as a fresh PDF.','/tools/organize-pdf','/guides/organize-pdf'],
 ['I need one file from several','Combine the PDFs in the order you want them. If any file has fillable fields, choose whether to protect them or make them read-only.','/tools/merge-pdf','/guides/merge-pdf'],
 ['My signed PDF says it was changed','Check the signature before you rely on the document: the tool reports whether the bytes still match the signature and what name the certificate carries.','/tools/verify-pdf-signature','/guides/verify-pdf-signature'],
 ['The file will not open at all','Rebuild the page structure of a file that a reader refuses. It is worth trying on a damaged original, and it cannot promise every page survives.','/tools/resave-pdf','/guides/resave-pdf'],
];

export default function StartHere(){
 return <SiteFrame><main className="seo-page">
  <h1>Start here</h1>
  <p>Ten problems people bring to a PDF, the tool that fixes each one, and the guide that explains the steps. Every tool runs in your browser, needs no account and adds no watermark.</p>
  <p>If you are not sure what is wrong with the file, open it in <Link href="/tools/pdf-inspector">PDF Inspector</Link> first: it reports the structure, fonts, images and metadata.</p>
  {problems.map(([problem,why,tool,guide])=><section key={problem}>
   <h2>{problem}</h2>
   <p>{why}</p>
   <p><Link href={tool}>Open the tool</Link> · <Link href={guide}>Read the guide</Link></p>
  </section>)}
  <h2>When the answer is a different tool</h2>
  <p>If your problem is not here, <Link href="/guides">the full guide list</Link> covers every tool in one line each, and <Link href="/help">the help centre</Link> explains opening, processing and downloading.</p>
 </main></SiteFrame>;
}
