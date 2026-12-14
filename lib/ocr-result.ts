export type OcrCoverage={added:number[];empty:number[];existing:number[];outside:number[]}
export function emptyOcrCoverage():OcrCoverage{return {added:[],empty:[],existing:[],outside:[]}}
export function ocrResultPresentation(coverage:OcrCoverage){
 const {added,empty,existing,outside}=coverage;
 const missing=empty.length+outside.length;
 if(added.length && missing)return {title:'Some pages are searchable.',detail:'Review the page results below. Pages not read successfully are still included.',download:'Download PDF',state:'partial' as const};
 if(added.length)return {title:'Your searchable PDF is ready.',detail:'Search or copy the recognized text. Check important names and numbers before sharing.',download:'Download searchable PDF',state:'ready' as const};
 if(existing.length && !missing)return {title:'Your PDF already has text.',detail:'Every page already contains selectable text. No new recognition was needed.',download:'Download original PDF',state:'existing' as const};
 if(existing.length)return {title:'No new searchable text was added.',detail:'Pages with existing text are still included. Some pages were not read successfully or were not selected.',download:'Download PDF copy',state:'partial' as const};
 return {title:'No readable text was added.',detail:'Your original is safe. Choose a clearer scan, try stronger contrast, or check the language and page range.',download:'Download PDF copy',state:'empty' as const};
}
export function ocrPageList(pages:number[]){
 const ranges:string[]=[];
 for(let i=0;i<pages.length;i++){const start=pages[i];let end=start;while(i+1<pages.length && pages[i+1]===end+1)end=pages[++i];ranges.push(start===end?String(start):start+'–'+end);}
 return ranges.join(', ');
}
