export async function officeB40Sample(name:'manuscript.docx'|'dashboard.xlsx'|'open-day.pptx'){
 const response=await fetch('/samples/office-b40/'+name);
 if(!response.ok)throw Error('Could not load this built-in sample.');
 return [new File([await response.arrayBuffer()],name)];
}
