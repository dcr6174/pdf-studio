import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {canonicalSitemapEntries} from './canonical-sitemap.mjs';
import {loadArticles} from './article-data.mjs';
import {generateSocialCards} from './generate-social-cards.mjs';
const root=new URL('../',import.meta.url);
const source=await readFile(new URL('lib/tools.ts',root),'utf8');
const asModule=text=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64');
const toolsModule=asModule(source);
const legacyMetadataModule=asModule(await readFile(new URL('lib/legacy-metadata-paths.ts',root),'utf8'));
const cutModule=asModule(await readFile(new URL('lib/retired-cut.ts',root),'utf8'));
const toolPathsModule=asModule((await readFile(new URL('lib/retired-tool-paths.ts',root),'utf8')).replace("'./retired-cut.ts'",JSON.stringify(cutModule)));
const retiredModule=asModule((await readFile(new URL('lib/retired-catalogue.ts',root),'utf8'))
 .replace("'./retired-cut.ts'",JSON.stringify(cutModule))
 .replace("'./retired-tool-paths.ts'",JSON.stringify(toolPathsModule)));
const canonicalSource=await readFile(new URL('lib/canonical-routes.ts',root),'utf8');
const canonicalModule=asModule(canonicalSource.replace("'./legacy-metadata-paths'",JSON.stringify(legacyMetadataModule)).replace("'./retired-cut.ts'",JSON.stringify(cutModule)));
const seoSource=await readFile(new URL('lib/seo-tools.ts',root),'utf8');
const {tools}=await import(toolsModule);
const {canonicalToolRoutes}=await import(canonicalModule);
const {isRetiredPath,retiredToolPaths}=await import(retiredModule);
const {toolGuidance}=await import(asModule(await readFile(new URL('lib/tool-guidance.ts',root),'utf8')));
const {seoPages}=await import(asModule(seoSource.replace("'./tools'",JSON.stringify(toolsModule)).replace("'./canonical-routes'",JSON.stringify(canonicalModule))));
const {conversionGuides}=await import(asModule(await readFile(new URL('lib/conversion-guides.ts',root),'utf8')));
const {socialCard}=await import(asModule(await readFile(new URL('lib/social-card.ts',root),'utf8')));
await generateSocialCards({seoPages,conversionGuides,socialCard});
if(process.argv.includes('--cards-only'))process.exit(0);
const {searchGuidance}=await import(asModule(await readFile(new URL('lib/search-guidance.ts',root),'utf8')));
const articles=await loadArticles();
const {imageGuides}=await import(asModule(await readFile(new URL('lib/image-guides.ts',root),'utf8')));
const imageToolsModule=asModule(await readFile(new URL('lib/image-tools.ts',root),'utf8'));
const {imageTools}=await import(imageToolsModule);
const everydaySource=await readFile(new URL('lib/everyday-tools.ts',root),'utf8');
// Resolve the two standalone registry modules before loading the registry as a data URL.
// Keep asset generation compatible with Node 22.13, where .ts imports are not enabled by default.
const linkReviewModule=asModule(await readFile(new URL('lib/link-review-b23.ts',root),'utf8'));
const timezoneModule=asModule(await readFile(new URL('lib/timezones-b45.ts',root),'utf8'));
const designGeneratorModule=asModule(await readFile(new URL('lib/design-b23.ts',root),'utf8'));
const {everydayTools,tailUtilitySlugs}=await import(asModule(everydaySource
 .replace("'./timezones-b45.ts'",JSON.stringify(timezoneModule))
 .replace("'./link-review-b23.ts'",JSON.stringify(linkReviewModule))
 .replace('"./design-b23.ts"',JSON.stringify(designGeneratorModule))
 .replace("'./retired-tool-paths.ts'",JSON.stringify(toolPathsModule))));
const {designCalendarGuides}=await import(asModule(await readFile(new URL('lib/design-calendar-guides.ts',root),'utf8')));
const {practicalUtilityGuides}=await import(asModule(await readFile(new URL('lib/practical-utility-guides.ts',root),'utf8')));
const {localDataGuides}=await import(asModule(await readFile(new URL('lib/local-data-guides.ts',root),'utf8')));
const {textScheduleGuides}=await import(asModule(await readFile(new URL('lib/text-schedule-guides.ts',root),'utf8')));
const {proofPlanningGuides}=await import(asModule(await readFile(new URL('lib/proof-planning-guides.ts',root),'utf8')));
const {delimitedDataGuides}=await import(asModule(await readFile(new URL('lib/delimited-data-guides.ts',root),'utf8')));
const {privacyNetworkGuides}=await import(asModule(await readFile(new URL('lib/privacy-network-guides.ts',root),'utf8')));
const {subtitleOffsetGuides}=await import(asModule(await readFile(new URL('lib/subtitle-offset-guides.ts',root),'utf8')));
const {srtTrackGuides}=await import(asModule(await readFile(new URL('lib/srt-track-guides.ts',root),'utf8')));
const {wavSessionGuides}=await import(asModule(await readFile(new URL('lib/wav-session-guides.ts',root),'utf8')));
const {localMediaGuides}=await import(asModule(await readFile(new URL('lib/local-media-guides.ts',root),'utf8')));
const {srtClipCopyGuides}=await import(asModule(await readFile(new URL('lib/srt-clip-and-copy-guides.ts',root),'utf8')));
const {srtReadingLoadGuides}=await import(asModule(await readFile(new URL('lib/srt-reading-load-guides.ts',root),'utf8')));
const {subtitleRepairGuides}=await import(asModule(await readFile(new URL('lib/subtitle-repair-guides.ts',root),'utf8')));
const {imageDeclarationGuides}=await import(asModule(await readFile(new URL('lib/image-declaration-guides.ts',root),'utf8')));
const {pngProductionGuides}=await import(asModule(await readFile(new URL('lib/png-production-guides.ts',root),'utf8')));
const {pngMetadataGuides}=await import(asModule(await readFile(new URL('lib/png-metadata-guides.ts',root),'utf8')));
const {docxStructuredGuides}=await import(asModule(await readFile(new URL('lib/docx-structured-guides.ts',root),'utf8')));
const {officeInteroperabilityGuides}=await import(asModule(await readFile(new URL('lib/office-interoperability-guides.ts',root),'utf8')));
const {officeInspectionGuides}=await import(asModule(await readFile(new URL('lib/office-local-inspection-guides.ts',root),'utf8')));
const {docxMarkdownGuides}=await import(asModule(await readFile(new URL('lib/docx-markdown-guides.ts',root),'utf8')));
const {docxPageSetupGuides}=await import(asModule(await readFile(new URL('lib/docx-page-setup-guides.ts',root),'utf8')));
const {powerpointVisualGuides}=await import(asModule(await readFile(new URL('lib/powerpoint-visual-guides.ts',root),'utf8')));
const {csvHeaderGuides}=await import(asModule(await readFile(new URL('lib/csv-header-guides.ts',root),'utf8')));
const {pdfStructureGuides}=await import(asModule(await readFile(new URL('lib/pdf-structure-guides.ts',root),'utf8')));
const {pdfResourceAuditGuides}=await import(asModule(await readFile(new URL('lib/pdf-resource-audit-guides.ts',root),'utf8')));
const {pdfPrintBleedGuides}=await import(asModule(await readFile(new URL('lib/pdf-print-bleed-guides.ts',root),'utf8')));
const fileSource=await readFile(new URL('lib/file-tools.ts',root),'utf8');
const rasterB35SamplesModule=asModule(await readFile(new URL('lib/raster-b35-samples.ts',root),'utf8'));
const dataB35SamplesModule=asModule(await readFile(new URL('lib/data-b35-samples.ts',root),'utf8'));
const rasterB44SamplesModule=asModule(await readFile(new URL('lib/raster-b44-samples.ts',root),'utf8'));
const rasterB43SamplesModule=asModule(await readFile(new URL('lib/raster-b43-samples.ts',root),'utf8'));
const rasterB42SamplesModule=asModule(await readFile(new URL('lib/raster-b42-samples.ts',root),'utf8'));
const rasterB41SamplesModule=asModule(await readFile(new URL('lib/raster-b41-samples.ts',root),'utf8'));
const rasterB40SamplesModule=asModule(await readFile(new URL('lib/raster-b40-samples.ts',root),'utf8'));
const rasterB39SamplesModule=asModule(await readFile(new URL('lib/raster-b39-samples.ts',root),'utf8'));
const rasterB38SamplesModule=asModule(await readFile(new URL('lib/raster-b38-samples.ts',root),'utf8'));
const rasterB37SamplesModule=asModule(await readFile(new URL('lib/raster-b37-samples.ts',root),'utf8'));
const rasterB36SamplesModule=asModule(await readFile(new URL('lib/raster-b36-samples.ts',root),'utf8'));
const dataB39SamplesModule=asModule(await readFile(new URL('lib/data-b39-samples.ts',root),'utf8'));
const dataB38SamplesModule=asModule(await readFile(new URL('lib/data-b38-samples.ts',root),'utf8'));
const dataB37SamplesModule=asModule(await readFile(new URL('lib/data-b37-samples.ts',root),'utf8'));
const dataB36SamplesModule=asModule(await readFile(new URL('lib/data-b36-samples.ts',root),'utf8'));
const officeB37SamplesModule=asModule(await readFile(new URL('lib/office-b37-samples.ts',root),'utf8'));
const officeB36SamplesModule=asModule(await readFile(new URL('lib/office-b36-samples.ts',root),'utf8'));
const officeB35SamplesModule=asModule(await readFile(new URL('lib/office-b35-samples.ts',root),'utf8'));
const dataB34SamplesModule=asModule(await readFile(new URL('lib/data-b34-samples.ts',root),'utf8'));
const rasterB34SamplesModule=asModule(await readFile(new URL('lib/raster-b34-samples.ts',root),'utf8'));
const mediaB34SamplesModule=asModule(await readFile(new URL('lib/media-b34-samples.ts',root),'utf8'));
const rasterB33SamplesModule=asModule(await readFile(new URL('lib/raster-b33-samples.ts',root),'utf8'));
const rasterB32SamplesModule=asModule(await readFile(new URL('lib/raster-b32-samples.ts',root),'utf8'));
const mediaB33SamplesModule=asModule(await readFile(new URL('lib/media-b33-samples.ts',root),'utf8'));
const mediaB32SamplesModule=asModule(await readFile(new URL('lib/media-b32-samples.ts',root),'utf8'));
const officeB32SamplesModule=asModule(await readFile(new URL('lib/office-b32-samples.ts',root),'utf8'));
const officeB31SamplesModule=asModule(await readFile(new URL('lib/office-b31-samples.ts',root),'utf8'));
const officeB30SamplesModule=asModule(await readFile(new URL('lib/office-b30-samples.ts',root),'utf8'));
const officeB29SamplesModule=asModule(await readFile(new URL('lib/office-b29-samples.ts',root),'utf8'));
const officeB28SamplesModule=asModule(await readFile(new URL('lib/office-b28-samples.ts',root),'utf8'));
const rasterB28SamplesModule=asModule(await readFile(new URL('lib/raster-b28-samples.ts',root),'utf8'));
const htmlPdfSampleModule=asModule(await readFile(new URL('lib/html-document-pdf-sample.ts',root),'utf8'));
const {fileTools}=await import(asModule(fileSource
 .replace("'./retired-tool-paths.ts'",JSON.stringify(toolPathsModule))
 .replace("'./html-document-pdf-sample.ts'",JSON.stringify(htmlPdfSampleModule))
 .replace("'./raster-b35-samples.ts'",JSON.stringify(rasterB35SamplesModule))
 .replace("'./data-b35-samples.ts'",JSON.stringify(dataB35SamplesModule))
 .replace("'./raster-b44-samples.ts'",JSON.stringify(rasterB44SamplesModule))
 .replace("'./raster-b43-samples.ts'",JSON.stringify(rasterB43SamplesModule))
 .replace("'./raster-b42-samples.ts'",JSON.stringify(rasterB42SamplesModule))
 .replace("'./raster-b41-samples.ts'",JSON.stringify(rasterB41SamplesModule))
 .replace("'./raster-b40-samples.ts'",JSON.stringify(rasterB40SamplesModule))
 .replace("'./raster-b39-samples.ts'",JSON.stringify(rasterB39SamplesModule))
 .replace("'./raster-b38-samples.ts'",JSON.stringify(rasterB38SamplesModule))
 .replace("'./raster-b37-samples.ts'",JSON.stringify(rasterB37SamplesModule))
 .replace("'./raster-b36-samples.ts'",JSON.stringify(rasterB36SamplesModule))
 .replace("'./data-b39-samples.ts'",JSON.stringify(dataB39SamplesModule))
 .replace("'./data-b38-samples.ts'",JSON.stringify(dataB38SamplesModule))
 .replace("'./data-b37-samples.ts'",JSON.stringify(dataB37SamplesModule))
 .replace("'./data-b36-samples.ts'",JSON.stringify(dataB36SamplesModule))
 .replace("'./office-b37-samples.ts'",JSON.stringify(officeB37SamplesModule))
 .replace("'./office-b36-samples.ts'",JSON.stringify(officeB36SamplesModule))
 .replace("'./office-b35-samples.ts'",JSON.stringify(officeB35SamplesModule))
 .replace("'./data-b34-samples.ts'",JSON.stringify(dataB34SamplesModule))
 .replace("'./raster-b34-samples.ts'",JSON.stringify(rasterB34SamplesModule))
 .replace("'./media-b34-samples.ts'",JSON.stringify(mediaB34SamplesModule))
 .replace("'./raster-b33-samples.ts'",JSON.stringify(rasterB33SamplesModule))
 .replace("'./raster-b32-samples.ts'",JSON.stringify(rasterB32SamplesModule))
 .replace("'./media-b33-samples.ts'",JSON.stringify(mediaB33SamplesModule))
 .replace("'./media-b32-samples.ts'",JSON.stringify(mediaB32SamplesModule))
 .replace("'./office-b32-samples.ts'",JSON.stringify(officeB32SamplesModule))
 .replace("'./office-b31-samples.ts'",JSON.stringify(officeB31SamplesModule))
 .replace("'./office-b30-samples.ts'",JSON.stringify(officeB30SamplesModule))
 .replace("'./office-b29-samples.ts'",JSON.stringify(officeB29SamplesModule))
 .replace("'./office-b28-samples.ts'",JSON.stringify(officeB28SamplesModule))
 .replace("'./raster-b28-samples.ts'",JSON.stringify(rasterB28SamplesModule))));
const {creativeTools}=await import(asModule((await readFile(new URL('lib/lab-studios.ts',root),'utf8')).replace('"./image-tools"',JSON.stringify(imageToolsModule))));
const {comparisons}=await import(asModule(await readFile(new URL('lib/comparisons.ts',root),'utf8')));
// Persist content fingerprints: a rebuild alone never advances lastmod.
const stateURL=new URL('scripts/site-assets-state.json',root);let old={};try{old=JSON.parse(await readFile(stateURL,'utf8'));}catch{}
const state={},today=new Date().toISOString().slice(0,10),base='https://pdf-studio.in';
const shared=await Promise.all(['app/tools/[slug]/page.tsx'].map(path=>readFile(new URL(path,root),'utf8')));
const guidanceComponent=await readFile(new URL('components/conversion-guide.tsx',root),'utf8');
// Tool pages built from lib/tool-check-pages.ts: real routes that are not in seoPages,
// so they need their own sitemap entries.
const {toolCheckRoutes}=await import(asModule(await readFile(new URL('lib/tool-check-routes.ts',root),'utf8')));
const {toolCheckPages}=await import(asModule(await readFile(new URL('lib/tool-check-pages.ts',root),'utf8')));
const toolCheckPageSource=await readFile(new URL('components/tool-check-page.tsx',root),'utf8');
const toolCheckEntries=[];
for(const route of toolCheckRoutes){
  const copy=toolCheckPages[route.slug];
  if(!copy)continue;
  const routeSource=await readFile(new URL('app/tools/'+route.slug+'/page.tsx',root),'utf8');
  toolCheckEntries.push({path:'/tools/'+route.slug,content:JSON.stringify(copy)+routeSource+toolCheckPageSource});
}
const pages=[...articles.map(a=>({path:'/blog/'+a.slug,content:JSON.stringify(a)})),{path:'/blog',content:(await readFile(new URL('app/blog/page.tsx',root),'utf8'))+(await readFile(new URL('app/blog/blog.css',root),'utf8'))},{path:'/',content:await readFile(new URL('app/page.tsx',root),'utf8')},{path:'/privacy',content:await readFile(new URL('app/privacy/page.tsx',root),'utf8')},...seoPages.map(page=>({path:'/tools/'+page.slug,content:JSON.stringify(page)+JSON.stringify(searchGuidance[page.slug]??toolGuidance[page.id])+JSON.stringify(tools.find(tool=>tool.id===page.id))+shared.join('')})),...conversionGuides.map(g=>({path:'/guides/'+g.slug,content:JSON.stringify(g)+shared.join('')+JSON.stringify(guidanceComponent)})),{path:'/tools',content:(await readFile(new URL('app/tools/page.tsx',root),'utf8'))+(await readFile(new URL('components/tools-directory.tsx',root),'utf8'))},{path:'/guides',content:(await readFile(new URL('app/guides/page.tsx',root),'utf8'))+JSON.stringify(seoPages.map(p=>[p.slug,p.title,p.intro]))+JSON.stringify(comparisons.map(c=>c.slug))},...comparisons.map(c=>({path:'/compare/'+c.slug,content:JSON.stringify(c)})),...toolCheckEntries];
const universalAutomationSources=await Promise.all(['app/tools/universal-automation/page.tsx','components/universal-automation/universal-automation.tsx','components/universal-automation/engine.ts','components/universal-automation/ops.ts','components/universal-automation/parts.tsx','components/universal-automation/icons.tsx','components/universal-automation/universal-automation.css'].map(path=>readFile(new URL(path,root),'utf8')));
pages.push({path:'/tools/universal-automation',content:universalAutomationSources.join('\n')});
const toolGuideSource=await readFile(new URL('app/guides/[slug]/page.tsx',root),'utf8');
pages.push(...seoPages.map(page=>({path:'/guides/'+page.slug,content:JSON.stringify(page)+JSON.stringify(searchGuidance[page.slug]??toolGuidance[page.id])+toolGuideSource})));
const {wavDeliveryCaptionGuides}=await import(asModule(await readFile(new URL('lib/wav-delivery-caption-guides.ts',root),'utf8')));
const {textShadowGuides}=await import(asModule(await readFile(new URL('lib/text-shadow-guides.ts',root),'utf8')));
const {localWritingBatch10Guides}=await import(asModule(await readFile(new URL('lib/local-writing-batch10-guides.ts',root),'utf8')));
pages.push(...['text-to-handwriting','notebook-maker','handwriting-practice'].map(slug=>({path:'/guides/'+slug,content:toolGuideSource})));
pages.push({path:'/lab/guides',content:(await readFile(new URL('app/lab/guides/page.tsx',root),'utf8'))+(await readFile(new URL('components/image-guide-directory.tsx',root),'utf8'))+JSON.stringify(imageGuides)});
pages.push(...imageGuides.map(g=>({path:'/lab/guides/'+g.slug,content:JSON.stringify(g)+JSON.stringify(imageTools.filter(t=>g.tools.includes(t.slug)))+''})));
pages.push({path:'/lab',content:await Promise.all(['app/lab/page.tsx','components/lab-directory.tsx','app/lab/lab.css'].map(file=>readFile(new URL(file,root),'utf8'))).then(parts=>parts.join(''))});
pages.push({path:'/lab/image-studio',content:await Promise.all(['app/lab/image-studio/page.tsx','app/lab/image-studio/image-studio.css','lib/image-tools.ts'].map(file=>readFile(new URL(file,root),'utf8'))).then(parts=>parts.join(''))});
pages.push({path:'/lab/creative-studio',content:(await readFile(new URL('app/lab/creative-studio/page.tsx',root),'utf8'))+(await readFile(new URL('components/creative-directory.tsx',root),'utf8'))+(await readFile(new URL('lib/lab-studios.ts',root),'utf8'))});
pages.push({path:'/utilities',content:everydaySource+fileSource+(await readFile(new URL('app/utilities/page.tsx',root),'utf8'))});
const {workshopTools}=await import(asModule(await readFile(new URL('lib/workshop-catalog.ts',root),'utf8')));
pages.push(...workshopTools.map(t=>({path:'/utilities/'+t.slug,content:JSON.stringify(t)})));
// Generated family tools stay out of the sitemap for now: the build keeps the exact
// prerender set it has today while the pages render live from the same registry.
pages.push(...everydayTools.filter(t=>!tailUtilitySlugs.has(t.slug)).map(t=>({path:'/utilities/'+t.slug,content:JSON.stringify(t)+t.run.toString()})));
const {csvPseudonymizerGuides}=await import(asModule(await readFile(new URL('lib/csv-pseudonymizer-guides.ts',root),'utf8')));
const {jpegExifGuides}=await import(asModule(await readFile(new URL('lib/jpeg-exif-guides.ts',root),'utf8')));
const {colorWorkshopTools,colorWorkshopGuides}=await import(asModule(await readFile(new URL('lib/color-workshop-info.ts',root),'utf8')));
const colorWorkshopSources=await Promise.all(['lib/color-workshop-info.ts','lib/color-workshop.ts','lib/image-compare.ts','components/color-workshop.tsx','components/color-workshop-page.tsx','components/color-workshop.css'].map(path=>readFile(new URL(path,root),'utf8')));
for(const tool of colorWorkshopTools)pages.push({path:'/utilities/'+tool.slug,content:colorWorkshopSources.join('')+await readFile(new URL('app/utilities/'+tool.slug+'/page.tsx',root),'utf8')});
pages.push(...colorWorkshopGuides.map(g=>({path:'/utilities/guides/'+g.slug,content:JSON.stringify(g)})));
const {imageProofTools,imageProofGuides}=await import(asModule(await readFile(new URL('lib/image-proof-info.ts',root),'utf8')));
const imageProofSources=await Promise.all(['lib/image-proof-info.ts','lib/image-proof.ts','lib/image-compare.ts','components/image-proof.tsx','components/image-proof-page.tsx','components/image-proof.css'].map(path=>readFile(new URL(path,root),'utf8')));
for(const tool of imageProofTools)pages.push({path:'/utilities/'+tool.slug,content:imageProofSources.join('')+await readFile(new URL('app/utilities/'+tool.slug+'/page.tsx',root),'utf8')});
pages.push(...imageProofGuides.map(g=>({path:'/utilities/guides/'+g.slug,content:JSON.stringify(g)})));
const {operationReportGuides}=await import(asModule(await readFile(new URL('lib/operation-report-guides.ts',root),'utf8')));

const {pdfDeclarationEditGuides}=await import(asModule(await readFile(new URL('lib/pdf-declaration-edit-guides.ts',root),'utf8')));
const {structuredExportGuides}=await import(asModule(await readFile(new URL('lib/structured-export-guides.ts',root),'utf8')));
const {rasterWorkflowGuides}=await import(asModule(await readFile(new URL('lib/raster-workflow-guides.ts',root),'utf8')));

const {editorialReviewGuides}=await import(asModule(await readFile(new URL('lib/editorial-review-guides.ts',root),'utf8')));
const {officeLayoutAuditGuides}=await import(asModule(await readFile(new URL('lib/office-layout-audit-guides.ts',root),'utf8')));
const {csvReviewGuides}=await import(asModule(await readFile(new URL('lib/csv-review-guides.ts',root),'utf8')));
const {textReviewBatch09Guides}=await import(asModule(await readFile(new URL('lib/text-review-batch09-guides.ts',root),'utf8')));
const {wavChannelGuides}=await import(asModule(await readFile(new URL('lib/wav-channel-guides.ts',root),'utf8')));
const {officeSharingAuditGuides}=await import(asModule(await readFile(new URL('lib/office-sharing-audit-guides.ts',root),'utf8')));
const {dataPointerRangeGuides}=await import(asModule(await readFile(new URL('lib/data-pointer-range-guides.ts',root),'utf8')));
const {officePresentationAuditGuides}=await import(asModule(await readFile(new URL('lib/office-presentation-audit-guides.ts',root),'utf8')));
const {exchangeDataGuides}=await import(asModule(await readFile(new URL('lib/exchange-data-guides.ts',root),'utf8')));
const {polygonClipGuides}=await import(asModule(await readFile(new URL('lib/polygon-clip-guides.ts',root),'utf8')));
const {mediaReviewGuides}=await import(asModule(await readFile(new URL('lib/media-review-guides.ts',root),'utf8')));
const {plainWritingBatch11Guides}=await import(asModule(await readFile(new URL('lib/plain-writing-batch11-guides.ts',root),'utf8')));
const {textLayoutBatch12Guides}=await import(asModule(await readFile(new URL('lib/text-layout-batch12-guides.ts',root),'utf8')));
const {mediaPreflightGuides}=await import(asModule(await readFile(new URL('lib/media-preflight-guides.ts',root),'utf8')));
const {officeSharingScopeGuides}=await import(asModule(await readFile(new URL('lib/office-sharing-scope-guides.ts',root),'utf8')));
const {localReconciliationGuides}=await import(asModule(await readFile(new URL('lib/local-reconciliation-guides.ts',root),'utf8')));
const {alphaEdgeStripeGuides}=await import(asModule(await readFile(new URL('lib/alpha-edge-stripe-guides.ts',root),'utf8')));
const {textLineWorkflowGuides}=await import(asModule(await readFile(new URL('lib/text-line-workflow-guides.ts',root),'utf8')));
const {textReviewBatch13Guides}=await import(asModule(await readFile(new URL('lib/text-review-batch13-guides.ts',root),'utf8')));
const {dataContractGuides}=await import(asModule(await readFile(new URL('lib/data-contract-guides.ts',root),'utf8')));
const {mediaEditPreflightGuides}=await import(asModule(await readFile(new URL('lib/media-edit-preflight-guides.ts',root),'utf8')));
const {officeStructureGuides}=await import(asModule(await readFile(new URL('lib/office-structure-guides.ts',root),'utf8')));
const {officePreflightB15Guides}=await import(asModule(await readFile(new URL('lib/office-preflight-b15-guides.ts',root),'utf8')));
const {officeCanvasViewControlsGuides}=await import(asModule(await readFile(new URL('lib/office-canvas-view-controls-guides.ts',root),'utf8')));
const {mediaCorrectionB14Guides}=await import(asModule(await readFile(new URL('lib/media-correction-b14-guides.ts',root),'utf8')));
const {batch14DataGuides}=await import(asModule(await readFile(new URL('lib/batch14-data-guides.ts',root),'utf8')));
const {maskChannelsCheckerGuides}=await import(asModule(await readFile(new URL('lib/mask-channels-checker-guides.ts',root),'utf8')));
const {wrapIslandsSpriteGuides}=await import(asModule(await readFile(new URL('lib/wrap-islands-sprite-guides.ts',root),'utf8')));
const {pngCoverageEasingGuides}=await import(asModule(await readFile(new URL('lib/png-coverage-easing-guides.ts',root),'utf8')));
const {textSharingB15Guides}=await import(asModule(await readFile(new URL('lib/text-sharing-b15-guides.ts',root),'utf8')));
const {dataDeliveryBatch15Guides}=await import(asModule(await readFile(new URL('lib/data-delivery-batch15-guides.ts',root),'utf8')));
const {mediaTimelineB15Guides}=await import(asModule(await readFile(new URL('lib/media-timeline-b15-guides.ts',root),'utf8')));
const {mediaRepairB16Guides}=await import(asModule(await readFile(new URL('lib/media-repair-b16-guides.ts',root),'utf8')));
const {officeBatch20Guides}=await import(asModule(await readFile(new URL('lib/office-batch20-guides.ts',root),'utf8')));
const {officeBatch19Guides}=await import(asModule(await readFile(new URL('lib/office-batch19-guides.ts',root),'utf8')));
const {officeBatch18Guides}=await import(asModule(await readFile(new URL('lib/office-batch18-guides.ts',root),'utf8')));
const {officeBatch17Guides}=await import(asModule(await readFile(new URL('lib/office-batch17-guides.ts',root),'utf8')));
const {officeBatch16Guides}=await import(asModule(await readFile(new URL('lib/office-batch16-guides.ts',root),'utf8')));
const {alphaMeasuringGuides}=await import(asModule(await readFile(new URL('lib/alpha-measuring-guides.ts',root),'utf8')));
const {batch17DataGuides}=await import(asModule(await readFile(new URL('lib/batch17-data-guides.ts',root),'utf8')));
const {batch16DataGuides}=await import(asModule(await readFile(new URL('lib/batch16-data-guides.ts',root),'utf8')));
const {textAccessB16Guides}=await import(asModule(await readFile(new URL('lib/text-access-b16-guides.ts',root),'utf8')));
const {mediaLocalB20Guides}=await import(asModule(await readFile(new URL('lib/media-local-b20-guides.ts',root),'utf8')));
const {mediaReviewB19Guides}=await import(asModule(await readFile(new URL('lib/media-review-b19-guides.ts',root),'utf8')));
const {mediaAuditB18Guides}=await import(asModule(await readFile(new URL('lib/media-audit-b18-guides.ts',root),'utf8')));
const {mediaTimingB17Guides}=await import(asModule(await readFile(new URL('lib/media-timing-b17-guides.ts',root),'utf8')));
const {textStructureB17Guides}=await import(asModule(await readFile(new URL('lib/text-structure-b17-guides.ts',root),'utf8')));
const {inkBalanceGuides}=await import(asModule(await readFile(new URL('lib/ink-balance-guides.ts',root),'utf8')));
const {batch18DataGuides}=await import(asModule(await readFile(new URL('lib/batch18-data-guides.ts',root),'utf8')));
const {textLayoutB18Guides}=await import(asModule(await readFile(new URL('lib/text-layout-b18-guides.ts',root),'utf8')));
const {channelsAndWedgesGuides}=await import(asModule(await readFile(new URL('lib/channels-and-wedges-guides.ts',root),'utf8')));
const {textEditingB19Guides}=await import(asModule(await readFile(new URL('lib/text-editing-b19-guides.ts',root),'utf8')));
const {batch19DataGuides}=await import(asModule(await readFile(new URL('lib/batch19-data-guides.ts',root),'utf8')));
const {fadeClipGridGuides}=await import(asModule(await readFile(new URL('lib/fade-clip-grid-guides.ts',root),'utf8')));
const {batch21DataGuides}=await import(asModule(await readFile(new URL('lib/batch21-data-guides.ts',root),'utf8')));
const {mediaEditB21Guides}=await import(asModule(await readFile(new URL('lib/media-edit-b21-guides.ts',root),'utf8')));
const {rasterB21Guides}=await import(asModule(await readFile(new URL('lib/raster-b21-guides.ts',root),'utf8')));
const {officeBatch21Guides}=await import(asModule(await readFile(new URL('lib/office-batch21-guides.ts',root),'utf8')));
const {textStructureB22Guides}=await import(asModule(await readFile(new URL('lib/text-structure-b22-guides.ts',root),'utf8')));
const {rasterB22Guides}=await import(asModule(await readFile(new URL('lib/raster-b22-guides.ts',root),'utf8')));
const {rasterGeneratorB23Guides}=await import(asModule(await readFile(new URL('lib/raster-generator-b23-guides.ts',root),'utf8')));
const {officeBatch22Guides}=await import(asModule(await readFile(new URL('lib/office-batch22-guides.ts',root),'utf8')));
const {batch22DataGuides}=await import(asModule(await readFile(new URL('lib/batch22-data-guides.ts',root),'utf8')));
const {pdfB23Guides}=await import(asModule(await readFile(new URL('lib/pdf-b23-guides.ts',root),'utf8')));
const {pdfB22Guides}=await import(asModule(await readFile(new URL('lib/pdf-b22-guides.ts',root),'utf8')));
const {textEditingB21Guides}=await import(asModule(await readFile(new URL('lib/text-editing-b21-guides.ts',root),'utf8')));
const {textPreservationB20Guides}=await import(asModule(await readFile(new URL('lib/text-preservation-b20-guides.ts',root),'utf8')));
const {batch20DataGuides}=await import(asModule(await readFile(new URL('lib/batch20-data-guides.ts',root),'utf8')));
const {masksAndSnapGuides}=await import(asModule(await readFile(new URL('lib/masks-and-snap-guides.ts',root),'utf8')));
const {batch23DataGuides}=await import(asModule(await readFile(new URL('lib/batch23-data-guides.ts',root),'utf8')));
const {designB23Guides}=await import(asModule(await readFile(new URL('lib/design-b23-guides.ts',root),'utf8')));
const {linkReviewB23Guides}=await import(asModule(await readFile(new URL('lib/link-review-b23-guides.ts',root),'utf8')));
const {editorialAccessB24Guides}=await import(asModule(await readFile(new URL('lib/editorial-access-b24-guides.ts',root),'utf8')));
const {batch24DataGuides}=await import(asModule(await readFile(new URL('lib/batch24-data-guides.ts',root),'utf8')));
const {educationB24Guides}=await import(asModule(await readFile(new URL('lib/education-b24-guides.ts',root),'utf8')));
const {pdfB25Guides}=await import(asModule(await readFile(new URL('lib/pdf-b25-guides.ts',root),'utf8')));
const {pdfB24Guides}=await import(asModule(await readFile(new URL('lib/pdf-b24-guides.ts',root),'utf8')));
const {rasterB24Guides}=await import(asModule(await readFile(new URL('lib/raster-b24-guides.ts',root),'utf8')));
const {textPracticalB25Guides}=await import(asModule(await readFile(new URL('lib/text-practical-b25-guides.ts',root),'utf8')));
const {batch25DataGuides}=await import(asModule(await readFile(new URL('lib/batch25-data-guides.ts',root),'utf8')));
const {interactiveB25Guides}=await import(asModule(await readFile(new URL('lib/interactive-b25-guides.ts',root),'utf8')));
const {rasterB25Guides}=await import(asModule(await readFile(new URL('lib/raster-b25-guides.ts',root),'utf8')));
const {practicalB27Guides}=await import(asModule(await readFile(new URL('lib/practical-b27-guides.ts',root),'utf8')));
const {practicalB26Guides}=await import(asModule(await readFile(new URL('lib/practical-b26-guides.ts',root),'utf8')));
const {batch26DataGuides}=await import(asModule(await readFile(new URL('lib/batch26-data-guides.ts',root),'utf8')));
const {mediaWorkflowB26Guides}=await import(asModule(await readFile(new URL('lib/media-workflow-b26-guides.ts',root),'utf8')));
const {officeB26Guides}=await import(asModule(await readFile(new URL('lib/office-b26-guides.ts',root),'utf8')));
const {rasterB26Guides}=await import(asModule(await readFile(new URL('lib/raster-b26-guides.ts',root),'utf8')));
const {editorialB27Guides}=await import(asModule(await readFile(new URL('lib/editorial-b27-guides.ts',root),'utf8')));
const {mediaWorkflowB27Guides}=await import(asModule(await readFile(new URL('lib/media-workflow-b27-guides.ts',root),'utf8')));
const {dataB29Guides}=await import(asModule(await readFile(new URL('lib/data-b29-guides.ts',root),'utf8')));
const {practicalB29Guides}=await import(asModule(await readFile(new URL('lib/practical-b29-guides.ts',root),'utf8')));
const {rasterB29Guides}=await import(asModule(await readFile(new URL('lib/raster-b29-guides.ts',root),'utf8')));
const {mediaB29Guides}=await import(asModule(await readFile(new URL('lib/media-b29-guides.ts',root),'utf8')));
const {dataB30Guides}=await import(asModule(await readFile(new URL('lib/data-b30-guides.ts',root),'utf8')));
const {mediaB30Guides}=await import(asModule(await readFile(new URL('lib/media-b30-guides.ts',root),'utf8')));
const {practicalB30Guides}=await import(asModule(await readFile(new URL('lib/practical-b30-guides.ts',root),'utf8')));
const {rasterB30Guides}=await import(asModule(await readFile(new URL('lib/raster-b30-guides.ts',root),'utf8')));
const {dataB34Guides}=await import(asModule(await readFile(new URL('lib/data-b34-guides.ts',root),'utf8')));
const {rasterB34Guides}=await import(asModule(await readFile(new URL('lib/raster-b34-guides.ts',root),'utf8')));
const {mediaB34Guides}=await import(asModule(await readFile(new URL('lib/media-b34-guides.ts',root),'utf8')));
const {practicalB34Guides}=await import(asModule(await readFile(new URL('lib/practical-b34-guides.ts',root),'utf8')));
const {practicalB35Guides}=await import(asModule(await readFile(new URL('lib/practical-b35-guides.ts',root),'utf8')));
const {dataB35Guides}=await import(asModule(await readFile(new URL('lib/data-b35-guides.ts',root),'utf8')));
const {mediaB35Guides}=await import(asModule(await readFile(new URL('lib/media-b35-guides.ts',root),'utf8')));
const {rasterB35Guides}=await import(asModule(await readFile(new URL('lib/raster-b35-guides.ts',root),'utf8')));
const {practicalB38Guides}=await import(asModule(await readFile(new URL('lib/practical-b38-guides.ts',root),'utf8')));
const {practicalB37Guides}=await import(asModule(await readFile(new URL('lib/practical-b37-guides.ts',root),'utf8')));
const {practicalB36Guides}=await import(asModule(await readFile(new URL('lib/practical-b36-guides.ts',root),'utf8')));
const {dataB38Guides}=await import(asModule(await readFile(new URL('lib/data-b38-guides.ts',root),'utf8')));
const {dataB37Guides}=await import(asModule(await readFile(new URL('lib/data-b37-guides.ts',root),'utf8')));
const {dataB36Guides}=await import(asModule(await readFile(new URL('lib/data-b36-guides.ts',root),'utf8')));
const {mediaB38Guides}=await import(asModule(await readFile(new URL('lib/media-b38-guides.ts',root),'utf8')));
const {mediaB37Guides}=await import(asModule(await readFile(new URL('lib/media-b37-guides.ts',root),'utf8')));
const {mediaB36Guides}=await import(asModule(await readFile(new URL('lib/media-b36-guides.ts',root),'utf8')));
const {rasterB38Guides}=await import(asModule(await readFile(new URL('lib/raster-b38-guides.ts',root),'utf8')));
const {rasterB37Guides}=await import(asModule(await readFile(new URL('lib/raster-b37-guides.ts',root),'utf8')));
const {rasterB36Guides}=await import(asModule(await readFile(new URL('lib/raster-b36-guides.ts',root),'utf8')));
const {practicalB39Guides}=await import(asModule(await readFile(new URL('lib/practical-b39-guides.ts',root),'utf8')));
const {mediaB39Guides}=await import(asModule(await readFile(new URL('lib/media-b39-guides.ts',root),'utf8')));
const {dataB39Guides}=await import(asModule(await readFile(new URL('lib/data-b39-guides.ts',root),'utf8')));
const {rasterB39Guides}=await import(asModule(await readFile(new URL('lib/raster-b39-guides.ts',root),'utf8')));
const {practicalB40Guides}=await import(asModule(await readFile(new URL('lib/practical-b40-guides.ts',root),'utf8')));
const {mediaB40Guides}=await import(asModule(await readFile(new URL('lib/media-b40-guides.ts',root),'utf8')));
const {dataB43Guides}=await import(asModule(await readFile(new URL('lib/data-b43-guides.ts',root),'utf8')));
const {dataB42Guides}=await import(asModule(await readFile(new URL('lib/data-b42-guides.ts',root),'utf8')));
const {dataB41Guides}=await import(asModule(await readFile(new URL('lib/data-b41-guides.ts',root),'utf8')));
const {dataB40Guides}=await import(asModule(await readFile(new URL('lib/data-b40-guides.ts',root),'utf8')));
const {rasterB43Guides}=await import(asModule(await readFile(new URL('lib/raster-b43-guides.ts',root),'utf8')));
const {rasterB42Guides}=await import(asModule(await readFile(new URL('lib/raster-b42-guides.ts',root),'utf8')));
const {rasterB41Guides}=await import(asModule(await readFile(new URL('lib/raster-b41-guides.ts',root),'utf8')));
const {rasterB40Guides}=await import(asModule(await readFile(new URL('lib/raster-b40-guides.ts',root),'utf8')));
const {practicalB42Guides}=await import(asModule(await readFile(new URL('lib/practical-b42-guides.ts',root),'utf8')));
const {practicalB41Guides}=await import(asModule(await readFile(new URL('lib/practical-b41-guides.ts',root),'utf8')));
const {mediaB43Guides}=await import(asModule(await readFile(new URL('lib/media-b43-guides.ts',root),'utf8')));
const {mediaB42Guides}=await import(asModule(await readFile(new URL('lib/media-b42-guides.ts',root),'utf8')));
const {mediaB41Guides}=await import(asModule(await readFile(new URL('lib/media-b41-guides.ts',root),'utf8')));
const {dataB44Guides}=await import(asModule(await readFile(new URL('lib/data-b44-guides.ts',root),'utf8')));
const {mediaB44Guides}=await import(asModule(await readFile(new URL('lib/media-b44-guides.ts',root),'utf8')));
const {rasterB44Guides}=await import(asModule(await readFile(new URL('lib/raster-b44-guides.ts',root),'utf8')));
const {webcamWorkedGuides}=await import(asModule(await readFile(new URL('lib/webcam-worked-guides.ts',root),'utf8')));
const {dtmfWorkedGuides}=await import(asModule(await readFile(new URL('lib/dtmf-worked-guides.ts',root),'utf8')));
const {roommateUtilitySplitGuides}=await import(asModule(await readFile(new URL('lib/roommate-utility-split-guides.ts',root),'utf8')));
const {pdfRegionTableGuides}=await import(asModule(await readFile(new URL('lib/pdf-region-table-guides.ts',root),'utf8')));
const {returnWarrantyGuides}=await import(asModule(await readFile(new URL('lib/return-warranty-guides.ts',root),'utf8')));
const {timedCaptionGuides}=await import(asModule(await readFile(new URL('lib/timed-caption-guides.ts',root),'utf8')));
const {applicationUploadGuides}=await import(asModule(await readFile(new URL('lib/application-upload-guides.ts',root),'utf8')));
const {rentalConditionGuides}=await import(asModule(await readFile(new URL('lib/rental-condition-guides.ts',root),'utf8')));
const {doorwayFitGuides}=await import(asModule(await readFile(new URL('lib/doorway-fit-planner-guides.ts',root),'utf8')));
const {lostPetFlyerGuides}=await import(asModule(await readFile(new URL('lib/lost-pet-flyer-guides.ts',root),'utf8')));
const {pdfSizeLimitGuides}=await import(asModule(await readFile(new URL('lib/pdf-size-limit-guides.ts',root),'utf8')));
const {petSitterGuides}=await import(asModule(await readFile(new URL('lib/pet-sitter-guides.ts',root),'utf8')));
const {chronologicalPhotoGuides}=await import(asModule(await readFile(new URL('lib/chronological-photo-guides.ts',root),'utf8')));
const {contactDuplicateReviewGuides}=await import(asModule(await readFile(new URL('lib/contact-duplicate-review-guides.ts',root),'utf8')));
const {screenUniformityGuides}=await import(asModule(await readFile(new URL('lib/screen-uniformity-guides.ts',root),'utf8')));
const {browserSupportReportGuides}=await import(asModule(await readFile(new URL('lib/browser-support-report-guides.ts',root),'utf8')));
const {calendarBusySnapshotGuides}=await import(asModule(await readFile(new URL('lib/calendar-busy-snapshot-guides.ts',root),'utf8')));
const {movingBoxFinderGuides}=await import(asModule(await readFile(new URL('lib/moving-box-finder-guides.ts',root),'utf8')));
const {recordingNotebookGuides}=await import(asModule(await readFile(new URL('lib/recording-notebook-guides.ts',root),'utf8')));
const {whatsAppTextReaderGuides}=await import(asModule(await readFile(new URL('lib/whatsapp-text-reader-guides.ts',root),'utf8')));
const {invoicePaymentMapperGuides}=await import(asModule(await readFile(new URL('lib/invoice-payment-mapper-guides.ts',root),'utf8')));
const {screenshotRedactionGuides}=await import(asModule(await readFile(new URL('lib/screenshot-redaction-guides.ts',root),'utf8')));
const {freezerLabelGuides}=await import(asModule(await readFile(new URL('lib/freezer-label-guides.ts',root),'utf8')));
const {pantryUseFirstGuides}=await import(asModule(await readFile(new URL('lib/pantry-use-first-guides.ts',root),'utf8')));
const {pdfSearchabilityGuides}=await import(asModule(await readFile(new URL('lib/pdf-searchability-guides.ts',root),'utf8')));
const {plainHtmlGuides}=await import(asModule(await readFile(new URL('lib/plain-html-guides.ts',root),'utf8')));
const {tabletopDiceGuides}=await import(asModule(await readFile(new URL('lib/tabletop-dice-guides.ts',root),'utf8')));
const {htmlDocumentPdfGuides}=await import(asModule(await readFile(new URL('lib/html-document-pdf-guides.ts',root),'utf8')));
const {countdownWorkedGuides}=await import(asModule(await readFile(new URL('lib/countdown-worked-guides.ts',root),'utf8')));
const {ageWorkedGuides}=await import(asModule(await readFile(new URL('lib/age-worked-guides.ts',root),'utf8')));
const {practicalB44Guides}=await import(asModule(await readFile(new URL('lib/practical-b44-guides.ts',root),'utf8')));
const {officeB44Guides}=await import(asModule(await readFile(new URL('lib/office-b44-guides.ts',root),'utf8')));
const {officeB43Guides}=await import(asModule(await readFile(new URL('lib/office-b43-guides.ts',root),'utf8')));
const {practicalB43Guides}=await import(asModule(await readFile(new URL('lib/practical-b43-guides.ts',root),'utf8')));
const {officeB42Guides}=await import(asModule(await readFile(new URL('lib/office-b42-guides.ts',root),'utf8')));
const {officeB41Guides}=await import(asModule(await readFile(new URL('lib/office-b41-guides.ts',root),'utf8')));
const {officeB40Guides}=await import(asModule(await readFile(new URL('lib/office-b40-guides.ts',root),'utf8')));
const {officeB39Guides}=await import(asModule(await readFile(new URL('lib/office-b39-guides.ts',root),'utf8')));
const {officeB38Guides}=await import(asModule(await readFile(new URL('lib/office-b38-guides.ts',root),'utf8')));
const {officeB37Guides}=await import(asModule(await readFile(new URL('lib/office-b37-guides.ts',root),'utf8')));
const {officeB36Guides}=await import(asModule(await readFile(new URL('lib/office-b36-guides.ts',root),'utf8')));
const {officeB35Guides}=await import(asModule(await readFile(new URL('lib/office-b35-guides.ts',root),'utf8')));
const {officeB34Guides}=await import(asModule(await readFile(new URL('lib/office-b34-guides.ts',root),'utf8')));
const {dataB33Guides}=await import(asModule(await readFile(new URL('lib/data-b33-guides.ts',root),'utf8')));
const {dataB32Guides}=await import(asModule(await readFile(new URL('lib/data-b32-guides.ts',root),'utf8')));
const {practicalB33Guides}=await import(asModule(await readFile(new URL('lib/practical-b33-guides.ts',root),'utf8')));
const {practicalB32Guides}=await import(asModule(await readFile(new URL('lib/practical-b32-guides.ts',root),'utf8')));
const {rasterB33Guides}=await import(asModule(await readFile(new URL('lib/raster-b33-guides.ts',root),'utf8')));
const {rasterB32Guides}=await import(asModule(await readFile(new URL('lib/raster-b32-guides.ts',root),'utf8')));
const {mediaB33Guides}=await import(asModule(await readFile(new URL('lib/media-b33-guides.ts',root),'utf8')));
const {mediaB32Guides}=await import(asModule(await readFile(new URL('lib/media-b32-guides.ts',root),'utf8')));
const {officeB33Guides}=await import(asModule(await readFile(new URL('lib/office-b33-guides.ts',root),'utf8')));
const {officeB32Guides}=await import(asModule(await readFile(new URL('lib/office-b32-guides.ts',root),'utf8')));
const {officeB31Guides}=await import(asModule(await readFile(new URL('lib/office-b31-guides.ts',root),'utf8')));
const {dataB31Guides}=await import(asModule(await readFile(new URL('lib/data-b31-guides.ts',root),'utf8')));
const {practicalB31Guides}=await import(asModule(await readFile(new URL('lib/practical-b31-guides.ts',root),'utf8')));
const {rasterB31Guides}=await import(asModule(await readFile(new URL('lib/raster-b31-guides.ts',root),'utf8')));
const {mediaB31Guides}=await import(asModule(await readFile(new URL('lib/media-b31-guides.ts',root),'utf8')));
const {officeB30Guides}=await import(asModule(await readFile(new URL('lib/office-b30-guides.ts',root),'utf8')));
const {officeB29Guides}=await import(asModule(await readFile(new URL('lib/office-b29-guides.ts',root),'utf8')));
const {officeB28Guides}=await import(asModule(await readFile(new URL('lib/office-b28-guides.ts',root),'utf8')));
const {officeB27Guides}=await import(asModule(await readFile(new URL('lib/office-b27-guides.ts',root),'utf8')));
const {rasterB27Guides}=await import(asModule(await readFile(new URL('lib/raster-b27-guides.ts',root),'utf8')));
const {practicalB28Guides}=await import(asModule(await readFile(new URL('lib/practical-b28-guides.ts',root),'utf8')));
const {rasterB28Guides}=await import(asModule(await readFile(new URL('lib/raster-b28-guides.ts',root),'utf8')));
const {mediaB28Guides}=await import(asModule(await readFile(new URL('lib/media-b28-guides.ts',root),'utf8')));
const {dataB28Guides}=await import(asModule(await readFile(new URL('lib/data-b28-guides.ts',root),'utf8')));
pages.push(...[...doorwayFitGuides,...lostPetFlyerGuides,...pdfSizeLimitGuides,...petSitterGuides,...chronologicalPhotoGuides,...contactDuplicateReviewGuides,...screenUniformityGuides,...browserSupportReportGuides,...calendarBusySnapshotGuides,...movingBoxFinderGuides,...recordingNotebookGuides,...whatsAppTextReaderGuides,...invoicePaymentMapperGuides,...screenshotRedactionGuides,...freezerLabelGuides,...roommateUtilitySplitGuides,...pantryUseFirstGuides,...rentalConditionGuides,...applicationUploadGuides,...timedCaptionGuides,...pdfRegionTableGuides,...returnWarrantyGuides,...pdfSearchabilityGuides,...plainHtmlGuides,...tabletopDiceGuides,...htmlDocumentPdfGuides,...officeB44Guides,...dataB44Guides,...mediaB44Guides,...rasterB44Guides,...dtmfWorkedGuides,...webcamWorkedGuides,...countdownWorkedGuides,...ageWorkedGuides,...practicalB44Guides,...officeB43Guides,...dataB43Guides,...mediaB43Guides,...practicalB43Guides,...rasterB43Guides,...officeB42Guides,...practicalB42Guides,...rasterB42Guides,...mediaB42Guides,...dataB42Guides,...rasterB41Guides,...practicalB41Guides,...mediaB41Guides,...practicalB40Guides,...mediaB40Guides,...dataB41Guides,...dataB40Guides,...rasterB40Guides,...officeB41Guides,...officeB40Guides,...rasterB39Guides,...dataB39Guides,...mediaB39Guides,...practicalB39Guides,...officeB39Guides,...practicalB38Guides,...dataB38Guides,...mediaB38Guides,...rasterB38Guides,...rasterB37Guides,...practicalB37Guides,...officeB38Guides,...officeB37Guides,...mediaB37Guides,...dataB37Guides,...practicalB36Guides,...dataB36Guides,...mediaB36Guides,...rasterB36Guides,...officeB36Guides,...rasterB35Guides,...dataB35Guides,...mediaB35Guides,...practicalB35Guides,...officeB35Guides,...dataB34Guides,...rasterB34Guides,...mediaB34Guides,...practicalB34Guides,...officeB34Guides,...practicalB33Guides,...mediaB33Guides,...dataB33Guides,...officeB33Guides,...dataB32Guides,...practicalB32Guides,...rasterB33Guides,...rasterB32Guides,...mediaB32Guides,...officeB32Guides,...officeB31Guides,...dataB31Guides,...practicalB31Guides,...rasterB31Guides,...mediaB31Guides,...dataB30Guides,...mediaB30Guides,...practicalB30Guides,...rasterB30Guides,...officeB30Guides,...officeB29Guides,...dataB29Guides,...practicalB29Guides,...rasterB29Guides,...mediaB29Guides,...dataB28Guides,...practicalB28Guides,...rasterB28Guides,...mediaB28Guides,...officeB28Guides,...practicalB27Guides,...editorialB27Guides,...mediaWorkflowB27Guides,...officeB27Guides,...rasterB27Guides,...rasterB26Guides,...officeB26Guides,...mediaWorkflowB26Guides,...batch26DataGuides,...practicalB26Guides,...rasterB25Guides,...batch25DataGuides,...interactiveB25Guides,...textPracticalB25Guides,...batch24DataGuides,...educationB24Guides,...pdfB25Guides,...pdfB24Guides,...rasterB24Guides,...editorialAccessB24Guides,...batch21DataGuides,...batch23DataGuides,...designB23Guides,...linkReviewB23Guides,...rasterGeneratorB23Guides,...mediaEditB21Guides,...rasterB21Guides,...officeBatch21Guides,...textStructureB22Guides,...rasterB22Guides,...officeBatch22Guides,...batch22DataGuides,...pdfB22Guides,...pdfB23Guides,...textEditingB21Guides,...textPreservationB20Guides,...batch20DataGuides,...masksAndSnapGuides,...textEditingB19Guides,...batch19DataGuides,...fadeClipGridGuides,...batch18DataGuides,...textLayoutB18Guides,...channelsAndWedgesGuides,...mediaAuditB18Guides,...officeBatch20Guides,...officeBatch19Guides,...officeBatch18Guides,...officeBatch17Guides,...inkBalanceGuides,...textStructureB17Guides,...mediaTimingB17Guides,...batch17DataGuides,...mediaRepairB16Guides,...textAccessB16Guides,...batch16DataGuides,...alphaMeasuringGuides,...officeBatch16Guides,...maskChannelsCheckerGuides,...dataDeliveryBatch15Guides,...textSharingB15Guides,...mediaTimelineB15Guides,...officePreflightB15Guides,...officeCanvasViewControlsGuides,...mediaCorrectionB14Guides,...batch14DataGuides,...wrapIslandsSpriteGuides,...pngCoverageEasingGuides,...officeStructureGuides,...mediaEditPreflightGuides,...dataContractGuides,...textLineWorkflowGuides,...textReviewBatch13Guides,...alphaEdgeStripeGuides,...localReconciliationGuides,...mediaPreflightGuides,...officeSharingScopeGuides,...textLayoutBatch12Guides,...plainWritingBatch11Guides,...mediaReviewGuides,...polygonClipGuides,...exchangeDataGuides,...officePresentationAuditGuides,...localWritingBatch10Guides,...textShadowGuides,...wavDeliveryCaptionGuides,...dataPointerRangeGuides,...designCalendarGuides,...practicalUtilityGuides,...csvPseudonymizerGuides,...privacyNetworkGuides,...subtitleRepairGuides,...subtitleOffsetGuides,...csvHeaderGuides,...jpegExifGuides,...powerpointVisualGuides,...localDataGuides,...textScheduleGuides,...proofPlanningGuides,...docxPageSetupGuides,...pngMetadataGuides,...srtReadingLoadGuides,...pdfPrintBleedGuides,...srtTrackGuides,...pdfStructureGuides,...docxStructuredGuides,...delimitedDataGuides,...srtClipCopyGuides,...docxMarkdownGuides,...pdfResourceAuditGuides,...localMediaGuides,...officeInspectionGuides,...pngProductionGuides,...structuredExportGuides,...officeInteroperabilityGuides,...wavSessionGuides,...imageDeclarationGuides,...editorialReviewGuides,...pdfDeclarationEditGuides,...operationReportGuides,...rasterWorkflowGuides,...officeLayoutAuditGuides,...csvReviewGuides,...textReviewBatch09Guides,...wavChannelGuides,...mediaReviewB19Guides,...mediaLocalB20Guides,...officeSharingAuditGuides].map(g=>({path:'/utilities/guides/'+g.slug,content:JSON.stringify(g)})));
const fileEnginePaths={
 'wav-window-polarity-audit':['lib/media-local-b20.ts','lib/wav-audio.ts'],
 'srt-remove-sound-only-cues':['lib/media-local-b20.ts'],
 'srt-to-lrc':['lib/media-local-b20.ts'],
 'wav-sample-jump-audit':['lib/media-review-b19.ts','lib/wav-audio.ts'],
 'srt-shift-from-cue':['lib/media-review-b19.ts'],
 'srt-inline-style-audit':['lib/media-review-b19.ts'],
 'wav-pcm-value-histogram':['lib/media-audit-b18.ts','lib/wav-audio.ts'],
 'srt-duration-audit':['lib/media-audit-b18.ts'],
 'srt-position-settings-audit':['lib/media-audit-b18.ts'],
 'wav-flatline-audit':['lib/media-timing-b17.ts','lib/wav-audio.ts'],
 'srt-snap-frame-grid':['lib/media-timing-b17.ts'],
 'srt-drop-duplicate-cues':['lib/media-timing-b17.ts'],
 'pptx-picture-crop-audit':['lib/office-local-inspections.ts'],
 'xlsx-hidden-dimension-audit':['lib/office-local-inspections.ts'],
 'docx-explicit-page-break-audit':['lib/office-local-inspections.ts'],
 'png-fill-enclosed-transparency':['lib/raster-workflows.ts'],
 'png-alpha-histogram':['lib/raster-workflows.ts'],
 'wav-mono-to-dual-mono':['lib/media-repair-b16.ts','lib/wav-audio.ts'],
 'wav-interpolate-gap':['lib/media-repair-b16.ts','lib/wav-audio.ts'],
 'srt-renumber-cues':['lib/media-repair-b16.ts'],
 'wav-center-dc-offset':['lib/media-timeline-b15.ts','lib/wav-audio.ts'],
 'wav-insert-silence':['lib/media-timeline-b15.ts','lib/wav-audio.ts'],
 'srt-sort-start-time':['lib/media-timeline-b15.ts'],
 'png-wrap-offset':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'png-alpha-islands':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'png-tile-occupancy':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'png-exact-color-coverage':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'wav-onset-alignment-audit':['lib/media-edit-preflight.ts','lib/wav-audio.ts'],
 'wav-zero-cut-finder':['lib/media-edit-preflight.ts','lib/wav-audio.ts'],
 'srt-cue-index-csv':['lib/media-edit-preflight.ts'],
 'png-edge-extrude':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'png-alpha-threshold':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'wav-dc-bias-report':['lib/wav-bias-and-matrix.ts','lib/wav-audio.ts'],
 'wav-mid-side-matrix':['lib/wav-bias-and-matrix.ts','lib/wav-audio.ts'],
 'srt-line-wrap':['lib/srt-line-wrap.ts'],
 'pdf-viewer-page-label-editor':['lib/pdf-declaration-edits.ts','lib/pdf-resource-audits.ts'],
 'pdf-print-scaling-preference':['lib/pdf-declaration-edits.ts','lib/pdf-resource-audits.ts'],
 'pdf-trim-box-setter':['lib/pdf-declaration-edits.ts','lib/pdf-resource-audits.ts'],
 'apply-png-opacity-mask':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'png-duotone':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'png-rounded-corners':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'png-edge-map':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'mirror-repeat-png':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'png-brightness-histogram':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'pptx-speaker-notes-export':['lib/office-local-inspections.ts'],
 'xlsx-stored-values-to-csv':['lib/office-local-inspections.ts'],
 'wav-stereo-pair-builder':['lib/wav-channel-workflows.ts','lib/wav-audio.ts'],
 'wav-channel-delay':['lib/wav-channel-workflows.ts','lib/wav-audio.ts'],
 'wav-quiet-block-attenuator':['lib/wav-channel-workflows.ts','lib/wav-audio.ts'],
 'docx-bookmark-map':['lib/office-local-inspections.ts'],
 'pptx-picture-alt-audit':['lib/office-local-inspections.ts'],
 'xlsx-defined-name-scope':['lib/office-local-inspections.ts'],
 'docx-field-type-map':['lib/office-local-inspections.ts'],
 'wav-sample-rate-converter':['lib/wav-delivery-checks.ts','lib/wav-audio.ts'],
 'wav-pcm-compare':['lib/wav-delivery-checks.ts','lib/wav-audio.ts'],
 'srt-speaker-label-inventory':['lib/srt-speaker-inventory.ts'],
 'png-hue-shift':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'png-halftone':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'pptx-media-relationship-audit':['lib/office-local-inspections.ts'],
 'xlsx-conditional-format-scope':['lib/office-local-inspections.ts'],
 'docx-table-header-audit':['lib/office-local-inspections.ts'],
 'pptx-legacy-comment-count':['lib/office-local-inspections.ts'],
 'xlsx-print-margins-audit':['lib/office-local-inspections.ts'],
 'docx-proofing-language-audit':['lib/office-local-inspections.ts'],
 'pptx-show-setup-audit':['lib/office-local-inspections.ts'],
 'xlsx-custom-view-audit':['lib/office-local-inspections.ts'],
 'docx-content-control-audit':['lib/office-local-inspections.ts'],
 'pptx-section-inventory':['lib/office-local-inspections.ts'],
 'xlsx-print-break-inventory':['lib/office-local-inspections.ts'],
 'docx-section-header-footer-map':['lib/office-local-inspections.ts'],
 'pptx-transition-map':['lib/office-local-inspections.ts'],
 'xlsx-pane-layout-audit':['lib/office-local-inspections.ts'],
 'docx-list-instance-audit':['lib/office-local-inspections.ts'],
 'png-rgb-channel-plate':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'png-seeded-grain':['lib/raster-workflows.ts','lib/png-metadata-audit.ts'],
 'wav-metadata-clean-copy':['lib/wav-loop-and-clean.ts','lib/wav-audio.ts'],
 'wav-loop-boundary-audit':['lib/wav-loop-and-clean.ts','lib/wav-audio.ts'],
 'srt-text-revision-compare':['lib/srt-text-revision-comparison.ts'],
 'pptx-canvas-inspector':['lib/office-local-inspections.ts'],
 'xlsx-merged-range-map':['lib/office-local-inspections.ts'],
 'docx-hyperlink-inventory':['lib/office-local-inspections.ts'],
 'wav-overlay-mixer':['lib/wav-session-edits.ts','lib/wav-audio.ts'],
 'wav-split-at-time':['lib/wav-session-edits.ts','lib/wav-audio.ts'],
 'wav-mute-interval':['lib/wav-session-edits.ts','lib/wav-audio.ts'],
 'jpeg-encoding-inspector':['lib/image-declarations.ts','lib/png-metadata-audit.ts'],
 'webp-animation-timeline':['lib/image-declarations.ts','lib/png-metadata-audit.ts'],
 'png-tile-seam-audit':['lib/image-declarations.ts','lib/png-metadata-audit.ts'],
 'mp4-track-inspector':['lib/mp4-track-inspector.ts'],
 'srt-drift-correction':['lib/srt-clip-and-copy.ts'],
 'srt-caption-free-intervals':['lib/srt-clip-and-copy.ts'],
 'pptx-slide-outline':['lib/office-local-inspections.ts'],
 'xlsx-formula-inventory':['lib/office-local-inspections.ts'],
 'docx-revision-audit':['lib/office-local-inspections.ts','lib/docx-page-setup.ts'],
 'png-print-resolution':['lib/png-production-tools.ts','lib/png-metadata-audit.ts'],
 'png-transparent-margin-audit':['lib/png-production-tools.ts','lib/png-metadata-audit.ts'],
 'sprite-atlas-frame-extractor':['lib/png-production-tools.ts','lib/png-metadata-audit.ts'],
 'srt-clip-excerpt':['lib/srt-clip-and-copy.ts'],
 'srt-replace-cue-text':['lib/srt-clip-and-copy.ts'],
 'pdf-font-resource-inspector':['lib/pdf-resource-audits.ts','lib/pdf-resource-audit-client.ts','lib/pdf-resource-audit.worker.ts'],
 'pdf-viewer-page-label-map':['lib/pdf-resource-audits.ts','lib/pdf-resource-audit-client.ts','lib/pdf-resource-audit.worker.ts'],
 'pdf-layer-defaults-inspector':['lib/pdf-resource-audits.ts','lib/pdf-resource-audit-client.ts','lib/pdf-resource-audit.worker.ts'],
 'pdf-output-intent-audit':['lib/pdf-resource-audits.ts','lib/pdf-resource-audit-client.ts','lib/pdf-resource-audit.worker.ts'],
 'pdf-encoded-size-analyzer':['lib/pdf-resource-audits.ts','lib/pdf-resource-audit-client.ts','lib/pdf-resource-audit.worker.ts'],
 'pdf-annotation-inventory':['lib/pdf-structure-reviews.ts','lib/pdf-structure-client.ts','lib/pdf-structure.worker.ts'],
 'pdf-form-structure-compare':['lib/pdf-structure-reviews.ts','lib/pdf-structure-client.ts','lib/pdf-structure.worker.ts'],
 'pdf-print-bleed-audit':['lib/pdf-print-bleed-audit.ts','lib/pdf-print-bleed-client.ts','lib/pdf-print-bleed.worker.ts'],
 'png-metadata-audit':['lib/png-metadata-audit.ts'],
 'docx-page-setup-audit':['lib/docx-page-setup.ts'],
 'docx-to-markdown':['lib/docx-page-setup.ts','lib/docx-markdown.ts'],
 'docx-structured-to-pdf':['lib/docx-page-setup.ts','lib/docx-structured-pdf.ts'],
};
for(const t of fileTools){
 const sources=await Promise.all((fileEnginePaths[t.slug]??[]).map(path=>readFile(new URL(path,root),'utf8')));
 pages.push({path:'/utilities/'+t.slug,content:JSON.stringify(t)+t.run.toString()+sources.join('')});
}
const {filenameAudit,filenameGuides}=await import(asModule(await readFile(new URL('lib/filename-collision-audit.ts',root),'utf8')));
const filenameSources=await Promise.all(['lib/filename-collision-audit.ts','components/filename-audit-workspace.tsx','app/utilities/filename-collision-audit/page.tsx','app/utilities/filename-collision-audit/filename.css'].map(file=>readFile(new URL(file,root),'utf8')));
const filenameGuideSource=await readFile(new URL('app/utilities/filename-collision-audit/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/utilities/'+filenameAudit.slug,content:filenameSources.join('')});
pages.push(...filenameGuides.map(g=>({path:'/utilities/'+filenameAudit.slug+'/guides/'+g.slug,content:JSON.stringify(g)+filenameGuideSource})));
const {markdownPngTool,markdownPngGuides}=await import(asModule(await readFile(new URL("lib/markdown-png-guides.ts",root),"utf8")));
const mdpngSources=await Promise.all(["lib/markdown-png.ts","lib/markdown-png-guides.ts","components/markdown-png-workspace.tsx","app/utilities/markdown-to-png/page.tsx","app/utilities/markdown-to-png/markdown-png.css"].map(file=>readFile(new URL(file,root),"utf8")));
const mdpngGuideSource=await readFile(new URL("app/utilities/markdown-to-png/guides/[slug]/page.tsx",root),"utf8");
pages.push({path:"/utilities/"+markdownPngTool.slug,content:mdpngSources.join("")});
pages.push(...markdownPngGuides.map(g=>({path:"/utilities/"+markdownPngTool.slug+"/guides/"+g.slug,content:JSON.stringify(g)+mdpngGuideSource})));
const {textFaviconTool,textFaviconGuides}=await import(asModule(await readFile(new URL("lib/text-favicon-guides.ts",root),"utf8")));
const tfavSources=await Promise.all(["lib/text-favicon.ts","lib/text-favicon-guides.ts","components/text-favicon-workspace.tsx","app/utilities/text-favicon/page.tsx","app/utilities/text-favicon/text-favicon.css"].map(file=>readFile(new URL(file,root),"utf8")));
const tfavGuideSource=await readFile(new URL("app/utilities/text-favicon/guides/[slug]/page.tsx",root),"utf8");
pages.push({path:"/utilities/"+textFaviconTool.slug,content:tfavSources.join("")});
pages.push(...textFaviconGuides.map(g=>({path:"/utilities/"+textFaviconTool.slug+"/guides/"+g.slug,content:JSON.stringify(g)+tfavGuideSource})));
const {imageCompareTool,imageCompareGuides}=await import(asModule(await readFile(new URL("lib/image-compare-info.ts",root),"utf8")));
const imcmpSources=await Promise.all(["lib/image-compare.ts","lib/image-compare-info.ts","components/image-compare-workspace.tsx","app/utilities/image-compare/page.tsx","app/utilities/image-compare/image-compare.css"].map(file=>readFile(new URL(file,root),"utf8")));
const imcmpGuideSource=await readFile(new URL("app/utilities/image-compare/guides/[slug]/page.tsx",root),"utf8");
pages.push({path:"/utilities/"+imageCompareTool.slug,content:imcmpSources.join("")});
pages.push(...imageCompareGuides.map(g=>({path:"/utilities/"+imageCompareTool.slug+"/guides/"+g.slug,content:JSON.stringify(g)+imcmpGuideSource})));
const {xlsxInventory,workbookGuides}=await import(asModule(await readFile(new URL('lib/xlsx-inventory-info.ts',root),'utf8')));
const inventorySource=await Promise.all(['lib/xlsx-inventory.ts','components/xlsx-inventory-workspace.tsx','app/utilities/xlsx-sheet-inventory/page.tsx','app/utilities/xlsx-sheet-inventory/inventory.css'].map(file=>readFile(new URL(file,root),'utf8')));
const inventoryGuideSource=await readFile(new URL('app/utilities/xlsx-sheet-inventory/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/utilities/'+xlsxInventory.slug,content:inventorySource.join('')});
pages.push(...workbookGuides.map(g=>({path:'/utilities/'+xlsxInventory.slug+'/guides/'+g.slug,content:JSON.stringify(g)+inventoryGuideSource})));
const {folderInspector,folderExamples}=await import(asModule(await readFile(new URL('lib/folder-inspector.ts',root),'utf8')));
const folderSources=await Promise.all(['lib/folder-inspector.ts','components/folder-inspector.tsx','app/utilities/folder-inspector/page.tsx','app/utilities/folder-inspector/folder.css'].map(file=>readFile(new URL(file,root),'utf8')));
const folderGuideSource=await readFile(new URL('app/utilities/folder-inspector/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/utilities/'+folderInspector.slug,content:folderSources.join('')});
pages.push(...folderExamples.map(g=>({path:'/utilities/'+folderInspector.slug+'/guides/'+g.slug,content:JSON.stringify(g)+folderGuideSource})));
const {qrScanner,qrScannerGuides}=await import(asModule(await readFile(new URL('lib/qr-scanner.ts',root),'utf8')));
const {qrGenerator,qrGeneratorGuides}=await import(asModule(await readFile(new URL('lib/qr-generator-info.ts',root),'utf8')));
const {qrChecker,qrCheckerGuides}=await import(asModule(await readFile(new URL('lib/qr-checker-info.ts',root),'utf8')));
const {bulkQr,bulkQrGuides}=await import(asModule(await readFile(new URL('lib/bulk-qr-info.ts',root),'utf8')));
const {barcodePair,barcodePairGuides}=await import(asModule(await readFile(new URL('lib/barcode-pair-info.ts',root),'utf8')));
const {qrLabelSheet,qrLabelSheetGuides}=await import(asModule(await readFile(new URL('lib/qr-label-sheet-info.ts',root),'utf8')));
pages.push(...[qrScanner,qrGenerator,qrChecker,bulkQr,barcodePair].map(t=>({path:'/utilities/'+t.slug,content:JSON.stringify(t)})));
const {csvFieldCompare,csvFieldGuides,zipManifestCompare,zipManifestGuides}=await import(asModule(await readFile(new URL('lib/local-comparisons-info.ts',root),'utf8')));
for(const [tool,guides] of [[csvFieldCompare,csvFieldGuides],[zipManifestCompare,zipManifestGuides]]){
 const base='/utilities/'+tool.slug;
 pages.push({path:base,content:JSON.stringify(tool)+await readFile(new URL('app'+base+'/page.tsx',root),'utf8')});
 const guideSource=await readFile(new URL('app'+base+'/guides/[slug]/page.tsx',root),'utf8');
 pages.push(...guides.map(g=>({path:base+'/guides/'+g.slug,content:JSON.stringify(g)+guideSource})));
}
const {csvKeyReconcile,csvKeyGuides}=await import(asModule(await readFile(new URL('lib/csv-key-reconcile-info.ts',root),'utf8')));
const csvKeyBase='/utilities/'+csvKeyReconcile.slug;
const csvKeyPage=await readFile(new URL('app'+csvKeyBase+'/page.tsx',root),'utf8');
const csvKeyGuidePage=await readFile(new URL('app'+csvKeyBase+'/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:csvKeyBase,content:JSON.stringify(csvKeyReconcile)+csvKeyPage});
pages.push(...csvKeyGuides.map(g=>({path:csvKeyBase+'/guides/'+g.slug,content:JSON.stringify(g)+csvKeyGuidePage})));
const {csvChart,csvChartGuides}=await import(asModule(await readFile(new URL('lib/csv-chart-info.ts',root),'utf8')));
const csvChartSource=await Promise.all(['lib/csv-chart.ts','components/csv-chart-workspace.tsx','app/utilities/csv-chart/page.tsx','app/utilities/csv-chart/chart.css'].map(file=>readFile(new URL(file,root),'utf8')));
const csvChartGuideSource=await readFile(new URL('app/utilities/csv-chart/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/utilities/'+csvChart.slug,content:JSON.stringify(csvChart)+csvChartSource.join('')});
pages.push(...csvChartGuides.map(guide=>({path:'/utilities/csv-chart/guides/'+guide.slug,content:JSON.stringify(guide)+csvChartGuideSource})));
const {localDesignTools}=await import(asModule(await readFile(new URL('lib/local-design-info.ts',root),'utf8')));
const designSource=await Promise.all(['lib/local-design.ts','components/local-design-workspace.tsx','components/local-design-pages.tsx','app/utilities/font-pairing-playground/design.css'].map(file=>readFile(new URL(file,root),'utf8')));
for(const tool of localDesignTools){
 const base='/utilities/'+tool.slug;
 pages.push({path:base,content:JSON.stringify(tool)+designSource.join('')});
 pages.push(...tool.guides.map(guide=>({path:base+'/guides/'+guide.slug,content:JSON.stringify(guide)+designSource[2]})));
}
const {classroomSheets}=await import(asModule(await readFile(new URL('lib/classroom-sheet-info.ts',root),'utf8')));
const classroomSource=await Promise.all(['lib/classroom-sheets.ts','components/classroom-workspace.tsx','components/classroom-pages.tsx','app/utilities/arithmetic-worksheet-maker/sheets.css'].map(file=>readFile(new URL(file,root),'utf8')));
for(const tool of classroomSheets){
 const base='/utilities/'+tool.slug;
 pages.push({path:base,content:JSON.stringify(tool)+classroomSource.join('')});
 pages.push(...tool.guides.map(guide=>({path:base+'/guides/'+guide.slug,content:JSON.stringify(guide)+classroomSource[2]})));
}
const {omrSheet,omrGuides}=await import(asModule(await readFile(new URL('lib/omr-sheet-info.ts',root),'utf8')));
const omrSource=await Promise.all(['lib/omr-sheet.ts','components/omr-sheet-workspace.tsx','app/utilities/omr-sheet-maker/page.tsx','app/utilities/omr-sheet-maker/omr.css'].map(file=>readFile(new URL(file,root),'utf8')));
const omrGuideSource=await readFile(new URL('app/utilities/omr-sheet-maker/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/utilities/'+omrSheet.slug,content:JSON.stringify(omrSheet)+omrSource.join('')});
pages.push(...omrGuides.map(guide=>({path:'/utilities/omr-sheet-maker/guides/'+guide.slug,content:JSON.stringify(guide)+omrGuideSource})));
const {seatingTool,seatingGuides}=await import(asModule(await readFile(new URL('lib/exam-seating-info.ts',root),'utf8')));
const seatingSource=await Promise.all(['lib/exam-seating.ts','components/exam-seating-workspace.tsx','app/utilities/exam-seating-planner/page.tsx','app/utilities/exam-seating-planner/seating.css'].map(file=>readFile(new URL(file,root),'utf8')));
const seatingGuideSource=await readFile(new URL('app/utilities/exam-seating-planner/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/utilities/'+seatingTool.slug,content:JSON.stringify(seatingTool)+seatingSource.join('')});
pages.push(...seatingGuides.map(guide=>({path:'/utilities/exam-seating-planner/guides/'+guide.slug,content:JSON.stringify(guide)+seatingGuideSource})));
const {retailSheetTool,retailSheetGuides}=await import(asModule(await readFile(new URL('lib/retail-label-info.ts',root),'utf8')));
const retailSheetSources=await Promise.all(['lib/retail-label.ts','lib/retail-label-info.ts','lib/linear-barcode.ts','components/retail-label-workspace.tsx','app/utilities/retail-barcode-label-sheet/page.tsx','app/utilities/retail-barcode-label-sheet/retail.css'].map(file=>readFile(new URL(file,root),'utf8')));
const retailGuideSource=await readFile(new URL('app/utilities/retail-barcode-label-sheet/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/utilities/'+retailSheetTool.slug,content:retailSheetSources.join('')});
pages.push(...retailSheetGuides.map(g=>({path:'/utilities/'+retailSheetTool.slug+'/guides/'+g.slug,content:JSON.stringify(g)+retailGuideSource})));
const {linearBarcodeTool,barcodeGuides}=await import(asModule(await readFile(new URL('lib/linear-barcode-info.ts',root),'utf8')));
const barcodeSource=await Promise.all(['lib/linear-barcode.ts','components/linear-barcode-workspace.tsx','app/utilities/barcode-generator/page.tsx','app/utilities/barcode-generator/barcode.css'].map(file=>readFile(new URL(file,root),'utf8')));
const barcodeGuideSource=await readFile(new URL('app/utilities/barcode-generator/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/utilities/'+linearBarcodeTool.slug,content:JSON.stringify(linearBarcodeTool)+barcodeSource.join('')});
pages.push(...barcodeGuides.map(guide=>({path:'/utilities/barcode-generator/guides/'+guide.slug,content:JSON.stringify(guide)+barcodeGuideSource})));
const qrLabelSource=await Promise.all(['components/qr-label-sheet-workspace.tsx','lib/qr-label-sheet.ts','app/utilities/qr-label-sheet/page.tsx','app/utilities/qr-label-sheet/sheet.css'].map(file=>readFile(new URL(file,root),'utf8')));
pages.push({path:'/utilities/'+qrLabelSheet.slug,content:JSON.stringify(qrLabelSheet)+qrLabelSource.join('')});
pages.push(...[...qrScannerGuides,...qrGeneratorGuides,...qrCheckerGuides,...bulkQrGuides,...barcodePairGuides,...qrLabelSheetGuides].map(g=>({path:'/utilities/qr-guides/'+g.slug,content:JSON.stringify(g)})));
const audioSource=await readFile(new URL('lib/audio-tools.ts',root),'utf8');
const {audioTools}=await import(asModule(audioSource));
const videoSource=await readFile(new URL('lib/video-tools.ts',root),'utf8');
const {videoTools}=await import(asModule(videoSource));
pages.push({path:'/media',content:audioSource+videoSource+(await readFile(new URL('app/media/page.tsx',root),'utf8'))});
pages.push(...audioTools.map(t=>({path:'/media/'+t.slug,content:JSON.stringify(t)})));
const {audioJoinGuides}=await import(asModule(await readFile(new URL('lib/audio-join-guides.ts',root),'utf8')));
const {waveformGuides}=await import(asModule(await readFile(new URL('lib/waveform-guides.ts',root),'utf8')));
const {audioInspectorGuides}=await import(asModule(await readFile(new URL('lib/audio-inspector-guides.ts',root),'utf8')));
const {audioTempoGuides}=await import(asModule(await readFile(new URL('lib/audio-tempo-guides.ts',root),'utf8')));
const {quietAuditGuides}=await import(asModule(await readFile(new URL('lib/wav-quiet-audit-guides.ts',root),'utf8')));
const {stereoAuditGuides}=await import(asModule(await readFile(new URL('lib/wav-stereo-audit-guides.ts',root),'utf8')));
const {peakAuditGuides}=await import(asModule(await readFile(new URL('lib/wav-peak-audit-guides.ts',root),'utf8')));
pages.push(...[...audioJoinGuides,...waveformGuides,...audioInspectorGuides,...audioTempoGuides,...peakAuditGuides,...stereoAuditGuides,...quietAuditGuides].map(g=>({path:'/media/guides/'+g.slug,content:JSON.stringify(g)})));
const {videoSpatialGuides}=await import(asModule(await readFile(new URL('lib/video-spatial-guides.ts',root),'utf8')));
pages.push(...videoSpatialGuides.map(g=>({path:'/media/guides/'+g.slug,content:JSON.stringify(g)})));
pages.push(...videoTools.map(t=>({path:'/media/'+t.slug,content:JSON.stringify(t)})));
const planningSource=await readFile(new URL('lib/planning-tools.ts',root),'utf8');
const {planningTools}=await import(asModule(planningSource));
pages.push({path:'/planning',content:planningSource+(await readFile(new URL('app/planning/page.tsx',root),'utf8'))});
pages.push(...planningTools.map(t=>({path:'/planning/'+t.slug,content:JSON.stringify(t)+t.calculate.toString()})));
const {practicalPlanningGuides}=await import(asModule(await readFile(new URL('lib/practical-planning-guides.ts',root),'utf8')));
pages.push(...practicalPlanningGuides.map(g=>({path:'/planning/guides/'+g.slug,content:JSON.stringify(g)})));
const archiveSource=await readFile(new URL('lib/archive-tools.ts',root),'utf8');
const {archiveTools}=await import(asModule(archiveSource));
pages.push({path:'/archives',content:archiveSource+(await readFile(new URL('app/archives/page.tsx',root),'utf8'))});
const archiveWorkspace=await readFile(new URL('components/archive-workspace.tsx',root),'utf8');
const archiveEngine=await readFile(new URL('lib/local-archive.ts',root),'utf8');
pages.push(...archiveTools.map(t=>({path:'/archives/'+t.slug,content:JSON.stringify(t)+archiveWorkspace+archiveEngine})));
const exportSource=await readFile(new URL('lib/export-tools.ts',root),'utf8');
const {exportTools}=await import(asModule(exportSource));
const exportFile=file=>readFile(new URL(file,root),'utf8');
const exportShared=(await Promise.all(['app/export/export.css','app/export/[slug]/page.tsx','components/export-workspace.tsx','lib/export-shipment.ts'].map(exportFile))).join('');
const exportGuide=await exportFile('app/export/[slug]/guide/page.tsx');
pages.push({path:'/export',content:exportSource+await exportFile('app/export/page.tsx')});
for(const t of exportTools){
  const path='/export/'+t.slug;
  pages.push({path,content:JSON.stringify(t)+exportShared},{path:path+'/guide',content:JSON.stringify(t)+exportGuide});
}
const businessSource=await readFile(new URL('lib/business-documents.ts',root),'utf8');
const businessDocModule=asModule(await readFile(new URL('lib/business-doc.ts',root),'utf8'));
const {businessDocuments}=await import(asModule(businessSource.replace("'./business-doc.ts'",JSON.stringify(businessDocModule))));
pages.push({path:'/business',content:businessSource+(await readFile(new URL('app/business/page.tsx',root),'utf8'))});
const businessWorkspace=(await Promise.all(['components/business-doc-workspace.tsx','components/business-doc-sheet.tsx','components/business-doc-sheet.css','components/business-doc-workspace.css','components/document-brand.ts'].map(file=>readFile(new URL(file,root),'utf8')))).join('');
const {purchaseOrderGuides}=await import(asModule(await readFile(new URL('lib/purchase-order-guides.ts',root),'utf8')));
const {rentReceiptTool,rentReceiptGuides}=await import(asModule(await readFile(new URL('lib/rent-receipt-info.ts',root),'utf8')));
const rentReceiptSource=await Promise.all(['lib/rent-receipt.ts','lib/business-doc.ts','app/business/rent-receipt/page.tsx'].map(file=>readFile(new URL(file,root),'utf8')));
const rentGuideSource=await readFile(new URL('app/business/rent-receipt/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/business/'+rentReceiptTool.slug,content:JSON.stringify(rentReceiptTool)+rentReceiptSource.join('')});
pages.push(...rentReceiptGuides.map(guide=>({path:'/business/rent-receipt/guides/'+guide.slug,content:JSON.stringify(guide)+rentGuideSource})));
const {salarySlipTool,salarySlipGuides}=await import(asModule(await readFile(new URL('lib/salary-slip-info.ts',root),'utf8')));
const salarySlipSource=await Promise.all(['lib/salary-slip.ts','lib/business-doc.ts','app/business/salary-slip/page.tsx'].map(file=>readFile(new URL(file,root),'utf8')));
const payGuideSource=await readFile(new URL('app/business/salary-slip/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/business/'+salarySlipTool.slug,content:JSON.stringify(salarySlipTool)+salarySlipSource.join('')});
pages.push(...salarySlipGuides.map(guide=>({path:'/business/salary-slip/guides/'+guide.slug,content:JSON.stringify(guide)+payGuideSource})));
const {expenseReportTool,expenseReportGuides}=await import(asModule(await readFile(new URL('lib/expense-report-info.ts',root),'utf8')));
const expenseReportSource=await Promise.all(['lib/expense-report.ts','lib/business-doc.ts','app/business/expense-report/page.tsx'].map(file=>readFile(new URL(file,root),'utf8')));
const expenseReportGuideSource=await readFile(new URL('app/business/expense-report/guides/[slug]/page.tsx',root),'utf8');
pages.push({path:'/business/'+expenseReportTool.slug,content:JSON.stringify(expenseReportTool)+expenseReportSource.join('')});
pages.push(...expenseReportGuides.map(guide=>({path:'/business/expense-report/guides/'+guide.slug,content:JSON.stringify(guide)+expenseReportGuideSource})));
const poGuideSource=await readFile(new URL('app/business/guides/[slug]/page.tsx',root),'utf8');
pages.push(...purchaseOrderGuides.map(guide=>({path:'/business/guides/'+guide.slug,content:JSON.stringify(guide)+poGuideSource})));
pages.push(...businessDocuments.map(t=>({path:'/business/'+t.slug,content:JSON.stringify(t)+businessSource+businessWorkspace})));
pages.push({path:'/utilities/premium-scientific-calculator',content:(await readFile(new URL('lib/scientific-calculator.ts',root),'utf8'))+(await readFile(new URL('components/scientific-calculator.tsx',root),'utf8'))+(await readFile(new URL('app/utilities/premium-scientific-calculator/page.tsx',root),'utf8'))});
const sortSources=['app/tools/sort-scanned-documents/page.tsx','components/sort-scanned-documents-studio.tsx','components/sort-scanned-documents-studio.css','lib/sort-scanned-documents.ts','lib/sort-scanned-documents-pdf.ts'];
pages.push({path:'/tools/sort-scanned-documents',content:(await Promise.all(sortSources.map(path=>readFile(new URL(path,root),'utf8')))).join('\n')});
const deskewSources=['app/tools/deskew-pdf/page.tsx','components/deskew-studio.tsx','components/deskew-studio.css','lib/deskew.ts','lib/deskew-pdf.ts'];
pages.push({path:'/tools/deskew-pdf',content:(await Promise.all(deskewSources.map(path=>readFile(new URL(path,root),'utf8')))).join('\n')});
const inspectorRoute='/tools/pdf-inspector';
pages.push({path:inspectorRoute,content:(await Promise.all(['app'+inspectorRoute+'/page.tsx','components/pdf-inspector.tsx','lib/pdf-inspector.ts'].map(path=>readFile(new URL(path,root),'utf8')))).join('\n')});
const readingOrderRoute='/tools/pdf-reading-order-review';
const readingOrderSource=await Promise.all(['app'+readingOrderRoute+'/page.tsx','components/pdf-reading-order-review.tsx','lib/pdf-reading-order.mjs'].map(path=>readFile(new URL(path,root),'utf8')));
pages.push({path:readingOrderRoute,content:readingOrderSource.join('\n')});
const readingOrderGuides=await readFile(new URL('app'+readingOrderRoute+'/guides/[guide]/page.tsx',root),'utf8');
for(const guide of ['tagged-two-column','no-tags-or-text']) pages.push({path:readingOrderRoute+'/guides/'+guide,content:readingOrderGuides});
// The English directory already owns the canonical slugs. Each registered
// translation gets its own entry and its own content fingerprint.
const guides=await import(asModule(await readFile(new URL('lib/merge-guide/routes.ts',root),'utf8')));
const sharedGuide=(await Promise.all(['components/merge-guide/article.tsx','components/merge-guide/controls.tsx','lib/merge-guide/publish.ts','lib/merge-guide/books.ts'].map(file=>readFile(new URL(file,root),'utf8')))).join('\n');
const {readGuideCatalog,readToolCatalog}=await import('./guide-catalog.mjs');
const catalog=await readGuideCatalog(guides);
const alternateXML = new Map();
function registerAlternates(links) {
 const xml=Object.entries(links).map(([tag,url])=>`<xhtml:link rel="alternate" hreflang="${tag}" href="${url}"/>`).join('');
 for(const url of new Set(Object.values(links)))alternateXML.set(new URL(url).pathname,xml);
}
for(const id of guides.guideIds) registerAlternates(guides.guideVariants(id,base));
for(const id of guides.toolKeys) registerAlternates(guides.toolVariants(id,base));
for(const locale of guides.toolLocales){
 if(locale==='en')continue;
 const {shared,tools}=await readToolCatalog(locale,guides);
 for(const id of guides.toolKeys){
   pages.push({path:guides.toolPath(locale,id),content:JSON.stringify([shared,tools[id]])});
 }
}
for(const locale of guides.locales){
 const {common,blogs,terms}=catalog[locale];
 for(const id of guides.guideIds){
  if(!guides.guideLocales(id).includes(locale))continue;
  const path=guides.pathFor(locale,id);
  const content=sharedGuide+JSON.stringify([guides.guides[id],terms,common,blogs[id]]);
  if(locale==='en')pages.find(page=>page.path===path).content+=content;
  else pages.push({path,content});
 }
}
// A page may leave the sitemap only with an explicit, permanent destination.
// Fail closed on new utility URLs until their publication status is reviewed.
const {isUtilityPage,utilityOwner}=await import(asModule(await readFile(new URL('lib/utility-groups.ts',root),'utf8')));
const {exampleDestination}=await import(asModule(await readFile(new URL('lib/utility-examples.ts',root),'utf8')));
const retained=new Map(pages.map(page=>[page.path,page]));
for(const page of pages){
 if(!page.path.startsWith('/utilities/')||isRetiredPath(page.path))continue;
 const slug=page.path.slice('/utilities/'.length);
 if(isUtilityPage(slug))continue;
 const owner=utilityOwner(slug);
 const target=owner?'/utilities/'+owner:exampleDestination(page.path)?.split('#')[0];
 if(!target||!retained.has(target)||isRetiredPath(target))throw Error('Unmapped utility or missing destination: '+page.path);
 retained.get(target).content+=page.content;
 retained.delete(page.path);
}
pages.splice(0,pages.length,...retained.values());
const entries=pages.map(page=>{const hash=createHash('sha256').update(page.content).digest('hex');state[page.path]={hash,lastmod:old[page.path]?.hash===hash?old[page.path].lastmod:today};return {path:page.path,lastmod:state[page.path].lastmod};});
entries.push(...[...imageTools,...creativeTools].map(t=>({path:'/lab/'+t.slug})));
entries.push(...['/start-here','/read','/convert','/about','/contact','/check-it-yourself','/help','/terms','/faq','/sitemap'].map(path=>({path})));
const retiredToolSlugs=new Set(retiredToolPaths.map(path=>path.split('/').pop()));
const isRetiredGuideEntry=entry=>{
 if(!entry.path.includes('/guides/'))return false;
 const match=/"tool"\s*:\s*"([a-z0-9-]+)"/.exec(entry.content||'');
 return !!match&&retiredToolSlugs.has(match[1]);
};
const urls=canonicalSitemapEntries(entries.filter(entry=>!isRetiredPath(entry.path)&&!isRetiredGuideEntry(entry)),canonicalToolRoutes).map(({path,lastmod})=>`<url><loc>${base+path}</loc>${lastmod?`<lastmod>${lastmod}</lastmod>`:''}${alternateXML.get(path)??''}</url>`);
await writeFile(stateURL,JSON.stringify(state,null,2)+'\n');
await writeFile(new URL('public/sitemap.xml',root),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+urls.join('\n')+'\n</urlset>\n');
console.log(`Generated ${seoPages.length+conversionGuides.length+2} social images and ${urls.length} sitemap URLs with content-tracked lastmod.`);





