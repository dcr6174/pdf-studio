// Private Batch 46 feasibility draft; not wired to the website.
export const MAX_REDACTION_REGIONS=32;
export type PixelRect={left:number;top:number;right:number;bottom:number};

export function checkScreenshotSize(width:number,height:number){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<=0||height<=0||width>4096||height>4096||width*height>8_000_000)throw Error('Choose a still screenshot up to 4,096 pixels per side and 8 megapixels.');
}

export function toPixelRect(width:number,height:number,x1:number,y1:number,x2:number,y2:number):PixelRect|null{
 checkScreenshotSize(width,height);
 if(![x1,y1,x2,y2].every(Number.isFinite)||x1===x2||y1===y2)return null;
 const constrain=(v:number,limit:number)=>Math.max(0,Math.min(limit,v));
 const left=constrain(Math.floor(Math.min(x1,x2)),width),right=constrain(Math.ceil(Math.max(x1,x2)),width);
 const top=constrain(Math.floor(Math.min(y1,y2)),height),bottom=constrain(Math.ceil(Math.max(y1,y2)),height);
 return right>left&&bottom>top?{left,top,right,bottom}:null;
}

function checkRect(r:PixelRect,w:number,h:number){
 if(![r.left,r.top,r.right,r.bottom].every(Number.isSafeInteger)||r.left<0||r.top<0||r.right>w||r.bottom>h||r.left>=r.right||r.top>=r.bottom)throw Error('A selected box has invalid pixel coordinates. Adjust it before exporting.');
}

/** Return disjoint half-open row spans, so overlaps never count twice. */
export function redactionScanlines(width:number,height:number,rects:readonly PixelRect[]){
 checkScreenshotSize(width,height);
 if(!rects.length||rects.length>MAX_REDACTION_REGIONS)throw Error('Draw 1 to 32 boxes before exporting.');
 rects.forEach(r=>checkRect(r,width,height));
 const rows:Array<Array<[number,number]>|undefined>=Array(height);
 let covered=0;
 for(let y=0;y<height;y++){
  const row=rects.filter(r=>r.top<=y&&y<r.bottom).map(r=>[r.left,r.right] as [number,number]).sort((a,b)=>a[0]-b[0]);
  if(!row.length)continue;
  const spans:Array<[number,number]>=[];
  for(const span of row){
   const last=spans[spans.length-1];
   if(last&&last[1]>=span[0])last[1]=Math.max(last[1],span[1]);
   else spans.push(span);
  }
  covered+=spans.reduce((acc,[start,end])=>acc+end-start,0);
  rows[y]=spans;
 }
 return {rows,covered};
}

/** Check the color of every covered pixel after re-decoding, not just a sample. */
export function checkOpaqueBlack(redacted:Uint8ClampedArray,width:number,height:number,rects:readonly PixelRect[]){
 const {rows,covered}=redactionScanlines(width,height,rects);
 if(redacted.length!==width*height*4)throw Error('The exported image dimensions disagree with the preview.');
 rows.forEach((spans,y)=>spans?.forEach(([x0,x1])=>{
  for(let offset=(y*width+x0)*4;offset<(y*width+x1)*4;offset+=4){
   if(redacted[offset]!==0||redacted[offset+1]!==0||redacted[offset+2]!==0||redacted[offset+3]!==255){
    throw Error('A selected area did not export as opaque black. No file was downloaded.');
   }
  }
 }));
 return covered;
}
