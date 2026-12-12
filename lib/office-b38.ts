import {readConventionalDocx} from './docx-page-setup.ts';

const w='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const named=(e:Element,n:string)=>e.namespaceURI===w&&e.localName===n;
const direct=(e:Element,n:string)=>Array.from(e.children).filter(c=>named(c,n));

export async function readSimpleWordBodies(inputs:Uint8Array[]){
 if(inputs.length<2||inputs.length>5||inputs.some(f=>f.byteLength>4*1024*1024)||inputs.reduce((n,f)=>n+f.byteLength,0)>12*1024*1024)
  throw Error('Choose two to five DOCX files up to 4 MiB each and 12 MiB combined.');
 const documents:{text:string;heading:number}[][]=[];
 let chars=0,blocks=0;
 for(const file of inputs){
  const {body,zip,readPart}=await readConventionalDocx(file);
  if(Object.keys(zip.files).some(name=>/(?:^|\/)(?:vbaProject\.bin|embeddings\/|comments[^/]*\.xml|activeX\/)/i.test(name)))throw Error('Macros, embedded objects and comments are not supported.');
  if(zip.file('word/styles.xml')){
   const styles=await readPart('word/styles.xml');
   if(['vanish','webHidden','specVanish','rPrChange'].some(k=>styles.getElementsByTagNameNS(w,k).length))throw Error('Hidden or revised text styles are not supported.');
  }
  const paragraphs:{text:string;heading:number}[]=[];
  for(const el of Array.from(body.children)){
   if(named(el,'sectPr'))continue;
   if(!named(el,'p'))throw Error('Use plain main-body paragraphs and built-in headings only, without tables, lists, pictures or fields.');
   if(Array.from(el.children).some(c=>c.namespaceURI!==w||!['pPr','r','bookmarkStart','bookmarkEnd'].includes(c.localName)))
    throw Error('Remove links, comments, tracked edits and unsupported paragraph content first.');
   const props=direct(el,'pPr');
   if(props.length>1||props.some(q=>['numPr','vanish','specVanish','webHidden','pPrChange','rPrChange','sectPr'].some(k=>q.getElementsByTagNameNS(w,k).length)))throw Error('Lists, hidden text, changes and embedded page sections are not supported.');
   const style=props[0]?direct(props[0],'pStyle')[0]?.getAttributeNS(w,'val'):undefined;
   if(style&&!['Normal','BodyText','NoSpacing','Title','Heading1','Heading2','Heading3'].includes(style))throw Error('Use built-in Normal, Body Text, Title or Heading 1–3 styles.');
   const heading=style==='Title'?1:/^Heading[123]$/.test(style??'')?Number(style!.at(-1)):0;
   let value='';
   for(const run of direct(el,'r')){
    if(Array.from(run.children).some(t=>t.namespaceURI!==w||!['rPr','t','tab','br','cr','lastRenderedPageBreak'].includes(t.localName))||
     ['vanish','webHidden','specVanish','rPrChange'].some(k=>run.getElementsByTagNameNS(w,k).length))throw Error('Hidden, revised or non-text Word runs are not supported.');
    for(const q of Array.from(run.children)){
     if(named(q,'t')){
      if(q.children.length)throw Error('Nested text is not supported.');
      value+=q.textContent??'';
     }else if(named(q,'tab'))value+='\t';
     else if(named(q,'cr')||named(q,'br')){
      if(named(q,'br')&&q.getAttributeNS(w,'type')&&!['textWrapping'].includes(q.getAttributeNS(w,'type')!))throw Error('Remove explicit page or column breaks first.');
      value+='\n';
     }
    }
   }
   chars+=value.length;
   if(++blocks>600||chars>100000||value.length>8000||/[\u0000-\u0008\u000b-\u001f\u007f\p{Cs}\ufffe\uffff]/u.test(value))throw Error('Use at most 600 paragraphs, 8,000 characters per paragraph and 100,000 overall.');
   paragraphs.push({text:value,heading});
  }
  if(!paragraphs.some(q=>q.text.trim()))throw Error('Each source needs at least one nonempty supported paragraph.');
  documents.push(paragraphs);
 }
 return {documents,blocks};
}

export async function combineWordBodies(inputs:Uint8Array[],newPage:boolean){
 const {documents,blocks}=await readSimpleWordBodies(inputs);
 const {Document,HeadingLevel,Paragraph,TextRun,Tab,Packer}=await import('docx');
 const headings=[undefined,HeadingLevel.HEADING_1,HeadingLevel.HEADING_2,HeadingLevel.HEADING_3] as const;
 const output=documents.flatMap((paragraphs,index)=>[
  new Paragraph({text:'Document '+(index+1),heading:HeadingLevel.HEADING_1,pageBreakBefore:index>0&&newPage}),
  ...paragraphs.map(({text,heading})=>new Paragraph({heading:headings[heading],children:text.split('\n').map((line,k)=>new TextRun({children:line.split('\t').flatMap((segment,i)=>i?[new Tab(),segment]:[segment]),break:k?1:undefined}))})),
 ]);
 const document=new Document({title:'Combined Word document',creator:'PDF Studio',sections:[{children:output}]});
 return {bytes:new Uint8Array(await (await Packer.toBlob(document)).arrayBuffer()),
  summary:documents.length+' Word sources joined in picker order with numbered section headings. '+blocks+' editable main-body paragraphs. Original formatting, properties and additional package parts are not copied.'};
}
