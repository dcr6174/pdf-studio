export type RasterGenerator = 'placeholder-image-maker'|'seeded-noise-texture'|'mesh-gradient-image';
type Rgb = [number,number,number];
type Size = {width:number;height:number};
export type CanvasRecipe=Size&(
 {kind:'placeholder';background:Rgb;foreground:Rgb;label:string}|
 {kind:'noise';seed:number;strength:number;transparent:boolean}|
 {kind:'mesh';smoothness:number;points:{x:number;y:number;color:Rgb}[]}
);
export const rasterGeneratorNavigation={
 'placeholder-image-maker':{title:'Placeholder Image Maker',description:'Create an exact-size PNG with a solid background and optional label. No source image is needed.'},
 'seeded-noise-texture':{title:'Seeded Noise Texture',description:'Generate a repeatable grayscale or transparent PNG noise tile. Save the seed to recreate the same pixels.'},
 'mesh-gradient-image':{title:'Mesh Gradient Image',description:'Blend independently placed color points into a soft PNG background. Control the colors, positions and blending.'},
};
export function isRasterGenerator(slug:string):slug is RasterGenerator{return Object.hasOwn(rasterGeneratorNavigation,slug);}
export const rasterGeneratorSamples:Record<RasterGenerator,string>={
 'placeholder-image-maker':'{"width":"640","height":"360","background":"#26334a","foreground":"#ffffff","label":"Product preview"}',
 'seeded-noise-texture':'{"width":"128","height":"128","seed":"42","strength":"48","mode":"Opaque gray"}',
 'mesh-gradient-image':'{"width":"640","height":"360","smoothness":"8","points":"0 12 #ef7589\\n95 20 #ffcd76\\n15 88 #674ad1\\n82 86 #4372d4"}',
};
const int=(source:unknown,label:string,min:number,max:number)=>{
 if(typeof source!=='string'||!/^[0-9]{1,10}$/.test(source)||+source<min||+source>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
 return +source;
};
const rgb=(value:unknown,label:string):Rgb=>{
 if(typeof value!=='string'||!/^#[0-9a-fA-F]{6}$/.test(value))throw Error(label+' must use six hex digits, like #335599.');
 return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16)) as Rgb;
};
export function readRasterRecipe(slug:RasterGenerator,input:string):CanvasRecipe{
 if(input.length>1500)throw Error('The settings are too long.');
 const v:unknown=JSON.parse(input);
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Provide one set of image settings.');
 const p=v as Record<string,unknown>;
 const width=int(p.width,'Width',1,2048),height=int(p.height,'Height',1,2048);
 if(width*height>1048576)throw Error('Use a width and height totaling at most 1,048,576 pixels.');
 const base={width,height};
 if(slug==='placeholder-image-maker'){
  const label=p.label;
  if(typeof label!=='string'||Array.from(label).length>72||/[\p{Cc}\p{Zl}\p{Zp}]/u.test(label))throw Error('Use an optional one-line label of at most 72 characters.');
  if(label&&(width<16||height<16))throw Error('Use dimensions of at least 16 pixels with a label.');
  return {...base,kind:'placeholder',label,background:rgb(p.background,'Background'),foreground:rgb(p.foreground,'Label color')};
 }
 if(slug==='seeded-noise-texture'){
  if(p.mode!=='Opaque gray'&&p.mode!=='Transparent black')throw Error('Choose a texture mode.');
  return {...base,kind:'noise',seed:int(p.seed,'Seed',1,4294967295),strength:int(p.strength,'Strength',1,100),transparent:p.mode==='Transparent black'};
 }
 const smoothness=int(p.smoothness,'Blend softness',0,50);
 if(typeof p.points!=='string')throw Error('Enter 2–8 color points.');
 const lines=p.points.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(lines.length<2||lines.length>8)throw Error('Enter 2–8 color points, one per line.');
 const used=new Set<string>();
 const points=lines.map((line,i)=>{
  const parts=line.split(/\s+/);
  if(parts.length!==3)throw Error('Use X Y #rrggbb on point '+(i+1)+'.');
  const x=int(parts[0],'X position',0,100),y=int(parts[1],'Y position',0,100);
  const key=x+','+y;
  if(used.has(key))throw Error('Give every color point a different position.');
  used.add(key);
  return {x,y,color:rgb(parts[2],'Point '+(i+1)+' color')};
 });
 return {...base,kind:'mesh',smoothness,points};
}

export function rasterPixels(recipe:CanvasRecipe){
 const {width,height}=recipe,rgba=new Uint8ClampedArray(width*height*4);
 if(recipe.kind==='placeholder'){
  const [r,g,b]=recipe.background;
  for(let i=0;i<rgba.length;i+=4){rgba[i]=r;rgba[i+1]=g;rgba[i+2]=b;rgba[i+3]=255;}
 }else if(recipe.kind==='noise'){
  let state=recipe.seed;
  for(let i=0;i<rgba.length;i+=4){
   state^=state<<13;state^=state>>>17;state^=state<<5;
   const sample=state>>>24;
   if(recipe.transparent)rgba[i+3]=Math.round(sample*recipe.strength/100);
   else {const gray=Math.round(128+(sample-128)*recipe.strength/100);rgba[i]=rgba[i+1]=rgba[i+2]=gray;rgba[i+3]=255;}
  }
 }else{
  const soft=recipe.smoothness**2;
  for(let y=0;y<height;y++){
   const py=height===1?50:y*100/(height-1);
   for(let x=0;x<width;x++){
    const px=width===1?50:x*100/(width-1);
    let r=0,g=0,b=0,weight=0;
    for(const point of recipe.points){
     const d=(px-point.x)**2+(py-point.y)**2+soft;
     if(d===0){[r,g,b]=point.color;weight=1;break;}
     const w=1/(d*d);
     weight+=w;r+=point.color[0]*w;g+=point.color[1]*w;b+=point.color[2]*w;
    }
    const i=(y*width+x)*4;
    rgba[i]=Math.round(r/weight);rgba[i+1]=Math.round(g/weight);rgba[i+2]=Math.round(b/weight);rgba[i+3]=255;
   }
  }
 }
 return rgba;
}
