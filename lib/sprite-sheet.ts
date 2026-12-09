export type Sprite = {name:string;width:number;height:number};
export const spriteLimits={files:24, axis:4096,pixels:8*1024*1024, fileBytes:8*1024*1024,totalBytes:32*1024*1024};
export function spriteLayout(items:Sprite[],columns:number,padding:number){
  if(!items.length||items.length>spriteLimits.files)throw new Error('Choose 1 to 24 images.');
  if(!Number.isInteger(columns)||columns<1||columns>12||!Number.isInteger(padding)||padding<0||padding>64)throw new Error('Use 1 to 12 columns and 0 to 64 pixels of spacing.');
  const cols=Math.min(items.length,columns);
  const rows=Math.ceil(items.length/cols);
  const widths=Array<number>(cols).fill(0),heights=Array<number>(rows).fill(0);
  let pixels=0;
  items.forEach(({width,height},index)=>{
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>spriteLimits.axis||height>spriteLimits.axis)throw new Error('Each image must be between 1 and 4096 pixels on each side.');
    pixels+=width*height;
    widths[index%cols]=Math.max(widths[index%cols],width);
    heights[Math.floor(index/cols)]=Math.max(heights[Math.floor(index/cols)],height);
  });
  if(pixels>spriteLimits.pixels)throw new Error('These images exceed the combined pixel limit. Remove or resize some images.');
  const offsets=(sizes:number[])=>sizes.reduce<number[]>((a,n)=>[...a,a[a.length-1]+n+padding],[padding]);
  const xs=offsets(widths),ys=offsets(heights);
  const width=xs[cols],height=ys[rows];
  if(width>spriteLimits.axis||height>spriteLimits.axis||width*height>spriteLimits.pixels)throw new Error('The sheet is too large. Change the columns or spacing, or use smaller images.');
  const used=new Set<string>();
  const frames=items.map((item,index)=>{
    const base=item.name.replace(/\.[^.]*$/,'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,56)||'frame';
    let key=base;
    for(let suffix=2;used.has(key);suffix++)key=base+'-'+suffix;
    used.add(key);
    return {key,x:xs[index%cols],y:ys[Math.floor(index/cols)],width:item.width,height:item.height};
  });
  return {image:'sprite-sheet.png',width,height,frames};
}
export function spriteCss(sheet:ReturnType<typeof spriteLayout>){
  return ['.sprite { display: inline-block; background: url("sprite-sheet.png") no-repeat; }',...sheet.frames.map(f=>'.sprite-'+f.key+' { width: '+f.width+'px; height: '+f.height+'px; background-position: -'+f.x+'px -'+f.y+'px; }'),''].join('\n');
}
