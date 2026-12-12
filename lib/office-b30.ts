/** A deliberately narrow authoring format: a level-2 heading per editable slide. */
export function parseSlideMarkdown(source:string){
 if(new TextEncoder().encode(source).length>32*1024||[...source].some(ch=>{
  const n=ch.codePointAt(0)!;
  return (n<32&&![9,10,13].includes(n))||(n>=0xd800&&n<=0xdfff)||n===0xfffe||n===0xffff;
 }))throw Error('Use UTF-8 Markdown up to 32 KiB without unsupported control characters.');
 const slides:{title:string;body:{text:string;bullet:boolean}[]}[]=[];
 for(const original of source.replace(/^\uFEFF/,'').split(/\r\n|\r|\n/)){
  const line=original.trim();
  if(!line)continue;
  const heading=/^##[ \t]+(.+)$/.exec(line);
  if(heading){
   if(heading[1].length>55||slides.length===24)throw Error('Use up to 24 slide headings with 55 characters each.');
   slides.push({title:heading[1],body:[]});
   continue;
  }
  const slide=slides.at(-1);
  if(!slide)throw Error('Start the document with a slide heading such as ## Welcome.');
  if(/^(`{3,}|~{3,})/.test(line))throw Error('Fenced code blocks are not supported. Use literal text on one line.');
  const bullet=/^[-+*][ \t]+(.+)$/.exec(line);
  const value=(bullet?.[1]??line).replace(/\t/g,' ');
  if(value.length>100||slide.body.length===8)throw Error('Limit each slide to 8 body lines of up to 100 characters.');
  slide.body.push({text:value,bullet:!!bullet});
 }
 if(!slides.length)throw Error('Add at least one ## slide heading.');
 return slides;
}
export async function markdownToPowerPoint(file:File){
 if(!file.size||file.size>32*1024)throw Error('Choose non-empty Markdown up to 32 KiB.');
 let source:string;
 try{source=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}catch{throw Error('Save the Markdown as UTF-8.');}
 const slides=parseSlideMarkdown(source);
 const {default:Pptx}=await import('pptxgenjs');
 const deck=new Pptx();deck.layout='LAYOUT_WIDE';deck.title='Markdown slides';deck.author='PDF Studio';
 for(const model of slides){
  const slide=deck.addSlide();
  slide.addText(model.title,{x:0.65,y:0.52,w:12.03,h:0.93,margin:0,fontFace:'Arial',fontSize:28,bold:true,color:'132139',breakLine:false});
  for(const [i,item] of model.body.entries()){
   slide.addText(item.text,{x:0.75,y:1.65+i*0.615,w:11.85,h:0.60,margin:0,fontFace:'Arial',fontSize:16,color:'233858',
    ...(item.bullet?{bullet:{indent:16}}:{})});
  }
 }
 const bytes=await deck.write({outputType:'arraybuffer',compression:true});
 if(!(bytes instanceof ArrayBuffer))throw Error('PowerPoint export could not finish.');
 return {bytes,summary:`Created ${slides.length} editable slide${slides.length===1?'':'s'}. Only slide headings, plain body lines and single-level bullets were converted; inline markup is literal.`};
}
