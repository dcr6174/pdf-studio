export const plainHtmlLimit=128*1024;
export const plainHtmlSample='<h1>Delivery update</h1>\n<p>Two boxes &amp; three folders.</p>\n<p>Pickup: Tuesday<br>Entrance: north gate</p>';
const skip=new Set('script style link meta title base iframe frame frameset object embed applet canvas svg math img picture audio video source track form input select textarea button template noscript'.split(' '));
const paragraphs=new Set('address article aside blockquote dd details dialog div dl dt fieldset figcaption figure footer header main nav p section summary h1 h2 h3 h4 h5 h6'.split(' '));

export async function readPlainHtml(file:File){
 if(!/\.html?$/i.test(file.name))throw new Error('Choose an .html or .htm file.');
 if(file.size>plainHtmlLimit)throw new Error('Choose an HTML file of 128 KB or less.');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
 catch{throw new Error('Save the file as UTF-8 and try again.');}
}

export function htmlToPlainText(source:string,keepBreaks=true){
 if(!source.trim())throw new Error('Paste HTML or choose an HTML file first.');
 if(source.length>plainHtmlLimit||new TextEncoder().encode(source).length>plainHtmlLimit)throw new Error('Use 128 KB of HTML or less.');
 // Never attach untrusted DOM or use innerText to render the page. Only read
 // strings from the detached template. URLs and styles are not interpreted.
 const template=document.createElement('template');
 template.innerHTML=source;
 const chunks:string[]=[];
 let breaks=0,pad=false,hasText=false;
 const line=(n:number)=>{breaks=Math.max(breaks,n);pad=false;};
 function append(token:string){
  if(!token)return;
  if(hasText){if(breaks)chunks.push('\n'.repeat(breaks));else if(pad)chunks.push(' ');}
  breaks=0;pad=false;chunks.push(token);hasText=true;
 }
 function flow(text:string){
  const compact=text.replace(/[\t\f\r\n\u00a0 ]+/g,' ');
  if(compact.startsWith(' '))pad=true;
  append(compact.trim());
  if(compact.endsWith(' '))pad=true;
 }
 function element(node:Node):Element|null{
  if(node.nodeType!==1)return null;
  const el=node as Element;
  return el.namespaceURI==='http://www.w3.org/1999/xhtml'&&!skip.has(el.localName)&&!el.hasAttribute('hidden')?el:null;
 }
 function preText(node:Node,depth:number):string {
  if(depth>80)throw new Error('The HTML is nested too deeply.');
  if(node.nodeType===3)return node.nodeValue??'';
  const el=element(node);
  if(!el)return '';
  return el.localName==='br'?'\n':Array.from(el.childNodes,n=>preText(n,depth+1)).join('');
 }
 function visit(node:Node,depth:number){
  if(depth>80)throw new Error('The HTML is nested too deeply.');
  if(node.nodeType===3){flow(node.nodeValue??'');return;}
  const el=element(node);
  if(!el)return;
  const tag=el.localName;
  const children=()=>{for(const child of el.childNodes)visit(child,depth+1);};
  if(tag==='br'){line(1);return;}
  if(tag==='hr'){line(2);return;}
  if(tag==='pre'){const literal=preText(el,depth);if(literal.trim()){line(2);append(literal.replace(/^\n+|\n+$/g,''));line(2);}return;}
  if(tag==='ul'||tag==='ol'){
   line(1);let number=0;
   for(const li of el.children){
    if(li.localName!=='li'||!element(li))continue;
    const selected=preText(li,depth+1);if(!selected.trim())continue;
    const parsed=Number(li.getAttribute('value'));
    const hasValue=li.hasAttribute('value')&&/^-?\d{1,6}$/.test(li.getAttribute('value')??'');
    if(tag==='ol')number=hasValue?parsed:number+1;
    append(tag==='ol'?number+'.':'•');pad=true;
    for(const child of li.childNodes){
     // A wrapped first paragraph is still part of its list item.
     if(child.nodeType===1&&(child as Element).localName==='p'&&element(child)){
      for(const n of child.childNodes)visit(n,depth+2);
      pad=true;
     }else visit(child,depth+1);
    }
    line(1);
   }
   return;
  }
  if(tag==='table'){line(2);children();line(2);return;}
  if(tag==='tr'){
   line(1);let seen=false;
   for(const td of el.children){
    if(!['th','td'].includes(td.localName)||!element(td))continue;
    if(seen){pad=false;append('\t');}
    seen=true;
    for(const cell of td.childNodes)visit(cell,depth+1);
    pad=false;
   }
   line(1);return;
  }
  const paragraph=paragraphs.has(tag);
  if(paragraph)line(2);
  children();
  if(paragraph)line(2);
 }
 for(const child of template.content.childNodes)visit(child,0);
 const result=chunks.join('').replace(/^\n+|\n+$/g,'');
 if(!result.trim())throw new Error('No readable text found. Try HTML with a heading or paragraph.');
 return keepBreaks?result:result.replace(/\s+/gu,' ').trim();
}
