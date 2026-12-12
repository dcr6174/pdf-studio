export async function officeB41Sample(name:'abstract.docx'|'dashboard.xlsx'|'briefing.pptx'){
 const response=await fetch('/samples/office-b41/'+name);
 if(!response.ok)throw Error('Could not load this built-in sample.');
 return [new File([await response.arrayBuffer()],name)];
}
