export async function officeB38Sample(id:'docx'|'xlsx'|'pptx'){
 const name={docx:'handover.zip',xlsx:'enrolment.xlsx',pptx:'orientation.pptx'}[id];
 const response=await fetch('/samples/office-b38/'+name);
 if(!response.ok)throw Error('Could not load this sample.');
 const bytes=await response.arrayBuffer();
 if(id!=='docx')return [new File([bytes],name)];
 const {default:JSZip}=await import('jszip'),zip=await JSZip.loadAsync(bytes);
 return Promise.all(['01-day.docx','02-night.docx'].map(async n=>new File([await zip.file(n)!.async('arraybuffer')],n)));
}
