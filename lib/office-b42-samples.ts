export async function officeB42Sample(name:'heading.docx'|'closeup.xlsx'|'chapter.pptx'){
 const response=await fetch('/samples/office-b42/'+name);
 if(!response.ok)throw Error('Could not load this built-in sample.');
 return [new File([await response.arrayBuffer()],name)];
}
