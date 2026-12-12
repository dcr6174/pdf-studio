export async function officeB43Sample(name:'program.docx'|'checklist.xlsx'|'photo.pptx'){
 const response=await fetch('/samples/office-b43/'+name);
 if(!response.ok)throw Error('Could not load this built-in sample.');
 return [new File([await response.arrayBuffer()],name)];
}
