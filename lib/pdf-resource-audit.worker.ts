import {inspectPdfEncodedSizes,inspectPdfFontResources,inspectPdfViewerLabels,inspectPdfLayerDefaults,inspectPdfOutputIntents,inspectPdfAttachmentLocations,inspectPdfArtworkBounds,inspectPdfWidgetAppearances,inspectPdfPageThumbnails,inspectPdfPageImageDimensions,inspectPdfImageColorSpaces,inspectPdfTextMarkupGeometry,inspectPdfInitialView,inspectPdfPageTransparencyGroups,inspectPdfLinkActionTypes,inspectPdfTabOrder,inspectPdfPrintPresets,inspectPdfPresentationTiming,pdfResourceMaxBytes} from './pdf-resource-audits';

const audits={tabOrder:inspectPdfTabOrder,printPresets:inspectPdfPrintPresets,presentationTiming:inspectPdfPresentationTiming,fonts:inspectPdfFontResources,sizes:inspectPdfEncodedSizes,labels:inspectPdfViewerLabels,layers:inspectPdfLayerDefaults,intents:inspectPdfOutputIntents,attachments:inspectPdfAttachmentLocations,artwork:inspectPdfArtworkBounds,widgets:inspectPdfWidgetAppearances,thumbnails:inspectPdfPageThumbnails,imageDimensions:inspectPdfPageImageDimensions,imageColorSpaces:inspectPdfImageColorSpaces,markupGeometry:inspectPdfTextMarkupGeometry,initialView:inspectPdfInitialView,transparencyGroups:inspectPdfPageTransparencyGroups,linkActionTypes:inspectPdfLinkActionTypes};

self.onmessage=async(event:MessageEvent<{kind?:keyof typeof audits;kinds?:(keyof typeof audits)[];file:File}>)=>{
 try{
  const {kind,kinds,file}=event.data;
  if(file.size>pdfResourceMaxBytes)throw Error('Choose a PDF up to 8 MiB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  // A batch reads and parses the file once; every audit reuses the same bytes.
  if(!kinds){
   if(!kind)throw Error('Choose a PDF up to 8 MiB.');
   const result=audits[kind](bytes);
   self.postMessage({result});
   return;
  }
  const results:Record<string,unknown>={},errors:Record<string,string>={};
  for(const key of kinds){
   try{results[key]=audits[key](bytes);}
   catch(error){errors[key]=error instanceof Error?error.message:'Could not read this PDF.';}
  }
  self.postMessage({results,errors});
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'Could not read this PDF.'});}
};
