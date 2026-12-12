export async function officeB39Sample(id:'word'|'excel'|'slides'){
 const name={word:'library.zip',excel:'stock.zip',slides:'exhibit.pptx'}[id];
 const reply=await fetch('/samples/office-b39/'+name);
 if(!reply.ok)throw Error('Could not load this built-in sample.');
 const bytes=await reply.arrayBuffer();
 if(id==='slides')return [new File([bytes],name)];
 const {default:JSZip}=await import('jszip'),zip=await JSZip.loadAsync(bytes);
 const ext=id==='word'?'docx':'xlsx';
 return Promise.all(['01-earlier.'+ext,'02-revised.'+ext].map(async name=>new File([await zip.file(name)!.async('arraybuffer')],name)));
}
