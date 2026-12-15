'use client';
import {ResultReader} from './result-reader';
import {downloadLocal} from '@/lib/download-local';
import {UtilityMark} from './utility-mark';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Clipboard,Download,FileUp,FlaskConical,LockKeyhole,RotateCcw} from 'lucide-react';
import Link from '@/components/browser-link';
import {getEverydayTool,quarantineCsvWidthMismatches,runEverydayTool} from '@/lib/everyday-tools';
import './everyday-tools.css';
import {liveCalculatorConfig,LiveCalculatorResult} from './live-calculator';

type Field={name:string;mode?:'date'|'decimal'|'month'|'time'};
const decimal=(...names:string[]):Field[]=>names.map(name=>({name,mode:'decimal'}));
const fieldsByTool:Record<string,Field[]>={
 'css-dot-tile':[{name:'Horizontal pitch (px)',mode:'decimal'},{name:'Vertical pitch (px)',mode:'decimal'},{name:'Dot radius (px)',mode:'decimal'},{name:'Dot HEX color'},{name:'Background HEX color'}],
 'css-scroll-snap-strip':[{name:'Snap mode (mandatory or proximity)'},{name:'Card gap (px)',mode:'decimal'},{name:'Side inset (px)',mode:'decimal'}],
 'css-responsive-card-grid':[{name:'Minimum card width (px)',mode:'decimal'},{name:'Grid gap (px)',mode:'decimal'},{name:'Track mode (auto-fit or auto-fill)'}],
 'css-conic-wedge-pattern':[{name:'Wedges (2, 4, 6, 8, 10 or 12)',mode:'decimal'},{name:'Starting rotation (°)',mode:'decimal'},{name:'First HEX color'},{name:'Second HEX color'}],
 'css-measuring-grid':[{name:'Horizontal pitch (px)',mode:'decimal'},{name:'Vertical pitch (px)',mode:'decimal'},{name:'Line thickness (px)',mode:'decimal'},{name:'Grid line HEX color'}],
 'css-checkerboard-pattern':[{name:'Tile width (px)',mode:'decimal'},{name:'Tile height (px)',mode:'decimal'},{name:'First HEX color'},{name:'Second HEX color'}],
 'css-sprite-strip-animator':decimal('Frame width (px)','Frame height (px)','Frame count','Loop duration (ms)'),
 'css-bezier-easing':decimal('Point 1 time (X)','Point 1 progress (Y)','Point 2 time (X)','Point 2 progress (Y)'),
 'css-stripe-pattern':[{name:'Gradient angle (°)',mode:'decimal'},{name:'First HEX color'},{name:'First stripe width (px)',mode:'decimal'},{name:'Second HEX color'},{name:'Second stripe width (px)',mode:'decimal'}],
 'hsl-to-hex':decimal('Hue (degrees)','Saturation (%)','Lightness (%)'),
 'hex-to-cmyk':[{name:'HEX color'}],
 'cmyk-to-hex':decimal('Cyan (%)','Magenta (%)','Yellow (%)','Black (%)'),
 'color-tint-palette':[{name:'Base HEX color'}],
 'color-shade-palette':[{name:'Base HEX color'}],
 'color-alpha-composite':[{name:'Foreground HEX'},{name:'Background HEX'},{name:'Opacity (0–1)',mode:'decimal'}],
 'color-readable-text':[{name:'Background HEX'}],
 'css-radial-gradient':[{name:'Center X (%)',mode:'decimal'},{name:'Center Y (%)',mode:'decimal'},{name:'First HEX color'},{name:'Second HEX color'}],
 'css-border-radius':decimal('Top left (px)','Top right (px)','Bottom right (px)','Bottom left (px)'),
 'css-clamp-font':decimal('Minimum font (px)','Maximum font (px)','Minimum viewport (px)','Maximum viewport (px)'),
 'css-transition':[{name:'CSS property'},{name:'Duration (ms)',mode:'decimal'},{name:'Delay (ms)',mode:'decimal'}],
 'css-outline':[{name:'Width (px)',mode:'decimal'},{name:'Offset (px)',mode:'decimal'},{name:'HEX color'}],
 'days-in-month':[{name:'Month (YYYY-MM)',mode:'month'}],
 'month-boundaries':[{name:'Month (YYYY-MM)',mode:'month'}],
 'quarter-boundaries':[{name:'Date',mode:'date'}],
 'day-of-year':[{name:'Date',mode:'date'}],
 'iso-week-number':[{name:'Date',mode:'date'}],
 'add-calendar-months':[{name:'Start date',mode:'date'},{name:'Months to add',mode:'decimal'}],
 'completed-calendar-years':[{name:'Start date',mode:'date'},{name:'Reference date',mode:'date'}],
 'week-boundaries-monday':[{name:'Date',mode:'date'}],
 'unix-milliseconds-to-iso':decimal('Unix milliseconds'),
 'time-of-day-difference':[{name:'Start time',mode:'time'},{name:'End time',mode:'time'}],
 'add-clock-minutes':[{name:'Start time',mode:'time'},{name:'Minutes to add',mode:'decimal'}],
 'seconds-to-timecode':decimal('Seconds'),


 'frustum-volume':decimal('First radius','Second radius','Height'),
 'torus-volume':decimal('Major radius','Tube radius'),
 'spherical-cap-volume':decimal('Sphere radius','Cap height'),
 'gear-ratio':decimal('Driving gear teeth','Driven gear teeth'),
 'percentage-calculator':decimal('Percentage (%)','Base amount'),
 'percentage-change':decimal('Original amount','New amount'),
 'percentage-of-total':decimal('Part','Total'),
 'discount-calculator':decimal('Original price','Discount (%)'),
 'gst-inclusive':decimal('Price before GST','GST rate (%)'),
 'gst-exclusive':decimal('Price including GST','GST rate (%)'),
 'sales-tax':decimal('Price before tax','Tax rate (%)'),
 'profit-margin':decimal('Selling price','Cost'),
 'markup-calculator':decimal('Cost','Markup (%)'),
 'simple-interest':decimal('Principal','Annual rate (%)','Years'),
 'compound-interest':decimal('Principal','Annual rate (%)','Years'),
 'emi-calculator':decimal('Loan amount','Annual rate (%)','Months'),
 'loan-total-interest':decimal('Principal','Annual rate (%)','Months'),
 'sip-calculator':decimal('Monthly contribution','Annual rate (%)','Months'),
 'tip-calculator':decimal('Bill amount','Tip (%)'),
 'split-bill':decimal('Bill amount','Number of people'),
 'fuel-cost':decimal('Distance (km)','Mileage (km/L)','Price per litre'),
 'rectangle-area':decimal('Length','Width'),
 'circle-area':decimal('Radius'),
 'triangle-area':decimal('Base','Perpendicular height'),
 'cylinder-volume':decimal('Radius','Height'),
 'sphere-volume':decimal('Radius'),
 'sphere-surface-area':decimal('Radius'),
 'pythagorean-calculator':decimal('First perpendicular side','Second perpendicular side'),
 'aspect-ratio':decimal('Original width','Original height','New width'),
 'speed-calculator':decimal('Distance (km)','Time (hours)'),
 'travel-time':decimal('Distance (km)','Speed (km/h)'),
 'distance-calculator':decimal('Speed (km/h)','Time (hours)'),
 'electricity-cost':decimal('Power (watts)','Time (hours)','Price per kWh'),
 'ppi-calculator':decimal('Width (pixels)','Height (pixels)','Diagonal (inches)'),
 'print-size':decimal('Width (pixels)','Print resolution (PPI)'),
 'pace-calculator':decimal('Time (minutes)','Distance (km)'),
 'day-of-week':[{name:'Date',mode:'date'}],
 'days-between':[{name:'Start date',mode:'date'},{name:'End date',mode:'date'}],
 'add-days':[{name:'Start date',mode:'date'},{name:'Days to add',mode:'decimal'}],
 'leap-year':decimal('Year'),
 'duration-to-seconds':decimal('Days','Hours','Minutes','Seconds'),
 'seconds-to-duration':decimal('Seconds'),
 'greatest-common-divisor':decimal('First integer','Second integer'),
 'least-common-multiple':decimal('First integer','Second integer'),
 'factorial':decimal('Integer (0–170)'),
 'permutation-count':decimal('Number of items (n)','Number selected (r)'),
 'combination-count':decimal('Number of items (n)','Number selected (r)'),
 'trapezoid-area':decimal('First parallel side','Second parallel side','Height'),
 'ellipse-area':decimal('Semimajor radius','Semiminor radius'),
 'cone-volume':decimal('Radius','Height'),
 'cuboid-volume':decimal('Length','Width','Height'),
 'circle-circumference':decimal('Radius'),
 'break-even-units':decimal('Fixed cost','Selling price per unit','Variable cost per unit'),
 'effective-annual-rate':decimal('Nominal annual rate (%)','Compounding periods per year'),
 'income-tax-india-2026-27':decimal('Annual gross salary (₹)','Other eligible annual deductions (₹)'),
 'rd-calculator':decimal('Monthly deposit (₹)','Annual rate (%)','Months'),
 'cagr-calculator':decimal('Starting value','Ending value','Years'),
 'inflation-calculator':decimal('Current price (₹)','Annual inflation (%)','Years'),
 'purchasing-power':decimal('Future amount (₹)','Annual inflation (%)','Years'),
 'daily-interest-estimate':decimal('Principal (₹)','Annual interest (%)'),
 'fd-calculator':decimal('Deposit amount','Annual rate (%)','Months','Compounding periods per year'),
 'bmi-calculator':decimal('Weight (kg)','Height (cm)'),
 'take-home-salary':decimal('Monthly gross pay','Monthly income tax','Other monthly deductions'),
 'uuid-generator':decimal('How many IDs?'),
 'password-generator':decimal('Password length'),
};
const maxInput=200000;
const rupeeCalculators=new Set(['sip-calculator','emi-calculator','gst-inclusive','gst-exclusive']);
const groupedAmount=/^(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?$/;
function normalizeRupees(amount:string){const value=amount.trim();return groupedAmount.test(value)?value.replace(/,/g,''):value;}
function BezierPreview({declaration}:{declaration:string}){
 const points=/cubic-bezier\(([^)]+)\)/.exec(declaration)?.[1].split(',').map(Number);
 if(!points||points.length!==4||points.some(v=>!Number.isFinite(v)))return null;
 const [x1,y1,x2,y2]=points;
 const top=Math.max(1,y1,y2),bottom=Math.min(0,y1,y2);
 const x=(v:number)=>24+190*v,y=(v:number)=>12+100*(top-v)/(top-bottom);
 return <figure style={{margin:16,textAlign:'center'}}><figcaption>Easing curve preview: time →, progress ↑</figcaption><svg aria-hidden="true" viewBox="0 0 240 134" style={{width:'100%',maxWidth:300}}>
  <path d={'M '+x(0)+' '+y(0)+' H '+x(1)+' M '+x(0)+' '+y(1)+' H '+x(1)} fill="none" stroke="currentColor" strokeOpacity=".4" strokeDasharray="4 4"/>
  <path d={'M '+x(0)+' '+y(0)+' C '+x(x1)+' '+y(y1)+' '+x(x2)+' '+y(y2)+' '+x(1)+' '+y(1)} fill="none" stroke="currentColor" strokeWidth="3"/>
  <text x="6" y={y(0)+4} fill="currentColor" fontSize="10">0</text><text x="6" y={y(1)+4} fill="currentColor" fontSize="10">1</text>
 </svg></figure>;
}
export function EverydayWorkspace({slug:routeSlug}:{slug:string}){
 const [gstMode,setGstMode]=useState<'gst-inclusive'|'gst-exclusive'|null>(null);
 const slug=gstMode??routeSlug;
 const gst=routeSlug==='gst-inclusive'||routeSlug==='gst-exclusive', instantRupeeResult=rupeeCalculators.has(slug);
 const delimiterTool=slug==='delimited-text-converter',rulesTool=slug==='csv-field-rule-audit';
 const linePrivacy=['mask-text-line-range','extract-markdown-fenced-block','outline-indentation-audit','extract-text-line-range','markdown-task-status-audit','renumber-text-ordered-blocks'].includes(slug);
 const keyAbsence=slug==='csv-key-absence-report',lookupEnrichment=slug==='csv-lookup-enrichment',twoCsv=keyAbsence||lookupEnrichment;
 const delimiterChoices=['Comma','Tab','Semicolon','Pipe'];
 const dateColumnMode=slug==='csv-date-column-to-iso';
 const tool=getEverydayTool(slug);
 const liveConfig=liveCalculatorConfig[slug];
 const [input,setInput]=useState(''),[parts,setParts]=useState<string[]>(()=>delimiterTool?['Comma','Tab']:liveConfig&&tool?tool.sample.split(/\s+/):[]),[output,setOutput]=useState(''),[error,setError]=useState(''),[done,setDone]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [previous,setPrevious]=useState<{slug:string;parts:string[];input:string;reference:string}|null>(null);
 const [reference,setReference]=useState('');
 const [showsRepairRows,setShowsRepairRows]=useState(false);
 const request=useRef(0),outputRef=useRef<HTMLTextAreaElement>(null),resultPane=useRef<HTMLDivElement>(null),fileRef=useRef<HTMLInputElement>(null),referenceFileRef=useRef<HTMLInputElement>(null);
 useEffect(()=>{
  if(done&&window.matchMedia('(max-width: 710px)').matches)resultPane.current?.scrollIntoView({block:'nearest'});
 },[done]);
 if(!tool)return null;
 const print=tool.printFields;
 const fields=fieldsByTool[slug]??(print?decimal(...print):undefined);
 const textSetting=({"mask-text-line-range":"Line range (e.g. 2-4)","extract-markdown-fenced-block":"Fenced block number","outline-indentation-audit":"Spaces per indentation level"} as Record<string,string>)[slug];
 const table=tool.table, settings=table?.settings??(textSetting?[textSetting]:[]);
 const canImport=!fields&&(slug==='billable-session-summary'||['Text','Developer','Statistics','SEO & websites','Data & spreadsheets'].includes(tool.category));
 const canonicalParts=instantRupeeResult?parts.map((part,i)=>i===0?normalizeRupees(part??''):part):parts;
 const value=fields?fields.map((_,i)=>canonicalParts[i]??'').join(' '):settings.length?[...settings.map((_,i)=>parts[i]??''),input].join('\n'):input;
 const invisibles=slug==='invisible-unicode-audit';
 const hasInput=twoCsv?!!parts[0]?.trim()&&!!input.trim()&&!!reference.trim():fields?fields.every((_,i)=>!!parts[i]?.trim()):(invisibles?!!input:!!input.trim())&&settings.every((_,i)=>!!parts[i]?.trim());
 let printValue='',printError='';
 if((print||instantRupeeResult)&&hasInput){
  try{
   if(instantRupeeResult&&canonicalParts.some(part=>!part||!(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(part.trim()))))throw Error('Enter valid numbers. For rupees, use standard comma groups or no commas.');
   const result=tool.run(value);if(typeof result==='string')printValue=result;
  }
  catch(e){printError=e instanceof Error?e.message:'Check the entered values.';}
 }
 const visibleOutput=print||instantRupeeResult?printValue:output,visibleError=print||instantRupeeResult?printError:error;
 const canClear=!!reference||!!input||parts.some(Boolean)||done||!!error;
 const editorialB24Action=({'markdown-link-label-audit':'Check link labels','sentence-length-audit':'Check sentence lengths','markdown-table-row-audit':'Check table rows'} as Record<string,string>)[slug];
 const dataB26Action=({'csv-values-to-cross-tab':'Build cross-tab','csv-merge-resource-intervals':'Merge resource intervals','csv-normalize-grouped-decimals':'Normalize decimal column'} as Record<string,string>)[slug];
 const dataB25Action=({'csv-group-occurrence-number':'Number group occurrences','csv-prefix-formula-like-cells':'Prefix selected cells','reverse-json-string-map':'Reverse string map'} as Record<string,string>)[slug];
 const dataB24Action=({'csv-redact-rows-by-value':'Redact matching rows','json-lines-recover-valid-records':'Recover valid lines','csv-group-values-to-json':'Group values'} as Record<string,string>)[slug];
 const dataB23Action=({'fixed-width-record-audit':'Check record alignment','json-pointer-type-audit':'Check path types','csv-cell-edge-whitespace-audit':'Find padded cells'} as Record<string,string>)[slug];
 const dataAction=({'csv-inspector':'Inspect CSV','csv-width-mismatch-quarantine':'Collect mismatches','csv-date-column-to-iso':'Normalize dates','json-selected-path-masker':'Mask selected paths','csv-expand-list-cells':'Expand list cells','csv-group-share-column':'Append group shares','json-zip-arrays':'Pair array entries','csv-debit-credit-balance':'Check balance','csv-value-map':'Apply mapping','json-prune-null-fields':'Remove null fields','csv-decimal-rank-column':'Add ranks','csv-consecutive-run-summary':'Find runs','json-key-whitespace-audit':'Check key whitespace','csv-date-order-audit':'Check date order','csv-coalesce-columns':'Append coalesced column','json-key-rename':'Rename key','csv-normalized-header-collisions':'Find header collisions','csv-group-decimal-extrema':'Find group ranges','ndjson-record-byte-budget':'Check record bytes','csv-clear-null-markers':'Clear selected markers','csv-exact-decimal-rescale':'Rescale decimal column','ndjson-scalar-filter':'Keep matching records','csv-lookup-enrichment':'Append lookup fields','csv-spreadsheet-formula-audit':'Check formula-like cells','json-array-to-json-lines':'Convert to JSON Lines','csv-column-type-profile':'Profile column types','csv-pad-trailing-fields':'Pad trailing fields','ndjson-field-projection':'Keep selected fields','csv-header-contract-audit':'Check header contract','csv-integer-width-audit':'Check integer width','json-array-shape-profile':'Profile record fields','csv-adjacent-change-report':'Find transitions','csv-key-absence-report':'Find missing keys','json-patch-preview':'Preview JSON patch'} as Record<string,string>)[slug];
 const b25TextAction=({'thread-splitter':'Split draft','english-words-to-number':'Convert number words','markdown-pipe-table-to-csv':'Convert table to CSV','roman-numeral-converter':'Convert numerals','semver-workbench':'Compare versions','markdown-callout-audit':'Check callouts'} as Record<string,string>)[slug];
 const action=b25TextAction??editorialB24Action??(slug==='share-composer-link-maker'?'Generate draft links':slug==='canonical-map-review'?'Review canonical map':slug==='hreflang-return-link-check'?'Check return links':slug==='extract-email-quoted-lines'?'Extract quoted lines':slug==='markdown-front-matter-split'?'Split front matter':slug==='ordered-text-step-audit'?'Check step order':slug==='alternate-text-block-lines'?'Alternate lines':slug==='ascii-punctuation-run-audit'?'Audit punctuation':slug==='markdown-hard-break-audit'?'Audit hard breaks':slug==='css-scroll-snap-strip'?'Build snap strip':slug==='format-markdown-pipe-table'?'Format table':slug==='audit-latin-greek-cyrillic-boundaries'?'Audit letter boundaries':slug==='normalize-markdown-unordered-markers'?'Normalize markers':slug==='css-responsive-card-grid'?'Build card grid':slug==='markdown-fence-language-audit'?'Audit language tags':slug==='repair-discretionary-soft-hyphens'?'Repair soft hyphens':slug==='collapse-exact-adjacent-paragraphs'?'Collapse adjacent repeats':slug==='css-conic-wedge-pattern'?'Build wedges':slug==='limit-blank-line-runs'?'Limit blank runs':['text-line-ending-audit','markdown-setext-candidate-audit'].includes(slug)?'Run audit':slug==='css-dot-tile'?'Build dot tile':slug==='markdown-section-extract'?'Extract section':['trailing-whitespace-audit','markdown-quote-depth-audit'].includes(slug)?'Run audit':slug==='css-measuring-grid'?'Build measuring grid':['markdown-image-alt-audit','markdown-repeated-heading-audit','decimal-digit-set-audit'].includes(slug)?'Run audit':slug==='css-checkerboard-pattern'?'Build checkerboard':slug==='mask-text-line-range'?'Mask selected lines':slug==='extract-markdown-fenced-block'?'Extract fenced block':slug==='outline-indentation-audit'?'Audit indentation':slug==='css-sprite-strip-animator'?'Build sprite CSS':slug==='extract-text-line-range'?'Extract line range':slug==='markdown-task-status-audit'?'Audit task status':slug==='renumber-text-ordered-blocks'?'Renumber lists':slug==='css-bezier-easing'?'Build easing':slug==='exact-text-context'?'Extract context':slug==='plain-text-side-by-side'?'Align blocks':slug==='markdown-footnote-audit'?'Audit footnotes':slug==='css-stripe-pattern'?'Build stripes':slug==='unwrap-prose-paragraphs'?'Unwrap paragraphs':slug==='text-tab-stop-expander'?'Expand tabs':slug==='plain-text-bracket-audit'?'Check brackets':slug==='styled-latin-to-plain'?'Normalize styled text':slug==='english-reading-index'?'Measure readability':slug==='html-snippet-to-markdown'?'Convert to Markdown':slug==='css-polygon-clip-builder'?'Build clip path':slug==='csv-shape-audit'?'Check CSV structure':slug==='json-merge-patch'?'Preview merge patch':slug==='sqlite-in-clause-maker'?'Make IN clause':slug==='cheque-amount-in-words'?'Write amount':slug==='markdown-ordered-line-diff'?'Compare versions':slug==='keyword-phrase-mixer'?'Mix phrase groups':slug==='css-text-shadow-stack'?'Build text shadow':slug==='json-pointer-extract'?'Extract JSON value':slug==='json-pointer-unflatten'?'Rebuild JSON':slug==='csv-range-overlap-audit'?'Find range overlaps':slug==='shuffle-lines'?'Shuffle lines':slug==='markdown-heading-depth-audit'?'Check heading levels':slug==='glossary-coverage'?'Check terms':slug==='supplier-delivery-scorecard'?'Summarize deliveries':slug==='invoice-aging-snapshot'?'Group balances':slug==='pack-quantity-optimizer'?'Compare pack combinations':slug==='straighten-smart-quotes'?'Straighten quotes':slug==='repeated-phrase-finder'?'Find repeated phrases':slug==='markdown-reference-link-audit'?'Check reference links':slug==='csv-to-sqlite-inserts'?'Generate INSERT statements':slug==='json-schema-generator'?'Infer schema':slug==='json-pointer-flatten'?'Flatten JSON':delimiterTool?'Change delimiter':rulesTool?'Check field rules':slug==='csv-pseudonymizer'?'Replace selected IDs':tool.category==='Calculators'?'Calculate':'Run tool');
 function resetResult(){request.current++;setShowsRepairRows(false);setOutput('');setDone(false);setError('');setNotice('');setBusy(false);}
 function change(s:string){resetResult();setPrevious(null);setInput(s);}
 async function process(raw:string,includeRepairRows=false){
  const current=++request.current;
  setShowsRepairRows(false);setBusy(true);setError('');setNotice('');setDone(false);setOutput('');
  try{
   if(fields&&fields.some((field,i)=>field.mode==='decimal'&&!/^[+\-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+\-]?\d+)?$/i.test(raw.trim().split(/\s+/)[i]??'')))throw Error('Enter a valid number in each number field. Use a dot for decimals.');
   const result=includeRepairRows?quarantineCsvWidthMismatches(raw):await runEverydayTool(slug,raw);
   if(request.current===current){setOutput(result);setShowsRepairRows(includeRepairRows);setDone(true);}
  }catch(e){if(request.current===current)setError(e instanceof Error?e.message:'Could not process input.');}
  finally{if(request.current===current)setBusy(false);}
 }
 function remember(){if(input||reference||parts.some(Boolean))setPrevious({slug,parts,input,reference});}
 function restore(){
  if(!previous||previous.slug!==slug)return;
  resetResult();setParts(previous.parts);setInput(previous.input);setReference(previous.reference);setPrevious(null);
 }
 function sample(){if(!tool)return;remember();if(print)resetResult();if(twoCsv){const x=JSON.parse(tool.sample) as {keys:string;source:string;reference:string};setParts([x.keys]);setInput(x.source);setReference(x.reference);}else if(fields)setParts(tool.sample.split(/\s+/));else if(settings.length){const values=tool.sample.split('\n');setParts(values.splice(0,settings.length));setInput(values.join('\n'));}else setInput(tool.sample);if(!print)void process(tool.sample);}
 function processCurrent(){void process(twoCsv?JSON.stringify({keys:parts[0]??'',source:input,reference}):value);}
 async function importFile(file:File|undefined,toReference=false){
  if(!file)return;
  const pseudonymizer=slug==='csv-pseudonymizer';
  const privateB23Input=Boolean(b25TextAction)||Boolean(dataB25Action)||Boolean(dataB26Action)||['csv-redact-rows-by-value','json-lines-recover-valid-records','csv-group-values-to-json','markdown-link-label-audit','sentence-length-audit','markdown-table-row-audit','fixed-width-record-audit','json-pointer-type-audit','csv-cell-edge-whitespace-audit'].includes(slug);
  const privateNewInput=['csv-inspector','csv-width-mismatch-quarantine','csv-date-column-to-iso','json-selected-path-masker','extract-email-quoted-lines','markdown-front-matter-split','ordered-text-step-audit','csv-expand-list-cells','csv-group-share-column','json-zip-arrays','alternate-text-block-lines','ascii-punctuation-run-audit','markdown-hard-break-audit','csv-debit-credit-balance','csv-value-map','json-prune-null-fields','format-markdown-pipe-table','audit-latin-greek-cyrillic-boundaries','normalize-markdown-unordered-markers','csv-decimal-rank-column','csv-consecutive-run-summary','json-key-whitespace-audit','markdown-fence-language-audit','repair-discretionary-soft-hyphens','collapse-exact-adjacent-paragraphs','csv-date-order-audit','csv-coalesce-columns','json-key-rename','text-line-ending-audit','limit-blank-line-runs','markdown-setext-candidate-audit','markdown-section-extract','trailing-whitespace-audit','markdown-quote-depth-audit','csv-normalized-header-collisions','csv-group-decimal-extrema','ndjson-record-byte-budget','markdown-image-alt-audit','markdown-repeated-heading-audit','decimal-digit-set-audit','csv-clear-null-markers','csv-exact-decimal-rescale','ndjson-scalar-filter','csv-lookup-enrichment','csv-spreadsheet-formula-audit','json-array-to-json-lines','csv-column-type-profile','csv-pad-trailing-fields','ndjson-field-projection','csv-header-contract-audit','csv-integer-width-audit','json-array-shape-profile','exact-text-context','plain-text-side-by-side','markdown-footnote-audit','unwrap-prose-paragraphs','text-tab-stop-expander','plain-text-bracket-audit','csv-adjacent-change-report','csv-key-absence-report','json-patch-preview','styled-latin-to-plain','english-reading-index','html-snippet-to-markdown','markdown-ordered-line-diff','keyword-phrase-mixer','shuffle-lines','markdown-heading-depth-audit','glossary-coverage','straighten-smart-quotes','repeated-phrase-finder','markdown-reference-link-audit','supplier-delivery-scorecard','invoice-aging-snapshot','pack-quantity-optimizer'].includes(slug);
  if(toReference){resetResult();setReference('');}
  else if(linePrivacy||privateB23Input||privateNewInput||pseudonymizer||delimiterTool||rulesTool||invisibles||['json-lines-audit','json-duplicate-key-audit','json-structural-diff','json-to-typescript'].includes(slug))change('');
  const current=++request.current;
  setBusy(false);
  try{
   if(file.size>maxInput*4)throw Error('Choose a text file with up to 200,000 characters.');
   if(pseudonymizer&&file.size>200000)throw Error('Choose a UTF-8 CSV file with up to 200,000 bytes.');
   let text:string;
   if(linePrivacy||privateB23Input||privateNewInput||pseudonymizer||delimiterTool||rulesTool||invisibles||slug==='json-lines-audit'||slug==='json-duplicate-key-audit'||slug==='json-structural-diff'||slug==='json-to-typescript'){
    const data=await file.arrayBuffer();
    try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:slug==='json-lines-audit'||slug==='ndjson-field-projection'||slug==='ndjson-record-byte-budget'||invisibles}).decode(data);}
    catch{throw Error(pseudonymizer?'This file is not UTF-8 CSV. Export as UTF-8 and try again.':'This file is not UTF-8 text. Export as UTF-8 and try again.');}
   }else text=await file.text();
   if(text.length>maxInput)throw Error('Choose a text file with up to 200,000 characters.');
   if(text.includes('\0'))throw Error('This file does not look like plain text.');
   if(request.current===current){if(toReference){resetResult();setReference(text);}else change(text);}
  }catch(e){if(request.current===current)setError(e instanceof Error?e.message:'Could not read this file.');}
 }
 async function paste(){
  const current=request.current;
  try{
   const text=await navigator.clipboard.readText();
   if(request.current!==current)return;
   if(text.length>maxInput||text.includes('\0')){setError('Paste plain text up to '+maxInput.toLocaleString()+' characters.');return;}
   change(text);
  }catch{setNotice('Select the input and paste using your keyboard or device menu.');}
 }
 async function copy(){
  const current=request.current;
  try{await navigator.clipboard.writeText(visibleOutput);if(current===request.current)setNotice('Result copied.');}
  catch{if(current===request.current){outputRef.current?.focus();outputRef.current?.select();setNotice('Result selected. Copy it using your device.');}}
 }
 const csvOutput=['json-to-csv','tsv-to-csv','csv-transpose','csv-sort-rows','csv-deduplicate-rows','csv-remove-blank-rows','csv-trim-cells','csv-select-columns','csv-rename-column','csv-filter-equals','csv-group-count','csv-group-sum','csv-add-row-number','fixed-width-to-csv'].includes(slug);
 const extension=['markdown-front-matter-split','ordered-text-step-audit','ascii-punctuation-run-audit','markdown-hard-break-audit'].includes(slug)?'json':slug==='css-scroll-snap-strip'?'css':slug==='audit-latin-greek-cyrillic-boundaries'?'json':slug==='css-responsive-card-grid'?'css':slug==='markdown-fence-language-audit'?'json':slug==='css-conic-wedge-pattern'?'css':['text-line-ending-audit','markdown-setext-candidate-audit','trailing-whitespace-audit','markdown-quote-depth-audit'].includes(slug)?'json':['markdown-image-alt-audit','markdown-repeated-heading-audit','decimal-digit-set-audit'].includes(slug)?'json':['outline-indentation-audit','markdown-task-status-audit','json-patch-preview','json-array-shape-profile'].includes(slug)?'json':delimiterTool?(parts[1]==='Tab'?'tsv':parts[1]==='Comma'?'csv':'txt'):table?.format??(csvOutput?'csv':['csv-column-statistics','csv-missing-values','csv-to-json','json-duplicate-key-audit','json-lines-audit','json-structural-diff','billable-session-summary','markdown-link-inventory','invisible-unicode-audit','common-availability','binary-confusion-table','adjacent-word-finder','whole-unit-allocation','final-grade-target','whole-frame-timecode-span','decimal-frequency-bins','json-schema-generator','json-pointer-flatten','json-pointer-unflatten','json-pointer-extract','json-merge-patch','repeated-phrase-finder','markdown-reference-link-audit','markdown-heading-depth-audit','glossary-coverage','markdown-ordered-line-diff','english-reading-index','plain-text-bracket-audit','markdown-footnote-audit'].includes(slug)?'json':['css-dot-tile','css-measuring-grid','css-checkerboard-pattern','css-sprite-strip-animator','css-bezier-easing','css-stripe-pattern','css-polygon-clip-builder','css-text-shadow-stack'].includes(slug)?'css':slug==='sqlite-in-clause-maker'?'sql':slug==='markdown-toc'||slug==='html-snippet-to-markdown'?'md':slug==='csv-to-html-table'?'html':slug==='webvtt-chapter-maker'?'vtt':slug==='json-to-typescript'?'ts':'txt');
 function download(){
  const format=extension;
  const mime=format==='jsonl'?'application/x-ndjson':format==='csv'?'text/csv':format==='tsv'?'text/tab-separated-values':format==='md'?'text/markdown':format==='json'?'application/json':format==='vtt'?'text/vtt':format==='css'?'text/css':'text/plain';
  const current=request.current;
  void downloadLocal(new Blob([visibleOutput],{type:mime+';charset=utf-8'}),'pdf-studio-'+slug+(showsRepairRows?'-width-repair':'')+'.'+format).then(status=>{if(current===request.current)setNotice(status);}).catch(()=>{
    if(current===request.current)setNotice('Could not start a download. Check your storage and try again.');
  });
 }
 const outputActions=print||instantRupeeResult?!!visibleOutput:done&&output!=='';
 function changePart(i:number,v:string){setPrevious(null);const next=parts.slice();next[i]=v;resetResult();setParts(next);}
 return <section className="everyday-workspace" data-kind={tool.category} aria-labelledby="utility-title">
  <Link className="everyday-back" href="/utilities"><ArrowLeft size={19} aria-hidden="true"/> All utilities</Link>
  <header className="everyday-workspace-head">
   <div><p className="everyday-eyebrow">{tool.category} / Utility</p><UtilityMark slug={slug} title={tool.title} category={tool.category}/><h1 id="utility-title">{tool.title}</h1><p>{tool.description}</p></div>
   <span className="everyday-local"><LockKeyhole size={16} aria-hidden="true"/> Runs on this device</span>
  </header>
  {gst&&<div className="everyday-filters everyday-gst-modes" role="group" aria-label="GST calculation mode">
   <button type="button" aria-pressed={slug==='gst-inclusive'} onClick={()=>{resetResult();setPrevious(null);setGstMode('gst-inclusive');}}>Add GST</button>
   <button type="button" aria-pressed={slug==='gst-exclusive'} onClick={()=>{resetResult();setPrevious(null);setGstMode('gst-exclusive');}}>Remove GST</button>
  </div>}
  {instantRupeeResult&&<p className="everyday-mobile-live" aria-hidden="true"><span>{liveConfig.label}</span><strong>{printValue?Number(printValue).toLocaleString('en-IN',{style:'currency',currency:'INR'}):'—'}</strong></p>}
  <form className="everyday-editor" aria-busy={busy}
    onKeyDown={e=>{if(!e.nativeEvent.isComposing&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!print&&hasInput&&!busy){e.preventDefault();processCurrent();}}} data-structured={!!fields} onSubmit={e=>{e.preventDefault();if(!print&&hasInput&&!busy)processCurrent();}}>
   <div className="everyday-pane">
    <div className="everyday-pane-header"><span className="everyday-step" aria-hidden="true">01</span><h2>{fields?'Enter your values':'Your input'}</h2><button className="everyday-button everyday-sample" type="button" onClick={sample}><FlaskConical size={16} aria-hidden="true"/> Try sample</button></div>
    <div className="everyday-pane-content">
    {fields?<div className={'everyday-fields'+(liveConfig?' everyday-live-fields':'')}>{fields.map((field,i)=>{const slider=liveConfig?.sliders[i];const val=Number(canonicalParts[i]);return <div className="everyday-field" key={field.name}><label>{field.name}<input type={field.mode==='date'||field.mode==='month'||field.mode==='time'?field.mode:'text'} inputMode={field.mode==='decimal'?'decimal':undefined} maxLength={field.mode==='decimal'?48:undefined} autoComplete="off" aria-invalid={!!visibleError} value={parts[i]??''} onChange={e=>changePart(i,e.target.value)}/></label>{slider&&<><input className="everyday-range" type="range" aria-label={field.name+' slider'} min={slider.min} max={slider.max} step={slider.step} value={Number.isFinite(val)?Math.max(slider.min,Math.min(slider.max,val)):slider.min} onChange={e=>changePart(i,e.target.value)}/><div className="everyday-range-labels" aria-hidden="true"><span>{slider.min.toLocaleString('en-IN')}</span><span>{slider.max.toLocaleString('en-IN')}</span></div></>}{gst&&i===1&&<div className="everyday-filters everyday-gst-rates" role="group" aria-label="Example GST rates">{[0,5,18,40].map(example=><button type="button" key={example} aria-pressed={Number.isFinite(val)&&val===example&&!!parts[1]?.trim()} onClick={()=>changePart(1,String(example))}>{example}%</button>)}</div>}</div>;})}</div>:
     <>{settings.length>0&&<div className="everyday-fields everyday-table-settings">{settings.map((name,i)=><div className="everyday-field" key={name}><label>{name}{dateColumnMode&&i===1?<select aria-label={name} value={parts[i]??''} onChange={e=>changePart(i,e.target.value)}><option value="">Choose source order</option><option>Day first</option><option>Month first</option></select>:slug==='csv-normalize-grouped-decimals'&&i===1?<select aria-label={name} value={parts[i]??''} onChange={e=>changePart(i,e.target.value)}><option value="">Choose source style</option><option>Decimal comma</option><option>Decimal point</option></select>:delimiterTool?<select aria-label={name} value={parts[i]??''} onChange={e=>changePart(i,e.target.value)}><option value="">Choose delimiter</option>{delimiterChoices.map(choice=><option key={choice}>{choice}</option>)}</select>:<input type="text" placeholder={slug==='json-selected-path-masker'?'["/contact/email", "/items/0"]':undefined} value={parts[i]??''} maxLength={rulesTool?1900:512} autoComplete="off" spellCheck={false} onChange={e=>changePart(i,e.target.value)}/>}</label></div>)}</div>}<label htmlFor="everyday-input">{delimiterTool?'Paste or open comma, tab, semicolon or pipe text':textSetting?'Source text':tool.label}</label><textarea id="everyday-input" onDragOver={e=>{if(canImport&&e.dataTransfer.types.includes('Files'))e.preventDefault();}} onDrop={e=>{
      if(!e.dataTransfer.files.length)return;e.preventDefault();
      if(!canImport||e.dataTransfer.files.length!==1){setNotice('Drop one supported text file in this field.');return;}
      void importFile(e.dataTransfer.files[0]);
     }} aria-invalid={!!error} maxLength={maxInput} spellCheck={tool.category==='Text'&&!linePrivacy} autoComplete="off" autoCorrect="off" autoCapitalize="off" value={input} onChange={e=>change(e.target.value)} placeholder="Type or paste here" />{twoCsv&&<><label htmlFor="everyday-reference">{lookupEnrichment?'Lookup CSV with headers':'Reference CSV with headers'}</label><textarea id="everyday-reference" aria-invalid={!!error} maxLength={maxInput} spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off" value={reference} onChange={e=>{setPrevious(null);resetResult();setReference(e.target.value);}} placeholder={lookupEnrichment?'Paste the lookup table here':'Paste the reference table here'}/><input ref={referenceFileRef} type="file" hidden accept=".csv,.txt,text/csv,text/plain" onChange={e=>{void importFile(e.target.files?.[0],true);e.target.value='';}}/><button className="everyday-button" type="button" onClick={()=>referenceFileRef.current?.click()}><FileUp size={16} aria-hidden="true"/> {lookupEnrichment?'Open lookup CSV':'Open reference CSV'}</button></>}</>}
    {!fields&&<div className="source-count"><span>{input.length.toLocaleString()} characters · {input?input.split('\n').length.toLocaleString():0} lines</span>{canImport&&<span>Drop a file here</span>}</div>}
    {visibleError&&<p role="alert" className="everyday-error">{visibleError}</p>}
    </div>
    <div className="everyday-pane-actions">
     {!fields&&!twoCsv&&<button type="button" className="everyday-button" disabled={busy} onClick={paste}><Clipboard size={16} aria-hidden="true"/> Paste</button>}
     {canImport&&<><input ref={fileRef} type="file" hidden accept={(slug==='reverse-json-string-map'||slug==='json-array-to-json-lines'||slug==='json-key-rename'||slug==='json-key-whitespace-audit'||slug==='json-prune-null-fields'||slug==='json-zip-arrays'||(slug==='json-selected-path-masker'||slug==='json-pointer-type-audit'))?'.json,.txt,application/json,text/plain':(slug==='ndjson-field-projection'||slug==='ndjson-scalar-filter'||slug==='ndjson-record-byte-budget'||slug==='json-lines-recover-valid-records')?'.jsonl,.ndjson,.txt,application/x-ndjson,text/plain':slug==='markdown-callout-audit'?'.md,.markdown,.txt,text/markdown,text/plain':(slug==='fixed-width-record-audit'||Boolean(editorialB24Action)||Boolean(b25TextAction))?'.txt,text/plain':delimiterTool?'.csv,.tsv,.txt,.psv,text/csv,text/tab-separated-values,text/plain':table?'.csv,.txt,text/csv,text/plain':'.txt,.csv,.json,.jsonl,.ndjson,.tsv,.md,.log,.xml,.html,.yaml,.yml,.css,text/plain'} onChange={e=>{void importFile(e.target.files?.[0]);e.target.value='';}}/><button className="everyday-button" type="button" onClick={()=>fileRef.current?.click()}><FileUp size={16} aria-hidden="true"/> {twoCsv?'Open source CSV':(slug==='reverse-json-string-map'||slug==='json-array-to-json-lines'||slug==='json-key-rename'||slug==='json-key-whitespace-audit'||slug==='json-prune-null-fields'||slug==='json-zip-arrays'||(slug==='json-selected-path-masker'||slug==='json-pointer-type-audit'))?'Open JSON file':(slug==='ndjson-field-projection'||slug==='ndjson-scalar-filter'||slug==='ndjson-record-byte-budget'||slug==='json-lines-recover-valid-records')?'Open JSON Lines file':table&&!delimiterTool&&slug!=='fixed-width-record-audit'&&!b25TextAction?'Open CSV file':'Open text file'}</button></>}
     <button className="everyday-button everyday-clear" type="button" disabled={!canClear} onClick={()=>{remember();resetResult();setInput('');setParts([]);setReference('');}}><RotateCcw size={16} aria-hidden="true"/> Clear</button>
     {previous?.slug===slug&&<button type="button" className="everyday-button" onClick={restore}>Undo</button>}
     {print?<span className="everyday-privacy">Updates as you type.</span>:<button className="everyday-button everyday-run" aria-keyshortcuts="Control+Enter Meta+Enter" title="Run (Ctrl or ⌘ Enter)" type="submit" disabled={busy||!hasInput}>{busy?'Processing…':dataB26Action??dataB25Action??dataB24Action??dataB23Action??dataAction??action} <ArrowRight size={18} aria-hidden="true"/></button>}
    </div>
    {slug==='csv-inspector'&&<details className="everyday-pane-content"><summary>Repair an uneven CSV</summary><p id="csv-repair-scope" className="everyday-privacy">This separate report includes the original cells from short or long rows. Use it locally or review it before sharing.</p><button className="everyday-button" type="button" disabled={busy||!hasInput} aria-describedby="csv-repair-scope" onClick={()=>void process(input,true)}>Collect mismatched rows</button></details>}
   </div>
   <div ref={resultPane} className="everyday-pane everyday-output" data-ready={!!(done||print&&!!visibleOutput||instantRupeeResult&&!!visibleOutput)} aria-busy={busy}>
    <div className="everyday-pane-header"><span className="everyday-step" aria-hidden="true">02</span><h2><label htmlFor="everyday-output">{showsRepairRows?'Repair report: includes original cells':'Result'}</label></h2>{done&&<span className="ps-result-kind">{visibleOutput.length.toLocaleString()} characters</span>}</div>
    <div className="everyday-pane-content everyday-result-stack">{liveConfig&&<LiveCalculatorResult slug={slug} tool={tool} parts={instantRupeeResult&&visibleError?[]:canonicalParts}/>}{(!(liveConfig||print)||visibleOutput!==''||done)&&<textarea ref={outputRef} id="everyday-output" value={visibleOutput} readOnly placeholder={done?'No output for this input.':'Your result will appear here.'}/>}</div>
    {slug==='css-bezier-easing'&&visibleOutput&&<BezierPreview declaration={visibleOutput}/>}
    {(slug==='css-dot-tile'||slug==='css-measuring-grid'||slug==='css-checkerboard-pattern')&&visibleOutput&&<figure style={{margin:16,textAlign:'center'}}><figcaption>{slug==='css-dot-tile'?'Dot tile preview':slug==='css-measuring-grid'?'Measuring grid preview':'Checkerboard preview'}</figcaption><div aria-hidden="true" style={{margin:'0.5rem auto',height:96,borderRadius:12,backgroundImage:visibleOutput.split(';')[0].slice('background-image: '.length),backgroundSize:visibleOutput.split(';')[1].trim().slice('background-size: '.length)}}/></figure>}
    {slug==='css-scroll-snap-strip'&&visibleOutput&&<figure style={{margin:16,textAlign:'center',minWidth:0}}><figcaption>Snap strip preview</figcaption><div tabIndex={0} role="region" aria-label="Scrollable card strip" style={{display:'flex',overflowX:'auto',maxWidth:500,margin:'0.5rem auto',gap:/gap: (\d+px)/.exec(visibleOutput)?.[1],paddingInline:/padding-inline: (\d+px)/.exec(visibleOutput)?.[1],scrollPaddingInline:/scroll-padding-inline: (\d+px)/.exec(visibleOutput)?.[1],scrollSnapType:visibleOutput.includes('x mandatory')?'x mandatory':'x proximity'}}>{['Card A','Card B','Card C'].map(card=><span key={card} style={{flex:'0 0 min(75%, 16rem)',minWidth:0,overflowWrap:'anywhere',scrollSnapAlign:'start',border:'1px solid currentColor',borderRadius:8,paddingBlock:16}}>{card}</span>)}</div></figure>}
    {slug==='css-responsive-card-grid'&&visibleOutput&&<figure style={{margin:16,textAlign:'center'}}><figcaption>Card grid preview</figcaption><div style={{display:'grid',margin:'0.5rem auto',maxWidth:540,gridTemplateColumns:visibleOutput.split(';')[1].trim().slice('grid-template-columns: '.length),gap:visibleOutput.split(';')[2].trim().slice('gap: '.length)}}>{['Card A','Card B'].map(card=><span key={card} style={{padding:8,minWidth:0,overflowWrap:'anywhere',border:'1px solid currentColor',borderRadius:8}}>{card}</span>)}</div></figure>}
    {slug==='css-conic-wedge-pattern'&&visibleOutput&&<figure style={{margin:16,textAlign:'center'}}><figcaption>Wedge preview</figcaption><div aria-hidden="true" style={{margin:'0.5rem auto',width:96,height:96,borderRadius:'50%',backgroundImage:visibleOutput.slice('background-image: '.length,-1)}}/></figure>}
    {slug==='css-stripe-pattern'&&visibleOutput&&<figure style={{margin:16,textAlign:'center'}}><figcaption>Stripe preview</figcaption><div aria-hidden="true" style={{margin:'0.5rem auto',height:96,borderRadius:12,backgroundImage:visibleOutput.slice('background-image: '.length,-1)}}/></figure>}
    {slug==='css-polygon-clip-builder'&&visibleOutput&&<figure style={{margin:16,textAlign:'center'}}><figcaption>Shape preview</figcaption><div aria-hidden="true" style={{margin:'0.5rem auto',maxWidth:240,height:100,background:'#694bd5',clipPath:visibleOutput.slice('clip-path: '.length,-1)}}/></figure>}
    {slug==='css-text-shadow-stack'&&visibleOutput&&<figure style={{margin:16,padding:'1rem',borderRadius:12,color:'#fff',background:'#3a3450',textAlign:'center'}}><figcaption style={{fontSize:13,marginBottom:8}}>Sample heading</figcaption><span style={{fontSize:28,fontWeight:750,overflowWrap:'anywhere',textShadow:visibleOutput.slice('text-shadow: '.length,-1)}}>A little depth</span></figure>}
    <div className="everyday-pane-actions">{outputActions&&<ResultReader text={visibleOutput} title={tool.title}/>}<button type="button" className="everyday-button" disabled={!outputActions} onClick={()=>void copy()}><Clipboard size={16} aria-hidden="true"/> Copy result</button><button type="button" className="everyday-button" disabled={!outputActions} onClick={download}><Download size={16} aria-hidden="true"/> {extension==='md'?'Download Markdown':extension==='txt'?'Download text':'Download '+extension.toUpperCase()}</button></div>
   </div>
  </form>
  <p role="status" className="everyday-notice">{notice||(done?(output?'Result ready.':'Nothing matched this input.'):'')}</p>
  {slug==='csv-header-contract-audit'&&<p className="everyday-privacy">Enter the expected headers in their exact order; put commas inside a header in double quotes. Header names are included in the report, but data cells are not. Use well-formed CSV with unique, nonblank names.</p>}
  {slug==='csv-integer-width-audit'&&<p className="everyday-privacy">Choose Signed or Unsigned and 8, 16, 32 or 64 in the width setting. Leading zeros, sign and spaces at the edges are allowed. Scientific notation, separators and decimals are not whole decimal fields. The report lists up to 200 issues.</p>}
  {lookupEnrichment&&<p className="everyday-privacy">Use the same key headers in both files. Case, whitespace and leading zeros must match. Lookup keys must be unique. Unmatched source rows get empty appended fields.</p>}
  {keyAbsence&&<p className="everyday-privacy">Put the same exact key headers in both tables. The first data record below the header is 1. Case, whitespace and leading zeros matter. Duplicate reference keys count once; blank key cells are skipped and counted separately.</p>}
  {slug==='csv-adjacent-change-report'&&<p className="everyday-privacy">Enter exact column headers separated by commas. Data record 1 is directly below the header. Column numbers start at 1. The first 200 changes are listed, and quoted line breaks do not advance the record number.</p>}
  {delimiterTool&&<p className="everyday-privacy">Quotes and embedded line breaks are interpreted using the selected delimiter. Record separators in the download are CRLF. Common formula-looking fields are rejected; import untrusted columns as text and verify identifiers with leading zeros. Pasting through a browser can normalize line endings; open the file to preserve the line breaks inside its cells.</p>}
  {slug==='cheque-amount-in-words'&&<p className="everyday-privacy">Use INR or USD on line 1 and an amount like 125000.50 on line 2. Do not use commas or symbols. This writes words only; it does not round values, convert currencies, or check a bank form.</p>}
  {slug==='markdown-ordered-line-diff'&&<p className="everyday-privacy">Separate two versions with one line containing only ---COMPARE---. Up to 400 lines per version. Line endings are standardized and the final newline is ignored. The report includes changed lines from your text; review it before sharing.</p>}
  {slug==='keyword-phrase-mixer'&&<p className="everyday-privacy">Use two or three groups separated by ---, with one phrase per line and up to eight per group. One phrase from each group is combined in order. No search engine is contacted.</p>}
  {slug==='extract-text-line-range'&&<p className="everyday-privacy">Use line numbers starting at 1. The range field above your source is not counted. Output uses regular line breaks.</p>}
  {slug==='markdown-task-status-audit'&&<p className="everyday-privacy">Only top-level task lines outside fenced examples count. The report omits task text and does not validate full Markdown.</p>}
  {slug==='renumber-text-ordered-blocks'&&<p className="everyday-privacy">Recognizes decimal labels followed by a period or closing parenthesis. Indented lines, other text and fenced blocks are not renumbered.</p>}
  {slug==='exact-text-context'&&<p className="everyday-privacy">Use 0–25 nearby lines and a literal phrase. Context may include parts of your text that did not match; review before sharing the result.</p>}
  {slug==='plain-text-side-by-side'&&<p className="everyday-privacy">For plain ASCII without tabs. Use a monospaced editor to see the alignment. The tool does not compare or match lines.</p>}
  {slug==='markdown-footnote-audit'&&<p className="everyday-privacy">Simple case-sensitive labels only. Skips top-level fenced blocks, single-line code spans, escapes and indented lines. This does not parse full Markdown or check cited facts. The report includes labels and line numbers, not note contents.</p>}
  {slug==='unwrap-prose-paragraphs'&&<p className="everyday-privacy">Blank lines stay. Line endings become LF. Hyphens are never removed automatically; check words split at line ends.</p>}
  {slug==='text-tab-stop-expander'&&<p className="everyday-privacy">Put a whole tab width from 2 to 16 above your text. The body accepts ASCII letters, symbols, spaces, tabs and line breaks.</p>}
  {slug==='plain-text-bracket-audit'&&<p className="everyday-privacy">Counts all brackets, including those in quotes and comments. It is not a language parser. Positions are 1-based Unicode code points, not visual columns.</p>}
  {slug==='styled-latin-to-plain'&&<p className="everyday-privacy">Converts mathematical styles for Latin A–Z, a–z and 0–9, including their historical letterlike equivalents. Does not transliterate accents, other alphabets, circled letters or emoji.</p>}
  {slug==='english-reading-index'&&<p className="everyday-privacy">Uses 4.71 × characters per word + 0.5 × words per sentence − 21.43. Only letters and digits count as characters. Use at least 100 words for a less volatile estimate. It is not a grade placement or accessibility test.</p>}
  {slug==='html-snippet-to-markdown'&&<p className="everyday-privacy">Close every tag. Use only h1–h6, p, ul, ol, li, strong, b, em and i. No HTML is rendered or fetched. Check the resulting Markdown in the editor you plan to use.</p>}
  {slug==='shuffle-lines'&&<p className="everyday-privacy">Use a whole-number seed from 1 to 4,294,967,295, then 2 to 5,000 lines. Use the same seed and original order to reproduce the result. This is not for security or prize drawings.</p>}
  {slug==='markdown-heading-depth-audit'&&<p className="everyday-privacy">Checks up to 4,000 lines. The report omits heading titles and lists the first 150 jumps. An excerpt can start at any level. This scans plain # headings, not a rendered Markdown outline.</p>}
  {slug==='glossary-coverage'&&<p className="everyday-privacy">Use 1 to 40 terms, a line with only three hyphens, then the body text. Reports include your terms but not text excerpts, and list up to 20 matching lines per term.</p>}
  {slug==='markdown-reference-link-audit'&&<p className="everyday-privacy">Checks same-line [text][label] links and one-line definitions with simple ASCII labels and no optional title. Ignores shortcut, collapsed, nested and image references. Does not validate links or reproduce a full Markdown renderer.</p>}
  {slug==='repeated-phrase-finder'&&<p className="everyday-privacy">Reports up to 100 phrases and their first five occurrence line numbers, including overlaps. It does not split words within scripts that are written without spaces.</p>}
  {slug==='supplier-delivery-scorecard'&&<p className="everyday-privacy">CSV header: supplier,promised,received. Use completed deliveries and YYYY-MM-DD dates. Supplier spellings are grouped exactly and the report includes those names. Dates are compared in calendar days; weekends are not skipped.</p>}
  {slug==='invoice-aging-snapshot'&&<p className="everyday-privacy">CSV header: due,balance. Enter positive outstanding balances in one currency without symbols. Due today is not overdue. This does not validate payments, determine legal due dates or apply penalties.</p>}
  {slug==='pack-quantity-optimizer'&&<p className="everyday-privacy">CSV header: units,cost. Enter exactly two pack offers, one per line, in the same currency. Results minimize price, then surplus, then pack count. The report excludes taxes, shipping, stock limits and quantity discounts.</p>}
  {slug==='json-schema-generator'&&<p className="everyday-privacy">Treat this as a draft, not a complete contract. Observed object keys are marked required; unobserved keys are allowed. Arrays with different observed shapes list alternatives. Empty arrays do not constrain items. No date formats, value constraints or external schema loading are inferred.</p>}
  {slug==='json-pointer-flatten'&&<p className="everyday-privacy">The empty path points to the whole document. Within paths, ~0 represents a tilde and ~1 a slash. Number tokens are exported as strings to keep large integers and exponent spellings intact. The output includes your values.</p>}
  {slug==='csv-to-sqlite-inserts'&&<p className="everyday-privacy">This generates text only and never opens a database. Each CSV cell is quoted as text; the table’s SQLite affinity can still convert it during import. Choose TEXT columns to preserve leading zeros. Review the script and try it on a copy; it does not create a table or wrap imports in a transaction.</p>}
  {rulesTool&&<p className="everyday-privacy">Use exact header names. Types: text, integer, decimal (up to six places), date (YYYY-MM-DD), boolean (true/false). Append ? to allow an empty cell. The optional atMost list compares two typed columns in each row. Record numbers start below the header and do not include extra physical lines inside quoted cells. Review column names before sharing the report.</p>}
  {!delimiterTool&&(csvOutput||table?.format==='csv')&&<p className="everyday-privacy">If your spreadsheet treats cells as formulas, import untrusted values as text.</p>}
  {slug==='csv-pseudonymizer'&&<p className="everyday-privacy">Matching is exact and case-sensitive. IDs are assigned within this file only. Blank cells stay blank. Review unselected fields and row patterns before sharing; no lookup file is downloaded.</p>}
  {slug==='jwt-decoder'&&<p className="everyday-privacy">Decoding does not verify authenticity. Do not use decoded claims as proof of identity or permission.</p>}
  {tool.category==='Privacy & security'&&<p className="everyday-privacy">Use test values for secret keys or identifiers. Review masked text before sharing; pattern matching cannot guarantee removal of all private information. Downloads and clipboard copies are outside this page’s control.</p>}
  <p className="everyday-privacy">Input and output stay in this browser.{tool.category==='Calculators'?' Calculators provide estimates; check important results independently.':''}</p>
 </section>;
}
