export async function officeB44Sample(name:'handoff.docx'|'intake.xlsx'|'meeting.pptx'){
 const response=await fetch('/samples/office-b44/'+name);
 if(!response.ok)throw Error('Could not load this built-in sample.');
 return [new File([await response.arrayBuffer()],name)];
}
