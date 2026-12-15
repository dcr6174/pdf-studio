/**
 * One PDF upload, every stored-property check in one report.
 * Each section is the audit the separate page ran; a section that cannot run
 * says so without stopping the others. Nothing leaves the browser.
 */
import {readPdfResourceAudits} from './pdf-resource-audit-client';
import {readPdfStructure} from './pdf-structure-client';
import {readPdfBleedInWorker} from './pdf-print-bleed-client';
import {auditPdfSearchability,reviewPages,type CoverageRow} from './pdf-searchability';
import {compareReadingOrder,type ReadingOrderReport} from './pdf-reading-order.mjs';

export type InspectorGroup='Structure'|'Print'|'Links'|'Forms'|'Text';
export type InspectorSection={key:string;group:InspectorGroup;label:string;report?:unknown;error?:string};
export type ReadingOrderSummary={pages:number;reviewed:number;treeMissing:number;inverted:number;unlinked:number;detail:{page:number;inversion:boolean;unlinked:number}[]};

type ResourceKind='tabOrder'|'printPresets'|'presentationTiming'|'fonts'|'sizes'|'labels'|'layers'|'intents'|'attachments'|'artwork'|'widgets'|'thumbnails'|'imageDimensions'|'imageColorSpaces'|'markupGeometry'|'initialView'|'transparencyGroups'|'linkActionTypes';

const resourceSections:[ResourceKind,string,InspectorGroup][]=[
 ['labels','Page labels and numbering','Structure'],
 ['initialView','Initial view','Structure'],
 ['layers','Layer defaults','Structure'],
 ['transparencyGroups','Page transparency groups','Structure'],
 ['artwork','Artwork bounds','Structure'],
 ['thumbnails','Embedded thumbnails','Structure'],
 ['sizes','Encoded stream sizes','Structure'],
 ['fonts','Font resources','Structure'],
 ['imageDimensions','Image resource dimensions','Structure'],
 ['markupGeometry','Text markup geometry','Structure'],
 ['tabOrder','Tab order','Structure'],
 ['printPresets','Print presets','Print'],
 ['intents','Output intent','Print'],
 ['imageColorSpaces','Image color spaces','Print'],
 ['linkActionTypes','Link action types','Links'],
 ['attachments','Attachment locations','Links'],
 ['widgets','Widget appearances','Forms'],
 ['presentationTiming','Presentation timing','Print'],
];

export const PDF_INSPECTOR_CHECK_COUNT=resourceSections.length+4;

const fail=(error:unknown,fallback:string)=>error instanceof Error&&error.message?error.message:fallback;

/** Reading order needs PDF.js, so it runs after the worker audits and is capped. */
async function readOrder(file:File,cap=25):Promise<{summary:ReadingOrderSummary|null;error?:string}>{
 try{
  const pdfjs=await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
  const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),cMapUrl:'/cmaps/',cMapPacked:true,standardFontDataUrl:'/standard_fonts/',isEvalSupported:false});
  const doc=await task.promise;
  const pages=Math.min(doc.numPages,cap);
  const detail:{page:number;inversion:boolean;unlinked:number}[]=[];
  let treeMissing=0,inverted=0,unlinked=0;
  for(let page=1;page<=pages;page++){
   const pdfPage=await doc.getPage(page);
   const [{items},tree]=await Promise.all([
    pdfPage.getTextContent({includeMarkedContent:true}),
    pdfPage.getStructTree().catch(()=>null),
   ]);
   const report:ReadingOrderReport=compareReadingOrder(items,tree);
   if(!report.treeAvailable)treeMissing++;
   if(report.inversion)inverted++;
   unlinked+=report.unlinked;
   detail.push({page,inversion:report.inversion,unlinked:report.unlinked});
  }
  await doc.destroy().catch(()=>{});
  return {summary:{pages:doc.numPages,reviewed:pages,treeMissing,inverted,unlinked,detail}};
 }catch(error){
  return {summary:null,error:fail(error,'Reading order could not be reviewed in this browser.')};
 }
}

export async function inspectPdf(file:File,onStep?:(done:number,total:number)=>void){
 const sections:InspectorSection[]=[];
 const total=PDF_INSPECTOR_CHECK_COUNT;
 let done=0;
 const step=()=>{done++;onStep?.(done,total);};
 // One message, one read and one parse of the file for all stored-resource audits.
 try{
  const {results,errors}=await readPdfResourceAudits({kinds:resourceSections.map(([kind])=>kind),file});
  for(const [kind,label,group] of resourceSections){
   const error=errors[kind];
   sections.push(error?{key:kind,group,label,error}:{key:kind,group,label,report:results[kind]});
   step();
  }
 }catch(error){
  const message=fail(error,'This property could not be read from the file.');
  for(const [kind,label,group] of resourceSections){sections.push({key:kind,group,label,error:message});step();}
 }
 try{sections.push({key:'annotations',group:'Structure',label:'Annotations',report:await readPdfStructure({kind:'annotations',file})});}
 catch(error){sections.push({key:'annotations',group:'Structure',label:'Annotations',error:fail(error,'Annotations could not be read.')});}
 step();
 try{sections.push({key:'bleed',group:'Print',label:'Print bleed (3 mm)',report:await readPdfBleedInWorker(file,3)});}
 catch(error){sections.push({key:'bleed',group:'Print',label:'Print bleed (3 mm)',error:fail(error,'Print boxes could not be read.')});}
 step();
 let searchability:{rows:CoverageRow[];review:string}|undefined;
 try{
  const rows=await auditPdfSearchability(file);
  searchability={rows,review:reviewPages(rows)};
  sections.push({key:'searchability',group:'Text',label:'Searchable text',report:{pages:rows.length,reviewPages:searchability.review,rows}});
 }catch(error){sections.push({key:'searchability',group:'Text',label:'Searchable text',error:fail(error,'Text coverage could not be read.')});}
 step();
 const order=await readOrder(file);
 if(order.summary)sections.push({key:'readingOrder',group:'Text',label:'Reading order',report:order.summary});
 else sections.push({key:'readingOrder',group:'Text',label:'Reading order',error:order.error});
 step();
 return sections;
}

export function summarizePdfInspection(sections:InspectorSection[]){
 const done=sections.filter(section=>!section.error).length;
 const out=[done+' of '+sections.length+' checks completed on this PDF.','Stored properties only: no page text, annotations or attachments are printed.',''];
 for(const group of ['Structure','Print','Links','Forms','Text'] as InspectorGroup[]){
  const groupSections=sections.filter(section=>section.group===group);
  if(!groupSections.length)continue;
  out.push(group.toUpperCase());
  for(const section of groupSections){
   out.push('  '+section.label+(section.error?' — could not run: '+section.error:' — ready'));
  }
  out.push('');
 }
 return out.join('\n').trimEnd()+'\n';
}
