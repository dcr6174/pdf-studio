import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import {A,P,R,child,children,inspectVisualPptx,required} from './powerpoint-visual-preflight';
import {designHeader} from './design-canvas';
const maxPixels=10_000_000,maxPdf=20*1024*1024;
function allow(element:Element,ns:string,allowed:string[],reason:string){
 if(Array.from(element.children).some(e=>e.namespaceURI!==ns||!allowed.includes(e.localName)))throw Error(reason);
}
function color(fill:Element){
 allow(fill,A,['srgbClr'],'Use explicit solid RGB colors.');
 const e=required(child(fill,A,'srgbClr'),'Use explicit solid RGB colors.');
 const raw=e.getAttribute('val');
 if(e.children.length||!raw||!/^[\da-f]{6}$/i.test(raw))throw Error('Opacity, color effects and theme colors are not supported.');
 return rgb(...[0,2,4].map(i=>parseInt(raw.slice(i,i+2),16)/255) as [number,number,number]);
}
function number(node:Element,key:string,defaultValue?:number){
 const raw=node.getAttribute(key);
 if(raw===null&&defaultValue!==undefined)return defaultValue;
 if(raw===null||!/^\d+$/.test(raw))throw Error('A slide placement value is invalid.');
 return Number(raw);
}
function rect(xfrm:Element,pageW:number,pageH:number){
 allow(xfrm,A,['off','ext'],'Unsupported shape transform.');
 if([...xfrm.attributes].some(a=>!(a.localName==='rot'||a.localName==='flipH'||a.localName==='flipV')||!['0','false'].includes(a.value)))throw Error('Rotation and flipping are not supported.');
 const pt=required(child(xfrm,A,'off')),size=required(child(xfrm,A,'ext'));
 const x=number(pt,'x')/12700,top=number(pt,'y')/12700,w=number(size,'cx')/12700,h=number(size,'cy')/12700;
 if(w<=0||h<=0||x+w>pageW+.001||top+h>pageH+.001)throw Error('Keep each shape and image entirely on its slide.');
 return {x,y:pageH-top-h,w,h};
}
export async function renderVisualPptx(bytes:Uint8Array,{signal,progress}:{signal?:AbortSignal;progress?:(fraction:number)=>void}={}){
 signal?.throwIfAborted();
 const {w,h,slides,imagePart}=await inspectVisualPptx(bytes,signal),doc=await PDFDocument.create();
 const regular=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const images=new Map<string,Awaited<ReturnType<typeof doc.embedPng>>>();
 let pixels=0,objects=0;
 for(const [index,{slide,rels}] of slides.entries()){
  if(signal)await new Promise<void>(resolve=>setTimeout(resolve,0));
  signal?.throwIfAborted();
  progress?.(index/slides.length);
  const page=doc.addPage([w,h]);
  const cs=required(child(slide,P,'cSld'));
  allow(cs,P,['bg','spTree'],'Custom slide layout objects are unsupported.');
  const bg=required(child(cs,P,'bg'),'Set an explicit solid RGB background on each slide.');
  {
   allow(bg,P,['bgPr'],'Theme and patterned backgrounds are unsupported.');
   const props=required(child(bg,P,'bgPr'));allow(props,A,['solidFill','effectLst'],'Use a solid RGB slide background.');
   if(child(props,A,'effectLst')?.children.length)throw Error('Background effects are unsupported.');
   const solid=required(child(props,A,'solidFill'));page.drawRectangle({x:0,y:0,width:w,height:h,color:color(solid)});
  }
  const tree=required(child(cs,P,'spTree'));
  allow(tree,P,['nvGrpSpPr','grpSpPr','sp','pic'],'Grouped shapes, charts, tables and complex objects are unsupported.');
  if(child(tree,P,'grpSpPr')?.children.length)throw Error('Group transforms are not supported.');
  for(const node of children(tree,P).filter(e=>e.localName==='sp'||e.localName==='pic')){
   signal?.throwIfAborted();
   if(++objects>300)throw Error('Choose a deck with no more than 300 slide objects.');
   if(node.localName==='pic'){
    allow(node,P,['nvPicPr','blipFill','spPr'],'Unsupported picture feature.');
    const props=required(child(node,P,'spPr'));allow(props,A,['xfrm','prstGeom'],'Picture effects are unsupported.');
    const shape=child(props,A,'prstGeom');if(shape&&shape.getAttribute('prst')!=='rect')throw Error('Nonrectangular picture masks are unsupported.');
    const placement=rect(required(child(props,A,'xfrm')),w,h);
    const fill=required(child(node,P,'blipFill'));allow(fill,A,['blip','stretch'],'Cropped or tiled pictures are unsupported.');
    const ref=required(child(fill,A,'blip'));if(ref.children.length)throw Error('Picture effects are unsupported.');
    const stretch=required(child(fill,A,'stretch'));allow(stretch,A,['fillRect'],'Picture transform is unsupported.');
    if(child(stretch,A,'fillRect')?.attributes.length)throw Error('Picture crop offsets are unsupported.');
    const rel=required(rels.get(ref.getAttributeNS(R,'embed')??''),'Only embedded PNG or JPEG pictures are supported.');
    if(rel.type!==R+'/image')throw Error('An unsupported embedded picture was found.');
    let img=images.get(rel.path);
    if(!img){
     const data=imagePart(rel.path),size=designHeader(data);
     pixels+=size.width*size.height;
     if(pixels>maxPixels||size.width>2500||size.height>2500)throw Error('Slide Pictures exceed the pixel limit.');
     if(rel.path.toLowerCase().endsWith('.png')){
      if(data[0]!==137)throw Error('An embedded PNG filename did not match its contents.');
      const v=new DataView(data.buffer,data.byteOffset,data.byteLength);
      for(let i=8;i+12<=data.length;){
       const length=v.getUint32(i),tag=v.getUint32(i+4);
       if(tag===0x6163544c)throw Error('Animated PNG pictures are unsupported.');
       if(tag===0x49444154||length>data.length-i-12)break;i+=length+12;
      }
      const bitmap=await createImageBitmap(new Blob([new Uint8Array(data)],{type:'image/png'}));
      try{
       if(bitmap.width!==size.width||bitmap.height!==size.height)throw Error('The picture dimensions did not match its PNG header.');
       const surface=document.createElement('canvas');surface.width=size.width;surface.height=size.height;
       const context=required(surface.getContext('2d'),'This browser cannot prepare slide pictures.');
       context.drawImage(bitmap,0,0);
       const safePng=await new Promise<Blob>((resolve,reject)=>surface.toBlob(value=>value?resolve(value):reject(Error('Could not prepare PNG.')),'image/png'));
       if(safePng.size>maxPdf)throw Error('A reconstructed slide picture is too large.');
       img=await doc.embedPng(await safePng.arrayBuffer());
      }finally{bitmap.close();}
     }else{
      if(data[0]!==255||data[1]!==216)throw Error('An embedded JPEG filename did not match its contents.');
      img=await doc.embedJpg(data);
     }
     images.set(rel.path,img);
    }
    page.drawImage(img,{x:placement.x,y:placement.y,width:placement.w,height:placement.h});
    continue;
   }
   allow(node,P,['nvSpPr','spPr','style','txBody'],'An unsupported shape feature was found.');
   const nv=required(child(node,P,'nvSpPr')),entry=required(child(nv,P,'cNvSpPr'));
   const textbox=entry.getAttribute('txBox')==='1';
   const nvPr=child(nv,P,'nvPr');if(nvPr?.children.length)throw Error('Slide placeholders are unsupported.');
   const props=required(child(node,P,'spPr'));allow(props,A,['xfrm','prstGeom','noFill','solidFill','ln','effectLst'],'Unsupported shape effects or fill.');
   const style=child(node,P,'style'),effects=child(props,A,'effectLst');
   if(effects?.children.length||style&&!effects)throw Error('Remove shape shadows and effects.');
   const line=child(props,A,'ln');
   if(line)allow(line,A,['noFill'],'Only outline-free shapes are supported.');
   if(line&&!child(line,A,'noFill')||!line&&style)throw Error('Use outline-free shapes with explicit formatting.');
   const geom=required(child(props,A,'prstGeom'));allow(geom,A,['avLst'],'Custom geometry is unsupported.');
   if(child(geom,A,'avLst')?.children.length)throw Error('Custom shape adjustments are unsupported.');
   const shape=geom.getAttribute('prst');
   if(shape!=='rect'&&shape!=='ellipse')throw Error('Only plain rectangles and ellipses are supported.');
   const pos=rect(required(child(props,A,'xfrm')),w,h),solid=child(props,A,'solidFill');
   if(solid){
    if(shape==='ellipse')page.drawEllipse({x:pos.x+pos.w/2,y:pos.y+pos.h/2,xScale:pos.w/2,yScale:pos.h/2,color:color(solid)});
    else page.drawRectangle({x:pos.x,y:pos.y,width:pos.w,height:pos.h,color:color(solid)});
   }else if(!child(props,A,'noFill'))throw Error('Use explicit slide shape fills.');
   const txt=child(node,P,'txBody');
   if(!txt)continue;
   const all=children(txt,A,'p');
   if(!all.some(p=>p.getElementsByTagNameNS(A,'t').length))continue;
   if(!textbox||all.length!==1)throw Error('Use independent, single-line text boxes instead of shape text or multi-line paragraphs.');
   const body=required(child(txt,A,'bodyPr'));
   allow(body,A,['noAutofit'],'Text effects and auto-fit are unsupported.');
   if(body.getAttribute('anchor')&&body.getAttribute('anchor')!=='t'||body.getAttribute('vert')&&body.getAttribute('vert')!=='horz')throw Error('Use horizontal, top-aligned text.');
   const p=all[0];allow(p,A,['pPr','r','endParaRPr'],'Bullets, fields and line breaks are unsupported.');
   const pp=child(p,A,'pPr');
   if(pp&&(pp.children.length||[...pp.attributes].some(a=>a.localName!=='algn'||a.value!=='l')))throw Error('Use simple left-aligned text.');
   const runs=children(p,A,'r');
   if(runs.length!==1)throw Error('Use one font style per text box.');
   const run=runs[0],fontProps=required(child(run,A,'rPr'),'Set the text size and color directly.');
   allow(fontProps,A,['solidFill','latin'],'Text effects are unsupported.');
   if([...fontProps.attributes].some(a=>!['b','sz','lang','dirty','smtClean','smtId'].includes(a.localName)))throw Error('Only regular and bold text are supported.');
   const text=required(child(run,A,'t')).textContent??'';
   if(!/^[\x20-\x7e]{1,240}$/.test(text))throw Error('The visual pilot supports basic Latin text only.');
   const size=number(fontProps,'sz')/100,font=fontProps.getAttribute('b')==='1'?bold:regular;
   const left=number(body,'lIns',91440)/12700,top=number(body,'tIns',45720)/12700,right=number(body,'rIns',91440)/12700,bottom=number(body,'bIns',45720)/12700;
   if(size<8||size>96||font.widthOfTextAtSize(text,size)>pos.w-left-right||size*1.2>pos.h-top-bottom)throw Error('Make the text box wider or smaller. Text that wraps is unsupported.');
   page.drawText(text,{x:pos.x+left,y:pos.y+pos.h-top-size,size,font,color:color(required(child(fontProps,A,'solidFill'),'Set a solid text color.'))});
  }
 }
 progress?.(1);
 signal?.throwIfAborted();
 const output=await doc.save();
 signal?.throwIfAborted();
 if(output.byteLength>maxPdf)throw Error('The PDF exceeds 20 MiB. Split the source deck.');
 return output;
}
