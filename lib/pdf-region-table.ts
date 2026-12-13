/** Normalized top-left page coordinates in [0,1]; direct horizontal text only. */
export type PageTextCell={x0:number;x1:number;y:number;text:string};
export type TableRegion={left:number;right:number;top:number;bottom:number;cuts:number[];rowTolerance:number};
export type RegionPage={page:number;items:PageTextCell[]};
export type RegionRow={page:number;cells:string[];review:boolean};
export type RegionTable={rows:RegionRow[];removedHeaders:number;emptyPages:number[];unplaced:number};
const MAX_ITEMS=24_000;
const MAX_ROWS=5000;
const MAX_CELLS=32;
const MAX_CELL_TEXT=12_000;

function verifyRegion(region:TableRegion){
  const {left,right,top,bottom,cuts,rowTolerance}=region;
  const scaled=[left,right,top,bottom,...cuts];
  if(scaled.some(x=>!Number.isFinite(x)||x<0||x>1)||left>=right||top>=bottom)
    throw Error('Choose a nonempty region inside the page.');
  if(cuts.length>=MAX_CELLS||cuts.some((x,i)=>x<=left||x>=right||(i>0&&x<=cuts[i-1])))
    throw Error('Set up to 31 strictly increasing column dividers inside the region.');
  if(!Number.isFinite(rowTolerance)||rowTolerance<=0||rowTolerance>0.025)
    throw Error('Choose a row tolerance between 0 and 2.5% of page height.');
}
function checkedText(item:PageTextCell){
  return Number.isFinite(item.x0)&&Number.isFinite(item.x1)&&Number.isFinite(item.y)&&
    item.x1>item.x0&&item.text.length<=MAX_CELL_TEXT&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/u.test(item.text);
}
function joinWords(cells:PageTextCell[]){
  let out='',previous:number|undefined;
  for(const cell of cells){
    const text=cell.text.trim();
    if(!text)continue;
    const loose=previous===undefined?'':cell.x0>previous+0.001?' ':'';
    out+=loose+text;previous=Math.max(previous??cell.x1,cell.x1);
    if(out.length>MAX_CELL_TEXT)throw Error('An extracted cell is too long. Narrow the region or add a divider.');
  }
  return out;
}
function sameCells(a:string[],b:string[]){
  return a.length===b.length&&a.every((s,i)=>s===b[i]);
}

export function buildRegionTable(pages:readonly RegionPage[],region:TableRegion,removeRepeatedHeader=false):RegionTable {
  verifyRegion(region);
  if(!pages.length||pages.length>30||new Set(pages.map(x=>x.page)).size!==pages.length||
    pages.some(x=>!Number.isSafeInteger(x.page)||x.page<1))throw Error('Select 1–30 different page numbers.');
  if(pages.reduce((s,p)=>s+p.items.length,0)>MAX_ITEMS)throw Error('This selection has too many text runs. Try fewer or simpler pages.');
  const output:RegionRow[]=[];let header:string[]|undefined,removedHeaders=0,unplaced=0;
  const emptyPages:number[]=[];
  for(const page of [...pages].sort((a,b)=>a.page-b.page)){
    const scoped=page.items.filter(it=>{
      if(!checkedText(it)){unplaced++;return false;}
      const mid=(it.x0+it.x1)/2;
      return it.y>=region.top&&it.y<region.bottom&&mid>=region.left&&mid<region.right&&it.text.trim();
    }).sort((a,b)=>a.y-b.y||a.x0-b.x0);
    if(!scoped.length){emptyPages.push(page.page);continue;}
    const lines:{y:number;items:PageTextCell[]}[]=[];
    for(const it of scoped){
      const last=lines.at(-1);
      if(last&&it.y-last.y<=region.rowTolerance)last.items.push(it);
      else lines.push({y:it.y,items:[it]});
    }
    for(let li=0;li<lines.length;li++){
      let review=false;
      const buckets:PageTextCell[][]=Array.from({length:region.cuts.length+1},()=>[]);
      for(const it of lines[li].items.sort((a,b)=>a.x0-b.x0)){
        const mid=(it.x0+it.x1)/2;
        let column=region.cuts.findIndex(c=>mid<c);
        if(column===-1)column=region.cuts.length;
        if(it.x0<region.left||it.x1>region.right||region.cuts.some(c=>it.x0<c&&it.x1>c))review=true;
        buckets[column].push(it);
      }
      const cells=buckets.map(joinWords);
      if(!header)header=[...cells];
      else if(li===0&&removeRepeatedHeader&&!review&&sameCells(header,cells)){removedHeaders++;continue;}
      output.push({page:page.page,cells,review});
      if(output.length>MAX_ROWS)throw Error('More than 5,000 rows. Try fewer pages or a smaller region.');
    }
  }
  return {rows:output,removedHeaders,emptyPages,unplaced};
}
