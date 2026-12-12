import {inspectPdfEncodedSizes,inspectPdfFontResources,inspectPdfViewerLabels,inspectPdfLayerDefaults,inspectPdfOutputIntents,inspectPdfAttachmentLocations,inspectPdfArtworkBounds,inspectPdfWidgetAppearances,inspectPdfPageThumbnails,inspectPdfPageImageDimensions,inspectPdfTextMarkupGeometry,inspectPdfInitialView,inspectPdfPageTransparencyGroups,inspectPdfLinkActionTypes,inspectPdfTabOrder,inspectPdfPrintPresets,inspectPdfPresentationTiming,pdfResourceMaxBytes} from './pdf-resource-audits';

const audits={tabOrder:inspectPdfTabOrder,printPresets:inspectPdfPrintPresets,presentationTiming:inspectPdfPresentationTiming,fonts:inspectPdfFontResources,sizes:inspectPdfEncodedSizes,labels:inspectPdfViewerLabels,layers:inspectPdfLayerDefaults,intents:inspectPdfOutputIntents,attachments:inspectPdfAttachmentLocations,artwork:inspectPdfArtworkBounds,widgets:inspectPdfWidgetAppearances,thumbnails:inspectPdfPageThumbnails,imageDimensions:inspectPdfPageImageDimensions,markupGeometry:inspectPdfTextMarkupGeometry,initialView:inspectPdfInitialView,transparencyGroups:inspectPdfPageTransparencyGroups,linkActionTypes:inspectPdfLinkActionTypes};

self.onmessage=async(event:MessageEvent<{kind:keyof typeof audits;file:File}>)=>{
 try{
  const {kind,file}=event.data;
  if(file.size>pdfResourceMaxBytes)throw Error('Choose a PDF up to 8 MiB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const result=audits[kind](bytes);
  self.postMessage({result});
 }catch(error){self.postMessage({error:error instanceof Error?error.message:'Could not read this PDF.'});}
};
