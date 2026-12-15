import type {CSSProperties} from 'react';
import {
  Keyboard, Shuffle, Grid2X2, Dices, Paintbrush, BookOpenText, Smile, Eraser, PanelsTopLeft, NotebookPen, ScanLine, PanelTop, Layers, AudioWaveform, Activity, Workflow, Layers2,
  FileSpreadsheet, FileType2, FileCode2, Presentation, FileSearch, FileMusic, Captions, Timer, Gauge, ClipboardList,
  Binary, Weight, Droplet, Route, Coins, Landmark, HandCoins, ListChecks, Diff, Languages, Regex, SquareCode,
  Mail, Phone, FilePenLine, Sun, Sigma, BookOpen, FileImage, FolderSearch, Stamp, Paperclip, LayoutGrid, BookMarked,
  Archive, AudioLines, BadgePercent, Barcode, Braces, CalendarDays, Calculator, ChartColumn, Clock, Code2,
  Crop, FileText, Film, Fingerprint, GraduationCap, Image, Link, LockKeyhole, Maximize2, Minimize2, Music,
  CaseUpper,CaseLower,CaseSensitive,Heading,LetterText, ListOrdered,AlignLeft,ArrowDownAZ,ArrowUpDown,TextCursorInput,WrapText,RemoveFormatting,CopyMinus,
  Network, Palette, PenLine, Play, QrCode, ReceiptText, Ruler, ScanText, Scissors, Search, Signature, Table2,
  Thermometer, Type, Video, WandSparkles, Waves,
} from 'lucide-react';
import {toolIcons} from '@/lib/tool-icons';
import {glyphMarks} from '@/lib/glyph-marks';
import './studio-glyph.css';

const symbols: [RegExp, typeof Type][] = [
  [/^(word|excel|powerpoint|pdf|image|audio|json|subtitle)-file-check/, FileType2],
  [/^docx/, FileType2], [/^(xlsx|xls-)/, FileSpreadsheet], [/^pptx/, Presentation],
  [/^(srt|vtt)|subtitle|caption/, Captions], [/^wav-.*(mixer|stereo|mono|gain|channel)/, FileMusic],
  [/easing|^css-/, SquareCode], [/png-.*(grid|mask|tile|stripe|sheet)/, LayoutGrid], [/jpeg|webp|svg-|^png-/, FileImage],
  [/markdown|^md-|^html-/, FileCode2], [/^(pdf-.*(audit|inventory|inspector)|pdf-(info|page|document))/,FileSearch],
  [/^csv-.*(diff|compare|reconcile)/,Diff], [/^csv-.*(verify|check|missing|duplicate|valid|audit)/,ListChecks],
  [/^json-.*(pointer|path|schema)/, Network], [/^json-.*(diff|compare)/,Diff], [/^json-.*(sort|keys)/,ArrowDownAZ],
  [/^pdf-.*(edit|set|add)/,FilePenLine], [/^pdf-.*(count|reading)/,BookOpen],
  [/miles|nautical|length|kilomet|millimet|inches|feet|metres|yard|acres|hectare|square-|cubic-/, Ruler],
  [/(bytes?|bits?|kib|mib|gib|mb|gb|kb|hex|decimal|binary|octal|base64|base32|unicode)-/,Binary],
  [/litre|gallon|fluid|pint|quart|cup-|spoon|purity/,Droplet], [/gram|pounds|mass|ounces|carat|tonne/,Weight],
  [/speed|mph|kph|rpm|knots|pace|pressure|pascal|joule|watt/,Gauge], [/day|month|years|week|age-|calendar/,CalendarDays],
  [/timestamp|seconds|time-|millis|duration/,Timer], [/price|rupee|currency|income|balance|inflation|salary|amount|expense|budget|gst/, Coins],
  [/tax|loan|mortgage|emi-|principal|compound|interest|deposit/,Landmark], [/cost|profit|revenue|investment|saving|discount|payment|sip-|share/,HandCoins],
  [/extract-email|inbox|mail|recipient/,Mail],[/phone|contact/,Phone],[/ip(v|-)4|subnet/,Network],
  [/compare|diff|change-|contrast-check/,Diff],[/regexp?|match-|pattern/,Regex],[/language|translate|diacritic/,Languages],
  [/remove-|strip-|delete-/,RemoveFormatting],[/sort-|order-/,ArrowDownAZ],[/alpha|color|rgb|hsl|gradient/,Palette],
  [/filter|sheet-|planning|plan-|task|checklist|packing|tracker|schedule|audit|inventory/,ClipboardList],
  [/count|line-|paragraph|wrap|spaces|tabs|indent|whitespace|quote|join-|split-|word-|comma|prefix|suffix|list-/,ListOrdered],
  [/folder|filename|directory/,FolderSearch],[/route|mileage|travel|distance/,Route],[/stamp|watermark/,Stamp],
  [/sign|signature/,Signature],[/attach/,Paperclip],[/bookmark/,BookMarked],[/brightness|daylight|exposure/,Sun],
  [/standard-deviation|mean|mode|fraction|number|sum-|math|equation|ratio|probability/,Sigma],
  [/qr-/, QrCode], [/barcode/, Barcode], [/temperature|celsius|fahrenheit|kelvin/, Thermometer],
  [/json|yaml/, Braces], [/csv|excel|xlsx|spreadsheet/, Table2], [/hash|sha-|fingerprint/, Fingerprint],
  [/url|link/, Link], [/tempo|music/, Music], [/wave|peak|stereo/, Waves], [/audio|wav/, AudioLines],
  [/video-to-gif/, Play], [/video-frame/, Film], [/video/, Video], [/crop/, Crop], [/resize/, Maximize2],
  [/compress/, Minimize2], [/image|png|jpeg|gif|webp|photo/, Image], [/color|colour|palette|contrast|design/, Palette],
  [/hour|minute|time|duration/, Clock], [/date|calendar|weekday/, CalendarDays],
  [/encrypt|password|privacy|security/, LockKeyhole], [/network|ipv[46]|subnet/, Network],
  [/text|word|font|case/, Type], [/length|meter|inch|feet|conversion/, Ruler],
  [/statistic|chart|median|mean/, ChartColumn], [/developer|code|html/, Code2],
  [/percent|gst|discount/, BadgePercent], [/grade|exam|student/, GraduationCap],
  [/invoice|salary|receipt|expense/, ReceiptText], [/zip|archive/, Archive],
  [/calculator|tax|interest|price|planning/, Calculator], [/search|seo/, Search], [/ocr|scan/, ScanText],
  [/creative|poster|flashcard/, WandSparkles],
];
const presets:Record<string,[number,typeof Type, string?]>={
  'css-bento-grid':[245,Grid2X2], 'css-type-scale':[298,Type], 'code-to-image':[208,FileCode2],
  'metronome':[259,Timer], 'frequency-sweep':[162,AudioWaveform], 'keyboard-inspector':[209,Keyboard],
  'final-exam-target':[212,BadgePercent], 'reading-plan':[158,BookOpen], 'study-session-plan':[26,Timer],
  'typing-speed-test':[185,Keyboard], 'random-name-picker':[27,Shuffle], 'credit-weighted-gpa':[281,GraduationCap],
  'placeholder-image-maker':[154,Image], 'seeded-noise-texture':[258,Layers], 'mesh-gradient-image':[344,Palette],
  'daily-mood-canvas':[38,Smile], 'whiteboard':[250,PenLine], 'flipbook':[211,BookOpenText],
  'remove-watermark':[156,Eraser], 'poster-collage':[331,PanelsTopLeft], 'page-palette':[303,Palette],
  'word-cloud':[199,LetterText], 'pdf-to-gif':[355,Film], 'mini-zine-maker':[174,BookOpen],
  'photo-strip':[330,Film], 'photo-booth-strips':[24,Film], 'custom-bingo':[200,Dices],
  'giant-poster':[189,Maximize2], 'photo-coloring-page':[292,Paintbrush], 'printable-flashcards':[288,Layers2],
  flashcards:[237,Layers2], 'practice-sheets':[333,NotebookPen], 'notebook-maker':[166,NotebookPen],
  'text-to-handwriting':[215,PenLine], 'handwriting-practice':[264,PenLine],
  'sprite-sheet-generator':[230,Grid2X2], 'add-text-to-photo':[164,Type], 'app-icon-generator':[325,LayoutGrid],
  'screenshot-studio':[215,PanelTop], 'social-image-maker':[295,Presentation], 'gif-frame-extractor':[25,Film],
  'wav-quiet-audit':[256,AudioLines], 'wav-stereo-audit':[210,AudioWaveform], 'wav-peak-audit':[325,Activity], 'audio-tempo':[162,Music],
  'pdf-reading-order-review':[202,BookOpen], workflow:[269,Workflow], 'create-form':[172,ClipboardList], watermark:[312,Stamp],
  ocr:[204,ScanLine],'sketch-pdf':[21,Paintbrush],'cut-collect':[160,Scissors],'fold-lab':[285,BookOpen],'attachment-map':[218,Paperclip],
  'csv-values-to-cross-tab':[205,Table2], 'csv-merge-resource-intervals':[166,Layers2], 'csv-normalize-grouped-decimals':[232,Sigma],
  'audio-noise-generator':[327,AudioWaveform], 'css-frosted-glass':[197,PanelsTopLeft], 'duration-calculator':[169,Clock],
  'pomodoro-timer':[353,Timer], 'srt-stack-bilingual':[268,Captions], 'wav-shorten-pauses':[215,AudioLines],
  'docx-referenced-footnotes-to-text':[218,FileType2,'W'], 'pptx-table-to-markdown':[16,Presentation,'P'], 'xlsx-formulas-to-json':[151,FileSpreadsheet,'X'],
  'png-frames-to-gif':[329,Film], 'png-ordered-dither':[275,Grid2X2], 'png-white-knockout':[190,Eraser],
  'csv-chart':[154,ChartColumn], 'omr-sheet-maker':[223,ListChecks], 'qr-label-sheet':[200,QrCode],
  'scoring-rubric-maker':[158,ClipboardList], 'arithmetic-worksheet-maker':[230,Calculator],
  'spelling-dictation-sheet':[290,BookOpen], 'image-palette':[333,Palette], 'image-to-ascii':[168,LetterText],
  'image-color-vision':[228,Image], 'folder-inspector':[38,FolderSearch], 'filename-collision-audit':[14,FolderSearch],
  'zip-manifest-compare':[257,Archive], 'premium-scientific-calculator':[258,Calculator],
  'retail-barcode-label-sheet':[200,Barcode], 'exam-seating-planner':[215,GraduationCap],
  'text-favicon':[335,Type], 'markdown-to-png':[182,FileImage], 'font-metadata-inspector':[195,FileSearch],
  uppercase:[194,CaseUpper],lowercase:[331,CaseLower],'title-case':[225,Heading],'sentence-case':[173,CaseSensitive],
  'line-counter':[319,ListOrdered],'word-counter':[198,LetterText],'character-counter':[262,TextCursorInput],
  'sort-lines':[219,ArrowDownAZ],'remove-duplicate-lines':[338,CopyMinus],'remove-empty-lines':[353,RemoveFormatting],
  'reverse-lines':[187,ArrowUpDown],'trim-lines':[142,AlignLeft],'join-lines':[271,WrapText],
  'native-text':[259,FilePenLine], 'pdf-to-handwriting':[315,PenLine], 'sign-pdf':[332,Signature],
  'merge-pdf':[259,FileText],'split-pdf':[24,Scissors],'compress-pdf':[160,Minimize2],
  'pdf-to-word':[218,FileText,'W'],'word-to-pdf':[218,FileText,'W'],'pdf-to-spreadsheet':[151,Table2,'X'],
  'pdf-to-powerpoint':[12,Presentation,'P'],'images-to-pdf':[358,Image],
  merge:[259, FileText], split:[24,Scissors], compress:[160,Minimize2], word:[218,FileText,'W'],
  docx:[218,FileText,'W'], xlsx:[151,Table2,'X'], sheet:[151,Table2,'X'], pptx:[12,FileText,'P'],
  edit:[277,PenLine],  sign:[331,Signature], images:[358,Image],
  jpg:[35,Image], png:[188,Image], 'image-resizer':[192,Maximize2], 'video-to-gif':[347, Play],
  'json-formatter':[232,Braces], 'weighted-grade':[276,GraduationCap], 'image-compressor':[158,Minimize2],
};
const hues=[215,260,173,327,24,282,148,193,355,228];

/** Identical document artwork in the explorer, directories and workspaces. */
export function StudioGlyph({id, category='', size=48}:{id:string; category?:string; size?:number}) {
  const hash=Array.from(id).reduce((n,c)=>(n*31+c.charCodeAt(0))%997,0);
  const [hue,Icon,letter]=presets[id] ?? [hues[hash%hues.length],toolIcons[id] ??
    symbols.find(([re])=>re.test(id))?.[1] ??
    (/^pdf|pdf$/.test(id)?FileSearch:/^(audio|media)/.test(category)?AudioLines:category==='creative'?WandSparkles:category==='image'?Image:category==='business'?ReceiptText:category==='planning'?Calculator:LetterText)];
  const mark=glyphMarks[id];
  return <span className="studio-glyph" aria-hidden="true" data-art={id}
    style={{'--hue':hue,'--glyph-size':size+'px'} as CSSProperties}>
    <span className="art-sheet"/>
    <span className="art-face">
      {mark ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.15} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{__html:mark}}/> :
        letter ? <strong>{letter}</strong> : <Icon size={25} strokeWidth={2.15}/>}
    </span>
  </span>;
}
