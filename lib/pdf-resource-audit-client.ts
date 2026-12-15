import resourceWorkerUrl from './pdf-resource-audit.worker.ts?worker&url';
import type {inspectPdfEncodedSizes,inspectPdfFontResources,inspectPdfViewerLabels,inspectPdfLayerDefaults,inspectPdfOutputIntents,inspectPdfAttachmentLocations,inspectPdfArtworkBounds,inspectPdfWidgetAppearances,inspectPdfPageThumbnails,inspectPdfPageImageDimensions,inspectPdfImageColorSpaces,inspectPdfTextMarkupGeometry,inspectPdfInitialView,inspectPdfPageTransparencyGroups,inspectPdfLinkActionTypes,inspectPdfTabOrder,inspectPdfPrintPresets,inspectPdfPresentationTiming} from './pdf-resource-audits';

type Reports={
 tabOrder:ReturnType<typeof inspectPdfTabOrder>;
 printPresets:ReturnType<typeof inspectPdfPrintPresets>;
 presentationTiming:ReturnType<typeof inspectPdfPresentationTiming>;
 fonts:ReturnType<typeof inspectPdfFontResources>;
 sizes:ReturnType<typeof inspectPdfEncodedSizes>;
 labels:ReturnType<typeof inspectPdfViewerLabels>;
 layers:ReturnType<typeof inspectPdfLayerDefaults>;
 intents:ReturnType<typeof inspectPdfOutputIntents>;
 attachments:ReturnType<typeof inspectPdfAttachmentLocations>;
 artwork:ReturnType<typeof inspectPdfArtworkBounds>;
 widgets:ReturnType<typeof inspectPdfWidgetAppearances>;
 thumbnails:ReturnType<typeof inspectPdfPageThumbnails>;
 imageDimensions:ReturnType<typeof inspectPdfPageImageDimensions>;
 imageColorSpaces:ReturnType<typeof inspectPdfImageColorSpaces>;
 markupGeometry:ReturnType<typeof inspectPdfTextMarkupGeometry>;
 initialView:ReturnType<typeof inspectPdfInitialView>;
 transparencyGroups:ReturnType<typeof inspectPdfPageTransparencyGroups>;
 linkActionTypes:ReturnType<typeof inspectPdfLinkActionTypes>;
};
let cancelPrior:(()=>void)|undefined;
export function readPdfResourceAudits<K extends keyof Reports>(input:{kinds:K[];file:File}){
 cancelPrior?.();
 return new Promise<{results:Partial<Record<K,Reports[K]>>;errors:Partial<Record<K,string>>}>((resolve,reject)=>{
  const worker=new Worker(new URL(resourceWorkerUrl,location.origin),{type:'module'});
  const cleanup=()=>{clearTimeout(timer);worker.terminate();cancelPrior=undefined;};
  const fail=(message:string)=>{cleanup();reject(Error(message));};
  const timer=setTimeout(()=>fail('This PDF took too long to inspect. Try a smaller PDF.'),60000);
  cancelPrior=()=>fail('This inspection was replaced with a newer one.');
  worker.onerror=()=>fail('The local inspection could not start. Reload and try again.');
  worker.onmessageerror=()=>fail('The local report could not be read.');
  worker.onmessage=(event:MessageEvent<{results?:Record<string,unknown>;errors?:Record<string,string>;error?:string}>)=>{
   if(!event.data.results){fail(event.data.error??'No report returned.');return;}
   cleanup();
   resolve({results:event.data.results as Partial<Record<K,Reports[K]>>,errors:(event.data.errors??{}) as Partial<Record<K,string>>});
  };
  try{worker.postMessage(input);}catch{fail('The file could not be read by the inspection worker.');}
 });
}

export function readPdfResourceAudit<Key extends keyof Reports>(input:{kind:Key;file:File}){
 type Report=Reports[Key];
 cancelPrior?.();
 return new Promise<Report>((resolve,reject)=>{
  const worker=new Worker(new URL(resourceWorkerUrl,location.origin),{type:'module'});
  const cleanup=()=>{clearTimeout(timer);worker.terminate();cancelPrior=undefined;};
  const fail=(message:string)=>{cleanup();reject(Error(message));};
  const timer=setTimeout(()=>fail('This PDF took too long to inspect. Try a smaller PDF.'),8500);
  cancelPrior=()=>fail('This inspection was replaced with a newer one.');
  worker.onerror=()=>fail('The local inspection could not start. Reload and try again.');
  worker.onmessageerror=()=>fail('The local report could not be read.');
  worker.onmessage=(event:MessageEvent<{result?:Report;error?:string}>)=>{
   if(!event.data.result){fail(event.data.error??'No report returned.');return;}
   const result=event.data.result;cleanup();resolve(result);
  };
  try{worker.postMessage(input);}catch{fail('The PDF could not be passed to the local worker.');}
 });
}
