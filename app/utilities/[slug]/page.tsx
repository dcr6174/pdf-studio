import {isPracticalB44} from '@/lib/practical-b44';
import {isPracticalB43} from '@/lib/practical-b43';
import {isPracticalB42} from '@/lib/practical-b42';
import {isPracticalB41} from '@/lib/practical-b41';
import {isPracticalB40} from '@/lib/practical-b40';
import {isPracticalB39} from '@/lib/practical-b39';
import {isPracticalB38} from '@/lib/practical-b38';
import {isPracticalB37} from '@/lib/practical-b37';
import {isPracticalB36} from '@/lib/practical-b36';
import {isPracticalB35} from '@/lib/practical-b35';
import {isPracticalB34} from '@/lib/practical-b34';
import {isDataB33} from '@/lib/data-b33';
import {isPracticalB33} from '@/lib/practical-b33';
import {isDataB32} from '@/lib/data-b32';
import {isPracticalB32} from '@/lib/practical-b32';
import {isDataB31} from '@/lib/data-b31';
import {isPracticalB31} from '@/lib/practical-b31';
import {isPracticalB30} from '@/lib/practical-b30';
import {isDataB30} from '@/lib/data-b30';
import {isDataB29} from '@/lib/data-b29';
import {isPracticalB29} from '@/lib/practical-b29';
import {isDataB28} from '@/lib/data-b28';
import {isPracticalB28} from '@/lib/practical-b28';
import {isPracticalB27} from '@/lib/practical-b27';
import {isPracticalB26} from '@/lib/practical-b26';
import {isInteractiveB25} from '@/lib/interactive-b25';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {workshopTools} from '@/lib/workshop-catalog';
import {everydayTools,getEverydayTool,isConversionCategory,tailUtilitySlugs} from '@/lib/everyday-tools';
import {fileTools,getFileTool} from '@/lib/file-tools';
import {toolCheckPages,checkWorkspaceProps} from '@/lib/tool-check-pages';
import {isDesignB23} from '@/lib/design-b23';
import {isRasterGenerator} from '@/lib/raster-generator-b23';
import {isEducationB24} from '@/lib/education-b24';
import {UtilityNotes} from '@/components/utility-notes';
import {notFound} from 'next/navigation';
/** Adds the missing noun, so "Celsius to Fahrenheit" reads as a converter and "Uppercase" as a tool. */
function utilityNoun(title:string){
 const t=title.toLowerCase();
 if(/\b(calculator|counter|converter|generator|picker|formatter|checker|validator|estimator|tool)\b/.test(t))return t;
 return /\bto\b|→/.test(t)?t+' converter':t+' tool';
}
/** Meta description: the task, the promise and the privacy point, kept under 160 characters. */
function utilityDescription(title:string,description:string){
 const base=description.replace(/\.$/,'')+'. Free online '+utilityNoun(title)+' that runs in your browser, with no upload or sign-up.';
 return base.length<=160?base:description.replace(/\.$/,'')+'. Free, runs in your browser, no upload.';
}
// Generated family tools are served live from the same registry; prerendering every
// one of them is what makes the build grow with the catalogue.
export function generateStaticParams(){return [...everydayTools,...fileTools,...workshopTools].filter(t=>!tailUtilitySlugs.has(t.slug)).map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const t=getEverydayTool(slug)??getFileTool(slug)??workshopTools.find(t=>t.slug===slug);return t?pageMeta('/utilities/'+slug,t.title+' — free online',utilityDescription(t.title,t.description)):{};}
// Resolve the selected client reference on the server. Avoid a browser-only
// loading shell and keep the workspace and its controls in the initial HTML.
async function workspace(slug:string, fileTool:boolean, identity:{title:string; description:string}) {
  if (slug==='doorway-fit-planner') {
    const {DoorwayFitWorkspace}=await import('@/components/doorway-fit-workspace');
    return <DoorwayFitWorkspace key={slug} {...identity}/>;
  }
  if (slug==='lost-pet-flyer') {
    const {LostPetFlyerWorkspace}=await import('@/components/lost-pet-flyer-workspace');
    return <LostPetFlyerWorkspace key={slug} {...identity}/>;
  }
  if (slug==='split-pdf-by-size-limit') {
    const {PdfSizeLimitWorkspace}=await import('@/components/pdf-size-limit-workspace');
    return <PdfSizeLimitWorkspace key={slug} {...identity}/>;
  }
  if (slug==='pet-sitter-handoff-sheet') {
    const {PetSitterWorkspace}=await import('@/components/pet-sitter-workspace');
    return <PetSitterWorkspace key={slug} {...identity}/>;
  }
  if (slug==='chronological-photo-copies') {
    const {ChronologicalPhotos}=await import('@/components/chronological-photo-workspace');
    return <ChronologicalPhotos key={slug} {...identity}/>;
  }
  if (slug==='contact-duplicate-review') {
    const {ContactDuplicateReview}=await import('@/components/contact-duplicate-review-workspace');
    return <ContactDuplicateReview key={slug} {...identity}/>;
  }
  if (slug==='screen-uniformity-check') {
    const {ScreenUniformity}=await import('@/components/screen-uniformity-workspace');
    return <ScreenUniformity key={slug} {...identity}/>;
  }
  if (slug==='browser-support-report') {
    const {BrowserSupportReport}=await import('@/components/browser-support-report-workspace');
    return <BrowserSupportReport key={slug} {...identity}/>;
  }
  if (slug==='calendar-busy-time-snapshot') {
    const {CalendarBusySnapshot}=await import('@/components/calendar-busy-snapshot-workspace');
    return <CalendarBusySnapshot key={slug} {...identity}/>;
  }
  if (slug==='moving-box-finder') {
    const {MovingBoxFinder}=await import('@/components/moving-box-finder-workspace');
    return <MovingBoxFinder key={slug} {...identity}/>;
  }
  if (slug==='recording-timestamp-notebook') {
    const {RecordingNotebook}=await import('@/components/recording-notebook-workspace');
    return <RecordingNotebook key={slug} {...identity}/>;
  }
  if (slug==='whatsapp-text-export-reader') {
    const {WhatsAppTextReaderWorkspace}=await import('@/components/whatsapp-text-reader-workspace');
    return <WhatsAppTextReaderWorkspace key={slug} {...identity}/>;
  }
  if (slug==='invoice-payment-mapper') {
    const {InvoicePaymentMapperWorkspace}=await import('@/components/invoice-payment-mapper-workspace');
    return <InvoicePaymentMapperWorkspace key={slug} {...identity}/>;
  }
  if (slug==='screenshot-redactor') {
    const {ScreenshotRedactorWorkspace}=await import('@/components/screenshot-redactor-workspace');
    return <ScreenshotRedactorWorkspace key={slug} {...identity}/>;
  }
  if (slug==='freezer-label-maker') {
    const {FreezerLabelsWorkspace}=await import('@/components/freezer-labels-workspace');
    return <FreezerLabelsWorkspace key={slug} {...identity}/>;
  }
  if (slug==='roommate-utility-split') {
    const {RoommateUtilitySplit}=await import('@/components/roommate-utility-split');
    return <RoommateUtilitySplit key={slug} {...identity}/>;
  }
  if (slug==='pdf-table-region-review') {
    const {PdfRegionTableWorkspace}=await import('@/components/pdf-region-table-workspace');
    return <PdfRegionTableWorkspace key={slug} {...identity}/>;
  }
  if (slug==='return-warranty-desk') {
    const {ReturnWarrantyWorkspace}=await import('@/components/return-warranty-workspace');
    return <ReturnWarrantyWorkspace key={slug} {...identity}/>;
  }
  if (slug==='timed-caption-editor') {
    const {TimedCaptionWorkspace}=await import('@/components/timed-caption-workspace');
    return <TimedCaptionWorkspace key={slug} {...identity}/>;
  }
  if (slug==='application-upload-check') {
    const {ApplicationUploadWorkspace}=await import('@/components/application-upload-workspace');
    return <ApplicationUploadWorkspace key={slug} {...identity}/>;
  }
  if (slug==='rental-condition-photo-report') {
    const {RentalConditionWorkspace}=await import('@/components/rental-condition-workspace');
    return <RentalConditionWorkspace key={slug} {...identity}/>;
  }
  if (slug==='pantry-use-first-list') {
    const {PantryUseFirstWorkspace}=await import('@/components/pantry-use-first-workspace');
    return <PantryUseFirstWorkspace key={slug} {...identity}/>;
  }
  if (slug==='pdf-searchability-check') {
    const {PdfSearchabilityWorkspace}=await import('@/components/pdf-searchability-workspace');
    return <PdfSearchabilityWorkspace key={slug} {...identity}/>;
  }
  if (slug==='html-to-text') {
    const {PlainHtmlWorkspace}=await import('@/components/plain-html-workspace');
    return <PlainHtmlWorkspace key={slug} {...identity}/>;
  }
  if (slug==='dice-roller') {
    const {TabletopDiceWorkspace}=await import('@/components/tabletop-dice-workspace');
    return <TabletopDiceWorkspace key={slug} {...identity}/>;
  }
  if (slug==='html-to-pdf') {
    const {HtmlDocumentPdfWorkspace}=await import('@/components/html-document-pdf-workspace');
    return <HtmlDocumentPdfWorkspace key={slug} {...identity}/>;
  }
  if (slug==='countdown-timer') {
    const {CountdownTimer}=await import('@/components/countdown-timer');
    return <CountdownTimer key={slug} {...identity}/>;
  }
  if (slug==='dtmf-tone-generator') {
    const {DtmfWorkspace}=await import('@/components/dtmf-workspace');
    return <DtmfWorkspace key={slug} {...identity}/>;
  }
  if (slug==='webcam-test') {
    const {WebcamPreview}=await import('@/components/webcam-preview');
    return <WebcamPreview key={slug} {...identity}/>;
  }
  if (slug==='age-calculator') {
    const {AgeCalculator}=await import('@/components/age-calculator');
    return <AgeCalculator key={slug} {...identity}/>;
  }
  if (isPracticalB44(slug)) {
    const {PracticalB44Workspace} = await import('@/components/practical-b44-workspace');
    return <PracticalB44Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB43(slug)) {
    const {PracticalB43Workspace} = await import('@/components/practical-b43-workspace');
    return <PracticalB43Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB42(slug)) {
    const {PracticalB42Workspace} = await import('@/components/practical-b42-workspace');
    return <PracticalB42Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB41(slug)) {
    const {PracticalB41Workspace} = await import('@/components/practical-b41-workspace');
    return <PracticalB41Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB40(slug)) {
    const {PracticalB40Workspace} = await import('@/components/practical-b40-workspace');
    return <PracticalB40Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB39(slug)) {
    const {PracticalB39Workspace} = await import('@/components/practical-b39-workspace');
    return <PracticalB39Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB38(slug)) {
    const {PracticalB38Workspace} = await import('@/components/practical-b38-workspace');
    return <PracticalB38Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB37(slug)) {
    const {PracticalB37Workspace} = await import('@/components/practical-b37-workspace');
    return <PracticalB37Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB36(slug)) {
    const {PracticalB36Workspace} = await import('@/components/practical-b36-workspace');
    return <PracticalB36Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB35(slug)) {
    const {PracticalB35Workspace} = await import('@/components/practical-b35-workspace');
    return <PracticalB35Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (slug==='stereo-tone-pair') {
    const {StereoTonePair} = await import('@/components/stereo-tone-pair');
    return <StereoTonePair key={slug} {...identity}/>;
  }
  if (isPracticalB34(slug)) {
    const {PracticalB34Workspace} = await import('@/components/practical-b34-workspace');
    return <PracticalB34Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isDataB33(slug)) {
    const {DataB33Workspace} = await import('@/components/data-b33-workspace');
    return <DataB33Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB33(slug)) {
    const {PracticalB33Workspace} = await import('@/components/practical-b33-workspace');
    return <PracticalB33Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isDataB32(slug)) {
    const {DataB32Workspace} = await import('@/components/data-b32-workspace');
    return <DataB32Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB32(slug)) {
    const {PracticalB32Workspace} = await import('@/components/practical-b32-workspace');
    return <PracticalB32Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isDataB31(slug)) {
    const {DataB31Workspace} = await import('@/components/data-b31-workspace');
    return <DataB31Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB31(slug)) {
    const {PracticalB31Workspace} = await import('@/components/practical-b31-workspace');
    return <PracticalB31Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isDataB30(slug)) {
    const {DataB30Workspace} = await import('@/components/data-b30-workspace');
    return <DataB30Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isDataB29(slug)) {
    const {DataB29Workspace} = await import('@/components/data-b29-workspace');
    return <DataB29Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB30(slug)) {
    const {PracticalB30Workspace} = await import('@/components/practical-b30-workspace');
    return <PracticalB30Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB29(slug)) {
    const {PracticalB29Workspace} = await import('@/components/practical-b29-workspace');
    return <PracticalB29Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isDataB28(slug)) {
    const {DataB28Workspace} = await import('@/components/data-b28-workspace');
    return <DataB28Workspace key={slug} slug={slug} {...identity}/>;
  }
  const checkCopy = toolCheckPages[slug];
  if (checkCopy) {
    const {ToolCheckPage} = await import('@/components/tool-check-page');
    const {ToolCheckWorkspace} = await import('@/components/tool-check-workspace');
    return <ToolCheckPage key={slug} copy={checkCopy}><ToolCheckWorkspace slug={slug} {...checkWorkspaceProps[slug]}/></ToolCheckPage>;
  }
  if (fileTool) {
    const {FileUtilityWorkspace} = await import('@/components/file-utility-workspace');
    return <FileUtilityWorkspace key={slug} slug={slug}/>;
  }
  if (isPracticalB28(slug)) {
    const {PracticalB28Workspace} = await import('@/components/practical-b28-workspace');
    return <PracticalB28Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isPracticalB27(slug)) {
    const {PracticalB27Workspace} = await import('@/components/practical-b27-workspace');
    return <PracticalB27Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (slug==='pomodoro-timer') {
    const {PomodoroB26Workspace} = await import('@/components/pomodoro-b26-workspace');
    return <PomodoroB26Workspace key={slug} {...identity}/>;
  }
  if (isPracticalB26(slug)) {
    const {PracticalB26Workspace} = await import('@/components/practical-b26-workspace');
    return <PracticalB26Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isInteractiveB25(slug)) {
    const {InteractiveB25Workspace} = await import('@/components/interactive-b25-workspace');
    return <InteractiveB25Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isEducationB24(slug)) {
    const {EducationB24Workspace} = await import('@/components/education-b24-workspace');
    return <EducationB24Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isDesignB23(slug)) {
    const {DesignB23Workspace} = await import('@/components/design-b23-workspace');
    return <DesignB23Workspace key={slug} slug={slug} {...identity}/>;
  }
  if (isRasterGenerator(slug)) {
    const {RasterGeneratorWorkspace} = await import('@/components/raster-generator-b23');
    return <RasterGeneratorWorkspace key={slug} slug={slug}/>;
  }
  const tool=getEverydayTool(slug);
  if (tool&&isConversionCategory(tool.category)) {
    const {UnitConverter}=await import('@/components/unit-converter');
    return <UnitConverter key={slug} slug={slug}/>;
  }
  const {EverydayWorkspace} = await import('@/components/everyday-workspace');
  return <EverydayWorkspace key={slug} slug={slug}/>;
}

export default async function UtilityPage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  if(workshopTools.some(t=>t.slug===slug)){
    const {Workshop}=await import('@/components/workshop');
    return <SiteFrame><main className="everyday-page"><Workshop key={slug} slug={slug}/></main></SiteFrame>;
  }
  const fileTool=getFileTool(slug);
  const tool=getEverydayTool(slug)??fileTool;
  if (!tool) notFound();
  const content=await workspace(slug, Boolean(fileTool), {title:tool.title,description:tool.description});
  return <SiteFrame>
    <main className="everyday-page">
      {content}
      <UtilityNotes tool={tool}/>
    </main>
  </SiteFrame>;
}
