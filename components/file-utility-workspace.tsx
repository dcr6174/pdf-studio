'use client';
import {UtilityMark} from './utility-mark';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,ArrowLeftRight,Clipboard,Download,FileUp,FlaskConical,LockKeyhole,RotateCcw} from 'lucide-react';
import Link from '@/components/browser-link';
import {defaultFileValues,fileCountLabel,getFileTool,runFileTool,validFileCount,type FileResult} from '@/lib/file-tools';
import './everyday-tools.css';

const runLabels:Record<string,string>={'png-duotone':'Recolor PNG','png-rounded-corners':'Round corners','png-edge-map':'Make edge map','wav-stereo-pair-builder':'Build stereo WAV','wav-channel-delay':'Delay channel','wav-quiet-block-attenuator':'Attenuate quiet blocks','pptx-canvas-inspector':'Measure slide canvas','xlsx-merged-range-map':'Map merged ranges','docx-bookmark-map':'Map bookmarks','apply-png-opacity-mask':'Apply mask','mirror-repeat-png':'Make mirror tile','png-brightness-histogram':'Measure brightness','pdf-viewer-page-label-editor':'Set viewer labels','pdf-print-scaling-preference':'Set print preference','pdf-trim-box-setter':'Set trim box','jpeg-encoding-inspector':'Inspect JPEG','webp-animation-timeline':'Inspect animation','png-tile-seam-audit':'Check tile edges','wav-overlay-mixer':'Mix tracks','wav-split-at-time':'Split WAV','wav-mute-interval':'Mute interval','pptx-speaker-notes-export':'Extract notes','xlsx-stored-values-to-csv':'Export stored values','docx-hyperlink-inventory':'List destinations','pdf-viewer-page-label-map':'Map viewer labels','pdf-layer-defaults-inspector':'Inspect layer defaults','pdf-output-intent-audit':'Audit output intents','png-print-resolution':'Set print resolution','png-transparent-margin-audit':'Check transparent margins','sprite-atlas-frame-extractor':'Extract frames','pptx-slide-outline':'Extract outline','xlsx-formula-inventory':'Find formula records','docx-revision-audit':'Check revision markers','mp4-track-inspector':'Inspect MP4','srt-drift-correction':'Correct timing','srt-caption-free-intervals':'Find gaps','pdf-font-resource-inspector':'Inspect font resources','pdf-encoded-size-analyzer':'Analyze encoded bytes','docx-to-markdown':'Convert to Markdown','srt-clip-excerpt':'Extract clip','srt-replace-cue-text':'Replace cue text','docx-structured-to-pdf':'Create PDF','pdf-annotation-inventory':'Inspect annotations','pdf-form-structure-compare':'Compare form structure','srt-track-coverage':'Compare tracks','srt-merge-repeated':'Merge repeats','pdf-print-bleed-audit':'Check print bleed','docx-page-setup-audit':'Check page setup','file-sha-256':'Get SHA-256','file-sha-384':'Get SHA-384','file-sha-512':'Get SHA-512','file-compare':'Compare files','file-signature':'Inspect signature','file-hex-preview':'Show hex view','file-to-base64':'Convert to Base64','base64-to-file':'Decode to file','utf8-file-validator':'Check UTF-8','remove-utf8-bom':'Remove BOM','normalize-file-newlines':'Fix line endings','file-information':'Show file details','srt-to-vtt':'Convert to WebVTT','vtt-to-srt':'Convert to SRT','subtitle-transcript':'Extract transcript','subtitle-timing-report':'Check timing','srt-reading-load':'Check reading load','subtitle-trim-overlaps':'Trim overlaps','subtitle-offset':'Shift subtitles','csv-header-compare':'Compare headers','png-metadata-audit':'Inspect PNG chunks','jpeg-exif-audit':'Inspect JPEG metadata','image-requirements-audit':'Check photo','attachment-size-budget':'Check size budget','find-duplicate-files':'Find duplicates','utf16-to-utf8-file':'Convert to UTF-8','text-file-line-length-audit':'Check line length','pptx-visual-to-pdf':'Create PDF','pptx-text-to-pdf':'Create PDF'};
export function FileUtilityWorkspace({slug}:{slug:string}){
 const tool=getFileTool(slug);
 const pngMask=slug==='apply-png-opacity-mask';
 const rasterEffect=['png-duotone','png-rounded-corners','png-edge-map'].includes(slug);
 const rasterPng=rasterEffect||pngMask||slug==='mirror-repeat-png'||slug==='png-brightness-histogram';
 const wavOverlay=slug==='wav-overlay-mixer';
 const wavPair=slug==='wav-stereo-pair-builder';
 const wavQuiet=slug==='wav-quiet-block-attenuator',wavDelay=slug==='wav-channel-delay';
 const wavEdit=wavPair||wavQuiet||wavDelay||wavOverlay||slug==='wav-split-at-time'||slug==='wav-mute-interval';
 const imageDeclaration=slug==='jpeg-encoding-inspector'?'.jpg,.jpeg,image/jpeg':slug==='webp-animation-timeline'?'.webp,image/webp':slug==='png-tile-seam-audit'?'.png,image/png':undefined;
 const atlas=slug==='sprite-atlas-frame-extractor';
 const pngProduction=slug==='png-print-resolution'||slug==='png-transparent-margin-audit';
 const officeExtension=slug==='pptx-canvas-inspector'||slug==='pptx-slide-outline'||slug==='pptx-speaker-notes-export'?'.pptx':slug==='xlsx-merged-range-map'||slug==='xlsx-formula-inventory'||slug==='xlsx-stored-values-to-csv'?'.xlsx':slug==='docx-bookmark-map'||slug==='docx-revision-audit'||slug==='docx-hyperlink-inventory'?'.docx':undefined;
 const captionReplace=slug==='srt-replace-cue-text';
 const captionDrift=slug==='srt-drift-correction';
 const captionGaps=slug==='srt-caption-free-intervals';
 const mp4Inspect=slug==='mp4-track-inspector';
 const captionExcerpt=slug==='srt-clip-excerpt';
 const [pair,setPair]=useState<[File|null,File|null]>([null,null]);
 const replaceInput=useRef<HTMLInputElement>(null);
 const compareHeaders=slug==='csv-header-compare';
 const compareSrt=slug==='srt-track-coverage';
 const declarationAudit=slug==='pdf-viewer-page-label-map'||slug==='pdf-layer-defaults-inspector'||slug==='pdf-output-intent-audit';
 const resourceAudit=declarationAudit||slug==='pdf-font-resource-inspector'||slug==='pdf-encoded-size-analyzer';
 const pdfEdit=['pdf-viewer-page-label-editor','pdf-print-scaling-preference','pdf-trim-box-setter'].includes(slug);
 const pdfReview=resourceAudit||slug==='pdf-annotation-inventory'||slug==='pdf-form-structure-compare';
 const orderedPair=compareHeaders||compareSrt||slug==='pdf-form-structure-compare';
 const [options,setOptions]=useState<Record<string,string>>(()=>tool?defaultFileValues(tool):{});
 const [files,setFiles]=useState<File[]>([]),[result,setResult]=useState<FileResult|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const resultPreview=useRef<HTMLImageElement>(null);
 useEffect(()=>{
  const node=resultPreview.current,blob=result?.download;
  if(!rasterEffect||!node||blob?.type!=='image/png')return;
  const url=URL.createObjectURL(blob);node.src=url;
  return ()=>{node.removeAttribute('src');URL.revokeObjectURL(url);};
 },[result,rasterEffect]);
 const input=useRef<HTMLInputElement>(null),output=useRef<HTMLTextAreaElement>(null),request=useRef(0);
 useEffect(()=>()=>{request.current++;},[]);
 if(!tool)return null;
 function reset(next:File[]=[]){request.current++;setFiles(next);setResult(null);setError('');setNotice('');setBusy(false);}
 function choose(next:File[]){reset(next);}
 function choosePair(index:0|1,file:File){
  const next:[File|null,File|null]=[...pair];next[index]=file;setPair(next);
  reset(next[0]&&next[1]?[next[0],next[1]]:[]);
 }
 async function process(next:File[],values=options){
  const current=++request.current;setBusy(true);setError('');setNotice('');setResult(null);
  try{const value=await runFileTool(slug,next,values);if(current===request.current)setResult(value);}
  catch(e){if(current===request.current)setError(e instanceof Error?e.message:'Could not process the files.');}
  finally{if(current===request.current)setBusy(false);}
 }
 async function copy(){
  if(!result)return;const current=request.current;
  try{await navigator.clipboard.writeText(result.summary);if(current===request.current)setNotice('Report copied.');}
  catch{if(current===request.current){output.current?.focus();output.current?.select();setNotice('Report selected. Copy it manually.');}}
 }
 function download(){
  if(!result)return;
  const blob=result.download??new Blob([result.summary],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=result.filename??'pdf-studio-'+slug+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('Download started.');
 }
 const imagePreview=rasterEffect&&result?.download?.type==='image/png'&&
  // eslint-disable-next-line @next/next/no-img-element -- This private Blob is displayed locally, never passed to a server optimizer.
  <img ref={resultPreview} alt="Preview of the output PNG" style={{display:'block',width:'100%',maxHeight:240,objectFit:'contain',background:'repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%) 50% / 16px 16px',borderRadius:8}}/>;
 return <section className="everyday-workspace" aria-labelledby="utility-title">
  <Link className="everyday-back" href="/utilities"><ArrowLeft size={19} aria-hidden="true"/> All utilities</Link>
  <header className="everyday-workspace-head"><div><p className="everyday-eyebrow">Files / Utility</p><UtilityMark slug={slug} title={tool.title} category="Files"/><h1 id="utility-title">{tool.title}</h1><p>{tool.description}</p></div><span className="everyday-local"><LockKeyhole size={16} aria-hidden="true"/> Runs on this device</span></header>
  <form className="everyday-editor" onSubmit={e=>{e.preventDefault();if(validFileCount(tool,files.length)&&!busy)void process(files);}}>
   <div className="everyday-pane"><div className="everyday-pane-header"><span className="everyday-step" aria-hidden="true">01</span><h2>{pngMask?'Choose source and mask PNGs':wavPair?'Choose left and right mono WAVs':wavOverlay?'Choose base and overlay WAVs':atlas?'Choose the texture atlas files':captionReplace?'Choose subtitles and script':'Choose '+fileCountLabel(tool)}</h2><button type="button" className="everyday-button everyday-sample" onClick={()=>{const next=tool.sample(),defaults=defaultFileValues(tool);setOptions(defaults);if(pngMask||captionReplace||atlas||wavOverlay||wavPair)setPair([next[0],next[1]]);reset(next);void process(next,defaults);}}><FlaskConical size={16} aria-hidden="true"/> Try sample</button></div>
    <div className="everyday-pane-content">
     {pngMask?<><input ref={input} aria-label="Source PNG" type="file" accept=".png,image/png" hidden onChange={e=>{const file=e.target.files?.[0];if(file)choosePair(0,file);e.target.value='';}}/>
     <input ref={replaceInput} aria-label="Grayscale PNG mask" type="file" accept=".png,image/png" hidden onChange={e=>{const file=e.target.files?.[0];if(file)choosePair(1,file);e.target.value='';}}/>
     <button type="button" className="everyday-file-picker caption-source-picker" onClick={()=>input.current?.click()}><strong>Choose source PNG</strong><span>{pair[0]?.name??'Still PNG · up to 8 MiB'}</span></button>
     <button type="button" className="everyday-file-picker caption-source-picker" onClick={()=>replaceInput.current?.click()}><strong>Choose grayscale mask</strong><span>{pair[1]?.name??'Same-size opaque grayscale PNG · up to 8 MiB'}</span></button>
     <p>White keeps the original opacity, black hides it, and gray reduces it.</p></>:wavPair||wavOverlay?<><input ref={input} aria-label={wavPair?'Left mono WAV':'Base WAV'} type="file" accept=".wav,audio/wav" hidden onChange={e=>{const file=e.target.files?.[0];if(file)choosePair(0,file);e.target.value='';}}/>
     <input ref={replaceInput} aria-label={wavPair?'Right mono WAV':'Overlay WAV'} type="file" accept=".wav,audio/wav" hidden onChange={e=>{const file=e.target.files?.[0];if(file)choosePair(1,file);e.target.value='';}}/>
     <button type="button" className="everyday-file-picker caption-source-picker" onClick={()=>input.current?.click()}><strong>{wavPair?'Choose left mono WAV':'Choose base WAV'}</strong><span>{pair[0]?.name??'PCM16 WAV · up to 4 MiB'}</span></button>
     <button type="button" className="everyday-file-picker caption-source-picker" onClick={()=>replaceInput.current?.click()}><strong>{wavPair?'Choose right mono WAV':'Choose overlay WAV'}</strong><span>{pair[1]?.name??'PCM16 WAV · up to 4 MiB'}</span></button></>:atlas?<><input ref={input} aria-label="Atlas PNG" type="file" accept=".png,image/png" hidden onChange={e=>{const file=e.target.files?.[0];if(file)choosePair(0,file);e.target.value='';}}/>
     <input ref={replaceInput} aria-label="Atlas frame JSON" type="file" accept=".json,application/json" hidden onChange={e=>{const file=e.target.files?.[0];if(file)choosePair(1,file);e.target.value='';}}/>
     <button type="button" className="everyday-file-picker caption-source-picker" onClick={()=>input.current?.click()}><strong>Choose atlas PNG</strong><span>{pair[0]?.name??'Still PNG · up to 16 MiB'}</span></button>
     <button type="button" className="everyday-file-picker caption-source-picker" onClick={()=>replaceInput.current?.click()}><strong>Choose frame JSON</strong><span>{pair[1]?.name??'PDF Studio frames list or TexturePacker JSON Hash · up to 64 KiB'}</span></button>
     <p>Use the matching atlas and coordinate file. Rotation and trimming are not supported.</p></>:captionReplace?<><input ref={input} aria-label="Original SRT file" type="file" accept=".srt,application/x-subrip" hidden onChange={e=>{const file=e.target.files?.[0];if(file)choosePair(0,file);e.target.value='';}}/>
     <input ref={replaceInput} aria-label="Edited script file" type="file" accept=".txt,text/plain" hidden onChange={e=>{const file=e.target.files?.[0];if(file)choosePair(1,file);e.target.value='';}}/>
     <button type="button" className="everyday-file-picker caption-source-picker" onClick={()=>input.current?.click()}><strong>Choose original SRT</strong><span>{pair[0]?.name??'Numbered SRT · up to 2 MiB'}</span></button>
     <button type="button" className="everyday-file-picker caption-source-picker" onClick={()=>replaceInput.current?.click()}><strong>Choose edited script</strong><span>{pair[1]?.name??'UTF-8 TXT · up to 2 MiB'}</span></button>
     <p>Start each script block with <code>Cue 1</code> (use its original cue number), then add the new text on the next line. Separate blocks with a blank line.</p></>:<>
     <input ref={input} type="file" accept={rasterPng?'.png,image/png':imageDeclaration??officeExtension??(wavEdit?'.wav,audio/wav':pdfEdit||pdfReview||slug==='pdf-print-bleed-audit'?'.pdf,application/pdf':(slug==='docx-page-setup-audit'||slug==='docx-structured-to-pdf'||slug==='docx-to-markdown')?'.docx':(slug==='png-metadata-audit'||pngProduction)?'.png,image/png':slug==='jpeg-exif-audit'?'.jpeg,.jpg,image/jpeg':mp4Inspect?'.mp4,video/mp4':(captionDrift||captionGaps||slug==='subtitle-offset'||slug==='srt-reading-load'||compareSrt||captionExcerpt||slug==='srt-merge-repeated')?'.srt,application/x-subrip':undefined)} multiple={(tool.maxCount??tool.count)>1} hidden onChange={e=>{const selected=Array.from(e.target.files??[]);if(selected.length)choose(selected);e.target.value='';}}/>
     <button type="button" className="everyday-file-picker" onClick={()=>input.current?.click()}><FileUp size={28} aria-hidden="true"/><strong>{files.length?((tool.maxCount??tool.count)>1?'Choose different files':'Choose a different file'):(tool.maxCount??tool.count)>1?'Select files':'Select file'}</strong><span>Up to {mp4Inspect?'2 GiB':tool.maxBytes/1048576+' MiB'} per file{tool.maxBatchBytes?' · '+tool.maxBatchBytes/1048576+' MiB total':''}</span></button>
     {files.length>0&&<ul className="everyday-file-list">{files.map((f,i)=><li key={i}><strong>{orderedPair&&i<2?(compareSrt?(i===0?'First track: ':'Second track: '):(i===0?'Reference: ':'Candidate: ')):''}{f.name}</strong><span>{f.size.toLocaleString()} bytes</span></li>)}</ul>}
     {orderedPair&&files.length===2&&<button type="button" className="everyday-button" onClick={()=>reset([files[1],files[0]])}><ArrowLeftRight size={16} aria-hidden="true"/> {compareSrt?'Swap first and second tracks':'Swap reference and candidate'}</button>}
     {files.length>0&&!validFileCount(tool,files.length)&&<p>Select {fileCountLabel(tool)} together.</p>}</>}
     {!!tool.fields?.length&&<fieldset className="file-utility-settings"><legend>Requirements</legend>{tool.fields.map(f=>{
      const change=(value:string)=>{setOptions({...options,[f.id]:value});reset(files);};
      return <label key={f.id}>{f.label}{f.choices?<select value={options[f.id]??''} onChange={e=>change(e.target.value)}>{f.choices.map(value=><option key={value}>{value}</option>)}</select>:f.color?<input type="color" value={options[f.id]??f.initial} onChange={e=>change(e.target.value)}/>:<input type="number" min={f.min} max={f.max} step="1" required value={options[f.id]??''} onChange={e=>change(e.target.value)}/>}</label>;
     })}</fieldset>}
     {error&&<p role="alert" className="everyday-error">{error}</p>}
    </div><div className="everyday-pane-actions"><button type="button" className="everyday-button" disabled={!files.length&&!pair.some(Boolean)&&!error} onClick={()=>{setPair([null,null]);reset();}}><RotateCcw size={16} aria-hidden="true"/> Clear</button><button type="submit" className="everyday-button everyday-run" disabled={busy||!validFileCount(tool,files.length)}>{busy?'Processing…':runLabels[slug]??'Run tool'} <ArrowRight size={18} aria-hidden="true"/></button></div>
   </div>
   <div className="everyday-pane everyday-output" aria-busy={busy}><div className="everyday-pane-header"><span className="everyday-step" aria-hidden="true">02</span><h2><label htmlFor="file-utility-output">Result</label></h2></div><div className="everyday-pane-content"><textarea id="file-utility-output" ref={output} readOnly value={result?.summary??''} placeholder="Your result will appear here."/>{imagePreview}</div><div className="everyday-pane-actions"><button type="button" className="everyday-button" disabled={!result} onClick={()=>void copy()}><Clipboard size={16} aria-hidden="true"/> Copy report</button><button type="button" className="everyday-button" disabled={!result} onClick={download}><Download size={16} aria-hidden="true"/> {result?.download?(pdfEdit?'Download PDF':rasterPng?(slug==='png-brightness-histogram'?'Download JSON report':'Download PNG'):wavEdit?(slug==='wav-split-at-time'?'Download ZIP':'Download WAV'):atlas?'Download frame ZIP':slug==='png-print-resolution'?'Download PNG':(slug==='png-transparent-margin-audit'||imageDeclaration)?'Download JSON report':slug==='pptx-slide-outline'?'Download outline':slug==='pptx-speaker-notes-export'?'Download notes':slug==='xlsx-stored-values-to-csv'?'Download CSV':(officeExtension||mp4Inspect||captionGaps||pdfReview||slug==='srt-reading-load'||slug==='pdf-print-bleed-audit'||compareSrt)?'Download JSON report':(captionReplace||captionExcerpt||captionDrift||slug==='srt-merge-repeated')?'Download SRT':slug==='docx-structured-to-pdf'?'Download PDF':slug==='docx-to-markdown'?'Download Markdown':'Download file'):'Download report'}</button></div></div>
  </form>
  <p role="status" className="everyday-notice">{notice||(result?'Result ready.':'')}</p>
  {rasterPng&&<p className="everyday-privacy">Still PNG only, using browser-decoded colors. Output PNGs are re-encoded without original metadata.</p>}
  {rasterEffect&&<p className="everyday-privacy">Use up to 4,096 pixels on each side. Total pixel limit: {slug==='png-edge-map'?'2,097,152':'4,194,304'}.</p>}
  {slug==='png-rounded-corners'&&<p className="everyday-privacy">Maximum radius: half the shorter side (rounded down), up to 512 px. Existing transparency is retained and multiplied by the new edge coverage.</p>}
  {slug==='png-edge-map'&&<p className="everyday-privacy">Composites transparency onto your matte before mapping brightness gradients. Output edges are graded rather than a binary outline. The outer one-pixel border is black.</p>}
  {slug==='mirror-repeat-png'&&<p className="everyday-privacy">This repeats a reflection in both directions. An input may use at most 2,048 pixels per side and 1,048,576 total pixels. Interior shapes or direction changes may still show a visible join.</p>}
  {slug==='png-brightness-histogram'&&<p className="everyday-privacy">Each pixel is composited on the matte, then placed in one rounded, weighted RGB brightness bin from 0 to 255. This does not measure perceived lightness or prove clipping in an original camera file.</p>}
  {wavEdit&&!wavPair&&!wavQuiet&&!wavDelay&&<p className="everyday-privacy">Use uncompressed 16-bit PCM WAV (up to 4 MiB per file). Milliseconds round to the nearest audio frame. Exports preserve sample rate and channel count, not metadata. There is no automatic fade or normalization.{wavOverlay?' Both inputs must have the same sample rate and channel count.':' '}</p>}
  {wavPair&&<p className="everyday-privacy">Choose two mono PCM16 WAVs of up to 4 MiB each with matching sample rates. Each sample stays in its assigned channel. Review sync before sharing; this does not find alignment automatically. Output WAV metadata is not copied.</p>}
  {wavDelay&&<p className="everyday-privacy">Stereo PCM16 WAV only, up to 4 MiB. Delay is measured in audio frames (one sample per channel). The selected channel gains leading silence and loses the same number of frames from its tail. There is no automatic sync detection, and output metadata is not copied.</p>}
  {wavQuiet&&<p className="everyday-privacy">Mono or stereo PCM16 WAV only, up to 4 MiB. This compares RMS in fixed blocks starting at frame zero; the last block can be shorter. It is not denoising or a smooth gate. Hard gain changes can click. Audio stays the same length, and output metadata is not copied.</p>}
  {pdfEdit&&<p className="everyday-privacy">Rewrites a copy of an unsigned, unlocked PDF with one classic cross-reference table (8 MiB, 300 pages). It preserves artwork and is not a sanitization or signature workflow. Keep the original and inspect the copy in your reader.</p>}
  {resourceAudit&&<p className="everyday-privacy">Works with unlocked PDFs using one classic cross-reference table. Cross-reference streams, hybrid files and incrementally saved files are not supported. The report never shows page text or attachment contents.</p>}
  {declarationAudit&&<p className="everyday-privacy">This is a read-only declaration report. Review labels, layer names and print condition identifiers before sharing it.</p>}
  {slug==='pdf-font-resource-inspector'&&<p className="everyday-privacy">Inventories inherited page and Form XObject font resources, not fonts used in annotations, patterns, or actual painting instructions. Review font names before sharing.</p>}
  {slug==='pdf-form-structure-compare'&&<p className="everyday-privacy">This compares field names, types, required/read-only/no-export flags and widget counts. It does not compare page layout, field order, choices, answers, calculations, signature validity or the behavior of a specific reader. Review field names before sharing the report.</p>}
  {slug==='pdf-annotation-inventory'&&<p className="everyday-privacy">A redaction mark does not prove that content was removed. This checks the annotation layer only, not marks baked into page content. A Print flag is not proof that a viewer or printer will render the mark.</p>}
  {slug==='pdf-print-bleed-audit'&&<p className="everyday-privacy">Set the minimum from your printer’s brief. Edge names follow the PDF’s unrotated box coordinates. Missing boxes are flagged, not guessed; this audit does not check ink coverage, trim marks or print readiness.</p>}
  {slug==='pptx-canvas-inspector'&&<p className="everyday-privacy">Reads the deck’s stored canvas size. The aspect ratio is exact; millimetres are rounded to two decimals. Does not render or measure slide objects.</p>}
  {slug==='xlsx-merged-range-map'&&<p className="everyday-privacy">Reports the ranges declared in up to 80 conventional worksheets, including hidden sheets. No values, formulas or styling are included. Does not unmerge cells or verify visual layout.</p>}
  {slug==='docx-bookmark-map'&&<p className="everyday-privacy">Block numbers are positions in the main body, not printed pages. Skips text boxes, deleted and moved-from text, comments, headers and footnotes. Review the bookmark names before sharing the report.</p>}
  {slug==='pptx-speaker-notes-export'&&<p className="everyday-privacy">Reads body placeholders from conventional PPTX notes pages. Does not include note drawings or layout. Hidden slides can contain private notes; review the text before sharing.</p>}
  {slug==='xlsx-stored-values-to-csv'&&<p className="everyday-privacy">Worksheet 1 is the first tab in workbook order; hidden tabs occupy their original positions but cannot be exported. Exports up to 2,000 rows and 128 columns. Formula results must already be cached and may be stale. Numbers and date serials do not use Excel display formats. Formula-like strings are rejected. Choose text import for leading-zero identifiers; CSV does not preserve typing or visual formatting.</p>}
  {slug==='docx-hyperlink-inventory'&&<p className="everyday-privacy">Main-body explicit links only; excludes field-code links, deleted or moved-from text, headers, footnotes and text boxes. This does not check whether addresses or bookmarks resolve. Reports can contain private URL parameters; review before sharing.</p>}
  {slug==='pptx-slide-outline'&&<p className="everyday-privacy">Conventional PPTX only, up to 80 slides. Includes stored shape text, including grouped shapes and hidden slides, in drawing order. Only explicit title placeholders are used as headings. Does not read speaker notes, tables, diagrams or charts, or infer visual reading order.</p>}
  {slug==='xlsx-formula-inventory'&&<p className="everyday-privacy">Conventional XLSX worksheets only, up to 80 sheets. Counts stored formula elements, not all cells covered by an array or spill range. The report lists sheet names, sheet visibility and the first 40 formula cell addresses per sheet. No formulas are evaluated.</p>}
  {slug==='docx-revision-audit'&&<p className="everyday-privacy">Checks recognized markers in the main document body. Body block numbers are XML positions, not page numbers. Format changes and paired move markers may count separately. Comments, headers, footnotes and text boxes are not checked. A zero report is not proof that a file is safe to share.</p>}
  {slug==='docx-to-markdown'&&<p className="everyday-privacy">Use a standard DOCX with plain paragraphs, built-in headings and unmerged tables with a marked first header row. Inline formatting, typography, page breaks and paragraph spacing are not retained. Links, images, revisions, lists and nested tables are not supported.</p>}
  {slug==='docx-structured-to-pdf'&&<p className="everyday-privacy">Use a single-column document with paragraphs, built-in headings and unmerged tables. Helvetica and even-width table columns replace original styling. Photos, links, numbered lists, headers, mixed sections and other complex layouts are not supported.</p>}
  {mp4Inspect&&<p className="everyday-privacy">For unfragmented MP4 video with one sample description per audio or video track. Encoded size does not include display rotation. This reads box headers, not audio/video payloads or tags, and does not test whether the video plays.</p>}
  {captionDrift&&<p className="everyday-privacy">Identify two corresponding moments, far apart, in both versions. Enter whole milliseconds, such as 1500 for 1.5 seconds. Times outside the anchors use the same rate. Nonlinear edits or inserted scenes need individual cue repairs.</p>}
  {captionGaps&&<p className="everyday-privacy">Enter the full video duration to include the trailing gap. Touching and overlapping cue times count as continuous coverage. The report does not include subtitle dialogue and does not inspect audio.</p>}
  {captionExcerpt&&<p className="everyday-privacy">Use the original video clock (1,000 ms = one second). The output starts on the clip clock, even if the first caption starts later. Existing overlaps are not repaired. This changes captions only, not your video.</p>}
  {slug==='srt-reading-load'&&<p className="everyday-privacy">Choose a review limit for your audience; the sample limit is not a standard. Spaces between words or lines count once. Basic bold, italic, underline and strike tags do not count; use UTF-8 text or common HTML entities. Reports omit dialogue but include cue times.</p>}
  {slug==='png-print-resolution'&&<p className="everyday-privacy">This sets PNG physical density on both axes. It does not improve image detail, resize pixels, remove other metadata, or guarantee a particular printing size.</p>}
  {slug==='png-transparent-margin-audit'&&<p className="everyday-privacy">An alpha value of 1 counts every nontransparent pixel; 255 counts only fully opaque pixels. The result describes the decoded pixel canvas, not printer or cutter tolerances.</p>}
  {atlas&&<p className="everyday-privacy">This crops the decoded canvas without scaling. Output PNGs preserve transparency; source metadata and exact encoded colors are not copied. Only one still PNG, with up to 48 frames and 4,194,304 combined output pixels.</p>}
  {slug==='jpeg-exif-audit'&&<p className="everyday-privacy">Reports may include the camera model and capture time. Check them before sharing. This tool does not change or clean the JPEG.</p>}
  <p className="everyday-privacy">Files are read locally. No file content or filename is uploaded. A matching signature or checksum does not establish whether a file is safe.</p>
 </section>;
}
