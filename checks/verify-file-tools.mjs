import './verify-data-b39.mjs';
import './verify-media-b39.mjs';
import './verify-raster-b39.mjs';
import './verify-media-b38.mjs';
import './verify-raster-b38.mjs';
import './verify-raster-b37.mjs';
import './verify-raster-b36.mjs';
import './verify-media-b36.mjs';
import "./verify-media-b30.mjs";
import "./verify-raster-b30.mjs";
import './verify-media-timeline-b15.mjs';
import './verify-media-edit-preflight-tools.mjs';
import './verify-media-preflight-tools.mjs';
import './verify-raster-workflows.mjs';
import './verify-pdf-declaration-edits.mjs';
import './verify-wav-session-edits.mjs';
import './verify-wav-channel-workflows.mjs';
import './verify-media-review-tools.mjs';
import './verify-wav-delivery-caption-tools.mjs';
import './verify-local-media.mjs';
import './verify-image-declarations.mjs';
import './verify-srt-clip-and-copy.mjs';
import {csvHeaderGuides} from '../lib/csv-header-guides.ts';
import {subtitleRepairGuides} from '../lib/subtitle-repair-guides.ts';
import assert from 'node:assert/strict';
import './verify-subtitle-offset.mjs';
import './verify-png-metadata-audit.mjs';
import './verify-png-production-tools.mjs';
import './verify-pdf-declarations.mjs';
import './verify-pdf-print-bleed.mjs';
import './verify-pdf-structure-reviews.mjs';
import './verify-pdf-resource-audits.mjs';
import {fileTools,runFileTool,searchFileTools} from '../lib/file-tools.ts';
import {everydayTools} from '../lib/everyday-tools.ts';
const make=(value,name='sample.txt')=>new File([value],name);
const run=runFileTool;
const inspectorEntries=['word-file-check','image-file-check','json-file-check','srt-file-check','powerpoint-file-check','excel-file-check'];
assert.equal(fileTools.length,405+inspectorEntries.length);
for(const slug of inspectorEntries){
 const tool=fileTools.find(t=>t.slug===slug);
 assert.ok(tool?.browserOnly,slug+' is browser-local');
 assert.ok(tool.sample().length,slug+' has a sample');
}
assert.equal(new Set([...fileTools,...everydayTools].map(t=>t.slug)).size,fileTools.length+everydayTools.length,'all utility routes unique');
assert.equal(new Set([...fileTools,...everydayTools].map(t=>t.description)).size,fileTools.length+everydayTools.length,'all descriptions unique');
const officeAssetIds=new Set(['docx-to-editable-odt','xlsx-to-editable-ods','pptx-to-editable-odp','docx-set-paragraph-alignment','xlsx-set-print-gridlines','pptx-set-slide-master-artwork','docx-set-keep-with-next','xlsx-set-screen-zoom','pptx-set-starting-slide-number','docx-set-widow-control','xlsx-set-zero-visibility','pptx-set-show-range','docx-set-section-line-numbering','xlsx-set-worksheet-gridlines','pptx-set-show-loop','docx-compare-paragraphs','xlsx-compare-rectangle-literals','pptx-set-slide-auto-advance','docx-combine-editable-bodies','xlsx-expand-merged-labels-csv','pptx-replace-presenter-notes']);
const officeAssetFetch=globalThis.fetch;
const browserSamples={
 'word-file-check':['.docx'],'excel-file-check':['.xlsx'],'powerpoint-file-check':['.pptx'],
 'image-file-check':['.png'],'json-file-check':['.json'],'srt-file-check':['.srt'],
 'pdf-searchability-check':['.pdf'],
 'html-to-text':['.html'],
 'html-to-pdf':['.html'],
 'jpeg-extract-icc-profile':['.jpg'],'pgm-binary-grayscale-to-png':['.pgm'],'png-tilt-shift-focus-band':['.png'],
 'webvtt-remove-notes':['.vtt'],'srt-append-segments':['.srt','.srt'],'wav-exact-repeat-blocks-audit':['.wav'],
 'csv-weekly-availability-intersection':['.csv'],'csv-grouped-pair-checklist':['.csv'],'json-reverse-lookup-audit':['.json'],
 'docx-to-editable-odt':['.docx'],'xlsx-to-editable-ods':['.xlsx'],'pptx-to-editable-odp':['.pptx'],
 'docx-set-paragraph-alignment':['.docx'],'xlsx-set-print-gridlines':['.xlsx'],'pptx-set-slide-master-artwork':['.pptx'],
 'csv-cross-list-interval-intersection':['.csv'],'csv-dependency-waves':['.csv'],'json-unsafe-integer-literal-audit':['.json'],
 'csv-status-dwell-report':['.csv'],'csv-pareto-frontier':['.csv'],'json-shape-drift-audit':['.json'],
 'wav-peak-compressor':['.wav'],'wav-sample-bit-use-audit':['.wav'],'srt-rolling-prefix-cleaner':['.srt'],
 'wav-stereo-width':['.wav'],'wav-to-raw-pcm16':['.wav'],'srt-directional-control-audit':['.srt'],
 'jpeg-grid-seam-audit':['.jpg'],'png-light-dark-proof':['.png'],'png-to-binary-pbm':['.png'],
 'png-pixel-art-edge-upscale':['.png'],'png-local-contrast-map':['.png'],
 'wav-high-pass-rumble-filter':['.wav'],'wav-isolated-click-repair':['.wav'],'srt-mask-literal-phrase':['.srt'],
 'docx-set-keep-with-next':['.docx'],'xlsx-set-screen-zoom':['.xlsx'],'pptx-set-starting-slide-number':['.pptx'],
 'docx-set-widow-control':['.docx'],'xlsx-set-zero-visibility':['.xlsx'],'pptx-set-show-range':['.pptx'],
 'docx-set-section-line-numbering':['.docx'],'xlsx-set-worksheet-gridlines':['.xlsx'],'pptx-set-show-loop':['.pptx'],
 'csv-peak-concurrent-demand':['.csv'],'csv-status-transition-matrix':['.csv'],'json-expand-nested-arrays':['.json'],
 'csv-resource-coverage-gaps':['.csv'],'csv-fill-numeric-gaps':['.csv'],'json-field-value-frequencies':['.json'],
 'wav-to-aiff-pcm16':['.wav'],'srt-to-plain-ttml':['.srt'],'wav-frequency-band-snapshot':['.wav'],
 'photo-attachment-batch-check':['.png','.png'],'png-connected-region-isolator':['.png'],'png-ring-to-strip':['.png'],
 'png-print-safe-area-proof':['.png'],'png-radial-color-fringe':['.png'],'png-isometric-tile-projection':['.png'],
 'csv-flatten-multirow-header':['.csv'],'csv-append-composite-key':['.csv'],'json-index-records-by-id':['.json'],
 'srt-hold-short-cues':['.srt'],'csv-chapters-to-ffmetadata':['.csv'],'wav-stereo-delay-estimate':['.wav'],
 'png-alpha-skeleton':['.png'],'png-radial-twirl':['.png'],'png-depth-fog-composite':['.png','.png'],
 'docx-compare-paragraphs':['.docx','.docx'],'xlsx-compare-rectangle-literals':['.xlsx','.xlsx'],'pptx-set-slide-auto-advance':['.pptx'],
 'png-alpha-signed-distance-field':['.png'],'png-manual-palette-match':['.png'],'png-content-aware-width-reduction':['.png'],
 'docx-combine-editable-bodies':['.docx','.docx'],'xlsx-expand-merged-labels-csv':['.xlsx'],'pptx-replace-presenter-notes':['.pptx'],
 'csv-expand-integer-ranges':['.csv'],'html-table-grid-to-csv':['.html'],'json-patch-generator-local':['.json','.json'],
 'wav-align-named-cue':['.wav','.wav'],'word-times-csv-to-webvtt':['.csv'],'wav-estimate-sustained-note':['.wav'],
 'pptx-replace-slide-literal-text':['.pptx'],'docx-remove-legacy-comments':['.docx'],'xlsx-export-rectangle-values':['.xlsx'],
 'browser-bookmarks-to-csv':['.html'],'csv-coordinate-points-to-geojson':['.csv'],'xml-record-attributes-to-csv':['.xml'],
 'wav-loop-room-tone-fill':['.wav','.wav'],'srt-blackout-windows':['.srt'],'wav-cue-sheet-pdf':['.wav'],
 'png-perspective-stamp':['.png'],'png-reference-luminance-match':['.png','.png'],'png-straight-motion-blur':['.png'],
 'gpx-segment-distance-elevation':['.gpx'],'wav-gain-envelope':['.wav'],'wav-replace-intervals-with-beep':['.wav'],'srt-pseudonymize-speaker-prefixes':['.srt'],'ods-typed-to-xlsx':['.ods'],'odp-text-to-pptx':['.odp'],'odt-to-editable-docx':['.odt'],'png-dust-region-repair':['.png'],'png-paired-exposure-fusion':['.png','.png'],'png-retouch-frequency-separation':['.png'],
 'mp4-aac-to-wav':['.mp4'],'wav-mains-hum-notch':['.wav'],'caption-spreadsheet-to-webvtt':['.csv'],'odt-text-to-pdf':['.odt'],'docx-chapters-to-epub':['.docx'],'pptx-to-word-handout':['.pptx'],'gpx-track-points-to-csv':['.gpx'],
 'apng-frames-to-png-zip':['.apng'],'jpeg-extract-exif-thumbnail':['.jpg'],'png-layer-stack-to-openraster':['.png','.png'],
 'opml-subscriptions-to-csv':['.opml'],'png-height-map-to-normal-map':['.png'],'png-apply-cube-lut':['.png','.cube'],'png-exposure-warning-overlay':['.png'],
 'docx-set-table-repeat-header':['.docx'],'xlsx-set-print-margins':['.xlsx'],'pptx-set-picture-alt-text':['.pptx'],'docx-set-paragraph-page-break':['.docx'],'xlsx-set-worksheet-tab-color':['.xlsx'],'pptx-reorder-slides':['.pptx'],'ico-extract-png-frames':['.ico'],'uncompressed-tiff-to-png':['.tif'],'png-recover-matte-alpha':['.png','.png'],
 'tga-to-png':['.tga'],'ppm-to-png':['.ppm'],'png-point-defect-repair':['.png'],
 'docx-replace-literal-body-text':['.docx'],'xlsx-freeze-worksheet-panes':['.xlsx'],'pptx-set-slide-visibility':['.pptx'],
 'csv-to-word-table':['.csv'],'xlsx-visible-sheets-zip':['.xlsx'],'pptx-clear-speaker-note-text':['.pptx'],
 'png-indexed-color-export':['.png'],'png-polygon-cutout':['.png'],'png-positioned-composite':['.png','.png'],
 'markdown-to-powerpoint':['.md'],'xlsx-values-only-copy':['.xlsx'],'docx-embedded-images-zip':['.docx'],'png-clone-patch-repair':['.png'],'png-split-visible-parts':['.png'],'png-transparent-color-bleed':['.png'],
 'markdown-to-docx':['.md'],'csv-to-xlsx-text':['.csv'],'photos-to-powerpoint':['.png'],
 'png-matte-fringe-correction':['.png'],'png-opacity-align':['.png','.png'],'png-color-separation-zip':['.png'],
 'docx-text-box-to-txt':['.docx'],'xlsx-number-format-profile':['.xlsx'],'pptx-animated-slide-finder':['.pptx'],
 'png-nine-slice-resize':['.png'],'png-alpha-silhouette':['.png'],'png-rgb-mask-pack':['.png','.png','.png'],
 'xml-syntax-check':['.xml'],'xml-namespace-inventory':['.xml'],
 'docx-table-to-csv':['.docx'],'xlsx-cell-hyperlink-audit':['.xlsx'],'pptx-slide-picture-export':['.pptx'],
 'docx-referenced-footnotes-to-text':['.docx'],'pptx-table-to-markdown':['.pptx'],'xlsx-formulas-to-json':['.xlsx'],
 'png-adaptive-threshold':['.png'],'png-crop-marks':['.png'],'png-shadow-layer':['.png'],
 'png-frames-to-gif':['.png','.png'],'png-white-knockout':['.png'],'png-ordered-dither':['.png'],
 'png-pencil-sketch':['.png'],'png-circle-avatar':['.png'],'stitch-two-pngs':['.png','.png'],
 'png-red-cyan-comparison':['.png','.png'],'png-alpha-difference-map':['.png','.png'],'png-seam-equalizer':['.png'],
 'png-emboss':['.png'],'png-solarize':['.png'],'png-chroma-key':['.png'],
 'pptx-table-merge-audit':['.pptx'],'xlsx-error-cell-audit':['.xlsx'],'docx-comment-anchor-audit':['.docx'],
 'png-three-color-palette':['.png'],'png-duplicate-scanline-report':['.png'],'png-pixel-line-sampler':['.png'],
 'png-alpha-morphology':['.png'],'png-luma-to-alpha':['.png'],
 'pptx-master-artwork-audit':['.pptx'],
 'xlsx-gridline-view-audit':['.xlsx'],
 'docx-line-numbering-audit':['.docx'],
 'pptx-slide-placeholder-audit':['.pptx'],'xlsx-row-height-audit':['.xlsx'],'docx-direct-hidden-run-audit':['.docx'],
 'png-alpha-edge-fade':['.png'],'png-channel-clipping-audit':['.png'],
 'pptx-layout-usage-audit':['.pptx'],'xlsx-sheet-tab-color-audit':['.xlsx'],'docx-paragraph-border-audit':['.docx'],
 'png-alpha-mirror-audit':['.png'],'png-rgb-channel-offset':['.png'],
 'pptx-embedded-chart-map':['.pptx'],'xlsx-sheet-protection-audit':['.xlsx'],'docx-table-grid-audit':['.docx'],
 'png-alpha-center':['.png'],'png-replace-exact-rgb':['.png'],
 'pptx-slide-visibility-audit':['.pptx'],'xlsx-validation-scope-audit':['.xlsx'],'docx-direct-tab-stop-audit':['.docx'],
 'png-fill-enclosed-transparency':['.png'],'png-alpha-histogram':['.png'],'pptx-picture-crop-audit':['.pptx'],'xlsx-hidden-dimension-audit':['.xlsx'],'docx-explicit-page-break-audit':['.docx'],
 'pptx-legacy-comment-count':['.pptx'],'xlsx-print-margins-audit':['.xlsx'],'docx-proofing-language-audit':['.docx'],
 'pptx-show-setup-audit':['.pptx'],'xlsx-custom-view-audit':['.xlsx'],'docx-content-control-audit':['.docx'],
 'png-tile-occupancy':['.png'],'png-exact-color-coverage':['.png'],
 'pptx-section-inventory':['.pptx'],'xlsx-print-break-inventory':['.xlsx'],'docx-section-header-footer-map':['.docx'],
 'pptx-media-relationship-audit':['.pptx'],'xlsx-conditional-format-scope':['.xlsx'],'docx-table-header-audit':['.docx'],
 'png-rgb-channel-plate':['.png'],'png-seeded-grain':['.png'],
 'pptx-transition-map':['.pptx'],'xlsx-pane-layout-audit':['.xlsx'],'docx-list-instance-audit':['.docx'],
 'png-export-opacity-mask':['.png'],'png-rgb-channel-remap':['.png'],
 'png-wrap-offset':['.png'],'png-alpha-islands':['.png'],
 'png-edge-extrude':['.png'],'png-alpha-threshold':['.png'],
 'png-hue-shift':['.png'],'png-halftone':['.png'],
 'pptx-picture-alt-audit':['.pptx'],'xlsx-defined-name-scope':['.xlsx'],'docx-field-type-map':['.docx'],
 'png-duotone':['.png'],'png-rounded-corners':['.png'],'png-edge-map':['.png'],
 'pptx-canvas-inspector':['.pptx'],'xlsx-merged-range-map':['.xlsx'],'docx-bookmark-map':['.docx'],
 'apply-png-opacity-mask':['.png','.png'],'mirror-repeat-png':['.png'],'png-brightness-histogram':['.png'],
 'pptx-speaker-notes-export':['.pptx'],'xlsx-stored-values-to-csv':['.xlsx'],'docx-hyperlink-inventory':['.docx'],'png-tile-seam-audit':['.png'],
 'pptx-text-to-pdf':['.pptx'],'pptx-visual-to-pdf':['.pptx'],'pptx-slide-outline':['.pptx'],
 'docx-page-setup-audit':['.docx'],'docx-structured-to-pdf':['.docx'],'docx-to-markdown':['.docx'],'docx-revision-audit':['.docx'],
 'xlsx-formula-inventory':['.xlsx'],'png-transparent-margin-audit':['.png'],'sprite-atlas-frame-extractor':['.png','.json'],
};
for(const t of fileTools){
 if(officeAssetIds.has(t.slug)){
  const {readFile}=await import('node:fs/promises');
  globalThis.fetch=async url=>{
   if(typeof url==='string'&&/^\/samples\/office-b(?:38|39|40|41|42|43|44)\/[a-z-]+\.(zip|docx|xlsx|pptx)$/.test(url))return new Response(await readFile(new URL('../public'+url,import.meta.url)));
   throw Error('Unexpected office sample URL: '+url);
  };
  try{assert.deepEqual((await t.sampleAsync()).map(file=>file.name.slice(file.name.lastIndexOf('.'))),browserSamples[t.slug],t.slug);}
  finally{globalThis.fetch=officeAssetFetch;}
  continue;
 }
 if(t.browserOnly){assert.deepEqual((t.sampleAsync?await t.sampleAsync():t.sample()).map(file=>file.name.slice(file.name.lastIndexOf('.'))),browserSamples[t.slug],t.slug);continue;}
 const r=await run(t.slug,t.sample());assert.ok(r.summary,t.slug);
 if(r.download){assert.ok(r.filename?.startsWith('pdf-studio-'),t.slug);assert.ok(r.download instanceof Blob);}
}
await assert.rejects(()=>run('png-color-separation-zip',fileTools.find(t=>t.slug==='png-color-separation-zip').sample(),{colors:' '}),/1–143 characters/);
await assert.rejects(()=>run('png-duotone',fileTools.find(t=>t.slug==='png-duotone').sample(),{shadow:'red'}),/six-digit HEX color/);
assert.equal((await run('file-sha-256',[make('abc')])).summary,'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
assert.equal((await run('file-sha-384',[make('abc')])).summary,'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7');
assert.equal((await run('file-sha-512',[make('abc')])).summary,'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f');
assert.match((await run('file-compare',[make('abc','a'),make('abc','b')])).summary,/Identical: all 3 bytes/);
assert.match((await run('file-compare',[make('abc'),make('axc')])).summary,/offset 1/);
assert.match((await run('file-compare',[make('abc'),make('ab')])).summary,/byte counts differ/);
assert.match((await run('file-signature',[make('%PDF-1.7','fake.png')])).summary,/^PDF\n/);
assert.match((await run('file-signature',[make(new Uint8Array([137,80,78,71,13,10,26,10]))])).summary,/^PNG\n/);
assert.match((await run('file-signature',[make('plain')])).summary,/Unknown signature/);
assert.match((await run('file-hex-preview',[make(new Uint8Array([0,65,255]))])).summary,/00 41 ff.*\.A\./);
const binary=new Uint8Array(17000).map((_,i)=>i%256);
const encoded=await run('file-to-base64',[make(binary)]);
const decoded=await run('base64-to-file',[make(await encoded.download.text())]);
assert.deepEqual(new Uint8Array(await decoded.download.arrayBuffer()),binary);
assert.equal((await run('base64-to-file',[make('SGVsbG8=\n')])).download.size,5);
for(const value of ['abc','!!!!','AA=A','Zh==','Zg==='])await assert.rejects(()=>run('base64-to-file',[make(value)]));
assert.match((await run('utf8-file-validator',[make('తెలుగు 🌍')])).summary,/^Valid UTF-8/);
assert.match((await run('utf8-file-validator',[make(new Uint8Array([255]))])).summary,/^Invalid UTF-8/);
assert.equal(await (await run('remove-utf8-bom',[make('\uFEFFతెలుగు')])).download.text(),'తెలుగు');
assert.deepEqual(new Uint8Array(await (await run('remove-utf8-bom',[make(new Uint8Array([239,187,191,65]))])).download.arrayBuffer()),new Uint8Array([65]));
assert.equal(await (await run('normalize-file-newlines',[make('a\r\nb\rc\n')])).download.text(),'a\nb\nc\n');
await assert.rejects(()=>run('normalize-file-newlines',[make(new Uint8Array([255]))]));
assert.equal(JSON.parse((await run('file-information',[make('abc','notes.txt')])).summary).bytes,3);
await assert.rejects(()=>run('file-compare',[make('abc')]),/exactly 2/);
await assert.rejects(()=>run('file-to-base64',[make(new Uint8Array(2*1024*1024+1))]),/2 MiB/);
assert.ok(searchFileTools('sha-256 file').some(t=>t.slug==='file-sha-256'));
assert.equal(searchFileTools('not-a-real-utility').length,0);
console.log('PASS: file utility samples, exact checksums, binary roundtrip, UTF-8 validation, signatures, BOM and newline preservation, file limits and search.');

const srt='1\r\n00:00:00,500 --> 00:00:02,000\r\nA & B తెలుగు\r\n\r\n2\r\n00:00:01,750 --> 00:00:03,000\r\nSecond cue\r\n';
const vtt=await run('srt-to-vtt',[make(srt,'sample.srt')]);
assert.equal(vtt.filename,'pdf-studio-subtitles.vtt');
assert.equal(await vtt.download.text(),'WEBVTT\n\n00:00:00.500 --> 00:00:02.000\nA &amp; B తెలుగు\n\n00:00:01.750 --> 00:00:03.000\nSecond cue\n');
const back=await run('vtt-to-srt',[make(await vtt.download.text(),'sample.vtt')]);
assert.equal(await back.download.text(),srt.replace(/\r\n/g,'\n'));
assert.equal(await (await run('subtitle-transcript',[make(srt)])).download.text(),'A & B తెలుగు\n\nSecond cue\n');
assert.deepEqual(JSON.parse((await run('subtitle-timing-report',[make(srt)])).summary),{format:'SRT',cueCount:2,lastEnd:'00:00:03.000',cuesOverlappingEarlierCue:1,outOfOrderStarts:0,ignoredNonCueBlocks:0,cuesWithPositioning:0});
const styled='WEBVTT\n\nNOTE comment\n\nid\n00:00.000 --> 00:01.000 align:start\nHello\n';
const stripped=await run('vtt-to-srt',[make(styled)]);
assert.match(stripped.summary,/Omitted 1 non-cue blocks and 1 cue positioning settings/);
assert.equal(await stripped.download.text(),'1\n00:00:00,000 --> 00:00:01,000\nHello\n');
await assert.rejects(()=>run('srt-to-vtt',[make('1\n00:00:03,000 --> 00:00:02,000\nInvalid')]),/end after/);
await assert.rejects(()=>run('srt-to-vtt',[make('1\n00:90:00,000 --> 00:00:02,000\nInvalid')]),/Invalid subtitle timestamp/);
await assert.rejects(()=>run('vtt-to-srt',[make('WEBVTT\n\n00:00.000 --> 00:01.000\n<b>Hello</b>')]),/plain-text cues/);
await assert.rejects(()=>run('srt-to-vtt',[make('WEBVTT\n\n00:00.000 --> 00:01.000\nHello')]),/Choose an SRT/);
console.log('PASS: SRT/WebVTT roundtrip, Unicode text, timing overlap report, discarded positioning disclosure, invalid timestamps and markup rejection.');

const png=fileTools.find(t=>t.slug==='image-requirements-audit').sample()[0];
assert.match((await run('image-requirements-audit',[png])).summary,/PNG · 1 × 1 px/);
assert.match((await run('image-requirements-audit',[png],{width:'1',height:'1',format:'PNG',limit:'1'})).summary,/^Matches/);
assert.match((await run('image-requirements-audit',[png],{width:'2',format:'JPEG'})).summary,/Stored width does not match 2 px[\s\S]*Expected JPEG/);
await assert.rejects(()=>run('image-requirements-audit',[make('not an image.png')]),/dimensions/);
await assert.rejects(()=>run('image-requirements-audit',[png],{height:'1.5'}),/whole number/);
const jpegHeader=Uint8Array.of(255,216,255,224,0,4,0,0,255,192,0,11,8,0,100,0,200,1,1,17,0,255,217);
assert.match((await run('image-requirements-audit',[make(jpegHeader,'wrong.png')],{format:'JPEG'})).summary,/JPEG · 200 × 100 px/);
await assert.rejects(()=>run('image-requirements-audit',[make(jpegHeader.slice(0,18),'truncated.jpg')]),/dimensions/);

const small=make('x'.repeat(1024),'fits.txt'), large=make('x'.repeat(1025),'over.txt');
assert.match((await run('attachment-size-budget',[small],{total:'1',each:'1'})).summary,/^Within both limits[\s\S]*remaining: 0 bytes/);
assert.match((await run('attachment-size-budget',[small,large],{total:'2',each:'1'})).summary,/Over the total limit by 1 bytes[\s\S]*individual limit: 1/);
assert.match((await run('attachment-size-budget',[small,small],{total:'1',each:'1'})).summary,/Over the total limit by 1024 bytes[\s\S]*individual limit: 0/);
const dupes=await run('find-duplicate-files',[make('one','A'),make('one','renamed'),make('two','B'),make('two','another'),make('two','third')]);
assert.match(dupes.summary,/2 duplicate groups · 3 additional copies[\s\S]*"A", "renamed"[\s\S]*"B", "another", "third"/);
assert.match((await run('find-duplicate-files',[make('one','same'),make('two','same')])).summary,/^0 duplicate groups/);
await assert.rejects(()=>run('find-duplicate-files',[small]),/2–20/);
await assert.rejects(()=>run('attachment-size-budget',Array(21).fill(small)),/1–20/);
const big=make(new Uint8Array(14*1024*1024));
await assert.rejects(()=>run('find-duplicate-files',Array(5).fill(big)),/64 MiB/);

const utf16be=make(Uint8Array.of(254,255,0,65,216,60,223,13,0,13,0,10));
assert.deepEqual(new Uint8Array(await (await run('utf16-to-utf8-file',[utf16be])).download.arrayBuffer()),new TextEncoder().encode('A🌍\r\n'));
assert.equal(await (await run('utf16-to-utf8-file',[make(Uint8Array.of(255,254,65,0))])).download.text(),'A');
await assert.rejects(()=>run('utf16-to-utf8-file',[make(Uint8Array.of(255,254,65))]),/Invalid UTF-16/);
await assert.rejects(()=>run('utf16-to-utf8-file',[make('UTF-8')]),/byte-order mark/);
assert.match((await run('text-file-line-length-audit',[make('🌍🌍\r\nabc\r\nxy\n')],{limit:'2'})).summary,/^Lines over 2 characters: 1 of 3\nLongest line: 3 characters\nFirst 1 over-limit line numbers: 2/);
assert.match((await run('text-file-line-length-audit',[make('')])).summary,/0 of 0/);
await assert.rejects(()=>run('text-file-line-length-audit',[make(Uint8Array.of(255))]));
console.log('PASS: five distinct file workflows: image signatures and requirements, attachment bounds, exact duplicate groups, UTF-16 conversion and Unicode line limits.');

const clip='7\n00:00:01,000 --> 00:00:03,200\nFirst line\nSecond line\n\n9\n00:00:02,500 --> 00:00:04,000\nతెలుగు <i>caption</i>  \n';
let repaired=await run('subtitle-trim-overlaps',[make(clip)],{minimum:'500'});
assert.match(repaired.summary,/Shortened 1 of 2 cues\. 0 cues still overlap/);
assert.equal(await repaired.download.text(),clip.replace('00:00:03,200','00:00:02,500'));
const clash=clip.replace('00:00:02,500','00:00:01,200');
repaired=await run('subtitle-trim-overlaps',[make(clash)],{minimum:'500'});
assert.match(repaired.summary,/Shortened 0 of 2 cues\. 1 cue still overlaps/);
assert.equal(await repaired.download.text(),clash);
const tied=clip.replace('00:00:02,500','00:00:01,000');
assert.equal(await (await run('subtitle-trim-overlaps',[make(tied)],{minimum:'100'})).download.text(),tied);
await assert.rejects(()=>run('subtitle-trim-overlaps',[make(clip.replace('00:00:02,500','00:00:00,900'))],{minimum:'500'}),/chronological/);
await assert.rejects(()=>run('subtitle-trim-overlaps',[make(clip)],{minimum:'0'}),/100 to 5000/);
await assert.rejects(()=>run('subtitle-trim-overlaps',[make('WEBVTT\n\n00:01.000 --> 00:02.000\nCaption\n')],{minimum:'500'}),/SRT/);
console.log('PASS: SRT overlap repair preserves original starts, numbers and Unicode, with conservative skip rules.');

assert.equal(subtitleRepairGuides.length,2);
for(const g of subtitleRepairGuides){
 const result=await run(g.tool,[make(g.input)],{minimum:g.minimum});
 assert.equal(await result.download.text(),g.expected,g.slug);
}

const hdr=async(a,b)=>JSON.parse(await (await run('csv-header-compare',[make(a),make(b)])).download.text());
assert.deepEqual(await hdr('\uFEFF"id",name,notes\r\n1,Sample,Example','name,id,team\nSample,1,A'),{match:false,referenceColumns:3,candidateColumns:3,added:['team'],removed:['notes'],sharedOrderChanged:true});
assert.equal((await hdr('"a,b","quote""value","multi\nline"\nrow','"a,b","quote""value","multi\nline"\nother')).match,true);
assert.equal((await hdr('a,b,c','a,new,b,c')).sharedOrderChanged,false);
assert.equal((await hdr('తెలుగు, ID','తెలుగు,ID')).match,false);
await assert.rejects(()=>hdr('a,a','a,b'),/Reference file.*unique/);
await assert.rejects(()=>hdr('a,b','"a"x,b'),/Candidate file.*quoted/);
await assert.rejects(()=>hdr('a,b','a,'),/Candidate file.*nonblank/);
await assert.rejects(()=>hdr('a,b',new Uint8Array([255])),/Candidate file.*UTF-8/);
console.log('PASS: CSV headers only, exact whitespace and case, RFC-style escaped records, changes and invalid input.');

assert.equal(csvHeaderGuides.length,2);
for(const g of csvHeaderGuides){
 const report=await run(g.tool,[make(g.input),make(g.input2)]);
 assert.equal((await report.download.text()).trimEnd(),g.expected,g.slug);
}
const binaryRow=new Uint8Array([105,100,10,255]);
assert.equal((await hdr('id',binaryRow)).match,true,'row bytes are not decoded or checked');
await assert.rejects(()=>hdr('a,b','"'+('x'.repeat(65540))),/first 64 KiB/);

const {readFile}=await import('node:fs/promises');
const {srtReadingLoadGuides}=await import('../lib/srt-reading-load-guides.ts');
const audit=async(input,threshold)=>run('srt-reading-load',[make(input,'private-cut.srt')],threshold===undefined?{}:{threshold});
const auditReports=[];
for(const [i,g] of srtReadingLoadGuides.entries()){
 const bytes=await readFile(new URL('../public'+g.sampleAsset,import.meta.url));
 const result=await audit(bytes,['18','14'][i]);
 assert.equal(result.summary,g.expected,g.slug);
 assert.equal(result.filename,'pdf-studio-srt-reading-load.json');
 assert.equal(result.download.type,'application/json');
 const output=await result.download.text();
 for(const privateValue of ['Look left.','private-cut.srt','👩‍💻','<i>','&amp;'])assert.ok(!output.includes(privateValue));
 auditReports.push(JSON.parse(output));
}
assert.deepEqual(auditReports[0],{thresholdClustersPerSecond:18,cueCount:2,cuesAboveLimit:1,highestClustersPerSecond:20,cues:[
 {cue:1,start:'00:00:01,000',end:'00:00:01,500',durationMs:500,graphemes:10,clustersPerSecond:20,aboveLimit:true},
 {cue:2,start:'00:00:02,000',end:'00:00:03,000',durationMs:1000,graphemes:5,clustersPerSecond:5,aboveLimit:false},
]});
assert.deepEqual(auditReports[1].cues.map(c=>[c.graphemes,c.clustersPerSecond,c.aboveLimit]),[[7,14,false],[3,3,false]]);
const sample=body=>'1\n00:00:00,000 --> 00:00:01,000\n'+body;
await assert.rejects(()=>audit(sample('ok'),'0'),/1 to 100/);
await assert.rejects(()=>audit(sample('ok'),'18.5'),/whole number/);
await assert.rejects(()=>audit(sample('<blink>A</blink>')),/balanced b, i, u or s/);
await assert.rejects(()=>audit(sample('<b><i>A</b></i>')),/close style tags/);
await assert.rejects(()=>audit(sample('<b>A')),/close each style/);
await assert.rejects(()=>audit(sample('&#x1F30D;')),/unsupported entities/);
await assert.rejects(()=>audit(sample('<b> </b>')),/no text to measure/);
await assert.rejects(()=>audit(sample('x'.repeat(8193))),/8,192/);
await assert.rejects(()=>audit(new Uint8Array(2*1024*1024+1)),/2 MiB/);
await assert.rejects(()=>audit(new Uint8Array([255])),/UTF-8/);
await assert.rejects(()=>audit('WEBVTT\n\n00:00.000 --> 00:01.000\nCaption'),/not WebVTT/);
assert.equal(JSON.parse(await (await audit('\uFEFF'+sample('A\u0301').replaceAll('\n','\r\n'))).download.text()).cues[0].graphemes,1);
assert.equal(JSON.parse(await (await audit(sample('<s>Hi</s> &lt;3'))).download.text()).cues[0].graphemes,5);
console.log('PASS: SRT reading load verifies visible clusters, exact duration and threshold, private JSON, malformed/over-limit input and both original guide samples.');

await import('./verify-srt-track-tools.mjs');

await import('./verify-media-repair-b16.mjs');
await import('./verify-media-timing-b17.mjs');
await import('./verify-office-batch16.mjs');
await import('./verify-office-batch17.mjs');

await import('./verify-office-batch18.mjs');
await import('./verify-media-audit-b18.mjs');

await import('./verify-office-batch19.mjs');
await import('./verify-media-review-b19.mjs');

await import('./verify-office-batch20.mjs');
await import('./verify-media-local-b20.mjs');

await import('./verify-office-batch22.mjs');
await import('./verify-office-batch21.mjs');

await import('./verify-media-edit-b21.mjs');
await import('./verify-media-workflow-b26.mjs');

await import('./verify-raster-b22.mjs');

await import('./verify-pdf-b22.mjs');
await import('./verify-pdf-b23.mjs');
await import('./verify-pdf-b24.mjs');
await import('./verify-pdf-b25.mjs');

await import('./verify-raster-b24.mjs');

await import('./verify-raster-b25.mjs');

await import('./verify-office-b26.mjs');

await import('./verify-raster-b26.mjs');
await import('./verify-raster-b27.mjs');

await import('./verify-office-b27.mjs');

await import('./verify-media-workflow-b27.mjs');

await import('./verify-media-b28.mjs');
await import('./verify-raster-b28.mjs');
await import('./verify-office-b28.mjs');

await import('./verify-office-b33.mjs');
await import('./verify-raster-b33.mjs');

await import('./verify-media-b33.mjs');

await import('./verify-office-b40.mjs');

await import('./verify-data-b40.mjs');
await import('./verify-raster-b40.mjs');

await import('./verify-office-b41.mjs');
await import('./verify-data-b41.mjs');

await import('./verify-media-b41.mjs');
await import('./verify-raster-b41.mjs');

await import('./verify-office-b42.mjs');
await import('./verify-office-b43.mjs');
await import('./verify-data-b42.mjs');
await import('./verify-data-b43.mjs');
await import('./verify-raster-b42.mjs');

await import('./verify-media-b42.mjs');
await import('./verify-media-b43.mjs');

await import('./verify-raster-b43.mjs');

await import('./verify-office-b44.mjs');

await import('./verify-data-b44.mjs');

await import('./verify-media-b44.mjs');

await import('./verify-raster-b44.mjs');
